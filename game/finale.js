// The season finale. A farmer holds an egg to a lamp to see who is inside. The
// barn is dark until it hatches, and then the chick's own shadow fills the wall.
// By the light left in the shell, your best bird throws the last one.
// Pictures only: ceremony.js keeps the words, the sound and the clock.
(() => {
'use strict';
const C=CTL,A=C.finaleArt,{clamp,mix,smooth,hash}=C.barnArt,L=C.openingLight;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt}=Math;
const even=v=>max(2,round(v/2)*2);
const BIRTH=.8;

// ---- Pictures come from the art workers a few at a time, in the order asked.
// A page without workers draws one between frames instead.
const store=new Map(),flying=new Set(),here=[];
let todo=[],closing=0,gen=0;
function keep(key,image){
  const old=store.get(key);
  if(old&&old!==image)old.close?.();
  store.set(key,image);
}
function reap(){
  for(const s of [...scenes])if(!s.present())s.stop();
}
function needed(){
  reap();
  const keys=new Set();
  for(const s of scenes)for(const e of s.keys())keys.add(e[0]);
  return keys;
}
function prune(){
  reap();
  if(!scenes.size)return;
  const keepKeys=needed();
  for(const [k,im] of [...store])if(!keepKeys.has(k)){im.close?.();store.delete(k)}
  todo=todo.filter(j=>keepKeys.has(j.key));
  for(let i=here.length-1;i>=0;i--)if(!keepKeys.has(here[i].key))here.splice(i,1);
}
function pump(){
  while(todo.length&&flying.size<6){
    const job=todo.shift(),g=gen;
    flying.add(job.key);
    const sent=C.studio?.order('finale:'+g+':'+job.key,'finale',()=>job.args,image=>{
      if(g!==gen){image?.close?.();return}
      flying.delete(job.key);
      if(scenes.size&&!needed().has(job.key)){image?.close?.();pump();return}
      if(image)keep(job.key,image);
      else if(image===null)here.push(job);
      else{job.tries=(job.tries||0)+1;if(job.tries<=3)todo.push(job);else here.push(job)}
      pump();
    },'urgent');
    if(!sent){flying.delete(job.key);here.push(job)}
  }
}
function want(list){
  const known=new Set([...todo,...here].map(j=>j.key));
  for(const [key,args] of list)if(!store.has(key)&&!flying.has(key)&&!known.has(key)){known.add(key);todo.push({key,args})}
  pump();
}
function drawHere(){
  const job=here.shift();
  if(job&&!store.has(job.key))try{keep(job.key,A.draw(job.args))}catch{/* the scene goes on without it */}
}
function forget(){
  reap();
  if(scenes.size)return;
  gen++;todo=[];here.length=0;flying.clear();
  for(const image of store.values())image.close?.();
  store.clear();
}
// A model made of loose parts goes by its name.
const pic=(kind,...args)=>[kind+JSON.stringify(args,(k,v)=>k==='items'?undefined:v),[kind,...args]];

// ---- How a bird looks, and which light suits it.
const likeness=b=>C.studio?C.studio.likeness(b):b;
const coats=new Map();
function coat(b){
  const key=[b.breed,b.plume,b.color,b.mist].join();
  if(!coats.has(key))coats.set(key,C.sculpt(b,{scarf:false}).reduce((a,o)=>o.radii[0]*o.radii[1]*o.radii[2]>a.radii[0]*a.radii[1]*a.radii[2]?o:a).color);
  return coats.get(key);
}
function pale(b){const v=coat(b)[5];return (v&255)*.32+(v>>>8&255)*.56+(v>>>16&255)*.12>178}
// Warm on the side that faces the egg, and nearly lost in the dark on the other.
const facing=(b,side,u,k,deep)=>{
  const light=pale(b);
  return {shade:(light?[.44,.27,.17]:[.2,.09,.2]).map(v=>v*k),light:(light?[1.2,.95,.6]:[1.22,.72,.44]).map(v=>v*k),
    rim:[{from:[side*.97,.24],color:0xffc862,width:max(2,round(4*u)),power:.9*k,inner:.42},{from:[side*.6,-.8],color:0xff8a32,width:max(1,round(3*u)),power:.55*k,inner:.3}],
    fall:[side,deep]};
};
const beside=(side,u)=>({shade:[.52,.34,.26],light:[1.16,.92,.62],rim:[{from:[side,.1],color:0xffd070,width:max(2,round(4*u)),power:.85,inner:.5}]});
const under=u=>({shade:[.86,.6,.5],light:[1.14,1.02,.9],rim:[{from:[0,1],color:0xfff6c4,width:max(2,round(5*u)),power:.9,inner:.5}]});

// ---- The chick. A Classic hatches in down of its own colour. Every other type
// is unmistakable from its first minute.
function dyer(b){
  const bare=new Set(C.sculpt(b,{scarf:false}).map(o=>o.color)),worn=C.sculpt(b).find(o=>!bare.has(o.color))?.color;
  return pose=>{
    const items=C.openingStory.chick(pose),down=items[8].color,scrap=items.find(o=>o.radii[1]===2.7)?.color,own=b.color||b.mist?coat(b):down;
    return items.map(o=>({...o,color:o.color===down?own:o.color===scrap&&worn?worn:o.color}));
  };
}
const kid=(rise,flap,gape,dip,more={})=>({rise,flap,gape,dip,look:0,tilt:0,step:0,...more});
const pops=Array.from({length:6},(_,i)=>{const a=i/6*2*PI;return kid(9+5*sin(a),1.36+.4*sin(a),4.5,-.24)});
const rests={fwd:kid(1,.32,0,-.06),blink:kid(1,.3,0,-.02,{blink:true}),left:kid(1,.4,0,-.12,{look:-.62,tilt:.08}),
  right:kid(1,.4,0,-.12,{look:.62,tilt:-.08}),peep:kid(4,1.05,4.6,-.42)};
const day=[[.9,'fwd'],[1.02,'blink'],[1.9,'left'],[2.02,'blink'],[2.9,'right'],[3.2,'fwd'],[3.62,'peep'],[4.1,'fwd']];
const TICK=1/15,LAST=24,IDLE=6;
function young(b){
  const k=b.breed|0,who=likeness(b),name=[b.id,k,b.plume,b.color,b.mist,b.sex].join('/');
  if(!k){
    const base={span:72,pivot:.86,elevation:.08,yaw:0},dye=dyer(b),src=(id,pose)=>({name:name+id,items:dye(pose)});
    const poses={...Object.fromEntries(pops.map((p,i)=>['pop'+i,p])),...rests};
    return {size:182,keys:Object.keys(poses),make:id=>[src(id,poses[id]),base],
      curl:[[1.5,.02,.16],[1.38,.3,.02],[1.62,.1,.3]].map(([yaw,flap,dip],i)=>[src('egg'+i,{flap,dip,squash:1}),{...base,yaw}]),curled:182,
      at(t){
        if(t<1.15)return {id:'pop'+floor(t*3.1*6)%6,lift:0,x:0};
        const v=(t-1.15)%4.1;
        return {id:day.find(([end])=>v<end)[1],lift:0,x:0};
      }};
  }
  const {poseAt}=C.hatchArt,when=i=>i<=LAST?BIRTH+i*TICK:BIRTH+1.6+(i-LAST)*.116;
  const make=i=>{
    const p=poseAt(k,when(+i));
    return [who,{action:'hatch',frame:0,frames:29,span:121+44*(1-p.rise),pivot:.835,yaw:p.yaw,elevation:.12,scarf:false,expression:p.eyeShut?'happy':'',motion:p.motion}];
  };
  const tucked=(yaw,dip)=>[who,{action:'hatch',frame:0,frames:29,span:150,pivot:.835,yaw,elevation:.06,scarf:false,
    motion:{rise:-1,feet:0,spread:.3+dip*.5,bank:0,pitch:.02,dip,look:0,tilt:0,tuck:1,gape:0}}];
  return {size:184,special:true,keys:Array.from({length:LAST+IDLE},(_,i)=>String(i)),make,curl:[tucked(1.05,.06),tucked(.9,-.1),tucked(1.2,.26)],curled:200,
    at(t){
      let i=round(t/TICK);
      if(i>=LAST){const n=floor((t-LAST*TICK)/.116)%(2*IDLE-2);i=LAST+(n<IDLE?n:2*IDLE-2-n);i=min(LAST+IDLE-1,i)}
      const p=poseAt(k,when(i));
      return {id:String(i),lift:(81-p.y)*2,x:(p.x-98)*2};
    }};
}

// ---- What a window of this size needs. Whole screen pixels to each drawn one.
function measure(el){
  const width=el?.clientWidth||innerWidth,height=el?.clientHeight||innerHeight,ratio=window.devicePixelRatio||1;
  const pw=max(1,round(width*ratio)),ph=max(1,round(height*ratio)),k=max(1,round(sqrt(pw*ph/4e5)));
  const w=ceil(pw/k),h=ceil(ph/k),tall=h>=w,u=tall?min(w/400,h/820):min(w/640,h/450);
  return {w,h,u,tall,css:[w*k/ratio,h*k/ratio],key:[width,height,ratio].join()};
}
const idle=[0,2,4,6],cheer=[1,2,4];
// The egg hangs above the floor line. Whoever hatches stands this far below its middle.
const EGG={y:-150,rx:88,ry:116},NEST=38;
// Everyone who has crept in to look: the parents up close, two more behind.
function watchers(s,chick,pair){
  const [hen,roo]=(chick?.parents||pair||[]).map(id=>s.birds[id]);
  const rest=(s.owners[0]?.roster||[]).map(id=>s.birds[id]).filter(b=>b&&b!==chick&&b!==hen&&b!==roo);
  const near=[hen||rest.shift(),roo||rest.shift()];
  return [near[0]&&{b:near[0],side:1,near:true},near[1]&&{b:near[1],side:-1,near:true},rest[0]&&{b:rest[0],side:1},rest[1]&&{b:rest[1],side:-1}].filter(Boolean);
}
function hatchPlan(v,flock,chick){
  const {w,h,u,tall}=v,F=tall?round(h*.6):h-round(78*u),cx=round(w/2),cy=F+EGG.y*u,rx=EGG.rx*u,ry=EGG.ry*u,half=w/2/u;
  const plan={F,cx,cy,rx,ry,flock:[]};
  plan.dark=pic('wall',w,h,u,cx,round(cy+20*u),round(250*u),.44,F);
  plan.lit=pic('wall',w,h,u,cx,round(cy-20*u),round(390*u),1.06,F);
  plan.lamp=pic('lamp',even(126*u),round(100*u),.82);plan.lampLit=pic('lamp',even(126*u),round(100*u),1.2);
  const deep=tall?150*u:58*u;
  plan.straw=pic('straw',w,round(150*u+deep),cx,round(60*u+deep/2),round(max(430*u,w*.6)),round(deep),tall?1500:900,round(26*u),[cx,-round(14*u),round(200*u)]);
  plan.strawY=F-round(2*u);
  plan.egg=pic('egg',rx,ry,A.yolk,.6,0,null);
  plan.flock=flock.map(({b,side,near})=>{
    const n=even((near?tall?430:side>0?520:540:tall?200:side>0?236:214)*u),src=likeness(b);
    const x=cx-side*(near?tall?half-26:min(half-104,side>0?248:252):tall?half-62:140)*u,y=F+(near?tall?196:100:tall?14:2)*u;
    const turn=side*(near?1.02:.8);
    return {side,near,n,x:round(x),y:round(y),
      calm:idle.map(frame=>pic('bird',src,{action:'idle',frame,yaw:turn},n,facing(b,side,u,near?1:.5,near?.2:.3))),
      glad:cheer.map(frame=>pic('bird',src,{action:'emote',frame,yaw:turn*.92,expression:'happy'},n,facing(b,side,u,near?1.06:.94,near?.34:.62)))};
  });
  plan.first=[plan.dark,plan.egg,plan.lamp,plan.straw,...plan.flock.map(f=>f.calm[0])];
  if(!chick)return plan;
  const kid=young(chick),n=even(kid.size*u),m=even(kid.curled*u);
  plan.kid=kid;plan.n=n;
  plan.inside=kid.curl.map(([src,pose])=>pic('egg',rx,ry,A.yolk,1,.82,{src,pose,n:m}));
  plan.back=pic('shell',rx,ry,A.yolk,true);plan.front=pic('shell',rx,ry,A.yolk,false);
  plan.big=tall?2.25:1.7;
  plan.chick={};plan.shade={};
  for(const id of kid.keys){
    const [src,pose]=kid.make(id);
    plan.chick[id]=pic('bird',src,pose,n,under(u));
    plan.shade[id]=pic('shade',src,pose,n,plan.big,3*u);
  }
  return plan;
}
// The first picture of the scene, then everything the hatch needs, then breath.
function hatchList(p){
  const near=p.flock.filter(f=>f.near),rest=p.flock.filter(f=>!f.near),kids=p.kid?p.kid.keys:[];
  return [p.dark,p.egg,p.lamp,...near.map(f=>f.calm[0]),p.straw,...rest.map(f=>f.calm[0]),
    ...(p.kid?[p.inside[0],p.lit,p.lampLit,p.back,p.front,...kids.slice(0,6).flatMap(id=>[p.chick[id],p.shade[id]]),p.inside[1]]:[]),
    ...p.flock.map(f=>f.glad[2]),...kids.slice(6).flatMap(id=>[p.chick[id],p.shade[id]]),...(p.kid?[p.inside[2]]:[]),
    ...near.flatMap(f=>[f.calm[1],f.glad[1],f.calm[2],f.glad[0],f.calm[3]]),...rest.flatMap(f=>[...f.calm.slice(1),f.glad[0],f.glad[1]])];
}
function hatchStillList(p){
  const id=p.kid?.at(1.6).id;
  return [p.lit,p.lampLit,p.back,p.front,p.straw,id!=null&&p.chick[id],id!=null&&p.shade[id],...p.flock.map(f=>f.glad[2])].filter(Boolean);
}

// ---- Drawing.
const at=(entry)=>entry&&store.get(entry[0]);
function put(g,entry,x,y,alpha=1){
  const im=at(entry);
  if(!im||alpha<=0)return false;
  g.globalAlpha=min(1,alpha);g.drawImage(im,round(x),round(y));g.globalAlpha=1;
  return true;
}
const stand=(g,entry,n,x,y,pivot=.84,alpha=1)=>put(g,entry,x-n/2,y-n*pivot,alpha);
const flicker=t=>.5*sin(t*7.3)+.3*sin(t*12.7+1)+.2*sin(t*23+2);
function motes(g,cx,cy,sx,sy,n,t,glow,seed=0){
  for(let i=0;i<n;i++){
    const life=(t*(.05+.07*hash(i,1,seed))+hash(i,2,seed))%1,x=cx+(hash(i,3,seed)*2-1)*sx+sin(t*.7+i)*6,y=cy+sy-life*2*sy;
    const a=sin(PI*life)*glow*(.5+.5*sin(t*(1.5+hash(i,4,seed)*3)+i*2));
    if(a<=.06)continue;
    g.globalAlpha=min(1,a);g.fillStyle=['#fff3b0','#ffc84a','#ff8f2e'][i%3];
    const r=hash(i,5,seed)<.16?2:1;g.fillRect(round(x),round(y),r,r);
  }
  g.globalAlpha=1;
}
// Lean something a row at a time, so its pixels stay square.
function lean(g,im,x,y,a){
  if(abs(a)<.004){g.drawImage(im,round(x),round(y));return}
  const {width:w,height:h}=im;
  let from=0,shift=round(h*a);
  for(let j=1;j<=h;j++){
    const now=j<h?round((h-j)*a):null;
    if(now!==shift){g.drawImage(im,0,from,w,j-from,round(x)+shift,round(y)+from,w,j-from);from=j;shift=now}
  }
}
// A crack runs out both ways from the first knock, and forks as it goes.
const seam=(()=>{
  const pts=[];
  for(let x=-.85,i=0,y=0;x<.86;i++){pts.push([x,-.27-.1*cos(x*1.7)+y]);x+=.05+hash(i,1,21)*.13;y=(i%2?1:-1)*(.015+hash(i,2,21)*.085)*(hash(i,3,21)<.2?-.4:1)}
  return pts;
})();
const forks=[[4,-.05,.17],[7,.07,.2],[9,-.03,-.15],[11,.09,.13]].filter(([i])=>i<seam.length-1);
function crack(g,p,u,part){
  if(part<=0)return;
  const mid=seam.length>>1,reach=part*(mid+1),X=v=>p.rx*(1.2+v),Y=v=>p.ry*(1.2+v);
  const stroke=(a,b,k,c,r,dy)=>{
    const n=ceil(p.rx*.14)+3;g.fillStyle=c;
    for(let j=0;j<=n*k;j++)g.fillRect(round(X(mix(a[0],b[0],j/n))-r/2),round(Y(mix(a[1],b[1],j/n))+dy-r/2),r,r);
  };
  for(const [c,wide,dy] of [['#7d2412',4,1],['#ffe9a4',2.6,0],['#ffffff',1.2,0]]){
    for(const way of [-1,1])for(let i=0;i<reach;i++){
      const a=seam[mid+i*way],b=seam[mid+(i+1)*way];
      if(!b)break;
      stroke(a,b,min(1,reach-i),c,max(1,round(wide*u*(1-.55*i/mid))),dy);
    }
    for(const [i,dx,dv] of forks){
      const grown=clamp((reach-abs(i-mid)-1.4)/1.6);
      if(grown>0&&wide<4)stroke(seam[i],[seam[i][0]+dx,seam[i][1]+dv],grown,c,max(1,round(wide*u*.45)),0);
    }
  }
}
const pieces=Array.from({length:13},(_,i)=>({k:7+hash(i,1,9)*12,vx:(i%2?1:-1)*(38+190*(i/12)*(.7+hash(i,2,9)*.6)),vy:-(250+hash(i,3,9)*230),spin:(hash(i,4,9)-.5)*9,
  rest:22+hash(i,6,9)*64,pts:Array.from({length:7},(_,j)=>{const a=j/7*2*PI;return [cos(a)*(.7+hash(i,j,11)*.5),sin(a)*(.45+hash(i,j,12)*.4)]})}));
function shards(g,p,u,t){
  const G=620;
  for(const s of pieces){
    const floorY=p.F+s.rest*u,y0=p.cy-p.ry*.45,fall=(-s.vy+sqrt(s.vy*s.vy+2*G*max(1,(floorY-y0)/u)))/G,v=min(t,fall);
    const x=p.cx+s.vx*v*u,y=y0+(s.vy*v+G*v*v/2)*u,a=s.spin*v,flat=t>=fall?.55:1;
    const fill=(c,dy,k)=>{g.fillStyle=c;g.beginPath();for(const [X,Y] of s.pts)g.lineTo(round(x+(X*cos(a)-Y*sin(a))*s.k*u*k),round(y+dy*u+(X*sin(a)+Y*cos(a))*s.k*u*k*flat));g.fill()};
    fill('#4a180f',2,1.12);fill('#d3772a',0,1);fill('#ffe39a',-1,.86);if(t<fall)fill('#fffbe0',-2,.5);
  }
}
const tone=(list,t,wait)=>list[floor(t/wait)%list.length];
function drawFlock(g,p,time,bright,born,u,near){
  p.flock.forEach((f,i)=>{
    if(!!f.near!==near)return;
    const swell=tone([0,1,2,3],time+i*.37,.46+i*.05),calm=at(f.calm[swell])?f.calm[swell]:f.calm[0];
    if(bright<=0){stand(g,calm,f.n,f.x,f.y);return}
    // They jump when it hatches, then settle to a happy bob.
    const beat=(born*(born<1.6?3.1:1.15)+i*.29)%1,up=abs(sin(PI*beat))*(born<1.6?1:.32);
    const glad=[f.glad[up>.72?2:up>.3?1:0],f.glad[2],f.glad[1],f.glad[0]].find(at)||calm;
    stand(g,glad,f.n,f.x,f.y-up*(f.near?15:11)*u);
  });
}
function drawHatch(g,v,p,st,time){
  const {w,h,u}=v,{F,cx,cy,rx,ry}=p,s=st.s,t=s-BIRTH,born=t>=0,q=st.look,start=smooth(0,.7,st.age);
  const wave=st.still?0:flicker(time),bright=born?1:0;
  g.globalCompositeOperation='source-over';g.fillStyle='#07040c';g.fillRect(0,0,w,h);
  put(g,p.dark,0,0,start*(.72+.28*q));
  if(born){
    put(g,p.lit,0,0,1);
    L.rays(g,cx,cy,round(430*u),time*.6+2,0xffc65a,.2+.7*(1-smooth(0,.9,t)),16,.05,3);
    const now=st.pose,gap=n=>n/2+A.pad(n);
    if(now){
      const k=p.big,feet=cy+60*u-now.lift*u*k,pivot=p.kid.special?.835:.86;
      put(g,p.shade[now.id],cx+now.x*u*k-gap(p.n)*k,feet-(A.pad(p.n)+p.n*pivot)*k,smooth(0,.16,t));
    }
  }
  drawFlock(g,p,time,bright,t,u,false);
  L.glow(g,cx,cy+30*u,(born?250:250)*u,born?0xffb040:0xff8a2c,start*(born?.5:.3+.22*q)+.02*wave);
  const lx=cx-round(63*u),ly=round(cy+ry-16*u);
  put(g,p.lamp,lx,ly,start);
  if(born||q>0)put(g,p.lampLit,lx,ly,born?1:q*.8);
  if(!born){
    drawEgg(g,v,p,st,time,start);
    L.glow(g,cx,ly+4*u,120*u,0xffc060,start*(.4+.34*q)+.03*wave);
    L.glow(g,cx,cy+26*u,210*u,0xffa040,start*(.12+.3*q)+.03*wave);
    if(p.kid?.special&&s>0)stir(g,v,p,st,s,false,true);
  }else{
    const now=st.pose,special=p.kid.special,feet=cy+NEST*u;
    put(g,p.back,cx-rx*1.15,cy-ry*1.15);
    stir(g,v,p,st,s,false);
    if(now)stand(g,p.chick[now.id],p.n,cx+now.x*u,feet-now.lift*u+(special?0:44*u*(1-smooth(0,.16,t))),special?.835:.86);
    put(g,p.front,cx-rx*1.15,cy-ry*1.15);
    stir(g,v,p,st,s,true);
    L.glow(g,cx,cy+14*u,125*u,0xfff0a8,.42+.03*wave);
  }
  drawFlock(g,p,time,bright,t,u,true);
  if(born)shards(g,p,u,st.still?9:t);
  put(g,p.straw,0,p.strawY,start*(born?1:.6+.4*q));
  if(!st.still)motes(g,cx,cy,270*u,190*u,born?70:34,time,start);
  L.vignette(g,w,h,born?.42:.62);
  if(born&&!st.still){
    // For a moment the whole barn is light.
    const flash=1-smooth(0,.42,t);
    if(flash>0){L.glow(g,cx,cy,w*1.1,0xfff0b8,flash);g.globalAlpha=flash*flash*.85;g.fillStyle='#fff6d0';g.fillRect(0,0,w,h);g.globalAlpha=1}
  }
  if(start<1){g.globalAlpha=1-start;g.fillStyle='#07040c';g.fillRect(0,0,w,h);g.globalAlpha=1}
}
let bench;
function drawEgg(g,v,p,st,time,start){
  const {u}=v,{cx,cy,rx,ry}=p,s=st.s,plain=at(p.egg),q=st.look;
  if(!plain)return;
  const inside=at(p.inside?.[tone([0,1,0,2],st.stirred,.62)])||at(p.inside?.[0]);
  bench??=document.createElement('canvas');
  if(bench.width!==plain.width||bench.height!==plain.height){bench.width=plain.width;bench.height=plain.height}
  const b=bench.getContext('2d');
  b.globalAlpha=1;b.clearRect(0,0,bench.width,bench.height);b.drawImage(plain,0,0);
  if(inside&&q>0){b.globalAlpha=q;b.drawImage(inside,0,0);b.globalAlpha=1}
  // Three knocks from inside, each harder than the last.
  const pulse=(c,r)=>{const d=1-abs(s-c)/r;return d>0?d*d*(3-2*d):0};
  const knock=s>0?.45*pulse(.108,.075)-.76*pulse(.375,.075)+pulse(.624,.085)-.3*pulse(.74,.05):0;
  const wriggle=s>0?0:.022*q*sin(st.stirred*9)*max(0,sin(st.stirred*2.1));
  if(s>0)crack(b,p,u,smooth(.33,.5,s)*.46+smooth(.57,.69,s)*.54);
  g.globalAlpha=start;
  lean(g,bench,cx-plain.width/2,cy-plain.height/2-abs(knock)*7*u,.085*knock+wriggle);
  g.globalAlpha=1;
  if(s>0)L.glow(g,cx-4*u,cy-ry*.3,(60+90*smooth(.5,.8,s))*u,0xfff0b0,.2*smooth(.3,.5,s)+.8*smooth(.55,.8,s));
}
// What a special type sets off. Before it hatches, the signs of it show on
// either side of the egg.
function stir(g,v,p,st,s,front,early){
  const {u}=v,b=st.bird,sprite=early?null:at(p.chick[st.pose?.id]);
  if(!early&&!sprite)return;
  const feet=early?p.F-10*u:p.cy+NEST*u,pass=dx=>{g.save();if(dx){const x=p.cx+dx;g.beginPath();g.rect(dx<0?0:x,0,dx<0?x:v.w-x,v.h);g.clip()}
    g.translate(round(p.cx+dx),round(feet));g.scale(2*u,2*u);g.translate(-98,-81);C.hatchArt.effects(g,b,s,front,sprite);g.restore()};
  // An eclipse has only the one sun, and the egg is already standing in front of it.
  if(!early)pass(0);else if(b.breed!==10&&b.breed!==15){pass(-62*u);pass(62*u)}
}

// ---- The last picture of the season.
function closePlan(v,{best,flock,chick,crown,golden,glad}){
  const {w,h,u,tall}=v,F=tall?round(h*.7):h-round(84*u),lx=tall?round(w/2):round(max(w-250*u,w*.68)),ly=F-36*u;
  const p={F,lx,ly,golden,flock:[]};
  p.wall=pic('wall',w,h,u,round(lx-10*u),round(ly-70*u),round(400*u),.92,F);
  if(best){
    const n=even(250*u),src=likeness(best),pose={action:'idle',frame:0,yaw:-1.5};
    p.n=n;p.big=tall?1.55:1.72;
    p.shade=pic('shade',src,pose,n,p.big,2*u);
    if(crown){p.crown=pic('shade',src,pose,n,p.big,2*u,'only');p.crowned=pic('shade',src,pose,n,p.big,2*u,'on')}
  }
  p.bale=pic('bale',even(150*u));
  if(golden)p.prize=pic('prize',even(104*u));
  p.straw=pic('straw',w,round(120*u),round(lx-6*u),round(60*u),round((tall?250:330)*u),round(40*u),560,round(24*u),[lx,-round(6*u),round(210*u)]);
  if(chick){
    const kid=young(chick),n=even((kid.special?104:96)*u);
    p.kid=kid;p.kidN=n;p.chick={};
    for(const id of kid.special?kid.keys.slice(LAST):Object.keys(rests)){const [src,pose]=kid.make(id);p.chick[id]=pic('bird',src,pose,n,under(u))}
    p.back=pic('shell',38*u,48*u,A.yolk,true);p.front=pic('shell',38*u,48*u,A.yolk,false);
  }else p.lamp=pic('lamp',even(50*u),round(56*u),1.25);
  const spots=[[-100,40,250,1,-.5],[90,58,236,-1,-.7],[tall?150:122,6,190,-1,-.75],[tall?-158:184,tall?6:32,200,tall?1:-1,tall?.75:-.8]];
  p.flock=[best,...flock.filter(b=>b!==best&&b!==chick)].filter(Boolean).slice(0,4).map((b,i)=>{
    const [dx,dy,size,side,yaw]=spots[i],n=even(size*u),src=likeness(b),look=beside(side,u);
    return {n,x:round(lx+dx*u),y:round(F+dy*u),back:dy<34,
      calm:idle.map(frame=>pic('bird',src,{action:'idle',frame,yaw:i?yaw:.62},n,look)),
      glad:glad?cheer.map(frame=>pic('bird',src,{action:'emote',frame,yaw,expression:'happy'},n,look)):[]};
  });
  p.first=[p.wall,p.bale,p.shade,p.back||p.lamp,p.front,p.kid&&Object.values(p.chick)[0],...p.flock.map(f=>f.glad[2]||f.calm[0])].filter(Boolean);
  return p;
}
function closeList(p){
  const kids=Object.values(p.chick||{});
  return [p.wall,p.bale,p.shade,p.crowned,p.back,p.front,p.lamp,kids[0],...p.flock.map(f=>f.glad[2]||f.calm[0]),p.straw,p.prize,p.crown,
    ...kids.slice(1),...p.flock.flatMap(f=>[...f.glad,...f.calm])].filter(Boolean);
}
function closeStillList(p){
  const firstChick=p.chick&&Object.values(p.chick)[0];
  return [p.wall,p.bale,p.crowned||p.shade,p.back,p.front,p.lamp,p.straw,p.prize,firstChick,...p.flock.map(f=>f.glad[2]||f.calm[0])].filter(Boolean);
}
function drawClose(g,v,p,st,time){
  const {w,h,u}=v,{F,lx,ly}=p,t=st.age,wave=st.still?0:flicker(time),start=smooth(0,.6,t);
  g.fillStyle='#07040c';g.fillRect(0,0,w,h);
  put(g,p.wall,0,0);
  if(p.shade){
    // Only the shadow wears the crown. It drops in once the light has settled.
    const k=p.big,off=(A.pad(p.n)+p.n/2)*k,x=lx-36*u-off+wave*.6,y=F+6*u-(A.pad(p.n)+p.n*.84)*k,fall=clamp((t-.85)/.34);
    if(p.crowned&&fall>=1){
      const land=clamp((t-1.19)/.3),dip=st.still?0:sin(PI*land)*3*u;
      put(g,at(p.crowned)?p.crowned:p.shade,x,y+dip);
    }else{
      put(g,p.shade,x,y);
      if(p.crown&&fall>0)put(g,p.crown,x,y-(1-fall*fall)*170*u,min(1,fall*3));
    }
  }
  L.glow(g,lx,ly-30*u,260*u,0xffa23c,.36+.025*wave);
  const bird=(f,i)=>{
    const beat=(time*1.1+i*.31)%1,up=f.glad.length&&!st.still?abs(sin(PI*beat))**2:0,swell=tone([0,1,2,3],time+i*.41,.5);
    const pose=f.glad.length?[f.glad[st.still?2:up>.6?2:up>.2?1:0],f.glad[2],f.glad[0]].find(at):at(f.calm[swell])?f.calm[swell]:f.calm[0];
    stand(g,pose,f.n,f.x,f.y-up*5*u);
  };
  p.flock.forEach((f,i)=>{if(f.back)bird(f,i)});
  put(g,p.bale,lx-75*u,F-66*u);
  if(p.kid){
    const now=p.kid.special?String(LAST+floor((sin(time*1.7)*.5+.5)*(IDLE-.01))):day.find(([end])=>time%4.1<end)[1];
    const id=at(p.chick[now])?now:Object.keys(p.chick)[0],cy=F-50*u;
    put(g,p.back,lx-38*1.15*u,cy-48*1.15*u);
    stand(g,p.chick[id],p.kidN,lx,F-26*u,p.kid.special?.835:.86);
    put(g,p.front,lx-38*1.15*u,cy-48*1.15*u);
  }else{
    const y=F-94*u;
    put(g,p.lamp,lx-25*u,y);
    for(let i=0;i<5;i++){const r=(5-i)*1.7*u,rise=i*4.6*u;g.fillStyle=['#ff8f2e','#ffb53c','#ffd85e','#fff0a6','#fffbdc'][i];g.fillRect(round(lx-r+wave*i*.8),round(y-rise-3*u),round(r*2),ceil(6*u))}
  }
  L.glow(g,lx,ly-10*u,130*u,0xffd070,.6+.03*wave);
  
  p.flock.forEach((f,i)=>{if(!f.back)bird(f,i)});
  if(p.prize)put(g,p.prize,lx-72*u,F-32*u);
  put(g,p.straw,0,F+10*u);
  if(!st.still)motes(g,lx,F-130*u,260*u,150*u,46,time,1,14);
  L.vignette(g,w,h,.5);
  if(start<1){g.globalAlpha=1-start;g.fillStyle='#07040c';g.fillRect(0,0,w,h);g.globalAlpha=1}
}

// ---- One scene on one canvas, for as long as its dialog is open.
const scenes=new Set();
function stage(canvas,still,planOf,listOf,draw,st){
  let v,p,raf=0,last=0,time=0,shown=false,ro=null,dead=false;
  const present=()=>!dead&&canvas.isConnected&&!!canvas.closest('dialog[open]');
  const dlg=canvas.closest?.('dialog');
  const stop=()=>{
    if(dead)return;
    dead=true;
    if(raf){cancelAnimationFrame(raf);raf=0}
    if(ro){ro.disconnect();ro=null}
    dlg?.removeEventListener?.('close',onClose);
    document.removeEventListener?.('visibilitychange',onVis);
    scenes.delete(scene);
    clearTimeout(closing);closing=setTimeout(forget,1500);
  };
  const onClose=()=>{if(!canvas.isConnected||!canvas.closest('dialog[open]'))stop()};
  const wake=()=>{if(!dead&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)};
  const onVis=()=>{
    if(dead)return;
    if(document.hidden){
      if(raf){cancelAnimationFrame(raf);raf=0}
      last=0;
    }else if(!still||!shown){
      wake();
    }
  };
  const lay=()=>{
    const next=measure(canvas.parentElement);
    if(v?.key===next.key)return false;
    v=next;canvas.width=v.w;canvas.height=v.h;
    canvas.style.width=v.css[0]+'px';canvas.style.height=v.css[1]+'px';
    p=planOf(v);prune();want(listOf(p));shown=false;
    return true;
  };
  const ready=()=>!!p&&listOf(p).every(at);
  function tick(now){
    raf=0;
    if(!present()){stop();return}
    if(document.hidden){last=0;return}
    const dt=last?min(.1,(now-last)/1000):0;
    last=now;time+=dt;
    lay();drawHere();
    const g=canvas.getContext('2d');
    if(g&&(!still||!shown)){
      // Stay in the dark until there is a whole picture to light.
      st.open||=still||time>3||p.first.every(at);
      if(!still)st.step(dt,p);
      if(!still||ready()){
        g.imageSmoothingEnabled=false;
        if(still)st.settle?.(p);
        draw(g,v,p,st,still?1:time);
        shown=true;
        if(still||st.open)canvas.dataset.drawn='1';
      }
    }
    if(document.hidden){last=0;return}
    if(!still||(g&&!shown))raf=requestAnimationFrame(tick);
  }
  const scene={present,stop,keys:()=>p?listOf(p):[],ready,describe:()=>({age:st.age,look:st.look,s:st.s,waiting:p?listOf(p).filter(e=>!at(e)).length:0})};
  scenes.add(scene);
  dlg?.addEventListener?.('close',onClose);
  document.addEventListener?.('visibilitychange',onVis);
  if(still&&typeof ResizeObserver==='function'&&canvas.parentElement){
    ro=new ResizeObserver(()=>{
      if(!present()){stop();return}
      if(lay())wake();
    });
    ro.observe(canvas.parentElement);
  }
  lay();wake();
  return scene;
}
// Hold the egg to the light, then hatch it. `full` is called once the chick has
// been seen. `at(seconds)` moves the hatch, which starts at 0 and breaks at .8.
function hatch(canvas,{state,bird,still=false,spied,full}){
  const flock=watchers(state,bird),st={bird,still,s:still?BIRTH+1.6:0,look:still?1:0,age:still?9:0,stirred:0,held:false,seen:0,pose:null};
  // If a pose is late, the one before it covers.
  const drawn=(p,id)=>at(p.chick[id])&&at(p.shade[id]);
  const posed=p=>{
    const next=p.kid.at(max(0,st.s-BIRTH));
    if(drawn(p,next.id))st.pose=next;
    else if(!st.pose||!drawn(p,st.pose.id))st.pose={...next,id:p.kid.keys.find(id=>drawn(p,id))||p.kid.keys.find(id=>at(p.chick[id]))||next.id};
  };
  st.step=(dt,p)=>{
    if(st.open)st.age+=dt;
    st.stirred+=dt;
    if(st.s<=0){
      // Wait for the pictures, but never leave someone holding for one that is lost.
      const shown=!!at(p.inside[0]);
      st.wait=st.held&&!shown?(st.wait||0)+dt:0;
      if(st.open)st.look=clamp(st.look+(st.held?shown||st.wait>3?dt/.95:0:-dt/.6));
      if(st.look>=1&&spied){spied();spied=null}
      if(st.look>=1&&(st.seen+=dt)>=.75&&full&&p.kid&&(st.seen>4||[p.lit,p.back,p.front,...p.kid.keys.slice(0,8).flatMap(id=>[p.chick[id],p.shade[id]])].every(at))){const go=full;full=null;go()}
    }else{
      st.look=1;
      if(st.s>BIRTH+1.6||st.done)st.s+=st.done?dt:0;
      if(st.s>=BIRTH)posed(p);
    }
  };
  st.settle=posed;
  const scene=stage(canvas,still,v=>hatchPlan(v,flock,bird),still?hatchStillList:hatchList,drawHatch,st);
  return Object.assign(scene,{
    hold(on){st.held=!!on},look:()=>st.look,
    at(s){st.done=false;st.s=max(.001,s);st.pose=null},
    done(){st.done=true;st.s=max(st.s,BIRTH+1.6)}
  });
}
// By the light of the shell, or a lamp if there was no egg.
function close(canvas,{still=false,...who}){
  const st={still,age:still?9:0};
  st.step=dt=>{if(st.open)st.age+=dt};
  return stage(canvas,still,v=>closePlan(v,who),still?closeStillList:closeList,drawClose,st);
}
// Draw ahead while the player is still deciding, so the lamp lights at once.
function prepare(state,pair){
  try{want(hatchList(hatchPlan(measure(),watchers(state,null,pair),null)))}catch{/* The scene asks again when it opens. */}
  clearTimeout(closing);closing=setTimeout(forget,60000);
}
// The auction tent is drawn by the same hands.
C.finale={hatch,close,prepare,kit:{stage,pic,at,put,stand,even,motes,flicker,likeness,tone}};
})();
