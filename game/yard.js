// A local, cosmetic farm clock. Moving, pecking and throwing grain do not issue
// game commands. The roster and lineup remain authoritative in the career.
(() => {
'use strict';
const C=CTL,U=C.ui,{sails,detail,footX,footY,birdScale,density,W,H,border}=C.farmArt;
const {makeRng}=C.countyArt;
const sprites=C.studio.birds(480);
// At a 30° camera elevation, one unit of ground depth projects to half
// the screen distance. The same conversion drives movement and rotation.
const angleStep=Math.PI/24,snap=n=>Math.round(n*density)/density;
// Stride spans 16 model units per planted half-cycle.
const strideLength=32*birdScale;
const heading=(from,to)=>Math.atan2(to.x-from.x,2*(to.y-from.y));
let run=null, prior=null;
const poses={walk:10,idle:8,interact:6,emote:8};
const sq=(a,b)=>a*a+b*b;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
// Foot positions live inside the inset diamond between the two fence runs.
function inside(x,y){
  return y>=141 && y<=267 && x>=111 && x<=410 &&
    Math.abs(x-264)+Math.abs(y-194)*2<=183 && (x>=207||y>155);
}
function constrain(x,y){
  const t=Math.max(1,(Math.abs(x-264)+2*Math.abs(y-194))/177);
  x=clamp(264+(x-264)/t,117,404);
  y=clamp(194+(y-194)/t,x<210?158:143,262);
  return {x,y};
}
function model(key,ids){
  const rng=makeRng(6876+U.s.day+U.s.season*53);
  const spawns=ids.length<3?[[206,205],[326,221]]:
    [[181,201],[345,195],[263,244],[265,153],[126,175]];
  const birds=ids.map((id,i)=>{
    const [x,y]=spawns[i%spawns.length];
    const yaw=(i%2?-1:1)*Math.PI/4;
    return {id,x,y,yaw,targetYaw:yaw,action:'idle',time:0,until:.65+i*.6,dir:i%2?'SW':'SE',goal:null,travel:0,marks:[]};
  });
  return {key,rng,birds,time:0,grain:null};
}
function crowded(state,b,x,y){
  return state.birds.some(other=>other!==b&&sq((other.x-x)/59,(other.y-y)/66)<1);
}
function rest(state,b,eat){
  b.action=eat?'interact':'idle';
  b.time=0;b.goal=null;b.until=eat ? .69 : .85+state.rng()*1.65;
  if(eat&&state.grain&&Math.hypot(b.x-state.grain.x,b.y-state.grain.y)<50)b.targetYaw=heading(b,state.grain);
}
function visit(b,goal){
  b.goal=goal;b.action='walk';b.time=0;
  b.targetYaw=heading(b,goal);
}
function ramble(state,b){
  for(let i=0;i<16;i++){
    const angle=state.rng()*Math.PI*2,r=45+state.rng()*46;
    const x=b.x+Math.cos(angle)*r,y=b.y+Math.sin(angle)*r*.55;
    if(!inside(x,y)||crowded(state,b,x,y))continue;
    visit(b,{x,y});return;
  }
  rest(state,b,false);
}
function move(state,b,dt){
  const delta=b.targetYaw-b.yaw;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  b.yaw+=clamp(turn,-dt*5.8,dt*5.8);
  b.dir=(Math.cos(b.yaw)<0?'N':'S')+(Math.sin(b.yaw)<0?'W':'E');
  if(Math.abs(turn)>.5)return;
  b.time+=dt;
  if(!b.goal){
    if(b.time>=b.until){
      if(b.action==='interact'||b.action==='emote')rest(state,b,false);
      else if(b.travel>0&&state.rng()<.22)rest(state,b,true);
      else ramble(state,b);
    }
    return;
  }
  const dx=b.goal.x-b.x,dy=b.goal.y-b.y,remaining=Math.hypot(dx,2*dy);
  const step=Math.min(remaining,dt*(b.goal.food?47:23+(b.id%5)*1.6));
  const k=step/(remaining||1),x=b.x+dx*k,y=b.y+dy*k;
  if(!inside(x,y)||crowded(state,b,x,y)){
    rest(state,b,!!b.goal.food);return;
  }
  const previous=b.travel,oldX=b.x,oldY=b.y;
  b.x=x;b.y=y;b.travel+=step;
  const breed=U.s?.birds?.[b.id]?.breed;
  if(breed&&step>0){
    const contact=C.yardFX.step(b,breed,strideLength,previous,oldX,oldY,state.time,dt);
    if(contact)C.signatureAudio.step(b,breed,contact);
  }
  if(remaining<=step+.001){
    const facing=b.goal.facing;
    rest(state,b,b.goal.food||state.rng()<.64);
    if(facing){b.targetYaw=facing==='SE'?Math.PI/2:-Math.PI/2;b.until=1.34}
  }
}
function scatter(state,x,y){
  const p=constrain(x,y);
  state.grain={...p,time:0};
  C.ambience?.burst?.(p.x-272,p.y-160);
  // Two birds can approach opposite sides of one pile. Assign the nearer lane
  // first so both beaks reach the kernels without crossing the other bird.
  if(state.birds.length===2){
    const center=constrain(x,y);
    center.y=clamp(center.y,158,257);
    const half=Math.min(113,146-2*Math.abs(center.y-194));
    center.x=clamp(center.x,264-half,264+half);
    Object.assign(state.grain,center);
    [...state.birds].sort((a,b)=>a.x-b.x).forEach((b,i)=>visit(b,{
      x:center.x+(i?31:-31),y:center.y,food:true,facing:i?'SW':'SE'
    }));
    return;
  }
  const targets=[];
  const distance=b=>sq(b.x-p.x,(b.y-p.y)*2);
  for(const b of [...state.birds].sort((a,z)=>distance(a)-distance(z))){
    const a=Math.atan2((b.y-p.y)*2,b.x-p.x);
    for(let n=0;n<24;n++){
      const theta=a+Math.ceil(n/2)*(n%2?-1:1)*.55;
      const radius=n>11?80:16+targets.length*12;
      const pos=constrain(p.x+Math.cos(theta)*radius,p.y+Math.sin(theta)*radius*.5);
      if(targets.some(t=>sq((t.x-pos.x)/62,(t.y-pos.y)/70)<1))continue;
      targets.push(pos);
      if(distance(b)<600)rest(state,b,true);
      else visit(b,{...pos,food:true});
      break;
    }
  }
}
// `slot` names whoever is on screen, so they can hold a pose for a moment.
function sprite(b,actor,night=false,slot,wait){
  let frame=actor.action==='walk'?Math.floor(actor.travel*poses.walk/strideLength):
    actor.action==='interact'?Math.floor(actor.time*8.6):Math.floor(actor.time*4);
  frame%=poses[actor.action];
  const angle=(Math.round(actor.yaw/angleStep)%48+48)%48;
  const scarf=b.scarf??(b.owner!=null?U.s?.owners?.[b.owner]?.scarf:undefined);
  const look=[b.id,b.owner,scarf,b.sex,b.breed,b.plume,b.mist,b.color,b.comb,b.tail,b.stripe].join(':');
  const pose=(angle,frame)=>[[look,angle,actor.action,frame,night].join(':'),
    ()=>[C.studio.likeness(b),angle*angleStep,actor.action,frame,night]];
  const image=sprites.get(...pose(angle,frame),slot,wait);
  // A walk is predictable, so its next step is ready before it is needed.
  if(slot!==undefined&&actor.action==='walk')sprites.soon(...pose(angle,(frame+1)%poses.walk));
  return image;
}
function air(ctx,t,paused=false){
  const fair=U.s.phase==='fair',mode=C.courses[U.fixture()?.course]?.ground||'Dry';
  // Drifting seeds, fluttering butterflies.
  for(let i=0;i<19;i++){
    const phase=t*.73+i*1.7;
    const x=(i*139+17*t)%W,y=(i*67)%H+5*Math.sin(phase);
    ctx.fillStyle='rgba(255,255,198,'+(.35+.34*Math.sin(phase))+')';
    ctx.fillRect(x|0,y|0,2,1);
  }
  for(const [x0,y0,s] of [[110,175,0],[414,204,2]]){
    const x=(x0+Math.cos(t*.52+s)*30)|0,y=(y0+Math.sin(t*.72+s)*14+3*Math.cos(4*t))|0;
    ctx.drawImage(detail(s?1:0,Number(Math.sin(13*t+s)>0)),x-7.5,y-7.5,15,15);
  }
  if(paused)return;
  // Continuous pixel-art isometric pond ripples & a crisp leaping fish splash.
  const drawEllipse=(cx,cy,rx,col)=>{
    const iRx=Math.round(rx*2),iRy=Math.round(Math.max(1.5,rx*.46)*2);
    ctx.fillStyle=col;
    for(let i=-iRy;i<=iRy;i++){
      const f=i/(iRy||1),e=Math.round(iRx*Math.sqrt(Math.max(0,1-f*f)));
      const py=cy+i*.5;
      if(Math.abs(i)===iRy)ctx.fillRect(cx-e*.5,py,Math.max(.5,e),.5);
      else{
        const nf=Math.min(1,(Math.abs(i)+1)/(iRy||1)),ne=Math.round(iRx*Math.sqrt(Math.max(0,1-nf*nf)));
        const w=Math.max(.5,(e-ne)*.5+.5);
        ctx.fillRect(cx-e*.5,py,w,.5);ctx.fillRect(cx+e*.5-w,py,w,.5);
      }
    }
  };
  for(let i=0;i<3;i++){
    const f=(t*.42+i*.33)%1;
    drawEllipse(snap(448+i*24),snap(279+(i%2)*14),2+f*10,'rgba(225,250,245,'+((1-f)*.36).toFixed(2)+')');
  }
  const fishCycle=t%7.5;
  if(fishCycle<.75){
    const k=fishCycle/.75,fx=486,fy=289;
    const arc=Math.sin(k*Math.PI);
    ctx.fillStyle='#f7fff1';
    ctx.fillRect(snap(fx-4+k*8),snap(fy-arc*7.5),2.5,1.5);
    ctx.fillStyle='#ffb266';
    ctx.fillRect(snap(fx-3+k*8),snap(fy-arc*7.5),1.5,1);
    drawEllipse(fx,fy,2+k*9,'rgba(247,255,241,'+((1-k)*.82).toFixed(2)+')');
  }
  // Buzzing bees around the yard flower beds.
  for(const [bx0,by0,s] of [[86,150,0],[395,247,2.1],[298,299,4.2]]){
    const a=t*2.9+s,bx=snap(bx0+Math.cos(a)*11),by=snap(by0+Math.sin(a*2)*4.5);
    ctx.fillStyle='#ffd52e';ctx.fillRect(bx,by,2,1);
    ctx.fillStyle='#2b1b16';ctx.fillRect(bx+1,by,1,1);
    if(Math.sin(t*31+s)>0){ctx.fillStyle='#fffef0c0';ctx.fillRect(bx,by-1,2,1)}
  }
  // Drifting orchard leaves & flower petals across the pasture breeze.
  for(let i=0;i<10;i++){
    const f=(t*.19+i*.113)%1;
    const x=snap((i*59+f*150+Math.sin(t*1.5+i)*12)%W);
    const y=snap(38+f*255);
    ctx.fillStyle=i%4===0?'#ffb39a':i%3===0?'#c1da56':i%2===0?'#9fd04e':'#f5c64c';
    ctx.globalAlpha=Math.min(1,f*5,(1-f)*3)*.85;
    ctx.fillRect(x,y,i%3?1.5:2,1);
  }
  ctx.globalAlpha=1;
  // Weather-matched foreground rain or Fair night fireflies & warm glow.
  if(mode==='Mud'&&!fair){
    ctx.fillStyle='rgba(218,242,255,.48)';
    for(let i=0;i<28;i++){
      const f=(t*2.4+i*.37)%1;
      const rx=snap((i*97-f*44+W*2)%W),ry=snap(f*H);
      ctx.fillRect(rx,ry,1,4);
      ctx.fillRect(rx-1,ry+3,1,2);
      if(f>.88){
        ctx.fillStyle='rgba(232,250,255,.55)';
        ctx.fillRect(rx-2,ry+5,4,1);
        ctx.fillStyle='rgba(218,242,255,.48)';
      }
    }
  }else if(fair){
    for(let i=0;i<14;i++){
      const ph=t*1.8+i*2.1,g=Math.sin(ph);
      if(g<0)continue;
      const fx=snap(60+(i*73)%430+Math.sin(t*.6+i)*14);
      const fy=snap(90+(i*47)%190+Math.cos(t*.5+i)*9);
      ctx.globalAlpha=g*.35;ctx.fillStyle='#ffda46';ctx.fillRect(fx-2,fy-2,5,5);
      ctx.globalAlpha=g*.95;ctx.fillStyle='#fff8a6';ctx.fillRect(fx,fy,1.5,1.5);
    }
    ctx.globalAlpha=1;
  }
}
function paint(view){
  const {ctx,field,state,targets}=view;
  const t=state.time;
  ctx.clearRect(-border.left,-border.top,border.width,border.height);
  if(field)ctx.drawImage(field,-border.left,-border.top,border.width,border.height);
  sails(ctx,.61+t*.55+.16*Math.sin(t*.65));air(ctx,t,view.paused);
  if(!view.paused)for(const actor of state.birds){
    const b=U.s.birds[actor.id];
    if(b?.breed&&actor.marks.length)C.yardFX.paint(ctx,b,actor,t);
  }
  if(state.grain){
    const p=state.grain;
    for(let i=0;i<28;i++){
      const a=i*7.11,k=Math.min(1,p.time*2.8);
      const x=Math.round(p.x+Math.cos(a)*k*(i%9+4)*1.85),y=Math.round(p.y+Math.sin(a)*k*(i%7+7)-Math.sin(k*Math.PI)*(i%20+8));
      ctx.drawImage(detail(2),x-7.5,y-7.5,15,15);
    }
  }
  for(const actor of [...state.birds].sort((a,b)=>a.y-b.y)){
    const b=U.s.birds[actor.id];
    if(!b)continue;
    const el=targets.get(b.id);
    const selected=U.s.phase==='yard'&&U.plan.bird===b.id;
    const x=snap(actor.x),y=snap(actor.y);
    const radius=43*birdScale;
    if(selected||actor.id===view.hover){
      C.countyArt.ring(ctx,x,y+1.5,radius,'#835330');
      C.countyArt.ring(ctx,x,y,radius,selected?'#ffdf52':'#ffffff');
    }
    const img=sprite(b,actor,false,'yard'+b.id);
    if(img)ctx.drawImage(img,x-footX,y-footY,img.width/density,img.height/density);
    if(!view.paused&&actor.action==='interact'){
      // Tiny bouncing crumbs near the beak when pecking.
      const bx=x+Math.sin(actor.yaw)*9,by=y+Math.cos(actor.yaw)*4;
      for(let i=0;i<3;i++){
        const f=(actor.time*2.6+i*.34)%1;
        const cx=snap(bx+(i-1)*2.5+Math.sin(actor.yaw+i)*f*3);
        const cy=snap(by-Math.sin(f*Math.PI)*3.5);
        ctx.globalAlpha=(1-f)*.85;
        ctx.fillStyle=i%2?'#ffe27a':'#c98750';
        ctx.fillRect(cx,cy,1,1);
      }
      ctx.globalAlpha=1;
    }else if(!view.paused&&actor.action==='walk'){
      const f=(actor.travel*.25)%1;
      const dx=snap(x-Math.sin(actor.yaw)*(5+f*5)),dy=snap(y-Math.cos(actor.yaw)*(2+f*2));
      ctx.globalAlpha=(1-f)*.45;
      ctx.fillStyle='#f3d8a0';
      ctx.fillRect(dx,dy,1.5,1);
      ctx.globalAlpha=1;
    }
    if(el){
      el.style.left=(x/W*100)+'%';el.style.top=((y-95*birdScale)/H*100)+'%';
      el.style.zIndex=String(Math.floor(y));
    }
  }
}
function advance(view,seconds){
  const {state}=view;
  if(state.grain&&(state.grain.time+=seconds)>5)state.grain=null;
  while(seconds>0){
    const step=Math.min(seconds,.035);
    state.time+=step;
    for(const b of state.birds)if(view.hover!==b.id)move(state,b,step);
    seconds-=step;
  }
  paint(view);
}
function cleanup(view=run){
  if(!view)return;
  if(view.frame){cancelAnimationFrame(view.frame);view.frame=0}
  if(view.fitFrame){cancelAnimationFrame(view.fitFrame);view.fitFrame=0}
  view.observer?.disconnect();
  if(run===view)run=null;
}
function mount(){
  cleanup();
  const canvas=document.getElementById('range');
  if(!canvas)return;
  const o=U.me(),s=U.s,ids=o.roster;
  const key=[U.slot,s.seed,s.season,s.day,...ids].join('/');
  const state=prior?.key===key?prior:model(key,ids);
  prior=state;
  if(U.prefs.calm)for(const b of state.birds)b.marks.length=0;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const frame=canvas.parentElement;
  canvas.style.cssText='position:absolute;width:'+border.width/W*100+'%;height:'+border.height/H*100+'%;left:'+-border.left/W*100+'%;top:'+-border.top/H*100+'%';
  const strip=document.querySelector('.flockStrip');
  const [prev,next]=document.querySelectorAll('.flockNav');
  const trayCount=document.querySelector('.trayCount');
  function arrows(){
    // A queued scroll can arrive after navigating from the farm to a race.
    if(!strip?.isConnected||!trayCount?.isConnected)return;
    const count=strip.children.length;
    if(!count){
      trayCount.textContent='';
      if(prev)prev.hidden=true;
      if(next)next.hidden=true;
      return;
    }
    const stride=(strip.children[0].offsetWidth||1)+8;
    const first=Math.round(strip.scrollLeft/stride)+1;
    trayCount.textContent=count>2?first+'–'+Math.min(count,first+1)+' of '+count:'';
    if(prev)prev.hidden=strip.scrollLeft<2;
    if(next)next.hidden=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
  }
  const ticket=document.querySelector('.yardgrid .ticket');
  function fit(){
    if(view)view.fitFrame=0;
    if(!ticket||!strip||!ticket.isConnected)return;
    const panel=document.querySelector('.yardgrid .pasture');
    if(panel)panel.style.setProperty('--plan-size',ticket.offsetHeight+'px');
    const selected=strip.querySelector('.active');
    if(selected&&strip.scrollWidth>strip.clientWidth){
      const center=selected.getBoundingClientRect().left-strip.getBoundingClientRect().left+selected.offsetWidth/2;
      if(center<0||center>strip.clientWidth)strip.scrollLeft+=center-strip.clientWidth/2;
    }
    arrows();
  }
  let view=null;
  const observer=new ResizeObserver(()=>{
    if(!view||view!==run||view.fitFrame)return;
    view.fitFrame=requestAnimationFrame(fit);
  });
  ctx.setTransform(density,0,0,density,border.left*density,border.top*density);
  ctx.imageSmoothingEnabled=false;
  const field=C.countyModel.decor(o,Math.floor(o.div/2),s.day,C.pennants(s));
  view=run={canvas,ctx,field,state,observer,targets:new Map(),hover:0,paused:U.prefs.calm,frame:0,fitFrame:0,last:0,tick:null};
  if(strip){
    strip.onscroll=arrows;
    for(const arrow of [prev,next])if(arrow){
      arrow.onclick=()=>{
        if(!strip.children.length)return;
        strip.scrollBy({left:(arrow===next?1:-1)*((strip.children[0].offsetWidth||1)+8),behavior:U.prefs.calm?'instant':'smooth'});
      };
    }
    arrows();fit();
    observer.observe(strip);if(ticket)observer.observe(ticket);
  }
  for(const el of canvas.parentElement.querySelectorAll('.walker')){
    const id=Number(el.dataset.band);
    view.targets.set(id,el);
    function hold(){view.hover=id;paint(view)}
    function release(){if(view.hover===id)view.hover=0;paint(view)}
    el.onpointerenter=e=>{if(e.pointerType==='mouse')hold()};
    el.onpointerleave=el.onblur=release;
    el.onfocus=()=>{if(el.matches(':focus-visible'))hold()};
    el.onpointerdown=hold;
    el.onpointerup=e=>{if(e.pointerType!=='mouse')release()};
    el.onpointercancel=release;
  }
  function grain(x,y){
    if(view.paused){U.toast('Turn off Reduced motion to call the flock over.');return}
    scatter(state,x,y);U.sfx('peck');paint(view);
  }
  canvas.onclick=e=>{
    const r=frame.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    if(!view.paused&&inside(x,y))grain(x,y);
  };
  const treat=document.getElementById('treat');
  if(treat)treat.onclick=()=>grain(263+Math.sin(state.time*2)*62,199+Math.sin(state.time)*20);
  paint(view);
  if(view.paused)return;
  view.last=performance.now();
  function tick(now){
    view.frame=0;
    if(view!==run)return;
    if(!canvas.isConnected){cleanup(view);return}
    if(view.paused||U.prefs.calm||document.hidden)return;
    if(document.getElementById('popup')?.open)view.last=now;
    if(now-view.last>=1000/30){
      if(!frame.hidden&&!U.playing())advance(view,Math.min(.095,(now-view.last)/1000));
      view.last=now;
    }
    view.frame=requestAnimationFrame(tick);
  }
  view.tick=tick;
  if(!document.hidden)view.frame=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{
  if(!run)return;
  if(document.hidden){
    if(run.frame){cancelAnimationFrame(run.frame);run.frame=0}
  }else if(!run.paused&&!U.prefs.calm&&run.tick&&!run.frame){
    if(!run.canvas?.isConnected){cleanup(run);return}
    run.last=performance.now();
    run.frame=requestAnimationFrame(run.tick);
  }
});
function describe(){
  if(!run)return null;
  return {coordinates:'Feet in a 544 × 320 isometric pasture, x right, y down',motion:!run.paused,
    grain:run.state.grain,actors:run.state.birds.map(a=>({id:a.id,x:Math.round(a.x),y:Math.round(a.y),facing:a.dir,yaw:(Math.round(a.yaw*180/Math.PI)%360+360)%360,action:run.paused?'still':a.action,footsteps:a.marks.length}))};
}
const matchTime=window.advanceTime;
window.advanceTime=ms=>{
  if(!run||U.playing())return matchTime(ms);
  if(!run.canvas?.isConnected){cleanup(run);return matchTime(ms)}
  if(!run.paused&&!document.getElementById("popup")?.open&&Number.isFinite(ms))advance(run,clamp(ms,0,30000)/1000);
};
function cheer(birdId){
  const el=run?.targets?.get(birdId)||document.querySelector('.walker[data-band="'+birdId+'"]')||document.querySelector('.flockRow.active');
  const bird=U.s?.birds?.[birdId];
  if(run&&!run.paused){
    const actor=run.state.birds.find(a=>a.id===birdId);
    if(actor){
      actor.action='emote';
      actor.time=0;
      actor.goal=null;
      actor.until=1.0;
      paint(run);
    }
  }
  C.juice?.cheer?.(el,bird?.name);
}
C.yardScene={mount,describe,sprite,cheer};
})();
