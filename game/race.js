// Shared race presentation. The recorded heats determine the finish order.
// Screen coordinates, facings, props and particle origins come from one oval.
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
const stageKey=(courseId,tier,day,propsOnly)=>[courseId,tier,day===8,propsOnly].join('/');
function keep(key,field){
  if(stages.size>=4)stages.delete(stages.keys().next().value);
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
    if(field&&!stages.has(key))keep(key,field);
    then?.();
  },'large');
}
function course(courseId,tier,day,propsOnly=false){
  const night=day===8,key=stageKey(courseId,tier,day,propsOnly);
  if(stages.has(key))return stages.get(key);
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
  return keep(key,field);
}
function markup(cup=false){
  const prefix=cup?'cup-':'';
  return `<div class="raceWorld" aria-hidden="true">
    <canvas class="trackSurface"></canvas>
    <canvas class="trackAction" width="${W*density}" height="${H*density}"></canvas>
    ${[0,1].map(j=>`<div class="laneMarker" id="${prefix}runner${j}"><i>${j+1}</i></div>`).join('')}
  </div>`;
}
function pose(b,p,night,beat){
  // 48 actual camera headings, cached after the first ray march of a pose.
  const angle=((round(p.yaw*24/PI)%48)+48)%48;
  const scarf=b.scarf??(b.owner!=null?C.ui?.s?.owners?.[b.owner]?.scarf:undefined);
  const key=[b.id,b.owner,scarf,b.sex,b.breed,b.plume,b.mist,b.color,b.comb,b.tail,b.stripe,night,angle,p.action,p.frame,p.lift,p.gait,beat].join('/');
  return [key,()=>[C.studio.likeness(b),angle*PI/24,p.action,p.frame,night,p.lift,
    beat>0?C.effectArt.accent(b,beat/40):undefined,C.leagueMotion.gaits[p.gait]]];
}
// A recorded race always runs the same way, so model the poses it is about to
// reach. By the time the playhead gets there they are waiting for it.
const powered=(on,pct)=>on?round(C.raceFX.progress(pct)*40):0;
function foresee(m,birds,day,heat,leader,pct,reaction,time,stage,orders){
  for(const p of actors(m,heat,leader,pct,reaction,time,stage,orders)){
    const b=birds[p.lane],on=C.raceFX.inWindow(pct)&&C.raceFX.active(m,b,p.lane,heat);
    sprites.soon(...pose(b,p,day===8,powered(on,pct)));
  }
}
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
function paintPowers(ctx,birds,poses,heat,lanes,pct){
  // The nearer wake passes in front on bends. Both stay below the birds.
  const duel=lanes.every(Boolean);
  for(const p of [...poses].sort((a,b)=>a.y-b.y)){
    if(lanes[p.lane])C.raceFX.draw(ctx,birds[p.lane],p,heat,pct,duel);
  }
}
function trail(ctx,poses,skill,mud,time){
  for(const p of poses){
    const a=p.yaw,flair=skill===2,grain=skill===1&&abs(p.progress-.5)<.11;
    for(let j=0;j<13;j++){
      const f=(time/335+j*.379)%1,back=7+f*23,side=sin(j*87)*6;
      const x=round(p.x-sin(a)*back+cos(a)*side);
      const y=round(p.y-(cos(a)*back+sin(a)*side)*.5-sin(PI*f)*(4+j%5)-(flair?10+f*9:0));
      ctx.globalAlpha=(1-f)*.9;
      ctx.fillStyle=flair||grain?(j%2?'#fff4aa':'#ffd32b'):mud?'#924529':'#ffdc99';
      if(flair&&j%3===0){
        ctx.fillRect(x-2,y,5,1);
        ctx.fillRect(x,y-2,1,5);
      }else ctx.fillRect(x,y,1+j%3,1+j%2);
    }
  }
  ctx.globalAlpha=1;
}
function celebrate(ctx,p,time,close){
  for(let i=0;i<32;i++){
    const f=(time/790+i*.31)%1;
    ctx.fillStyle=['#ed4936','#ffc62c','#fff5ce','#119e93'][i%4];
    ctx.fillRect(round(p.x+sin(i*733)*f*65),round(p.y-24-sin(PI*f)*46+f*18),3,2);
  }
  if(close){
    // A tumbling feather on the same half-unit grid as the runner.
    const x=snap(p.x+14*sin(time/120)),y=snap(p.y-37+4*cos(time/100)),a=sin(time/120)*.58;
    for(let j=-12;j<=12;j++){
      const h=round(5*Math.sqrt(1-(j/12)**2)),u=snap(x+j*.5*cos(a)),v=snap(y+j*.5*sin(a));
      ctx.fillStyle='#183346';ctx.fillRect(u,v-h*.5-.5,1,h+1.5);
    }
    for(let j=-11;j<=11;j++){
      const h=round(5*Math.sqrt(1-(j/12)**2)),u=snap(x+j*.5*cos(a)),v=snap(y+j*.5*sin(a));
      ctx.fillStyle='#fff5d2';ctx.fillRect(u,v-h*.5,.5,h);
      ctx.fillStyle='#e49d43';ctx.fillRect(u,v,.5,.5);
    }
  }
}
// Purely deterministic living atmosphere keyed solely from replay state & time.
function atmosphere(ctx,m,tier,day,heat,pct,time,stage){
  const c=C.courses[m.course],fair=day===8,t=time/1000,Hsh=C.countyArt.hash;
  // Golden Egg sparkle in the infield.
  const eg=sin(t*2.4);
  if(eg>.65){
    const ex=272,ey=135;
    ctx.fillStyle='#fffad2';
    ctx.fillRect(ex-4,ey,9,1);ctx.fillRect(ex,ey-4,1,9);
  }
  // Lively cheering crowd wave along the back grandstand straight.
  if(pct>0||stage==='final'){
    const hype=pct>=1||stage==='final'?1:pct>.65?.9:.6;
    const waveSpeed=pct>=1?10:7.5;
    for(let i=0;i<18;i++){
      const p=T.point(T.lap*(.54+i*.021),156);
      const bob=sin(t*waveSpeed+i*.65);
      if(bob<1-hype)continue;
      const sx=snap(p.x),sy=snap(p.y-24-max(0,bob)*4);
      ctx.fillStyle=['#ffe27a','#ff6d52','#81e1c2','#fff5ce'][i%4];
      ctx.fillRect(sx,sy,2.5,2.5);
    }
  }
  // Fluttering wind wave highlight along the finish gate flags.
  for(const side of [-1,1]){
    const gp=point(start+heat*leg,T.lanes[side<0?0:1]+side*33);
    const fl=sin(t*6.2+side);
    ctx.fillStyle=heat===0?'#fff5ce':'#ffd32b';
    ctx.fillRect(snap(gp.x+3+round(fl)),snap(gp.y-30+round(fl*.6)),4.5,2);
  }
  // Weather-matched track atmosphere.
  if(fair){
    for(let i=0;i<16;i++){
      const g=sin(t*2.3+i*1.8);
      if(g<0)continue;
      const fx=snap(76+Hsh(i,1,51)*392+sin(t*.75+i)*13);
      const fy=snap(60+Hsh(i,2,51)*202+cos(t*.65+i)*9);
      ctx.globalAlpha=g*.42;ctx.fillStyle='#ffda46';ctx.fillRect(fx-2.5,fy-2.5,6,6);
      ctx.globalAlpha=g*.95;ctx.fillStyle='#fff8a6';ctx.fillRect(fx,fy,2,2);
    }
    ctx.globalAlpha=1;
  }else if(c.ground==='Mud'){
    ctx.fillStyle='rgba(222,245,255,.55)';
    for(let i=0;i<34;i++){
      const f=(t*2.8+Hsh(i,1,92))%1;
      const rx=snap((Hsh(i,2,92)*W-f*46+W)%W),ry=snap(f*H);
      ctx.fillRect(rx,ry,1,6);
      if(f>.86)ctx.fillRect(rx-2,ry+6,5,1);
    }
    // Rain rings spread over the standing water, inside its bank.
    for(let i=0;i<3;i++){
      if(C.beatKeys[m.course][i]!=='puddle')continue;
      const spots=[[point(start+(i+.5)*leg,31),1.3],[position(i,.5,0),1],[position(i,.5,1),1]];
      spots.forEach(([p,size],j)=>{
        for(let k=0;k<2;k++){
          const f=(t*.85+j*.37+k*.5)%1,drop=floor(t*.85+j*.37+k*.5),r=(1+f*4)*size;
          const x=p.x+(Hsh(drop,j,18+k)-.5)*11*size,y=p.y+(Hsh(drop,j,28+k)-.5)*4*size;
          ctx.globalAlpha=.85*(1-f);ctx.fillStyle='#d8f6f0';
          for(let a=0;a<12;a++)ctx.fillRect(snap(x+cos(a*PI/6)*r),snap(y+sin(a*PI/6)*r*.5),1,.5);
        }
      });
    }
    ctx.globalAlpha=1;
  }else if(c.ground==='Dry'){
    for(let i=0;i<16;i++){
      const f=(t*.38+Hsh(i,1,77))%1;
      const mx=snap((Hsh(i,2,77)*W+f*105)%W),my=snap(64+Hsh(i,3,77)*188+sin(t*1.5+i)*7);
      ctx.globalAlpha=sin(f*PI)*.72;
      ctx.fillStyle=i%2?'#fff6b8':'#ffd57a';
      ctx.fillRect(mx,my,2,1.5);
    }
    ctx.globalAlpha=1;
  }else{
    for(let i=0;i<14;i++){
      const f=(t*.32+Hsh(i,1,66))%1;
      const mx=snap((Hsh(i,2,66)*W+f*76)%W),my=snap(40+f*228);
      ctx.globalAlpha=sin(f*PI)*.76;
      ctx.fillStyle=['#ffc62c','#50cbbb','#ff6d52','#fff5ce'][i%4];
      ctx.fillRect(mx,my,2.5,1.5);
    }
    ctx.globalAlpha=1;
  }
}
function paint(el,m,birds,tier,day,heat,leader,pct,reaction,time,stage,orders){
  if(!el)return [];
  const field=el.querySelector('.trackSurface'),canvas=el.querySelector('.trackAction');
  if(!field||!canvas)return [];
  const surfaceKey=stageKey(m.course,tier,day,false);
  if(field.dataset.ready!==surfaceKey){
    const layer=course(m.course,tier,day);
    field.width=layer.width;field.height=layer.height;
    const fctx=field.getContext('2d',{alpha:false});
    if(fctx)fctx.drawImage(layer,0,0);
    field.dataset.ready=surfaceKey;
  }
  const poses=actors(m,heat,leader,pct,reaction,time,stage,orders);
  const ctx=canvas.getContext('2d'),c=C.courses[m.course];
  if(!ctx||!c)return poses;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(density,0,0,density,0,0);
  atmosphere(ctx,m,tier,day,heat,pct,time,stage);
  const lanes=birds.map((b,j)=>C.raceFX.inWindow(pct)&&C.raceFX.active(m,b,j,heat));
  const now=lanes.map((on,j)=>on?birds[j].breed:0).join('/');
  if(canvas.dataset.signatures!==now)canvas.dataset.signatures=now;
  if(pct>0&&pct<1)trail(ctx,poses.filter(p=>!birds[p.lane].breed),c.heats[heat],c.ground==='Mud',time);
  if(stage==='heat'&&pct>0)for(const p of poses){
    C.yardFX.racing(ctx,birds[p.lane],p,heat,lanes[p.lane],max(0,1-4*reaction),pct);
  }
  if(orders)for(const p of poses)C.leagueMotion.draw(ctx,p,heat,pct,orders[p.lane]?.style);
  paintPowers(ctx,birds,poses,heat,lanes,pct);
  for(const p of poses){
    C.countyArt.ring(ctx,p.x,p.y,13,color[m.duel?1-p.lane:p.lane]);
  }
  ctx.resetTransform();
  paintBirds(ctx,birds,poses,day===8,lanes,pct,true);
  ctx.setTransform(density,0,0,density,0,0);
  if(pct>=1)celebrate(ctx,poses[leader],time,stage!=='final'&&abs(m.p[heat]-m.rolls[heat])<=2);
  const flash=min(...poses.map(p=>abs(p.progress-.5)));
  if(C.beatKeys[m.course][heat]==='photo'&&flash<.06){
    ctx.fillStyle='rgba(255,250,224,'+(.42*(1-flash/.06))+')';
    ctx.fillRect(0,0,W,H);
  }
  ctx.resetTransform();
  const tags=el.querySelectorAll('.laneMarker');
  for(const p of poses){
    const tag=tags[p.lane],other=poses[1-p.lane];
    if(!tag)continue;
    const near=abs(p.x-other.x)<27&&p.y>other.y;
    const offset=near?(p.x>other.x?23:-23):0;
    tag.style.left=p.x/W*100+'%';
    tag.style.top=p.y/H*100+'%';
    tag.style.setProperty('--dx',offset*100/W+'cqw');
    tag.style.setProperty('--dy',((near?17:34)+p.lift)*100/W+'cqw');
  }
  return poses;
}
function still(m,birds,tier,day,heat,leader){
  const field=course(m.course,tier,day);
  const c=surface(252,148),ctx=c.getContext('2d',{willReadFrequently:true});
  if(!ctx)return '';
  const poses=actors(m,heat,leader,1,0,750,'heat');
  const p=point(start+(heat+1)*leg);
  // Crop the common camera around this timing gate. No layer is resampled.
  ctx.translate(-round((p.x-126)*density),-round((p.y-86)*density));
  ctx.drawImage(field,-border.left*density,-border.top*density);
  const lanes=birds.map((b,j)=>C.raceFX.active(m,b,j,heat));
  ctx.save();ctx.scale(density,density);
  for(const p of poses)C.yardFX.racing(ctx,birds[p.lane],p,heat,lanes[p.lane],1,.5);
  paintPowers(ctx,birds,poses,heat,lanes,.5);
  ctx.restore();
  paintBirds(ctx,birds,poses,day===8,lanes,.5);
  return '<img class="trackStill" data-prop="'+C.beatKeys[m.course][heat]+'" src="'+c.toDataURL()+'" alt="">';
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
C.racing={markup,paint,still,actors,course,prepare,foresee,preview};
})();
