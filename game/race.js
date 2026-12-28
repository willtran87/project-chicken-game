// The oval: its props for the county map, the practice strip in the farm book,
// and where each runner is in a recorded race. barn-race.js draws race day.
(() => {
'use strict';
const C=CTL,T=C.trackArt,{W,H,border,position,point,start,leg}=T;
const {density,footX,footY}=C.farmArt;
const {sin,cos,PI,abs,floor,round,min,max}=Math;
const snap=x=>round(x*density)/density;
const color=['#13c5eb','#ff584a'];
const stages=new Map(),sprites=C.studio.birds(480);
function surface(w,h){
  const c=document.createElement('canvas');
  c.width=w*density;c.height=h*density;
  return c;
}
// Props on the county map stand in the light of the hour on show there.
const light=propsOnly=>propsOnly?C.daylight.now||C.county?.hour||null:null;
const stageKey=(courseId,tier,day,propsOnly)=>[courseId,tier,day===8,propsOnly,light(propsOnly)].join('/');
function keep(key,field){
  const prev=stages.get(key);
  if(prev===field){stages.delete(key);stages.set(key,field);return field}
  if(prev!==undefined){stages.delete(key);prev.close?.()}
  else if(stages.size>=4){
    const oldest=stages.keys().next().value,gone=stages.get(oldest);
    stages.delete(oldest);gone?.close?.();
  }
  stages.set(key,field);
  return field;
}
// A course is some thousands of models. Lay it out in the background while the
// player is still planning. Returns false if it is on its way, and then calls
// back when it is there. Otherwise the caller can go straight ahead.
function prepare(courseId,tier,day,propsOnly=false,then){
  const args=[courseId,tier,day,propsOnly],key=stageKey(...args);
  if(stages.has(key))return true;
  if(!then&&C.studio.waiting('course'+key))return false;
  return !C.studio.order('course'+key,'course',()=>args,field=>{
    if(field){
      if(!stages.has(key))keep(key,field);
      else if(stages.get(key)!==field)field.close?.();
    }
    then?.();
  },'large',light(propsOnly));
}
function course(courseId,tier,day,propsOnly=false){
  const key=stageKey(courseId,tier,day,propsOnly);
  const known=stages.get(key);
  if(known){stages.delete(key);stages.set(key,known);return known}
  return keep(key,C.daylight.within(light(propsOnly),()=>lay(courseId,tier,day,propsOnly)));
}
function lay(courseId,tier,day,propsOnly){
  const night=day===8;
  const c=C.courses[courseId],field=surface(border.width,border.height);
  const ctx=field.getContext('2d',{alpha:propsOnly});
  if(!propsOnly)ctx.drawImage(T.scene(tier,day,c.ground),0,0);
  function place(art,p){
    ctx.drawImage(art,round((p.x+border.left-48)*density),round((p.y+border.top-50)*density));
  }
  for(let i=0;i<3;i++){
    const prop=C.beatKeys[courseId][i],skill=c.heats[i];
    // Large themed set pieces sit inside the rails. Smaller challenges sit
    // across each lane, positioned on the tangent at the point of contact.
    // From the county camera the middle display sits behind the larger
    // Golden Egg. Move it along the infield, leaving both racing lanes fixed.
    const station=point(start+(i+.5)*leg+(propsOnly&&i===1?42:0),31);
    place(T.obstacle(prop,-PI/4,night,.71).draw(),station);
    if(skill===2)continue;
    const type=skill===1?'trail':['plank','puddle','crate'].includes(prop)?prop:'jump';
    const scale=type==='crate'?.5:type==='plank'||type==='puddle'?.54:1;
    for(let j=0;j<2;j++){
      const p=position(i,.5,j);
      const turn=type==='plank'||type==='puddle'?p.yaw-PI/2:p.yaw;
      place(T.obstacle(type,turn,night,scale).draw(),p);
    }
  }
  if(propsOnly){
    // The back straight passes behind the trophy. Cut its silhouette out
    // of the prop layer so the terrain and its cast shadow show through.
    const cup=C.countyModel.landmarks.match,art=C.countyArt;
    const g=art.world(96,108,{scale:density,elevation:art.iso.elevation});
    T.eggCup(g.at(48,82,-PI/4,cup.focus),art.tiers[tier]);
    ctx.globalCompositeOperation='destination-out';
    ctx.drawImage(g.draw(),(border.width/2-48)*density,(border.height/2+cup.y-82)*density);
    ctx.globalCompositeOperation='source-over';
  }
  return field;
}
function pose(b,p,night,beat){
  // 48 actual camera headings, cached after the first ray march of a pose.
  const angle=((round(p.yaw*24/PI)%48)+48)%48;
  const scarf=b.scarf??(b.owner!=null?C.ui?.s?.owners?.[b.owner]?.scarf:undefined);
  const key=[b.id,b.owner,scarf,b.sex,b.breed,b.plume,b.mist,b.color,b.comb,b.tail,b.stripe,night,angle,p.action,p.frame,p.lift,p.gait,beat].join('/');
  return [key,()=>[C.studio.likeness(b),angle*PI/24,p.action,p.frame,night,p.lift,
    beat>0?C.effectArt.accent(b,beat/40):undefined,C.leagueMotion.gaits[p.gait]]];
}
const powered=(on,pct)=>on?round(C.raceFX.progress(pct)*40):0;
function actors(m,heat,leader,pct,reaction,time,stage,orders){
  const c=C.courses[m.course],skill=c.heats[heat],beat=C.beatKeys[m.course][heat];
  const settled=stage==='final',intro=stage==='intro';
  return [0,1].map(j=>{
    const won=leader===j,order=orders?.[j];
    const progress=settled?1:intro?0:C.leagueMotion.travel(m,heat,j,won,pct,reaction,order);
    const pos=position(heat,progress,j),d=abs(progress-.5);
    const jump=skill===0?(beat==='plank'?3:15):0;
    let action='run',lift=0;
    if(intro||pct===0)action='idle';
    else if(settled)action=won&&reaction<.53?'emote':'interact';
    else if(pct>=1)action=won?'emote':reaction>.28?'walk':'idle';
    else if(skill!==0&&d<.125)action=skill===1?'interact':'emote';
    else if(skill===0&&d<.16&&jump>3){
      action='leap';
      lift=max(0,round(jump*(1-(d/.112)**2)));
    }else if(skill===0&&d<.112){
      lift=round(jump*(1-(d/.112)**2));
    }
    // Choose a pose by distance, including the precise obstacle contact.
    // Seeking or switching replay speed cannot change which foot lands.
    const frame=action==='run'?C.yardFX.runFrame(progress*leg,j):
      action==='leap'?round(10+(progress-.5)*62.5):
      pct>0&&pct<1&&skill!==0&&d<.125?round((progress-.375)*4*(skill===1?5:7)):
      floor(time/85+j*3)%({walk:10,interact:6,idle:8,emote:8}[action]);
    const gait=action==='run'?C.leagueMotion.gait(order?.style,pct):'';
    return {...pos,x:snap(pos.x),y:snap(pos.y),action,gait,frame,lift,jump,progress,lane:j};
  });
}
function paintBirds(ctx,birds,poses,night,lanes,pct,live=false){
  // Draw the nearer bird last on the bends. Each tile has a transparent
  // ground plane containing the actual cast shadow, even while airborne.
  for(const p of [...poses].sort((a,b)=>a.y-b.y)){
    const b=birds[p.lane],sprite=sprites.get(...pose(b,p,night,powered(lanes[p.lane],pct)),
      live?'runner'+p.lane+'/'+b.id:undefined,live);
    // Only the first frame of a race can be a moment early for its runners.
    if(sprite)ctx.drawImage(sprite,(p.x-footX)*density,(p.y-footY-p.lift)*density);
  }
}
// Farm book previews share the shadow, bird cache and race effect renderer.
function preview(canvas,b,pct){
  if(!canvas||!canvas.width||!canvas.height)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const w=canvas.width/density,h=canvas.height/density;
  const field=T.practice([2,3,11].includes(b.breed)?'Mud':'Dry');
  // Fit exactly four full strides to the repeating practice strip.
  const offset=field.scroll*pct,interval=field.period/8;
  const p={x:round(w*.54),y:round(h*.68),yaw:PI/4,lane:0,progress:pct,
    distance:field.period*pct,interval,action:'run',frame:C.yardFX.runFrame(field.period*pct,0,interval),lift:0};
  ctx.drawImage(field.canvas,round((p.x-field.x0-offset)*density),round((p.y-field.y0-offset*.5)*density));
  ctx.save();ctx.scale(density,density);
  C.yardFX.racing(ctx,b,p,-1,C.raceFX.inWindow(pct),min(1,(1-pct)*9));
  C.raceFX.draw(ctx,b,p,-1,pct);
  ctx.restore();
  paintBirds(ctx,[b],[p],false,[C.raceFX.inWindow(pct)],pct);
}
C.racing={actors,course,prepare,preview};
})();
