// The league table is a real table. All eight farms sit down to supper in the
// order they stand: the ones going up get the good chairs, the ones going down
// get buckets, and there is a pie on your plate for every race you have won.
// The words are laid out first, and the picture is drawn to fit them.
(() => {
'use strict';
const C=CTL,U=C.ui,A=C.supperArt,F=C.finaleArt,S=C.studio,{clamp}=C.barnArt;
const {PI,abs,sin,floor,ceil,min,max,round,sqrt}=Math;
const even=v=>max(2,round(v/2)*2);

// ---- Who sits where, and what it means.
const rises=d=>d>=2,falls=d=>d<6;
function read(s,d){
  const order=C.standings(s,d),played=s.matches.filter(m=>m.season===s.season&&m.day<8);
  return {s,d,order,raced:played.length>0,over:s.day===8||played.some(m=>m.day===7)};
}
// Farms level on wins are split by heats, which everyone can see. Say so only
// when it took more than that.
function tieBreak({s,d,order,raced},id){
  const o=s.owners[id];
  const level=order.filter(k=>s.owners[k].wins===o.wins&&s.owners[k].heats===o.heats);
  if(!raced||level.length<2)return '';
  // Each farm meets the others once, so two level farms have one race between them.
  const won=k=>s.matches.filter(m=>m.day<8&&m.season===s.season&&m.winner===k&&level.includes(C.opponent(m,k))).length,n=won(id);
  if(level.some(k=>k!==id&&won(k)===n))return 'Tied: preseason draw';
  return level.length>2?'Tied group: '+n+(n===1?' win':' wins'):n?'Tied: won their race':'Tied: lost their race';
}
function news({s,d,order,raced,over}){
  const at=order.indexOf(0),up=rises(d)&&C.tier(d-2),down=falls(d)&&C.tier(d+2);
  if(at<0){
    const first=U.oname(order[0]);
    return !raced?'No races yet.':over?first+' finished 1st.':first+' is in the lead.';
  }
  const place=U.ordinal(at+1),stake=at>5&&down?'The bottom 2 drop to '+down+' after day 7.':up?'The top 2 move up to '+up+' after day 7.':'First place goes to the Crown Final.';
  if(!raced)return 'No races yet. '+stake;
  if(!over)return 'You’re '+place+'. '+stake;
  return 'You finished '+place+'. '+(at<2&&up?'You’re going up to '+up+'.':at>5&&down?'You’re going down to '+down+'.':!at&&!up?'That’s a place in the Crown Final.':'You’re staying in '+C.tier(d)+'.');
}
function moves({d,raced,over}){
  const list=[];
  list.push(rises(d)?['up',over?'Going up to '+C.tier(d-2):'Top 2 go up']:['up final',over?'In the Crown Final':'1st goes to the final']);
  if(falls(d))list.push(['down',over?'Down to '+C.tier(d+2):'Bottom 2 go down']);
  return list;
}
function seat(t,id,i){
  const {s,d,raced,over}=t,o=s.owners[id],[won,lost]=C.leagueArt.record(s,o),up=rises(d)?i<2:!i,down=falls(d)&&i>5,tie=tieBreak(t,id);
  const fate=up?rises(d)?over?'Going up':'Moves up':over?'In the final':'To the final':down?over?'Going down':'Moves down':'';
  return `<li class="spSeat${id?'':' you'}${fate?up?' rises':' falls':''}" value="${i+1}"${id?'':' aria-current="true"'}><b aria-hidden="true">${i+1}</b>${U.farmLink(id)}
    <span class="spFacts"><span>${won} won, ${lost} lost</span> <span>${o.heats} heat${o.heats===1?'':'s'}</span>
    <span class="spPrize"><span>Prize</span> ${U.coin(C.awards[i])}</span>${tie?' <span class="spTie">'+tie+'</span>':''}${fate?` <span class="spFate ${up?'up':'down'}">${fate}</span>`:''}</span><i class="spPies" aria-hidden="true"></i></li>`;
}
// It is broad evening on day 1, and dark by the time the places are settled.
const evening=t=>t.over?3:min(2,floor((t.s.day-1)/2));
// The colours of that evening, to look at while the picture is on its way.
function wash(t){
  const {sky,soil}=A.looks[evening(t)],hex=c=>'#'+c.toString(16).padStart(6,'0');
  return `linear-gradient(${[[sky[0],0],[sky[2],.45],[sky[4],.75],[sky[6],1],[soil[3],1],[soil[1],1.5]].map(([c,at])=>hex(c)+' calc(var(--hedge)*'+at+')').join()})`;
}
let table=null;
function page(menu){
  const s=U.s,d=U.div??U.me().div,t=table=read(s,d);
  return `<div class="counterBody spRoom" tabindex="0" role="region" aria-label="Standings"><div class="spStage" style="background:${wash(t)}">
    <canvas class="spScene" aria-hidden="true"></canvas>
    <div class="spHead">
      <div class="spTitle cap"><h2 class="visuallyHidden">${C.division(d)} standings</h2>${U.leagueSelect(d,true)}<p>${news(t)}</p></div>
      <div class="spNav"><div class="counterTabs">${menu}</div>${U.ib('station:-1','x','Close and explore League Square','outline spClose')}</div>
    </div>
    <div class="spAir">${moves(t).map(([kind,words])=>`<span class="spMove cap ${kind}" aria-hidden="true">${words}</span>`).join('')}</div>
    <ol class="spSeats">${t.order.map((id,i)=>seat(t,id,i)).join('')}</ol>
    <p class="spRules">Level on wins? Heats won decide it, then races between those farms, then the preseason draw. On day 8, each farm races the one in the same place in ${C.division(d^1)}, and the two in 1st race for the trophy.</p>
  </div></div>`;
}

// ---- Pictures come from the art workers, and the last few are kept.
const store=new Map(),asked=new Set();
let live=null,busy=false;
const seen=new Set();
function keep(key,image){
  store.set(key,image);
  if(store.size<=70)return;
  for(const [k,im] of store){if(store.size<=70)break;if(!live?.needs.has(k)){store.delete(k);im.close?.()}}
}
function picture(kind,args,rank='urgent'){
  const key=kind+JSON.stringify(args);
  live.needs.add(key);
  const known=store.get(key);
  if(known){store.delete(key);store.set(key,known);return known}
  const paint=()=>(kind==='supper'?A:F).draw(args);
  if(!S.strict()){
    if(asked.has(key))return null;
    asked.add(key);
    if(S.order('supper:'+key,kind,()=>args,image=>{asked.delete(key);if(image)keep(key,image);else if(image===null)keep(key,paint());wake()},rank))return null;
    asked.delete(key);
    // Nobody to ask, so the page makes one itself each frame.
    if(busy)return null;
    busy=true;
  }
  const image=paint();
  keep(key,image);
  return image;
}

// ---- Where everything goes.
function plan(room){
  // The top bar changes height with the window and the size of the text.
  const bar=document.querySelector('.gameHud')?.getBoundingClientRect().bottom||0;
  room.parentElement.style.setProperty('--bar',max(0,round(bar))+'px');
  const stage=room.querySelector('.spStage'),canvas=stage.querySelector('.spScene'),ratio=window.devicePixelRatio||1;
  const k=max(1,round(sqrt(room.clientWidth*room.clientHeight*ratio*ratio/4e5))),q=k/ratio,box=stage.getBoundingClientRect();
  const w=ceil(stage.clientWidth/q),h=ceil(stage.clientHeight/q);
  const at=el=>{const r=el.getBoundingClientRect();return {x:(r.left-box.left)/q,y:(r.top-box.top)/q,w:r.width/q,h:r.height/q}};
  const seats=[...stage.querySelectorAll('.spSeat')].map(at),list=at(stage.querySelector('.spSeats')),head=at(stage.querySelector('.spHead')),first=seats[0],last=seats[7];
  const geo={w,h,q,k,seats,wide:last.x>first.x+first.w,cx:round(w/2)};
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  canvas.style.width=w*q+'px';canvas.style.height=h*q+'px';
  if(geo.wide){
    const top=round(list.y),air=top-head.y-head.h,tight=h*q<=540,u=geo.u=round(clamp(min(first.w/88,air/(tight?172:246)),.3,5)*200)/200;
    const edge=geo.edge=top-round(3*u),lip=geo.lip=round(15*u),back=geo.back=edge-lip;
    geo.hy=back-round(71*u);
    geo.table={x:round(list.x),y:back,w:round(list.w),h:round(list.y+list.h+10*u)-back,cuts:[...seats.map(s=>round(s.x-list.x)),round(list.w)]};
    geo.places=seats.map((s,i)=>({x:round(s.x+s.w/2),n:even((i<2?150:138)*u)}));
    const rope=max(back-round(227*u),round(head.y+head.h+3*u)),ends=[geo.table.x-1,geo.cx,geo.table.x+geo.table.w];
    geo.poles=ends.map((x,i)=>[i?i<2?x-round(4.5*u):x-round(8*u):x,rope-round(8*u),round(250*u)]);
    geo.ropes=[[ends[0]+4*u,geo.cx],[geo.cx,ends[2]-4*u]].map(([a,b])=>({a,b,y:rope,sag:(tight?12:30)*u,n:max(3,round((b-a)/(44*u))-1)}));
  }else{
    const row=min(...seats.map(s=>s.h)),left=list.x,u=geo.u=round(clamp(min(w/400,row/66),.4,4)*200)/200;
    geo.hy=round(list.y-6*u);geo.row=row;
    geo.table={x:round(left),y:round(list.y),w:round(list.w),h:round(list.h),cuts:[...seats.map(s=>round(s.y-list.y)),round(list.h)]};
    geo.places=seats.map((s,i)=>({x:round(left-min(left*.44,row*.5)),y:round(s.y+s.h-row*.1),n:even(min(row*1.42,left*1.5)*(i<2?1.08:1))}));
    geo.pies=[...stage.querySelectorAll('.spPies')].map(at);
    const rope=round(head.y+head.h+7*u),pole=geo.hy+round(30*u)-rope;
    geo.poles=[[round(2*u),rope-round(5*u),pole],[w-round(11*u),rope-round(5*u),pole]];
    geo.ropes=[{a:6*u,b:w-6*u,y:rope,sag:min(26*u,max(4,geo.hy-rope-30*u)),n:max(4,round(w/(44*u))-1)}];
  }
  geo.bulbs=geo.ropes.flatMap(r=>Array.from({length:r.n},(_,i)=>{const t=(i+1)/(r.n+1);return [round(r.a+(r.b-r.a)*t),round(r.y+4*t*(1-t)*r.sag+10*geo.u)]}));
  return geo;
}
// The captions hang over the chairs they are about.
function pin(stage,geo){
  for(const el of stage.querySelectorAll('.spMove')){
    if(!geo.wide){el.style.cssText='';continue}
    const up=el.classList.contains('up'),[a,b]=up?el.classList.contains('final')?[0,0]:[0,1]:[6,7],x=(geo.places[a].x+geo.places[b].x)/2*geo.q;
    const half=el.offsetWidth/2+geo.table.x*geo.q,y=(geo.back-(up?132:55)*geo.u)*geo.q;
    el.style.cssText='left:'+clamp(x,half,geo.w*geo.q-half).toFixed(1)+'px;top:'+y.toFixed(1)+'px';
  }
}
// ---- The flock. Whoever is going up is delighted, and whoever is going down is
// not, but nobody minds before the first race. They blink and look round.
function flock(geo,t,m,before){
  const k=A.looks[m],{s,d,order,raced}=t;
  return order.map((id,i)=>{
    const b=s.birds[s.owners[id].roster[0]],p=geo.places[i],up=raced&&(rises(d)?i<2:!i),down=falls(d)&&i>5,sad=down&&raced,wide=geo.wide;
    if(!b)return null;
    const turn=wide?i<1?.12:down?-.5:i%2?.34:-.34:down?.7:.95,n=!wide&&down?even(p.n*.84):p.n;
    const pose=v=>({elevation:wide?.04:.14,pivot:.8,yaw:v===2?wide?-turn*1.1:turn-.75:turn,...(up?{action:'emote',frame:v?3:2,expression:'happy'}:{action:'idle',frame:0,expression:v===1?'asleep':sad?'sad':undefined})});
    const look={shade:k.shade,light:k.light,rim:[{from:[-.3,-.9],color:0xffd27a,width:n>150?4:3,power:.25+.65*k.lamp,inner:.4},{from:[.8,-.1],color:k.rim,width:2,power:.4,inner:.2}]};
    // Whoever has sat down already stays sat down.
    return {since:before?.[i]?.since,who:S.likeness(b),x:p.x,y:wide?geo.back+round((i<1?9:i<2?15:down?51:25)*geo.u):p.y-(down?round(17*geo.u):round(8*geo.u)),n,pose,look,up,i};
  });
}
const sprite=(a,v,rank)=>picture('finale',['bird',a.who,a.pose(v),a.n,a.look],rank);

// ---- Everything that keeps still is put together once. After that only the
// places where a bird has moved or a pie is landing are painted again.
function gather(){
  const L=live,{geo,t,m}=L,{w,h,u,cx,hy,wide,table:tb}=geo,you=t.order.indexOf(0),P=(...a)=>picture('supper',a);
  const kinds=t.order.map((_,i)=>(rises(t.d)?i<2:!i)?min(i,1):falls(t.d)&&i>5?3:2);
  const ph=wide?max(4,round(8*u)):max(3,min(round(8*u),floor((geo.row-16*u)/7))),pw=round(ph*3.4);
  const art={kinds,ph,pw,sky:P('sky',w,u,{cx,hy,h,bulbs:geo.bulbs},m),land:P('land',w,h,u,{cx,hy,wide},m),
    cloth:wide?P('front',tb.w,tb.h,u,geo.lip,tb.cuts,you,m):P('along',tb.w,tb.h,u,tb.cuts,you,m),
    bulb:P('bulb',u),pole:P('pole',geo.poles[0][2],u,m),pie:P('pie',pw,ph,false),lid:P('pie',pw,ph,true),plate:P('plate',round(pw*1.2),max(3,round(ph*1.1)))};
  if(wide)art.jar=P('jar',u);
  for(const n of new Set(kinds))if(n<3||!wide)art['seat'+n]=n<3?P('chair',n,wide?u:u*.62,m,!wide):P('bucket',u*.8,m);
  return Object.values(art).every(Boolean)?art:null;
}
function backdrop({sky,land,pole,bulb}){
  const {geo}=live,{w,h,u,hy}=geo,c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});
  c.width=w;c.height=h;
  if(!g)return null;
  g.imageSmoothingEnabled=false;
  // The land's own skyline stands in front of the sky.
  g.drawImage(sky,0,0);g.drawImage(land,0,h-land.height);g.drawImage(sky,0,0,w,hy,0,0,w,hy);
  const line=land.height-(h-hy);
  g.drawImage(land,0,0,w,line,0,hy-line,w,line);
  for(const [x,y] of geo.poles)g.drawImage(pole,round(x),round(y));
  g.fillStyle='#1a0f22';
  for(const r of geo.ropes)for(let x=round(r.a);x<r.b;x++){const p=(x-r.a)/(r.b-r.a);g.fillRect(x,round(r.y+4*p*(1-p)*r.sag),1,max(1,round(1.6*u)))}
  for(const [x,y] of geo.bulbs)g.drawImage(bulb,round(x-bulb.width/2),round(y-10*u));
  return c;
}
// What each place looks like at this moment: which picture of the bird, how far
// up it has come, and where its pies have got to.
function moment(i,time,calm){
  const L=live,{geo,t,art,actors}=L,{u,wide}=geo,a=actors[i],wins=t.s.owners[t.order[i]].wins,now={pies:[],rise:0};
  if(a){
    // Each bird keeps its own time.
    const beat=time*.9+i*1.37,still=sprite(a,0),v=calm?0:a.up?floor(time*2.4+i*.5)%2:beat%3.1<.13?1:beat%7.3>5.6?2:0;
    now.bird=v?sprite(a,v,'ahead')||still:still;
    if(now.bird){
      a.since??=time;
      const f=calm||!wide?1:clamp((time-a.since)/.24);
      now.rise=round((1-f)*(1-f)*a.n*.7);
    }
  }
  for(let n=0;n<wins;n++){
    const s=time-.12-n*.085-i*.035,f=clamp(s/.2);
    if(!L.fresh||s>.3)now.pies.push(0);
    else if(f>0)now.pies.push(round(f<1?-(1-f*f)*30*u:-sin((s-.2)/.1*PI)*1.4*u));
  }
  return now;
}
function serve(g,box,shown){
  const {geo,t,art,actors,back}=live,{u,wide,table:tb}=geo,{kinds,ph,pw}=art,put=(im,x,y)=>g.drawImage(im,round(x),round(y)),[X,Y,W,H]=box;
  g.save();g.beginPath();g.rect(X,Y,W,H);g.clip();
  g.drawImage(back,X,Y,W,H,X,Y,W,H);
  const near=i=>wide?abs(geo.places[i].x-X-W/2)<W/2+geo.places[i].n/2:abs(geo.places[i].y-Y-H/2)<H/2+geo.places[i].n;
  shown.forEach(({bird,rise},i)=>{
    if(!near(i))return;
    const p=geo.places[i],c=art['seat'+kinds[i]],a=actors[i];
    if(wide){if(c)put(c,p.x-c.width/2,geo.back+6*u-c.height)}
    else if(kinds[i]===3)put(c,p.x-c.width/2,p.y-c.height+3*u);
    else put(c,p.x-c.width/2-3*u,p.y-c.height+5*u);
    if(!bird)return;
    // Nobody shows below the table, not even on the way up to their seat.
    const x=round(a.x-a.n/2),y=round(a.y-a.n*.8+rise),high=wide?min(a.n,round(geo.edge)-y):a.n;
    if(high>0)g.drawImage(bird,0,0,a.n,high,x,y,a.n,high);
  });
  put(art.cloth,tb.x,tb.y);
  shown.forEach(({pies},i)=>{
    if(!near(i))return;
    const {x,y}=stack(i);
    put(art.plate,x-art.plate.width/2,y-art.plate.height/2);
    pies.forEach((off,n)=>{const im=n===t.s.owners[t.order[i]].wins-1?art.lid:art.pie;put(im,x-pw/2,y+1-im.height-n*ph+off)});
  });
  if(wide)for(const [i,on] of [[1,rises(t.d)],[0,!rises(t.d)],[5,falls(t.d)]])if(on)put(art.jar,tb.x+tb.cuts[i+1]-14*u,geo.edge-42*u);
  g.restore();
}
function stack(i){
  const {geo}=live,{u}=geo,s=geo.pies?.[i];
  return s?{x:s.x+s.w/2,y:s.y+s.h-2*u}:{x:geo.places[i].x+27*u,y:geo.edge-3*u};
}
// Paints what has changed, and says whether anything is still to come.
function paint(now){
  busy=false;
  const L=live,{canvas,geo,actors}=L,g=canvas.getContext('2d',{alpha:false}),calm=!!U.prefs.calm||S.strict();
  if(!g)return true;
  const art=L.art??=gather(),waiting=actors.filter(a=>a&&!sprite(a,0)).length;
  if(!art)return false;
  // Most of the birds come with everything else. Late ones sit down as they arrive.
  if(waiting&&now-L.asked<700&&!L.start)return false;
  L.back??=backdrop(art);
  if(!L.back)return true;
  if(!L.start){L.start=now;canvas.closest('#counter')?.classList.add('set')}
  const time=calm?99:(now-L.start)/1000,shown=geo.places.map((_,i)=>moment(i,time,calm));
  g.imageSmoothingEnabled=false;
  if(!L.shown)serve(g,[0,0,geo.w,geo.h],shown);
  else shown.forEach((s,i)=>{
    const was=L.shown[i],a=actors[i],p=stack(i),{u}=geo,{ph,pw}=art,tidy=(x,y,w,h)=>{const l=max(0,floor(x)),t=max(0,floor(y));return [l,t,min(geo.w,ceil(x+w))-l,min(geo.h,ceil(y+h))-t]};
    if(a&&(s.bird!==was.bird||s.rise!==was.rise))serve(g,tidy(a.x-a.n/2,a.y-a.n*.8,a.n,a.n*1.05),shown);
    if(String(s.pies)!==String(was.pies))serve(g,tidy(p.x-pw*.7,p.y-8.2*ph-32*u,pw*1.4,9*ph+34*u),shown);
  });
  L.shown=shown;
  return calm&&!waiting;
}
let raf=0,rest=0;
function wake(){if(live&&!raf){clearTimeout(rest);raf=requestAnimationFrame(tick)}}
function tick(now){
  raf=0;
  if(!live)return;
  if(!live.canvas.isConnected){live=null;return}
  const hidden=document.hidden||!!document.getElementById('popup')?.open,done=!(live.start&&hidden)&&paint(now);
  if(done||document.hidden||!(live.start||asked.size||busy))return;
  // Smooth while the birds sit down and the pies land. After that, a few looks
  // a second are enough to catch a blink.
  if(!live.start||now-live.start<1700)return wake();
  clearTimeout(rest);rest=setTimeout(wake,hidden?300:70);
}
function mount(){
  const room=document.querySelector('#counter.supper .spRoom'),canvas=room?.querySelector('.spScene');
  if(!canvas?.getContext||!table)return;
  const t=table,key=[t.s.season,t.d,...t.order.map(id=>id+':'+t.s.owners[id].wins),t.s.owners[0].farm].join(),again=live?.key===key&&live.start?live:null;
  const m=evening(t);
  live={canvas,t,m,key,room,needs:new Set(),fresh:again?again.fresh:t.raced&&!seen.has(key),start:again?.start||0,asked:performance.now()};
  // Rows that scroll up go behind the top bar, not through it.
  room.onscroll=()=>room.parentElement.classList.toggle('scrolled',room.scrollTop>4);
  live.geo=plan(room);live.actors=flock(live.geo,t,m,again?.actors);
  if(live.start)room.parentElement.classList.add('set');
  pin(room,live.geo);seen.add(key);
  if(!paint(performance.now()))wake();
}
let late=0;
function fit(){
  if(!live?.canvas.isConnected)return;
  Object.assign(live,{needs:new Set(),art:null,back:null,shown:null,geo:plan(live.room)});
  live.actors=flock(live.geo,live.t,live.m,live.actors);pin(live.room,live.geo);
  // A new size clears the canvas, so paint again at once if the pictures are here.
  if(!paint(performance.now()))wake();
}
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(fit)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
document.fonts?.ready?.then(fit);
C.supper={page,mount,describe:()=>live?.canvas.isConnected?{division:live.t.d,evening:live.m,ready:!!live.start,wide:live.geo.wide,order:live.t.order,seated:live.actors.filter(a=>a?.since!==undefined).length}:null};
})();
