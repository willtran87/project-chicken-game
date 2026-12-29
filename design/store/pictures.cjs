// Draws Steam's store and library pictures: node design/store/pictures.cjs <game url> [names...]
// Each one is the title screen's own barn, light and birds, drawn at that picture's shape
// and set out for it. Sizes are from Steam's store and library asset pages, December 2026.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const away=[60,1,1];
// w and h are the scene in game pixels, crop is what the picture keeps [x,y,w,h], k is the size of a pixel.
const LIST={
  'header-920x430':{k:2,w:460,h:300,crop:[0,15,460,215],seats:{hero:[-1.25,3.15,1],kid:[.35,3.5,1.05],hen:[-3.55,2.7,.95],dragon:[2.5,2.8,1],cup:[4.75,1.2,1]},up:{kid:.62,hen:.12}},
  'small-462x174':{k:1,w:680,h:311,crop:[183,21,462,174],seats:{hero:[4.32,3.4,1.5],kid:away,hen:away,dragon:away,cup:away},up:{hero:.75}},
  'main-1232x706':{k:2,w:616,h:400,crop:[0,8,616,353]},
  'vertical-748x896':{k:2,w:374,h:566,crop:[0,4,374,448]},
  'library-capsule-600x900':{k:2,w:300,h:568,crop:[0,4,300,450]},
  'library-hero-3840x1240':{k:5,w:768,h:300,crop:[0,24,768,248],open:.72,mute:1,seats:{hero:[-1.1,3.2,1.08],kid:[.8,3.35,1.05],hen:[-3.9,2.9,.95],dragon:[3.1,3,1],cup:[6.1,1.2,1]}},
  'page-background-1438x810':{k:2,w:719,h:440,crop:[0,10,719,405],mute:1,dim:.55,seats:{hero:away,kid:away,hen:away,dragon:away,cup:away}}
};
const same={'library-header-920x430':'header-920x430'};
async function draw(b,url,name,o){
  const p=await b.newPage({viewport:{width:800,height:600},reducedMotion:'reduce'});
  await p.goto(url);await p.waitForFunction(()=>window.CTL?.openingTitle&&CTL.openingRace);
  const data=await p.evaluate(async o=>{
    window.STORE=o;
    let src=await (await fetch(document.querySelector('script[src*="opening-title"]').src)).text();
    const swap=(a,b)=>{if(src.split(a).length!==2)throw Error('The title code has changed near: '+a);src=src.replace(a,b)};
    swap("for(const who in seats)seats[who][0]*=pack;","for(const who in seats)seats[who][0]*=pack;Object.assign(seats,STORE.seats||{});");
    swap("const [x,z,n]=seats[who],a=to(x,0,z,photo.D)","const [x,z,n]=seats[who],a=to(x,STORE.up?.[who]||0,z,photo.D)");
    swap("for(const [word,y,tallness,scale] of p.lines){","for(const [word,y,tallness,scale] of STORE.mute?[]:p.lines){");
    swap("const photo=shut.get(),kick","const photo=STORE.open!==undefined?step(STORE.open):shut.get(),kick");
    (0,eval)(src);
    const t=CTL.openingTitle.titleScene(o.w,o.h,0),cv=document.createElement('canvas');cv.width=o.w;cv.height=o.h;
    for(const j of t.jobs(o.open===undefined))while(!j.step());
    const g=cv.getContext('2d',{alpha:false,willReadFrequently:true});t.idle(g,2.2);
    const [x,y,w,h]=o.crop,out=document.createElement('canvas');out.width=w*o.k;out.height=h*o.k;
    const c=out.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(cv,x,y,w,h,0,0,w*o.k,h*o.k);
    if(o.dim){c.globalAlpha=1-o.dim;c.fillStyle='#120a1c';c.fillRect(0,0,out.width,out.height)}
    return out.toDataURL('image/png');
  },o);
  fs.writeFileSync(path.join(__dirname,name+'.png'),Buffer.from(data.split(',')[1],'base64'));await p.close();
}
// The name alone, for Steam to lay over the library picture. A dark edge keeps it readable on anything.
async function logo(b,url){
  const p=await b.newPage();await p.goto(url);await p.waitForFunction(()=>window.CTL?.openingTitle);
  const data=await p.evaluate(async()=>{
    let src=await (await fetch(document.querySelector('script[src*="opening-title"]').src)).text();
    src=src.replace('C.openingTitle={titleScene','C.openingTitle={glyphs,wide,titleScene');(0,eval)(src);
    const {glyphs,wide}=CTL.openingTitle,W=256,edge=5,span=W-edge*2,gap=8;
    const u1=span/wide('CHICKEN'),u2=span/wide('LEAGUE'),h1=Math.round(u1*1.02),h2=Math.round(u2*1.02),H=h1+h2+gap+edge*2+2;
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';
    for(const [word,y,h,u] of [['CHICKEN',edge,h1,u1],['LEAGUE',edge+h1+gap,h2,u2]]){
      let x=edge;for(const c of word){const [a,pts]=glyphs[c];g.beginPath();for(const [X,Y] of pts)g.lineTo(x+X*u,y+(1-Y)*h);g.fill();x+=(a+.1)*u}
    }
    const im=g.getImageData(0,0,W,H),on=new Uint8Array(W*H);for(let i=0;i<on.length;i++)on[i]=im.data[i*4+3]>127;
    const at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&on[y*W+x],hex=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)),A=hex('fffbe4'),B=hex('ffdc8c'),gold=hex('df8a48'),dark=hex('180b22');
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const o=(y*W+x)*4;let c=null;
      if(on[y*W+x])c=!at(x,y-1)||!at(x,y-2)?gold:A.map((v,i)=>Math.round(v+(B[i]-v)*y/H));
      else{let near=false;for(let j=-4;j<=3&&!near;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<17&&at(x+i,y+j)){near=true;break}if(near)c=dark}
      im.data[o]=c?c[0]:0;im.data[o+1]=c?c[1]:0;im.data[o+2]=c?c[2]:0;im.data[o+3]=c?255:0;
    }
    g.putImageData(im,0,0);
    const out=document.createElement('canvas');out.width=W*5;out.height=H*5;const c=out.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(cv,0,0,W*5,H*5);return out.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(__dirname,'library-logo-1280.png'),Buffer.from(data.split(',')[1],'base64'));await p.close();
}
(async()=>{
  const [,,url,...only]=process.argv,want=n=>!only.length||only.some(o=>n.includes(o)),b=await chromium.launch();
  await Promise.all([...Object.entries(LIST).filter(([n])=>want(n)).map(([n,o])=>draw(b,url,n,o)),...(want('logo')?[logo(b,url)]:[])]);
  for(const [n,from] of Object.entries(same))if(want(from))fs.copyFileSync(path.join(__dirname,from+'.png'),path.join(__dirname,n+'.png'));
  await b.close();console.log('Drawn: '+fs.readdirSync(__dirname).filter(f=>/\.png$/.test(f)).join(', '));
})().catch(e=>{console.error(e.message.split('\n').slice(0,3).join(' | '));process.exit(1)});
