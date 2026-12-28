// The opening is drawn in a separate pixel buffer. Its seed, models and time
// never use a career, the county camera or any league random draws.
(() => {
'use strict';
const C=globalThis.CTL,A=C.countyArt,F=C.farmArt,{P,makeRng:rng}=A;
const {round,abs,sin,sqrt,min,max}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n));
function surface(w,h=w){
  const c=document.createElement('canvas');
  c.width=max(1,round(w));c.height=max(1,round(h));
  // These small buffers use many individual pixel writes and readbacks.
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return g;
}
function box(g,c,x,y,w=1,h=1){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function oval(g,c,x,y,w,h=w){
  const r=max(1,round(h));
  g.fillStyle=c;
  for(let i=-r;i<=r;i++){
    const d=round(w*sqrt(1-i*i/(r*r)));
    g.fillRect(round(x)-d,round(y)+i,2*d+1,1);
  }
}
function stroke(g,c,x,y,X,Y,k=1){
  const n=max(1,abs(round(X-x)),abs(round(Y-y)));
  g.fillStyle=c;
  if(k%1){for(let i=0;i<=n;i++)g.fillRect(round(x+(X-x)*i/n),round(y+(Y-y)*i/n),k,k);return}
  // Pixels in a row are filled together, so a long line costs a few calls.
  const wide=abs(X-x)>=abs(Y-y);
  let px=round(x),py=round(y),qx=px,qy=py;
  for(let i=1;i<=n+1;i++){
    const u=round(x+(X-x)*i/n),v=round(y+(Y-y)*i/n);
    if(i<=n&&(wide?v===qy:u===qx)){qx=u;qy=v;continue}
    g.fillRect(min(px,qx),min(py,qy),abs(qx-px)+k,abs(qy-py)+k);
    px=qx=u;py=qy=v;
  }
}
function gleam(g,x,y,r){
  if(r<1)return;
  const n=round(r);
  box(g,'#fffdd9',x-n*.7,y,n*1.4+1,1);box(g,'#fffdd9',x,y-n,1,n*2+1);
  if(n>3)box(g,'#fff',x-1,y-1,3,3);
}
function paste(g,cv,x,y,w=cv.width,h=cv.height){
  if(!(w>0&&h>0))return;
  g.drawImage(cv,round(x),round(y),round(w),round(h));
}
const ART_CACHE_LIMIT=120;
const art=new Map();
function cached(key,draw){
  if(art.has(key)){
    const v=art.get(key);
    art.delete(key);
    art.set(key,v);
    return v;
  }
  const v=draw();
  art.set(key,v);
  while(art.size>ART_CACHE_LIMIT)art.delete(art.keys().next().value);
  return v;
}
function model(name){
  return cached(name,()=>{
    const w=152,h=150,g=A.world(w,h,{elevation:.21});
    const s=g.at(w/2,125,name==='barn'?.47:name==='mill'?-.19:0);
    if(name==='barn')F.barn(s);
    else if(name==='mill')F.windmill(s);
    else if(name==='silo')F.silo(s);
    else if(name==='cup')C.trackArt.eggCup(g.at(76,129,-.12,2.24),P.wine);
    else if(name==='tent')C.trackArt.tent(s,P.tile);
    else if(name==='rotor')F.rotor(g.at(76,75,0),0);
    else A.tree(s,Number(name),false,true);
    return g.draw();
  });
}

const cast=[
  {color:3,owner:0,sex:'R',comb:2,tail:1},
  {color:0,owner:1,sex:'H',comb:1,tail:0},
  {color:2,owner:4,sex:'R',breed:1,plume:0,comb:0,tail:0}
];
function motes(g,w,h,t,n=42){
  if(!(w>0&&h>0))return;
  const r=rng(355);
  for(let i=0;i<n;i++){
    const x=(r()*w+t*(3+r()*12))%w,y=(r()*h-t*7+h*100)%h;
    const a=sin(3*t+i*6.57);
    if(a<0)continue;
    if(a>.94&&i%5===0)gleam(g,x,y,2);
    else box(g,i%2?'#fff7ac':'#ffd65f',x,y,1+(a>.8),1);
  }
}
C.openingArt={surface,box,oval,stroke,gleam,paste,clamp,cached,cast,model,motes};
})();
