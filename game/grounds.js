// An explorable home for the Olympic scorecards. Only the existing coaches
// can submit an entry or a call. The birds on the pitches are exhibition birds.
(() => {
'use strict';
const C=CTL,U=C.ui,{town,sites}=C.groundsArt,{icon,esc}=U;
const {footX,footY,density}=C.farmArt;
const {focus:pavilionScale,rise:pavilionRise}=C.countyModel.landmarks.grounds;
const {PI,sin,cos,floor,round,max,min}=Math;
const medalNames=['Gold','Silver','Bronze'];
const popup=document.getElementById('popup');
let field,ctx,visible=false,elapsed=0,standings,drawnHour;
function venue(key){
  // Include the entire model in the hit area. Anchor the plaque below its feet.
  const {x,y,sign}=sites[key],h=key==='pavilion'?sign+pavilionRise*pavilionScale:key==='tug'?55:76;
  const anchor='--site-x:'+(272+x)/544*100+'%;--site-y:'+(160+y+sign)/320*100+'%;--site-h:'+h/320*100+'%';
  return '<button class="venue '+key+'" data-do="venue:'+key+'" style="'+anchor+'" aria-haspopup="dialog"></button>';
}
// Populate the signs on first approach, so simulating a scorecard never
// becomes part of an unrelated race or farm render.
function signs(){
  standings=U.olympics.report();
  for(const button of field.querySelectorAll('.venue')){
    const key=button.dataset.do.split(':')[1],site=sites[key];
    const event=U.olympicEvents.find(e=>e.key===key);
    const row=standings.rows.find(r=>r.key===key);
    const title=event?.title||site.name;
    const status=!row?'Season board':row.state==='open'?site.name:row.label;
    const label=row?[site.name,title,row.label,row.sub].join(' · '):site.name+' · '+status;
    button.title=label;button.setAttribute('aria-label',label);
    button.dataset.state=row?.state||'board';
    button.innerHTML='<span class="venueSign place'+(row?.place||0)+'">'+icon(row?.place<=3?'medal':event?.symbol||'trophy',21)+
      '<span><b>'+title+'</b><small>'+esc(status)+'</small></span></span>';
  }
}
U.grounds=()=>{
  const r=U.olympics.report();
  const medals=r.medals.map((n,i)=>'<span class="place'+(i+1)+'" aria-label="'+medalNames[i]+' '+n+'" title="'+medalNames[i]+'">'+icon('medal',20)+n+'</span>').join('');
  return '<div class="villageMap"><h1 class="visuallyHidden">'+town.name+'</h1><div class="villageBar"><div class="villageSign">'+
    '<div><div class="parkTally"><small>'+r.completed+' / '+r.rows.length+' complete</small>'+medals+'</div></div></div>'+
    U.btn('continue',(U.s.phase==='yard'?'Back to farm':U.phaseText())+icon('arrow-right',16),'gold')+
    '</div><div class="fieldSpace"></div></div>';
};
function objects(){
  return '<div class="groundsField" role="group" aria-label="Olympic Grounds">'+
    '<canvas aria-hidden="true" width="760" height="520"></canvas>'+Object.keys(sites).map(venue).join('')+'</div>';
}
function mount(){
  field=document.querySelector('#county .groundsField');
  visible=false;ctx=null;standings=null;drawnHour=undefined;
  if(!field)elapsed=0;
}
function project(k,place){
  if(!field)return;
  const show=place(field,'grounds')&&!field.classList.contains('nearby')&&
    !document.getElementById('county').classList.contains('distant');
  field.classList.toggle('compact',k<1.8);
  field.classList.toggle('tiny',k<1.25);
  field.classList.toggle('mini',k<.92);
  const hour=C.county?.hour;
  if(show&&(!visible||drawnHour!==hour)){
    if(!standings)signs();
    if(!ctx){
      ctx=field.querySelector('canvas').getContext('2d');
      if(ctx){ctx.setTransform(2,0,0,2,380,280);ctx.imageSmoothingEnabled=false}
    }
    drawnHour=hour;
    if(ctx)draw();
  }
  if(visible&&!show)C.score.silenceVenue();
  visible=show;
}
// Intermediate coaching calls update the checkpoint without rebuilding the map.
popup.addEventListener('close',()=>{
  if(visible&&!popup.open){
    C.score.silenceVenue();
    if(U.s&&field?.isConnected){signs();if(ctx)draw()}
  }
});
// Sound a single practice action every few seconds. The beats are on
// the same clock as the birds below, with a separate turn for each pitch.
const practice=[
  ['worms',3,1.73],             // first scratch
  ['flight',5,4.64],           // leaves the ramp (1.2 minus the phase offset)
  ['obstacles',1,.69],         // rail, then the feet touch down
  ['relayRace',(44+24*PI)/38,.3],
  ['tug',2*PI/3,1.88]
];
let next=0,rest=1;
function listen(dt){
  if((rest-=dt)>0||U.tab!=='grounds'||document.body.classList.contains('exploring'))return;
  const [key,period,beat]=practice[next];
  if(elapsed%period<beat||elapsed%period>=beat+dt)return;
  C.score.venueCue(key,true);
  next=(next+1)%practice.length;
  rest=2.7;
}
function advance(dt){
  if(!visible||!field?.isConnected||U.prefs.calm||popup.open||U.carnival?.active?.()||document.hidden)return;
  elapsed+=dt;
  if(dt<=.11)listen(dt);
  draw();
}
// Reuse a small, fixed set of poses across all five practice routines.
const poses=C.studio.birds(400,true);
let event='';
function bird(colour,x,y,dir,action,frame,size=.68,lift=0){
  const img=poses.get([colour,dir,action,frame,lift].join('/'),()=>[
    {owner:colour,sex:colour%2?'H':'R',color:colour,scarf:colour,comb:1,tail:2,stripe:0},
    dir*1.35,action,frame,false,lift],event+colour,true);
  if(img)ctx.drawImage(img,x-size*footX,y-size*(footY+lift),size*img.width/density,size*img.height/density);
}
function rect(c,x,y,w,h){
  ctx.fillStyle=c;ctx.fillRect(round(x*2)/2,round(y*2)/2,w,h);
}
function drills(key,t){
  const stride=floor(t*14)%10;
  if(key==='worms'){
    const u=t%6,dir=u<3?1:-1,x=dir*min(19,-19+(u%3)*22);
    const dig=u%3>1.72;
    bird(1,x,4,dir,dig?'interact':'run',dig?floor(t*7)%6:stride,.79);
    if(dig)for(let j=0;j<4;j++){
      const f=(t*2+j*.23)%1;
      rect(j%2?'#ffbf65':'#793b20',x+dir*(8+f*7),4-sin(f*PI)*5,1.5,1.5);
    }
  }else if(key==='flight'){
    const u=(t+1.56)%5;
    if(u<1.2)bird(3,-48+32*u,-10-16*u,1,'run',stride);
    else if(u<2.6){
      const f=(u-1.2)/1.4,i=round(f*14),a=i/14;
      bird(3,-10+37*f,0,1,'leap',3+i,.68,round(49*(1-a)+39*sin(PI*a)));
    }else if(u<3)bird(3,27,0,1,'idle',floor(t*4)%8);
    else{
      const f=(u-3)/2;
      bird(3,27-75*f,13*sin(f*PI)-10*f,-1,'run',stride);
    }
  }else if(key==='obstacles'){
    const u=t%6,d=u<3?1:-1,x=d*((u%3)*32-48);
    const f=(d*x+48)%32/32,i=round(f*14);
    bird(2,x,5,d,'leap',3+i,.65,round(21*sin(PI*i/14)));
  }else if(key==='relayRace'){
    // Two straights and two constant-radius turns around the lane centre.
    const r=24,bend=PI*r,half=44+bend,u=(t*38+18)%(2*half);
    const d=u<half?1:-1,v=u%half,a=max(0,(v-44)/r);
    const x=d*(min(v,44)-22+r*sin(a)),y=-d*r*cos(a)/2;
    const facing=d*(cos(a)>0?1:-1);
    bird(0,x,y,facing,'run',stride,.6);
    rect('#753717',x+facing*6-1.5,y-10,3,7);
    rect('#ffde3e',x+facing*6-1,y-10,2,6);
  }else if(key==='tug'){
    const tug=sin(t*3)*5+sin(t*6)*1.5;
    for(const d of [-1,1])bird(d<0?3:0,tug+d*32,2,-d,'walk',floor(t*8)%10,.8);
    rect('#512816',tug-24,-10,48,3);
    rect('#ffcc60',tug-24,-9.5,48,1.5);
    for(let i=-22;i<24;i+=4)rect('#af5626',tug+i,-9,1,1.5);
    rect('#982332',tug-3,-11,6,10);
    rect('#ff4628',tug-2,-11,4,8);
    rect('#ffe953',tug-2,-9,4,1);
  }
}
// Flags fly from the crown and eaves, one per medal this season.
function colours(t){
  const wins=standings.rows.filter(row=>row.place<=3);
  wins.forEach(({place},i)=>{
    const x=[0,-24,24,-43,43][i]*pavilionScale;
    const foot=sites.pavilion.y+[-67,-37,-37,-29,-29][i]*pavilionScale;
    const top=sites.pavilion.y-90*pavilionScale;
    rect('#5a311c',x-1,top,2,foot-top);
    rect('#ffd366',x-1.5,top-2,3,3);
    for(let j=0;j<13;j++){
      const y=top+2+sin(t*3-j*.38)*j*.1;
      rect('#682a19',x+j,y,1,11);
      rect(['#ffc41f','#dbeaf3','#e88546'][place-1],x+j,y+1,1,8.5);
      rect('#fff4be',x+j,y+2,1,1.5);
    }
  });
}
function draw(){
  ctx.clearRect(-190,-140,380,260);
  const t=U.prefs.calm?0:elapsed;
  colours(t);
  for(const {key} of U.olympicEvents){
    const {x,y}=sites[key];
    ctx.save();ctx.translate(x,y);event=key;drills(key,t);ctx.restore();
  }
}
function describe(){
  const r=standings||U.olympics.report();
  return {name:town.name,ready:!!ctx,motion:visible&&!!field?.isConnected&&!U.prefs.calm&&!popup.open&&!U.carnival?.active?.(),
    coordinates:'Ground units from the Pavilion plaza, x right and y down',
    medals:r.medals,completed:r.completed,
    buildings:Object.entries(sites).map(([key,{name,x,y}])=>({name,at:[x,y],event:key,
      state:r.rows.find(r=>r.key===key)?.state||'board'}))};
}
C.grounds={objects,mount,project,advance,describe};
})();
