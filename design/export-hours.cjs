// Light the county for each hour of the season and save it for the game:
//   node design/export-hours.cjs [dawn gold dusk night rain]
// Noon is the plain light, which export-county.cjs draws. Every hour is a
// separate run, so several can be drawn at the same time.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const hours=process.argv.slice(2).filter(a=>!a.startsWith('--'));
const only=process.argv.includes('--isles')?['isles']:process.argv.includes('--landmarks')?['landmarks']:null;

// 256 colours for each picture, chosen by how much of it they cover. `pinned`
// ones stay exact: the sea around the county is painted live beside them.
const lab=c=>{
  const [r,g,b]=[c&255,c>>>8&255,c>>>16&255].map(v=>(v/255)**2.2);
  const l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);
  return [.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s];
};
function reduce(px,pinned){
  const count=new Map();
  for(const c of px)if(c>>>24)count.set(c,(count.get(c)||0)+1);
  const all=[...count].map(([c,n])=>({c,n:n**.72,p:lab(c)})),fixed=[...new Set(pinned)].filter(c=>count.has(c)),size=256-fixed.length;
  const stats=list=>{
    const mean=[0,0,0],spread=[0,0,0];let n=0;
    for(const a of list){n+=a.n;for(let i=0;i<3;i++)mean[i]+=a.p[i]*a.n}
    for(let i=0;i<3;i++)mean[i]/=n;
    for(const a of list)for(let i=0;i<3;i++)spread[i]+=(a.p[i]-mean[i])**2*a.n;
    const axis=spread.indexOf(Math.max(...spread));
    return {list,mean,axis,score:spread[axis]};
  };
  const boxes=[stats(all)];
  while(boxes.length<size){
    boxes.sort((a,b)=>b.score-a.score);
    const {list,mean,axis}=boxes[0];
    const low=list.filter(a=>a.p[axis]<=mean[axis]),high=list.filter(a=>a.p[axis]>mean[axis]);
    if(!low.length||!high.length)break;
    boxes.splice(0,1,stats(low),stats(high));
  }
  let centres=boxes.map(b=>b.mean);
  const nearest=p=>{
    let best=0,d=9;
    for(let i=0;i<centres.length;i++){const c=centres[i],e=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(e<d){d=e;best=i}}
    return best;
  };
  for(let k=0;k<5;k++){
    const sum=centres.map(()=>[0,0,0,0]);
    for(const a of all){const s=sum[nearest(a.p)];for(let i=0;i<3;i++)s[i]+=a.p[i]*a.n;s[3]+=a.n}
    centres=centres.map((c,j)=>sum[j][3]?sum[j].slice(0,3).map(v=>v/sum[j][3]):c);
  }
  // Use the real colour nearest to each centre, so nothing drifts in hue.
  const real=centres.map(()=>[9,0]),keep=new Set(fixed),to=new Map();
  const home=all.map(a=>{const i=nearest(a.p),c=centres[i],e=a.p.reduce((s,v,j)=>s+(v-c[j])**2,0)-a.n*1e-9;if(e<real[i][0])real[i]=[e,a.c];return i});
  all.forEach((a,i)=>to.set(a.c,keep.has(a.c)?a.c:real[home[i]][1]));
  for(let i=0;i<px.length;i++)px[i]=px[i]>>>24?to.get(px[i]):0;
  return new Set(to.values()).size;
}
// Lone pixels join the commonest colour around them when the two are close.
// It tidies the dithering, and makes the pictures a quarter smaller. The pinned
// colours stay where they are along the edge, where they meet the live sea.
function settle(px,w,h,pinned){
  const cols=[...new Set(px)],n=cols.length,id=new Map(cols.map((c,i)=>[c,i])),labs=cols.map(lab),fixed=new Set(pinned);
  const at=Uint16Array.from(px,c=>id.get(c)),held=cols.map(c=>fixed.has(c)),clear=cols.map(c=>!(c>>>24));
  const near=new Uint8Array(n*n),tally=new Uint8Array(n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)near[i*n+j]=!clear[j]&&Math.hypot(...labs[i].map((v,k)=>v-labs[j][k]))<.08?1:0;
  const ring=[[-w-1,1],[-w,2],[-w+1,1],[-1,2],[1,2],[w-1,1],[w,2],[w+1,1]];
  for(let round=0;round<3;round++){
    const was=at.slice();
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const p=y*w+x,i=was[p];
      if(clear[i]||held[i]&&(x<24||y<24||x>=w-24||y>=h-24))continue;
      tally[i]=2;
      for(const [d,v] of ring)tally[was[p+d]]+=v;
      const own=tally[i];let best=i,top=own+1;
      for(const [d] of ring){const j=was[p+d];if(tally[j]>top&&near[i*n+j]){top=tally[j];best=j}}
      at[p]=best;tally[i]=0;
      for(const [d] of ring)tally[was[p+d]]=0;
    }
  }
  for(let p=0;p<px.length;p++)px[p]=cols[at[p]];
}
function save(name,{w,h,data},pinned){
  const raw=Buffer.from(data,'base64'),px=new Uint32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),colours=reduce(px,pinned);
  settle(px,w,h,pinned);
  const file=path.resolve(__dirname,'../assets/'+name+'.webp');
  const run=spawnSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-i','pipe:0','-frames:v','1',
    '-c:v','libwebp','-lossless','1','-compression_level','6','-quality','90','-pix_fmt','bgra',file],{input:Buffer.from(px.buffer),maxBuffer:1e9,windowsHide:true});
  if(run.status!==0)throw Error('ffmpeg: '+run.stderr);
  console.log(`${name}.webp ${fs.statSync(file).size} bytes, ${colours} colours`);
}
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const hour of hours.length?hours:['dawn','gold','dusk','night','rain']){
      const p=await browser.newPage();
      await p.evaluate(()=>{window.CTL={studio:{shelf(){},feed(){},birds(){}}}});
      for(const name of ['sdf','world','daylight','models','pixels','seaside','pasture','landscape','league-art','village','grounds-art','county-model'])
        await p.addScriptTag({path:path.resolve(__dirname,'../game/'+name+'.js')});
      const pinned=await p.evaluate(hour=>{
        // Send plain pixels: a picture of this size is slow to pack twice.
        window.pack=canvas=>{
          const {width:w,height:h}=canvas,bytes=new Uint8Array(canvas.getContext('2d').getImageData(0,0,w,h).data.buffer);
          let text='';
          for(let i=0;i<bytes.length;i+=32766)text+=btoa(String.fromCharCode(...bytes.subarray(i,i+32766)));
          return {w,h,data:text};
        };
        window.view=opt=>({light:hour,mist:CTL.countyModel.mist,...opt});
        return CTL.seaside.water.map(c=>CTL.daylight.sea(c,hour)>>>0);
      },hour);
      if(!only)save('county-'+hour,await p.evaluate(hour=>{
        const {left,top,width,height}=CTL.countyModel;
        window.base=CTL.countyModel.build(null,null,hour==='night');
        return pack(base.draw(view({origin:[left+width/2,0,top*2+height]})));
      },hour),pinned);
      if(!only||only.includes('landmarks'))save('landmarks-'+hour,await p.evaluate(hour=>{
        // Save only the blocks that differ from the farm underneath.
        const {build,landmarks,mapSheet:{w,h,columns,ox,oy}}=CTL.countyModel,d=CTL.countyArt.iso.density,pad=72,block=8;
        const sheet=document.createElement('canvas'),tiles=Object.entries(landmarks),fair=hour==='night';
        sheet.width=w*d*columns;sheet.height=h*d*Math.ceil(tiles.length/columns);
        const ctx=sheet.getContext('2d'),base=window.base||build(null,null,fair);
        tiles.forEach(([id,{x,y}],i)=>{
          const crop=world=>world.draw(view({width:w+pad*2,height:h+pad*2,origin:[x-ox+w/2,0,2*(y-oy)+h]}))
            .getContext('2d').getImageData(pad*d,pad*d,w*d,h*d);
          const normal=crop(base),big=crop(build(null,id,fair)),W=big.width,H=big.height;
          const a=new Uint32Array(normal.data.buffer),b=new Uint32Array(big.data.buffer);
          for(let v=0;v<H;v+=block)for(let u=0;u<W;u+=block){
            let changed=0;
            for(let j=v;j<v+block;j++)for(let k=u;k<u+block;k++)if(a[j*W+k]!==b[j*W+k])changed++;
            if(changed<2)for(let j=v;j<v+block;j++)b.fill(0,j*W+u,j*W+u+block);
          }
          ctx.putImageData(big,i%columns*W,Math.floor(i/columns)*H);
        });
        return pack(sheet);
      },hour),pinned);
      if(!only||only.includes('isles'))save('isles-'+hour,await p.evaluate(hour=>{
        const {slots,sheet:[w,h],islet}=CTL.seaside,d=CTL.countyArt.iso.density,sheet=document.createElement('canvas');
        sheet.width=w*d;sheet.height=h*d;
        CTL.daylight.within(hour,()=>{for(const [kind,[x]] of Object.entries(slots))sheet.getContext('2d').drawImage(islet(kind),x*d,0)});
        return pack(sheet);
      },hour),pinned);
      await p.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
