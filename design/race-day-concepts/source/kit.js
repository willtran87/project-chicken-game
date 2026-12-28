// Shared by the three Race day concepts. Everything is drawn on a 720x450 grid
// and shown at twice that, so a picture has the same pixels as the title.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,hash,noise,makeRng}=A,L=C.openingLight,O=C.openingArt,{surface,box,oval,stroke}=O;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,hypot,atan2}=Math;
const W=720,H=450,clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,n)=>a+(b-a)*n;
const smooth=(a,b,v)=>{const n=clamp((v-a)/(b-a));return n*n*(3-2*n)};
const finishAll=it=>{let r;while(!(r=it.next()).done);return r.value};
const rgb=h=>[h>>16&255,h>>8&255,h&255];
const abgr=h=>(0xff000000|(h&255)<<16|h&0xff00|h>>16)>>>0;
const grain=L.grain;
// The two farms in every picture. Mabel is the player's hen.
const cast={
  mabel:{color:0,owner:0,sex:'H',comb:1,tail:1},
  admiral:{color:3,owner:1,sex:'R',comb:2,tail:1},
  chick:{color:0,owner:0,sex:'H',comb:0,tail:0},
  dark:{color:2,owner:0,sex:'H',comb:1,tail:0},
  red:{color:1,owner:0,sex:'R',comb:2,tail:1},
  white:{color:3,owner:0,sex:'H',comb:0,tail:0}
};
const gaits={
  sprint:{bob:6,lean:.2,lift:12,air:6,reach:19,wing:.42,beat:.55,thrust:4,duck:2.4,soar:.3,open:.74},
  trot:{bob:5,lean:.12,lift:11,air:4.5,reach:17,wing:.24,beat:.3,thrust:3,duck:1}
};
const run=(frame,over={},n=8,gait='sprint')=>({action:'run',frames:n,frame,gait:{...gaits[gait],...over},wind:{phase:frame/n*4*PI,power:1.2}});
// One bird, sculpted at the size it is shown. `size` is pixels for `span` model units.
const flock=new Map();
function bird(who,pose,size,look={},key=''){
  const spec=typeof who==='string'?cast[who]:who,id=JSON.stringify([who,pose,size,look,key]);
  if(flock.has(id))return flock.get(id);
  const n=ceil(size/2)*2,opt={span:140,pivot:.84,elevation:.05,shadow:false,dither:.6,fluff:size>330?.55:0,...pose,resolution:n};
  if(opt.eyes)opt.anchors={};
  const film=finishAll(C.sdf.bake(C.sculpt(spec,opt),opt)),f=grade(film,look),out={...f,n,pivot:opt.pivot,unit:n/opt.span};
  flock.set(id,out);return out;
}
// Stand a sculpted bird with its feet at x, y.
function stand(g,b,x,y,flip=false){
  if(window.RD.tall)RD.tall.push(b.cv.height*2);
  const X=round(x-b.n/2)+b.x,Y=round(y-b.n*b.pivot)+b.y;
  if(!flip){g.drawImage(b.cv,X,Y);return}
  g.save();g.translate(round(x)*2,0);g.scale(-1,1);g.drawImage(b.cv,X,Y);g.restore();
}
// The film's own grading: tint shadows and lights apart, then light the edges.
function grade(film,look){
  const {raw,z,n,window:[u0,v0,u1,v1]}=film;
  let x0=u1,x1=u0,y0=v1,y1=v0;
  for(let y=v0;y<v1;y++)for(let x=u0,p=y*n+u0;x<u1;x++,p++)if(raw[p]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const w=x1-x0+1,h=y1-y0+1,g=surface(w,h),img=g.createImageData(w,h),out=new Uint32Array(img.data.buffer);
  const shade=look.shade||[1,1,1],light=look.light||shade,lamps=(look.rim||[]).map(({from:[dx,dy],color,width,power=1,inner=.55})=>({
    hops:Array.from({length:width},(_,i)=>[round(dx*(i+1)),round(dy*(i+1))]),color:rgb(color),power,inner,width}));
  for(let y=y0,o=0;y<=y1;y++)for(let x=x0,p=y*n+x0;x<=x1;x++,p++,o++){
    const c=raw[p];if(!c)continue;
    let r=c&255,q=c>>>8&255,b=c>>>16&255;
    const v=clamp((r*.32+q*.56+b*.12)/255*1.12-.04),k=v*v*(3-2*v);
    r*=mix(shade[0],light[0],k);q*=mix(shade[1],light[1],k);b*=mix(shade[2],light[2],k);
    if(look.fade){const f=look.fade((x-x0)/w,(y-y0)/h)+(grain(x,y)-.5)*.1;r*=f;q*=f;b*=f}
    for(const {hops,color,power,inner,width} of lamps){
      let hit=0;
      for(let i=0;i<hops.length;i++){
        const X=x+hops[i][0],Y=y+hops[i][1];
        if(X<0||X>=n||Y<0||Y>=n){hit=1-i/width;break}
        const e=Y*n+X;
        if(!raw[e]){hit=1-i/width;break}
        if(z[p]>-900&&z[e]>-900&&z[p]-z[e]>13){hit=(1-i/width)*inner;break}
      }
      if(!hit)continue;
      const a=power*(hit>.62?1:hit>.3?.72:.34+.2*(grain(x,y)>.5));
      r=mix(r,color[0],a);q=mix(q,color[1],a);b=mix(b,color[2],a);
    }
    out[o]=0xff000000|min(255,b)<<16|min(255,q)<<8|min(255,r);
  }
  g.putImageData(img,0,0);
  return {cv:g.canvas,x:x0,y:y0};
}
// Paint pixel by pixel. color(x,y) gives 0xrrggbb, or -1 for nothing.
function etch(w,h,color){
  const g=surface(w,h),img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer);
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){const c=color(x,y);if(c>=0)px[p]=abgr(c)}
  g.putImageData(img,0,0);return g.canvas;
}
// Pick a tone from a short list of inks, dithered so few inks go a long way.
const ink=(list,v,x,y,d=.9)=>list[clamp(floor(v*list.length+(grain(x,y)-.5)*d),0,list.length-1)];
const hex=s=>s.split(' ').map(v=>parseInt(v,16));
const frame=()=>{const g=surface(W,H);return g};
// Show the picture at twice its size, then set the words on the finished screen.
function show(g,words){
  const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;
  const q=cv.getContext('2d');q.imageSmoothingEnabled=false;q.drawImage(g.canvas,0,0,W*2,H*2);
  words?.(q);return cv;
}
function text(q,s,x,y,{size=32,color='#fff6da',align='left',font='Coop',weight='',edge='#24121f',thick=0,drop=3}={}){
  q.font=`${weight} ${size}px ${font}`;q.textAlign=align;q.textBaseline='alphabetic';
  if(drop){q.fillStyle=edge;q.fillText(s,x,y+drop)}
  if(thick){q.lineJoin='round';q.lineWidth=thick*2;q.strokeStyle=edge;q.strokeText(s,x,y);q.strokeText(s,x,y+drop)}
  q.fillStyle=color;q.fillText(s,x,y);
  return q.measureText(s).width;
}
const tin=(q,x,y,on)=>{const u=4,m=['..11111111.','.1222222221','1233322221.','12322222211','1222112221.','122111221..','.1222221...','..11111....'];q.save();q.globalAlpha=on?1:.32;m.forEach((l,j)=>[...l].forEach((c,i)=>{if(c!=='.'){q.fillStyle=['','#5a2a14','#ffc83c','#fff3b0'][c];q.fillRect(x+i*u,y+j*u,u,u)}}));q.restore()};
function hud(q,a=1,b=0,blown=0){
  const y=36,plate=(x,w)=>{q.fillStyle='#2a1230e0';q.fillRect(x,y-8,w,60);q.fillStyle='#ffdf9a';q.fillRect(x,y+50,w,3)};
  plate(470,500);
  text(q,'Mabel',492,y+34,{size:32,drop:0});text(q,'Admiral',948,y+34,{size:32,align:'right',drop:0});
  q.fillStyle='#13c5eb';q.fillRect(470,y-8,8,58);q.fillStyle='#ff584a';q.fillRect(962,y-8,8,58);
  text(q,a+' – '+b,720,y+36,{size:40,align:'center',color:'#ffd75e',drop:0});
  if(blown){q.fillStyle='#ffe08a';q.fillRect(394,y-14,70,66);q.fillStyle='#2a1230';q.fillRect(398,y-10,62,58);tin(q,407,y+3,1)}
  q.fillStyle='#2a1230e0';q.fillRect(1296,820,112,52);text(q,'Skip',1352,855,{size:28,align:'center',drop:0});
}

// What a win says first: the bird, the score, the coins, what is close, what to press.
function verdict(q,{fade='#1c0a22',wide=760,name='#ffe9a8',button='#ffc83c',lip='#7a3a10',shine='#ffe590',word='#3a1826',link='#ffdf9a',strong=.9}={}){
  const f=q.createLinearGradient(0,0,wide,0),h=v=>fade+Math.round(v*255).toString(16).padStart(2,'0');
  f.addColorStop(0,h(strong));f.addColorStop(.62,h(strong*.73));f.addColorStop(1,h(0));q.fillStyle=f;q.fillRect(0,0,wide,900);
  text(q,'Mabel',84,196,{size:112,color:name,drop:6});text(q,'wins 2 – 1',84,290,{size:80,drop:5});
  q.fillStyle='#8a4a12';q.beginPath();q.arc(108,379,25,0,7);q.fill();q.fillStyle='#ffc83c';q.beginPath();q.arc(108,376,24,0,7);q.fill();q.fillStyle='#fff0a8';q.beginPath();q.arc(101,369,8,0,7);q.fill();
  text(q,'+54',148,394,{size:52,color:'#ffd75e',drop:4});
  text(q,'One Forage win from',84,496,{size:32});text(q,'her All-Rounder rosette',84,536,{size:32});
  q.fillStyle=lip;q.fillRect(84,612,330,82);q.fillStyle=button;q.fillRect(84,604,330,82);q.fillStyle=shine;q.fillRect(84,604,330,5);text(q,'Next day',249,658,{size:40,color:word,align:'center',drop:0});
  text(q,'How it happened',84,762,{size:28,color:link});
}
window.RD={hud,verdict,tin,C,A,L,O,P,W,H,hash,noise,rng:makeRng,surface,box,oval,stroke,clamp,mix,smooth,rgb,abgr,grain,ink,hex,etch,
  cast,gaits,run,bird,stand,grade,frame,show,text,finishAll,shots:{}};
})();
