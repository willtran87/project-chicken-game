// A keepsake of the actual entrant or pair, out in the field where they won
// it. The better they finished, the bigger the circle that is mown for them.
(()=>{
'use strict';
const C=CTL,{sin,abs,min,max}=Math;
const metals=[null,'ffc62e','e9f2f8','f0a062','4cc0ae'],reach=[0,92,82,74,66];
const marks=['','010110010010111','111001111100111','111001111001111','101101111001001'];
const paper=['#ffcc36','#fffbea','#ec324b','#1c9db8'];
const clampPlace=v=>Number.isFinite(Number(v))?max(1,min(4,Math.trunc(Number(v)))):4;
const isCalm=()=>Boolean(C.ui?.prefs?.calm||document.body?.classList?.contains('calm')||
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
C.ui.podiumArt=(canvas,birds,finish,key,celebrate)=>{
  if(!canvas||!Array.isArray(birds)||!birds.length||!canvas.getContext('2d'))return;
  const p=clampPlace(finish),pair=birds.length>1,w=canvas.width,h=canvas.height,r=reach[p],x=w/2,y=h*.56,M=C.mown;
  // Seen from the air, a circle is a little flatter than it is wide.
  const scene=M.kept('keepsake'+[p,w,h],()=>({seed:20+p,cut:[['spot',x,y,r]],pools:[],chalk:[['ring',metals[p],p<4?4:2.6,x,y,r-9]],
    props:[['bales',44,h*.5,1.9,0,2],['bales',w-46,h*.5,1.9,0,2]],
    crowd:[...M.flock(h-14,18,x-r-18,3,{size:62}),...M.flock(h-14,x+r+18,w-18,3,{size:62})]}));
  let start=0,now=1;
  function draw(){
    if(!canvas.isConnected||canvas.closest('dialog')?.open===false)return;
    const f=M.begin(canvas,scene,p<4?now*1.1+.3:0),still=isCalm();
    birds.slice(0,2).forEach((bird,i)=>{
      const u=min(1,max(0,(now-i*.13)*2.6)),up=30*4*u*(1-u)*.5;
      f.bird(bird,x+(pair?(i?1:-1)*r*.42:0),y+r*.24,{size:r*(pair?1.58:1.96),up,away:up*.8,long:.62,
        pose:{action:p===4?'idle':'emote',frame:1,yaw:pair?(i?-.6:.6):.35,...(p<4?{expression:'happy'}:{})}});
    });
    f.put(1e4,()=>{for(let i=0;i<15;i++)if(marks[p][i]==='1')f.box('#'+metals[p],x-7.5+i%3*5,y+r*.42+5*Math.floor(i/3),5,5)});
    if(p<4)f.over(()=>{for(let i=0;i<34;i++){
      const at=(i*89+5)%w;
      if(abs(at-x)>r*.8)f.box(paper[i%4],at+5*sin(now*9+i),(i*47+160*now)%(h+20)-12,4,5);
    }});
    f.show({calm:still,cheer:p<4});
    if(now<1&&!still)requestAnimationFrame(t=>{start||=t;now=document.hidden?1:max(0,min(1,(t-start)/920));draw()});
  }
  M.card(canvas,()=>{if(now===1)draw()});
  if(celebrate&&!isCalm())now=0;
  draw();
};
})();
