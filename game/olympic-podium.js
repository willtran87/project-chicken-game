// A keepsake of the actual entrant or pair. The medal ceremony reads no race clock.
(()=>{
'use strict';
const C=CTL,{round,sin,cos,PI}=Math;
const ink='#462130',sun='#ffcc36',cream='#fff5ac';
const metals=[null,['#ffbd1f','#fffaaf','#b75212'],['#c1d9ec','#ffffff','#5874a6'],
  ['#e88844','#ffde9f','#923823'],['#42c3af','#c4ffda','#185674']];
const flags={worms:'#ad3051',flight:'#345ebc',obstacles:'#198c6f',relayRace:'#ca4621',tug:'#76329e'};
const clampPlace=v=>Number.isFinite(Number(v))?Math.max(1,Math.min(4,Math.trunc(Number(v)))):4;
const isCalm=()=>Boolean(C.ui?.prefs?.calm||document.body?.classList?.contains('calm')||
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
function stage(key,place,pair){
  const cv=document.createElement('canvas');
  cv.width=240;cv.height=120;
  const g=cv.getContext('2d');
  if(!g)return cv;
  const p=clampPlace(place),[base,light,dark]=metals[p],flag=flags[key]||flags.worms;
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
  function oval(x,y,w,h,c){
    for(let i=-h;i<=h;i++){
      const r=round(w*Math.sqrt(1-(i/h)**2));
      box(x-r,y+i,r*2+1,1,c);
    }
  }
  // The sun and the sloping strings of pennants lead towards the athletes.
  box(0,0,240,120,'#52bce3');
  box(0,22,240,35,'#83d8eb');
  box(0,40,240,20,'#a9e4ee');
  oval(120,55,59,53,'#fff4be');
  oval(120,55,53,48,'#ffdb70');
  for(let i=0;i<14;i++){
    const x=i*19-3,y=49-8*cos(i*1.7);
    oval(x,y,20,12,'#fff6d0');
    oval(x,y+8,20,10,'#fbca93');
  }
  const colors=[flag,sun,'#dc3550','#2f73be'];
  for(let side=0;side<2;side++){
    g.save();
    if(side){g.translate(240,0);g.scale(-1,1)}
    for(let i=0;i<5;i++){
      const x=14+i*17,y=23-i*i-2*i;
      for(let j=-9;j<9;j++)box(x+j,y-j*(2*i+2)/17,1,2,ink);
      for(let j=0;j<14;j++){
        const d=6-(j>>1);
        box(x-d,y+2+j,d*2+1,1,j<2||j===12?cream:colors[(i+side)%4]);
      }
    }
    g.restore();
  }
  // Two banks of tiny spectators behind a painted wooden rail.
  box(0,61,240,59,'#725058');
  for(let j=0;j<2;j++)for(let i=0;i<21;i++){
    const x=i*12-4+j*5,y=66+j*12+round(3*sin(i*7+j));
    const c=[cream,'#bb7750','#ffb935','#fffcec','#735d82'][(i*7+j)%5];
    box(x-2,y-8,3,5,'#d62734');box(x+1,y-7,2,4,'#f53a26');
    oval(x,y+3,6,7,c);box(x-4,y-3,8,7,c);
    box(x-3,y-1,2,2,ink);box(x+2,y-1,2,2,ink);
    box(x-2,y+2,4,2,'#f08324');
  }
  box(0,83,240,37,'#8aba41');box(0,84,240,13,'#784037');
  box(0,84,240,3,'#ffe28b');box(0,87,240,5,'#d27542');
  for(let i=0;i<18;i++){
    const x=i*14,y=101+(i*5)%13;
    box(x,y,6,2,'#def14f');box(x+4,y+3,2,3,'#427b39');
  }
  // Lacquered block with a brass top and an embossed place medallion.
  const width=pair?174:120,left=(240-width)/2;
  box(left,80,width,40,ink);box(left+3,82,width-6,38,flag);
  box(left+6,92,width-12,25,'#35152e6b');
  box(left+6,114,width-12,2,sun);
  for(let i=0;i<2;i++){
    const x=i?240-left-15:left+7;
    box(x,89,8,29,dark);box(x,89,6,28,base);box(x+1,90,2,25,light);
  }
  box(left-4,75,width+8,15,ink);
  box(left-2,77,width+4,10,base);box(left-2,77,width+4,6,light);
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const x=120+s*(19+4*j),y=109-round(j*j*.48);
    oval(x,y,3,1,base);oval(x-s*2,y-4,1,3,light);
  }
  for(const [r,c] of [[16,ink],[14,light],[12,dark],[10,base]])oval(120,101,r,r,c);
  const mark=['','010110010010111','111001111100111','111001111001111'];
  if(p===4){
    for(const [i,row] of ['0001000','0011100','1111111','0111110','0011100','0110110','0100010'].entries())
      for(let j=0;j<7;j++)if(row[j]==='1')box(113+j*2,94+i*2,2,2,cream);
  }else for(let i=0;i<15;i++)if(mark[p][i]==='1')box(116+i%3*3,94+3*Math.floor(i/3),3,3,ink);
  return cv;
}
C.ui.podiumArt=(canvas,birds,place,key,celebrate)=>{
  if(!canvas||!Array.isArray(birds)||!birds.length)return;
  const p=clampPlace(place),pair=birds.length>1,scene=stage(key,p,pair);
  // Leave enough room for the tallest crests even at the top of the hop.
  const g=canvas.getContext('2d');
  if(!g)return;
  const size=pair?102:birds[0]?.sex==='R'?102:110;
  const athletes=birds.map((bird,i)=>C.sprite(bird,{action:p===4?'idle':'emote',frame:1,
    yaw:i?-.73:.73,elevation:.16,resolution:size,span:134,pivot:.8,shadow:false}));
  const start=performance.now();
  function draw(t){
    if(!canvas.isConnected||canvas.closest?.('dialog')?.open===false)return;
    g.setTransform(canvas.width/240,0,0,canvas.height/120,0,0);
    g.imageSmoothingEnabled=false;
    g.drawImage(scene,0,0);
    athletes.forEach((pic,i)=>{
      const x=pair?85+i*70:120;
      const u=Math.min(1,Math.max(0,(t-i*.13)*2.6)),lift=round(24*u*(1-u));
      g.fillStyle='#882f2f70';g.fillRect(x-20+lift,78,40-lift*2,4);
      g.drawImage(pic,x-size/2,round(80-size*.8)-lift);
    });
    const colors=[sun,'#fff','#ec324b','#2465c7'];
    for(let i=0;i<28;i++){
      const x=(i*89+5)%240;
      if(Math.abs(x-120)<(pair?73:45))continue;
      g.fillStyle=colors[i%4];
      g.fillRect(round(x+4*sin(t*9+i)),round((i*47+132*t)%146)-12,3,4);
    }
    if(t<1&&!isCalm())requestAnimationFrame(now=>draw(document.hidden?1:Math.max(0,Math.min(1,(now-start)/920))));
  }
  draw(celebrate&&!isCalm()?0:1);
};
})();
