// Rebuild the SDF terrain and animated spectator layers without a save.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const {spawnSync}=require('node:child_process');
(async()=>{
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage();
    await p.evaluate(()=>{window.CTL={studio:{shelf(){},feed(){},birds(){}}}});
    for(const name of ['sdf','world','models','pixels','seaside','pasture','landscape','league-art','village','grounds-art','county-model'])
      await p.addScriptTag({path:path.resolve(__dirname,'../game/'+name+'.js')});
    // Render both versions through the same depth pass. Save only changed
    // blocks, including cast shadows and the scenery uncovered by a move.
    const landmarks=await p.evaluate(()=>{
      const {build,landmarks,mapSheet:{w,h,columns,ox,oy}}=CTL.countyModel;
      const d=CTL.countyArt.iso.density,pad=56,block=8;
      const sheet=document.createElement('canvas'),tiles=Object.entries(landmarks);
      sheet.width=w*d*columns;sheet.height=h*d*Math.ceil(tiles.length/columns);
      const ctx=sheet.getContext('2d'),base=build();
      tiles.forEach(([id,{x,y}],i)=>{
        const crop=world=>world.draw({width:w+pad,height:h+pad,
          origin:[x-ox+(w-pad)/2,0,2*(y-oy)+h-pad]}).getContext('2d').getImageData(pad*d,pad*d,w*d,h*d);
        const normal=crop(base),big=crop(build(null,id)),W=big.width,H=big.height;
        const a=new Uint32Array(normal.data.buffer),b=new Uint32Array(big.data.buffer);
        for(let v=0;v<H;v+=block)for(let u=0;u<W;u+=block){
          let changed=false;
          for(let j=v;j<v+block;j++)for(let k=u;k<u+block;k++){
            if(a[j*W+k]!==b[j*W+k])changed=true;
          }
          if(!changed)for(let j=v;j<v+block;j++)b.fill(0,j*W+u,j*W+u+block);
          else if(!u||!v||u+block===W||v+block===H)throw Error('Clipped landmark '+id+' at '+[u,v]);
        }
        ctx.putImageData(big,i%columns*W,Math.floor(i/columns)*H);
      });
      return sheet.toDataURL().split(',')[1];
    });
    save('landmarks',landmarks);
    if(process.argv.includes('--landmarks'))return;
    // Four panels, one pixel per map unit: road occlusion, water occlusion, the
    // reflected scenery and road occlusion by the taller buildings of the overview.
    const [terrain,cover]=await p.evaluate(()=>{
      const {tours,towels,left,top,width,height}=CTL.countyModel,{density:d,elevation}=CTL.countyArt.iso;
      const s=Math.sin(elevation),c=Math.cos(elevation);
      const mask=document.createElement('canvas');mask.width=width;mask.height=height*4;
      const m=mask.getContext('2d'),img=m.createImageData(width,height*4),px=new Uint32Array(img.data.buffer);
      const area=width*height,center=left+width/2,model=CTL.countyModel.build();
      const sand=new Set(CTL.seaside.sand);
      const columns=Array.from({length:width},()=>[]);
      const walks=towels().filter(b=>b.walk).map(({x,y,walk})=>[[x,y],[x+walk.u*walk.length,y+walk.v*walk.length]]);
      for(const road of [...tours,...walks])for(let i=1;i<road.length;i++){
        const [a,b]=road[i-1],[u,v]=road[i],n=Math.ceil(Math.hypot(u-a,2*(v-b))/2);
        for(let j=0;j<=n;j++)columns[Math.floor(a+(u-a)*j/n-left)]?.push(b+(v-b)*j/n-top);
      }
      const pass=(world,wade,panel)=>world.draw({origin:[center,0,top*2+height],depth:({z,W,py,part,colors})=>{
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
          let before=0,behind=0;
          // Height above its own footprint, in projected units.
          const rise=Math.max(z[(y*d)*W+x*d],z[(y*d+1)*W+x*d+1])-(y-height/2)/s*c;
          const foot=y+rise*s*c;
          // Subtract the ground depth at each sample's own pixel centre.
          // Even half a pixel's vertical offset can hide the entire sea.
          // Expose the lowest bare sand for the run-up, never a prop.
          let blocked=false;
          for(let j=y*d;wade&&j<(y+1)*d&&!blocked;j++){
            const ground=(j+.5-py)/d/s*c;
            for(let i=x*d;i<(x+1)*d;i++){
              const p=j*W+i,drop=(ground-z[p])*s;
              if(part[p]||drop<6.85&&(drop<4.6||!sand.has(colors[p]))){blocked=true;break}
            }
          }
          if(blocked)px[area+y*width+x]=0xffffffff;
          if(rise<=0)continue;
          for(let q=Math.max(0,x-15);q<Math.min(width,x+16);q++)for(const road of columns[q]){
            if(road<y-5||road>y+34)continue;
            if(foot>road+4)before+=16-Math.abs(q-x);else behind+=16-Math.abs(q-x);
          }
          if(before>behind)px[area*panel+y*width+x]=0xffffffff;
        }
      }});
      const canvas=pass(model,true,0);
      pass(CTL.countyModel.build(null,true),false,3);
      // Reflect the camera about the water plane (y = -7). Looking up under
      // the bridge reveals the beams, not a flipped copy of the deck.
      CTL.sdf.scene(model.list,{width,height,elevation:-elevation,origin:[center,-14,top*2+height],
        shade({part,z,py,tone,ny},objects){
          for(let j=0;j<height;j++)for(let x=0;x<width;x++){
            const p=j*width+x,q=(height-1-j)*width+x;
            if(!part[p]||px[area+q])continue;
            const above=7-(j+.5-py)*c-z[p]*s;
            if(above<0)continue;
            const mat=objects[part[p]-1].color;
            const ink=mat[Math.max(0,Math.min(8,Math.floor(3.5-ny[p]+tone[p])))];
            const opacity=Math.round(210/(1+above*.034));
            px[area*2+q]=(opacity<<24)|(ink&0xffffff);
          }
        }});
      m.putImageData(img,0,0);
      return [canvas,mask].map(v=>v.toDataURL().split(',')[1]);
    });
    const isles=await p.evaluate(()=>{
      const {slots,sheet:[w,h],islet}=CTL.seaside,d=CTL.countyArt.iso.density;
      const sheet=document.createElement('canvas');sheet.width=w*d;sheet.height=h*d;
      for(const [kind,[x]] of Object.entries(slots))sheet.getContext('2d').drawImage(islet(kind),x*d,0);
      return sheet.toDataURL().split(',')[1];
    });
    const crowd=await p.evaluate(()=>{
      const {build,crowd:{frames,columns,w,h,tiles}}=CTL.countyModel;
      const d=CTL.countyArt.iso.density,sheet=document.createElement('canvas');
      sheet.width=columns*w*d;sheet.height=Math.ceil(frames/columns)*h*d;
      const ctx=sheet.getContext('2d'),rest=[];
      // Render through the real depth buffer, including the roof, posts and
      // adjacent trees. Leave space up-light for the longest shadow tap.
      const pad=56;
      for(let f=-1;f<frames;f++){
        const world=build(f<0?null:f);
        tiles.forEach(([x,y,width,height,u,v],i)=>{
          const crop=world.draw({width:width+pad,height:height+pad,
            origin:[x+(width-pad)/2,0,2*y+height-pad]});
          const img=crop.getContext('2d').getImageData(pad*d,pad*d,width*d,height*d);
          const pixels=new Uint32Array(img.data.buffer);
          if(f<0){rest.push(pixels);return}
          // Keep only changes from the still terrain, including cast shadows
          // and the parts of a seat revealed as a bird turns.
          for(let j=0;j<pixels.length;j++){
            if(pixels[j]===rest[i][j])pixels[j]=0;
            else if(j<img.width||j>=pixels.length-img.width||j%img.width===0||j%img.width===img.width-1)
              throw Error('Spectator or shadow clipped in tile '+i+' at frame '+f);
          }
          ctx.putImageData(img,(f%columns*w+u)*d,(Math.floor(f/columns)*h+v)*d);
        });
      }
      return sheet.toDataURL().split(',')[1];
    });
    for(const [name,data] of [['county',terrain],['cover',cover],['isles',isles],['spectators',crowd]])save(name,data);
    function save(name,data){
      const out=path.resolve(__dirname,'../assets/'+name+'.png');
      // Chromium favours fast encoding. Recompress losslessly for the
      // offline bundle when the existing preview tools are available.
      const png=Buffer.from(data,'base64');
      const packed=spawnSync('ffmpeg',['-v','error','-i','pipe:0','-frames:v','1',
        '-c:v','png','-compression_level','9','-pred','none','-f','image2pipe','pipe:1'],
        {input:png,maxBuffer:png.length,windowsHide:true});
      fs.writeFileSync(out,packed.status===0?packed.stdout:png);
      console.log('Rendered '+fs.statSync(out).size+' bytes of '+name+'.');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
