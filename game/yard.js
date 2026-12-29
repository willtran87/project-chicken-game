// A local, cosmetic farm clock. Moving, pecking and throwing grain do not issue
// game commands. The roster and lineup remain authoritative in the career.
(() => {
'use strict';
const C=CTL,U=C.ui,{sails,detail,footX,footY,birdScale,density,W,H,border}=C.farmArt;
const {makeRng}=C.countyArt;
const sprites=C.studio.birds(480,true);
// At a 30° camera elevation, one unit of ground depth projects to half
// the screen distance. The same conversion drives movement and rotation.
const angleStep=Math.PI/24,snap=n=>Math.round(n*density)/density;
// Stride spans 16 model units per planted half-cycle.
const strideLength=32*birdScale;
const heading=(from,to)=>Math.atan2(to.x-from.x,2*(to.y-from.y));
let run=null, prior=null;
const poses={walk:10,idle:8,interact:6,emote:8,talk:8,nap:1,mope:8,cheer:8,huff:8,shake:2};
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
// Everybody has a spot of their own. Two birds never share one at once.
function haunts(ids){
  const taken=[];
  return ids.map(id=>{
    const {x,y,act}=C.pull.spot(U.s,U.s.birds[id]),p=constrain(x,y);
    if(taken.some(t=>sq((t.x-p.x)/62,(t.y-p.y)/70)<1))return null;
    taken.push(p);return {...p,act};
  });
}
// Outside the back fence, where a rival can watch without joining in.
const lookout={x:318,y:104};
// The last race is still on everyone's mind the next morning.
function news(s){
  const m=s.phase!=='fair'&&s.last&&C.recordFor(s,s.last);
  if(!m||m.season!==undefined&&m.season!==s.season||m.day!==s.day-1)return null;
  const id=m.a===0?m.x:m.b===0?m.y:0;
  return s.owners[0].roster.includes(id)?{id,won:m.winner===0}:null;
}
function model(key,ids){
  const rng=makeRng(6876+U.s.day+U.s.season*53);
  const spawns=ids.length<3?[[206,205],[326,221]]:
    [[181,201],[345,195],[263,244],[265,153],[126,175]];
  const own=haunts(ids);
  const birds=ids.map((id,i)=>{
    // Without motion the flock is drawn where it likes to be.
    const [x,y]=U.prefs.calm&&own.every(Boolean)?[own[i].x,own[i].y]:spawns[i%spawns.length];
    const yaw=(i%2?-1:1)*Math.PI/4;
    return {id,x,y,yaw,targetYaw:yaw,action:'idle',time:0,until:.65+i*.6,dir:i%2?'SW':'SE',goal:null,travel:0,marks:[],own:own[i]};
  });
  const last=news(U.s),hero=last&&birds.find(b=>b.id===last.id);
  if(U.prefs.calm){
    for(const b of birds)if(b.own?.act==='nap'){b.action='nap';b.home=true}
    if(hero)Object.assign(hero,{action:last.won?'cheer':'mope',time:.5,home:false});
  }else if(hero&&last.won){
    // The flock runs in to make a fuss of a winner.
    Object.assign(hero,{action:'cheer',until:4.4});
    const rest=birds.filter(b=>b!==hero).sort((a,b)=>sq(a.x-hero.x,a.y-hero.y)-sq(b.x-hero.x,b.y-hero.y));
    for(const [i,b] of rest.entries()){
      const spot=[[-64,6],[64,6],[-36,-46],[36,-46]].slice(i).map(([x,y])=>({x:hero.x+x,y:hero.y+y})).find(p=>inside(p.x,p.y));
      if(spot)visit(b,{...spot,glad:true,face:hero});
    }
  }else if(hero){
    Object.assign(hero,{action:'mope',until:9});
    const friend=birds.find(b=>b!==hero);
    if(friend)friend.kind=hero.id;
  }
  const guest=C.pull.visitor(U.s);
  if(guest)birds.push({id:guest.id,guest:true,...lookout,yaw:-.5,targetYaw:-.5,action:'idle',time:0,until:3,dir:'SW',goal:null,travel:0,marks:[]});
  return {key,rng,birds,time:0,piles:[],last,scenes:[]};
}
function crowded(state,b,x,y){
  return state.birds.some(other=>other!==b&&!other.guest&&sq((other.x-x)/59,(other.y-y)/66)<1);
}
function rest(state,b,eat){
  b.action=eat?'interact':'idle';
  b.time=0;b.goal=null;b.until=eat ? .69 : .85+state.rng()*1.65;
  if(!eat&&state.last?.id===b.id&&state.rng()<.36){b.action=state.last.won?'cheer':'mope';b.until=state.last.won?1.5:3.4}
  else if(!eat&&C.county.hour==='rain'&&state.rng()<.3){b.action='shake';b.until=.95}
}
function visit(b,goal){
  b.goal=goal;b.action='walk';b.time=0;
  b.targetYaw=heading(b,goal);
}
// Family, and birds that get on, say hello. Two roosters square up instead.
const kin=(a,b)=>!!(a.parents?.includes(b.id)||b.parents?.includes(a.id)||a.parents?.some(id=>b.parents?.includes(id)));
const cross=(a,b)=>!kin(a,b)&&(a.sex==='R'&&b.sex==='R'||(a.id+b.id)%5===0);
function seek(state,b,mate){
  for(const side of b.x<mate.x?[-1,1]:[1,-1]){
    const x=mate.x+side*62,y=mate.y+1;
    if(!inside(x,y)||crowded(state,b,x,y))continue;
    visit(b,{x,y,mate:mate.id});
    mate.goal=null;mate.home=false;mate.until=Math.max(mate.until,mate.time+5);
    return true;
  }
  return false;
}
function meet(state,b,mate){
  if(!mate||mate.goal||mate.meal||sq(b.x-mate.x,2*(b.y-mate.y))>4900)return rest(state,b,false);
  const one=U.s.birds[b.id],two=U.s.birds[mate.id],sad=mate.action==='mope';
  const kind=sad?'comfort':cross(one,two)?'squabble':'greet';
  state.scenes.push({kind,x:(b.x+mate.x)/2,y:(b.y+mate.y)/2,time:0});
  for(const [me,you] of [[b,mate],[mate,b]]){
    me.goal=null;me.time=0;me.home=false;me.targetYaw=heading(me,you);
    me.action=kind==='squabble'?'huff':sad&&me===mate?'mope':'talk';me.until=kind==='squabble'?1.7:2.1;
    // Whoever started it has to give way. Friends part on a hop.
    me.next=kind==='squabble'?(me===mate?['emote',1.5]:null):['cheer',.9];
  }
}
// What a bird does once it is home: nap, dig, keep watch or crow.
const pastimes={nap:['nap',7.5],watch:['idle',4.2],dig:['interact',2.1],crow:['emote',2]};
function settle(state,b){
  const [action,time]=pastimes[b.own.act];
  b.action=action;b.time=0;b.goal=null;b.until=time;b.home=true;
  if(b.own.act==='watch')b.targetYaw=b.x>264?2.6:-.7;
}
function ramble(state,b){
  b.home=false;
  const free=state.birds.filter(o=>o!==b&&!o.guest&&!o.goal&&!o.meal&&o.action!=='nap'),friend=b.kind&&free.find(o=>o.id===b.kind);
  b.kind=0;
  if(friend&&seek(state,b,friend))return;
  if(free.length&&state.rng()<.26&&seek(state,b,free[Math.floor(state.rng()*free.length)]))return;
  if(b.own&&state.rng()<.5&&!crowded(state,b,b.own.x,b.own.y)){
    if(sq(b.x-b.own.x,2*(b.y-b.own.y))<90)return settle(state,b);
    return visit(b,{x:b.own.x,y:b.own.y,home:true});
  }
  for(let i=0;i<16;i++){
    const angle=state.rng()*Math.PI*2,r=45+state.rng()*46;
    const x=b.x+Math.cos(angle)*r,y=b.y+Math.sin(angle)*r*.55;
    if(!inside(x,y)||crowded(state,b,x,y))continue;
    visit(b,{x,y});return;
  }
  rest(state,b,false);
}
function move(state,b,dt){
  if(b.guest){
    // The rival stands and stares, and now and then says something about it.
    b.time+=dt;
    if(b.time>=b.until){b.action=b.action==='idle'?'talk':'idle';b.time=0;b.until=b.action==='idle'?4.5:1.6}
    return;
  }
  const delta=b.targetYaw-b.yaw;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  b.yaw+=clamp(turn,-dt*5.8,dt*5.8);
  b.dir=(Math.cos(b.yaw)<0?'N':'S')+(Math.sin(b.yaw)<0?'W':'E');
  if(Math.abs(turn)>.5)return;
  b.time+=dt;
  if(!b.goal){
    if(b.meal)return peck(state,b);
    if(b.time>=b.until){
      if(b.next){
        [b.action,b.until]=b.next;b.time=0;b.next=null;
      }else if(state.piles.some(fresh)&&dine(state,b))return;
      else if(b.action!=='idle'&&b.action!=='nap')rest(state,b,false);
      else if(b.travel>0&&state.rng()<.22)rest(state,b,true);
      else ramble(state,b);
    }
    return;
  }
  const dx=b.goal.x-b.x,dy=b.goal.y-b.y,remaining=Math.hypot(dx,2*dy);
  const step=Math.min(remaining,dt*(b.goal.food?47:23+(b.id%5)*1.6));
  const k=step/(remaining||1),x=b.x+dx*k,y=b.y+dy*k;
  if(!inside(x,y)||crowded(state,b,x,y)){
    // Somebody is in the way of the food. Wait a moment and look again.
    const hungry=b.goal.food;
    b.meal=null;rest(state,b,false);
    if(hungry){b.action='idle';b.until=.45}
    return;
  }
  const previous=b.travel,oldX=b.x,oldY=b.y;
  b.x=x;b.y=y;b.travel+=step;
  const breed=U.s?.birds?.[b.id]?.breed;
  if(breed&&step>0){
    const contact=C.yardFX.step(b,breed,strideLength,previous,oldX,oldY,state.time,dt);
    if(contact)C.signatureAudio.step(b,breed,contact);
  }
  if(remaining<=step+.001){
    if(b.goal.home)return settle(state,b);
    if(b.goal.mate)return meet(state,b,state.birds.find(o=>o.id===b.goal.mate));
    if(b.goal.glad){
      b.targetYaw=heading(b,b.goal.face);b.goal=null;b.action='cheer';b.time=0;b.until=2.4+state.rng();
      return;
    }
    if(b.goal.food){
      b.targetYaw=heading(b,b.goal.food);b.goal=null;b.action='interact';b.time=0;b.pecks=0;
      return;
    }
    rest(state,b,state.rng()<.64);
  }
}
// Every handful stays where it was thrown until the flock has eaten it. A bird
// clears the grain in front of its beak, then steps round to what is left.
const handful=28,most=6,stale=20,mouth=26;
const fresh=pile=>pile.time<stale&&pile.grains.length>0;
const beak=b=>({x:b.x+Math.sin(b.yaw)*18,y:b.y+Math.cos(b.yaw)*9});
const gap=(a,b)=>Math.hypot(a.x-b.x,2*(a.y-b.y));
function scatter(state,x,y){
  const p=constrain(x,y),turn=state.rng()*6.28;
  // Grain lands in a loose heap that is thickest in the middle.
  const grains=Array.from({length:handful},(_,i)=>{
    const a=turn+i*2.4,r=Math.sqrt((i+.5)/handful)*(.86+state.rng()*.28);
    return {x:p.x+Math.cos(a)*r*22,y:p.y+Math.sin(a)*r*11,lift:8+i%20,late:state.rng()};
  });
  state.piles.push({...p,time:0,grains});
  // Too many handfuls at once, and the sparrows help themselves to the oldest.
  for(const old of state.piles.filter(fresh).slice(0,-most))old.time=stale;
  C.ambience?.burst?.(p.x-272,p.y-160);
  for(const b of state.birds.filter(b=>!b.guest).sort((a,b)=>gap(a,p)-gap(b,p))){
    b.next=null;
    if(b.meal&&!b.goal&&within(b).length)continue;
    if(!dine(state,b)&&b.action!=='walk'){b.meal=null;b.time=0;b.until=Math.min(b.until,.4)}
  }
}
const within=(b,reach=mouth)=>{
  const m=beak(b);
  return b.meal&&fresh(b.meal)?b.meal.grains.filter(g=>gap(g,m)<reach).sort((a,z)=>gap(a,m)-gap(z,m)):[];
};
// A straight walk that stays on the grass and does not run into anybody.
function clear(state,b,x,y){
  const n=Math.ceil(Math.hypot(x-b.x,y-b.y)/9);
  for(let i=1;i<=n;i++){
    const u=b.x+(x-b.x)*i/n,v=b.y+(y-b.y)*i/n;
    if(!inside(u,v)||state.birds.some(o=>o!==b&&!o.guest&&!o.goal&&sq((o.x-u)/59,(o.y-v)/66)<1))return false;
  }
  return true;
}
// Pick a place at the nearest handful. Two birds fit side by side, one at each
// end, and whoever is left over tries another or waits for a turn.
function dine(state,b){
  let best=null;
  for(const pile of state.piles){
    if(!fresh(pile))continue;
    const near=pile.grains.reduce((a,g)=>gap(g,b)<gap(a,b)?g:a),again=b.meal===pile;
    const guests=state.birds.filter(o=>o!==b&&o.meal===pile).length;
    for(let i=0;i<16;i++)for(const r of again?[20,31]:[31,42]){
      const a=i*Math.PI/8,aim=again?near:pile,x=aim.x+Math.cos(a)*r,y=aim.y+Math.sin(a)*r*.5;
      const cost=gap(b,{x,y})+r+Math.abs(Math.sin(a))*34+guests*45;
      if(best&&cost>=best.cost||!inside(x,y))continue;
      if(state.birds.some(o=>o!==b&&!o.guest&&sq(((o.goal||o).x-x)/62,((o.goal||o).y-y)/70)<1)||!clear(state,b,x,y))continue;
      best={x,y,cost,pile,aim};
    }
  }
  if(!best){b.meal=null;return false}
  b.meal=best.pile;b.home=false;b.next=null;b.pecks=0;
  visit(b,{x:best.x,y:best.y,food:best.aim});
  return true;
}
// One dip of the head takes the three grains nearest the beak.
function peck(state,b){
  const dips=Math.floor((b.time*8.6+3)/6);
  if(dips<=b.pecks)return;
  b.pecks=dips;
  // With nowhere to step, a bird stretches for the last few.
  const pile=b.meal,close=within(b,mouth*1.5);
  if(!close.length&&dine(state,b))return;
  b.meal=pile;
  const eaten=(close.length?close:within(b,mouth*2.4)).slice(0,3);
  if(eaten.length)pile.grains=pile.grains.filter(g=>!eaten.includes(g));
  else{b.meal=null;rest(state,b,false)}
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
}
// Dust, and a few feathers that take their time coming down.
function scuffle(ctx,q){
  const t=q.time;
  for(let i=0;i<12;i++){
    const f=(t*1.7+i*.083)%1,a=i*2.1,k=Math.min(1,Math.max(0,2-t)*2);
    ctx.globalAlpha=(1-f)*.6*k;ctx.fillStyle=i%2?'#f0d6a4':'#c99a68';
    ctx.fillRect(snap(q.x+Math.cos(a)*(5+f*17)),snap(q.y+2+Math.sin(a)*4-f*7),2.5-f,2-f);
  }
  for(let i=0;i<5;i++){
    const f=Math.min(1,Math.max(0,(t-i*.2)/1.5));
    if(!f||f>=1)continue;
    ctx.globalAlpha=Math.min(1,(1-f)*3);ctx.fillStyle=i%2?'#fff4d6':'#ffc76a';
    const x=snap(q.x+(i-2)*8+Math.sin(f*9+i)*4),y=snap(q.y-14-Math.sin(Math.min(1,f*2)*1.57)*18+f*30);
    ctx.fillRect(x,y,2.5,.5);ctx.fillRect(x+.5,y+.5,1.5,.5);
  }
  ctx.globalAlpha=1;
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
  for(const p of state.piles){
    const k=Math.min(1,p.time*2.8);
    for(const g of p.grains){
      // Whatever nobody wanted is gone a grain at a time.
      ctx.globalAlpha=clamp((stale+g.late*2-p.time)*3,0,1);
      const x=Math.round(p.x+(g.x-p.x)*k),y=Math.round(p.y+(g.y-p.y)*k-Math.sin(k*Math.PI)*g.lift);
      ctx.drawImage(detail(2),x-7.5,y-7.5,15,15);
    }
  }
  ctx.globalAlpha=1;
  if(!view.paused)for(const q of state.scenes)if(q.kind==='squabble')scuffle(ctx,q);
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
    if(!view.paused&&actor.action==='shake'&&actor.time<.8){
      // Rain flies off in every direction.
      for(let i=0;i<16;i++){
        const a=i*2.4,f=(actor.time*2.4+i*.13)%1,r=8+f*19;
        ctx.globalAlpha=1-f;ctx.fillStyle=i%3?'#dff0fb':'#8fb4d2';
        ctx.fillRect(snap(x+Math.cos(a)*r),snap(y-18-Math.sin(a)*r*.6+f*f*16),1,i%3?1:1.5);
      }
      ctx.globalAlpha=1;
    }
    // A nap drifts off in small z's.
    if(actor.action==='nap'){
      for(let i=0;i<3;i++){
        const f=view.paused?.3+i*.28:(t*.34+i*.33)%1,k=(2+(f>.5))/density,zx=snap(x+25+f*9+Math.sin(f*7)*2),zy=snap(y-22-f*32);
        ctx.globalAlpha=Math.min(1,(1-f)*2.2);
        // A dark rim first, so the letter reads on grass and on a path.
        for(const [ink,rim] of [['#3b2a4a',k],['#fffbe6',0]]){
          ctx.fillStyle=ink;
          for(const [cx,cy,w] of [[0,0,5],[3,1,1],[2,2,1],[1,3,1],[0,4,5]])ctx.fillRect(zx+cx*k-rim,zy+cy*k-rim,w*k+2*rim,k+2*rim);
        }
      }
      ctx.globalAlpha=1;
    }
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
  for(const p of state.piles)p.time+=seconds;
  state.piles=state.piles.filter(p=>p.grains.length&&p.time<stale+2.4);
  for(const q of state.scenes)q.time+=seconds;
  state.scenes=state.scenes.filter(q=>q.time<2.2);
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
  const guest=C.pull.visitor(s);
  const key=[U.slot,s.seed,s.season,s.day,...ids,guest?.id].join('/');
  const state=prior?.key===key?prior:model(key,ids);
  prior=state;
  if(U.prefs.calm)for(const b of state.birds)b.marks.length=0;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const frame=canvas.parentElement;
  canvas.style.cssText='position:absolute;width:'+border.width/W*100+'%;height:'+border.height/H*100+'%;left:'+-border.left/W*100+'%;top:'+-border.top/H*100+'%';
  const strip=document.querySelector('.flockStrip');
  // On a phone the cards scroll sideways. Keep the chosen one in view.
  function fit(){
    if(view)view.fitFrame=0;
    const selected=strip?.isConnected&&strip.querySelector('.active');
    if(!selected||strip.scrollWidth<=strip.clientWidth)return;
    const a=selected.getBoundingClientRect(),b=strip.getBoundingClientRect();
    if(a.left<b.left||a.right>b.right)strip.scrollLeft+=a.left-b.left-(b.width-a.width)/2;
  }
  let view=null;
  const observer=new ResizeObserver(()=>{
    if(!view||view!==run||view.fitFrame)return;
    view.fitFrame=requestAnimationFrame(fit);
  });
  ctx.setTransform(density,0,0,density,border.left*density,border.top*density);
  ctx.imageSmoothingEnabled=false;
  view=run={canvas,ctx,field:null,state,observer,targets:new Map(),hover:0,paused:U.prefs.calm,frame:0,fitFrame:0,last:0,tick:null};
  // The farm's own additions are drawn elsewhere, and join the yard when ready.
  const dress=()=>C.countyModel.decor(o,Math.floor(o.div/2),s.day,C.pennants(s),C.pull.raceLine(s),C.county.hour,C.pull.hall(s),()=>{
    if(view!==run||!canvas.isConnected)return;
    view.field=dress();paint(view);
  });
  view.field=dress();
  if(strip){fit();observer.observe(strip)}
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
  // From the menu, each handful goes where there is the most room.
  view.treat=()=>{
    const spots=Array.from({length:9},()=>({x:200+state.rng()*128,y:182+state.rng()*36}));
    const room=p=>Math.min(200,...state.piles.map(q=>gap(p,q)));
    const p=spots.reduce((a,p)=>room(p)>room(a)?p:a);
    grain(p.x,p.y);
  };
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
    grain:run.state.piles.at(-1)||null,piles:run.state.piles.map(p=>({x:Math.round(p.x),y:Math.round(p.y),left:p.grains.length})),actors:run.state.birds.map(a=>({id:a.id,x:Math.round(a.x),y:Math.round(a.y),facing:a.dir,yaw:(Math.round(a.yaw*180/Math.PI)%360+360)%360,action:run.paused?'still':a.action,footsteps:a.marks.length}))};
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
C.yardScene={mount,describe,sprite,cheer,treat:()=>run?.treat()};
})();
