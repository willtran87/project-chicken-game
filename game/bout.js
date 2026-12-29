// How a mini game begins and ends. It begins in standing wheat: the birds mow the
// name of the event into it, then everybody runs through and leaves the field
// they will play on. When time is up each of them mows a strip as long as their
// score, and whoever is still going runs on into the light, where they are
// carried home. The clock here is the clock of the music: design/mix-games.cjs.
(() => {
'use strict';
const C=CTL,U=C.ui,M=C.mown,S=C.studio,{clamp,mix}=M,{hash}=C.countyArt;
const {abs,ceil,floor,max,min,round,sin,hypot,PI}=Math;
// The name is there at STRUCK, the flock comes at RUN and the count at LEAD.
const STRUCK=1.2,RUN=1.6,LEAD=2.4;
// The field changes at PAN, the last of the others stops at CLEAR.
const PAN=.38,GO=.62,CLEAR=2.15,HOME=2.9;
const gold='#ffe9b0';
const moves=()=>!U.prefs.calm&&!U.prefs.instant&&!S.strict();
const run=k=>C.obstacleField.posture('run',k%10);
const edges=v=>({x0:-v.ox/v.u,x1:v.W+v.ox/v.u,y0:-v.oy/v.u,y1:v.H+v.oy/v.u});
const plain={cut:[],chalk:[],pools:[],crowd:[]};

// ---- The name, as something to be mown. How far inside its outline each point
// is comes from two passes over the drawn letters.
const names=new Map();
function spell(up,name){
  const key=up+name;
  if(names.has(key))return names.get(key);
  const W=up?400:720,middle=up?300:206,words=name.split(' '),rows=words.length<2?[name]:words.length===2?words:[words[0],words.slice(1).join(' ')];
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),face=n=>n+'px Coop, serif';
  g.font=face(100);
  const size=floor(min(up?124:168,100*(W-(up?34:70))/max(...rows.map(t=>g.measureText(t).width)))),step=round(size*.98),high=step*rows.length+round(size*.3),top=round(middle-high/2);
  c.width=W;c.height=high;
  g.font=face(size);g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#000';
  const lines=rows.map((text,i)=>{const y=round(size*.86)+i*step,w=g.measureText(text).width;g.fillText(text,W/2,y);return {x0:(W-w)/2,x1:(W+w)/2,y:top+y,top:top+y-round(size*.86),h:step+(i===rows.length-1?round(size*.3):0)}});
  const px=g.getImageData(0,0,W,high).data,n=W*high,inside=new Float32Array(n),outside=new Float32Array(n);
  for(let i=0;i<n;i++){const on=px[i*4+3]>127;inside[i]=on?99:0;outside[i]=on?0:99}
  for(const d of [inside,outside]){
    const near=(p,q,k)=>{if(q>=0&&q<n&&d[q]+k<d[p])d[p]=d[q]+k};
    for(let p=0;p<n;p++){near(p,p-1,1);near(p,p-W,1);near(p,p-W-1,1.4);near(p,p-W+1,1.4)}
    for(let p=n-1;p>=0;p--){near(p,p+1,1);near(p,p+W,1);near(p,p+W+1,1.4);near(p,p+W-1,1.4)}
  }
  let data='';
  for(let y=0;y<high;y+=2)for(let x=0;x<W;x+=2){const p=y*W+x;data+=String.fromCharCode(64+round(4*clamp(inside[p]-outside[p]+1.4,-7,7)))}
  const made={lines,size,middle,foot:top+high,scene:{...plain,stand:.55,cut:[['glyphs',0,top,2,ceil(W/2),data]]}};
  // Until the typeface is here the letters are somebody else's.
  if(!document.fonts||document.fonts.check(face(size)))names.set(key,made);
  return made;
}

// ---- The opening.
let start=null;
const bands=v=>v.tall?7:5;
function begin(cv,{name,note='',birds,root,then}){
  start=null;glow=false;
  if(!moves())return false;
  start={cv,name,note,birds,root,then,t:0,late:0};
  root?.classList.add('opening');
  C.score.stage('open');
  return true;
}
const opening=cv=>!!start&&start.cv===cv;
function ready(cv,name,birds=[]){
  const v=M.view(cv);
  M.warm(cv,birds.map((b,i)=>[b,mower(v,spell(v.tall,name)),i?'theirs':'mine',[0,2,4,6,8].map(run)]));
  return M.have(cv,plain,spell(v.tall,name).scene);
}
const mower=(v,s)=>round(min(v.tall?96:128,s.size*.92));
// A field is painted for one size, so a phone that is turned needs another.
function turned(o,cv){
  const size=cv.width+'x'+cv.height,was=o.size;
  o.size=size;return was!==size;
}
// Time passes, unless the field is still being painted.
function tick(cv,ms){
  if(!opening(cv))return;
  const o=start;
  if(turned(o,cv))o.late=0;
  if(o.late<900&&!M.have(cv,plain,spell(M.view(cv).tall,o.name).scene)){o.late+=ms;return}
  const was=o.t;
  o.t+=ms/1000;
  C.score.stage('open',o.t);
  if(was<STRUCK&&o.t>=STRUCK){U.sfx('thud');shake(cv,7)}
  if(o.t>=LEAD)done();
}
function done(){
  const o=start;
  if(!o)return;
  start=null;o.root?.classList.remove('opening');
  o.then?.();
}
// Something heavy has just happened.
function shake(cv,n){
  if(!moves()||!cv.animate)return;
  cv.animate([{transform:'translate(0,'+n+'px) scale(1.018)'},{transform:'translate(-'+n*.5+'px,-'+n*.4+'px) scale(1.012)'},{transform:'none'}],{duration:260,easing:'ease-out'});
}
// `paint` draws the event. While it is opening, the wheat is still in the way.
function over(cv,paint){
  if(!opening(cv))return paint();
  const o=start,{t}=o,v=M.view(cv),{x0,x1,y0,y1}=edges(v),s=spell(v.tall,o.name);
  // The event is drawn even while the wheat hides it, to have its birds ready.
  M.under(paint,t<STRUCK);
  const f=M.begin(cv,s.scene,t),layers=[],size=mower(v,s);
  if(!f)return;
  if(t<RUN){
    layers.push([plain,null,min(1,t/.24)]);
    // One bird to a line, each a little ahead of what has been cut.
    const cut=[];
    s.lines.forEach((l,i)=>{
      const from=l.x0-size*.7,to=l.x1+size*.7,u=clamp((t-.1-i*.07)/(STRUCK-.2-i*.07)),x=t<STRUCK?mix(from,to,u):to+(t-STRUCK)*560;
      cut.push([x0,l.top,(t<STRUCK?x:x1)-x0,l.h]);
      if(u>0&&x<x1+size)f.bird(o.birds[i%o.birds.length],x,l.y+size*.06,{size,side:i?'theirs':'mine',slot:'mower'+i,pose:run(floor(t*18+i*3)&~1)});
      if(u>0&&u<1)f.over(()=>{M.chaff(f.box,v,x-size*.2,l.y,{time:t,n:16,dir:-1,wide:86,high:46,seed:i});M.chaff(f.box,v,x,l.y-size*.3,{time:t+.3,n:10,dir:0,wide:44,high:40,seed:i+4})});
    });
    layers.push([s.scene,cut,min(1,t/.24)]);
    if(t>=STRUCK){
      f.over(()=>burst(f,s,t-STRUCK));
      if(o.note)f.say('note',o.note,v.W/2,s.foot+(v.tall?22:14),'btNote');
    }
  }else{
    // Everyone at once, a strip each, and the field is behind them.
    const n=bands(v),high=(y1-y0)/n,left=[];
    for(let i=0;i<n;i++){
      const u=(t-RUN-.13*hash(i,4,9))/(LEAD-RUN-.16),x=mix(x0-90,x1+130,u),y=y0+high*i;
      left.push([max(x0,x),y,x1-max(x0,x),high]);
      if(x>=x1+100)continue;
      f.bird(o.birds[(i*3+1)%o.birds.length],x,y+high*.86,{size:round(high*1.18),side:i%2?'theirs':'mine',slot:'flock'+i,pose:run(floor(t*18+i*3)&~1)});
      f.over(()=>M.chaff(f.box,v,x-20,y+high*.8,{time:t+i*.2,n:12,dir:-1,wide:100,high:50,seed:i}));
    }
    layers.push([s.scene,left]);
  }
  f.show({layers});
}
function burst(f,s,age){
  if(age>.7)return;
  const {v}=f;
  for(let i=0;i<70;i++){
    const l=s.lines[i%s.lines.length],r=hash(i,3,1),q=hash(i,3,2),x=mix(l.x0,l.x1,r)+(r-.5)*150*age,y=l.y-s.size*.4*q-(120+160*q)*age+330*age*age;
    f.box(['#fff0c4','#f0cf90','#d9ae6c'][i%3],v.X(x),v.Y(y),(2+q*2)*v.u,(1.6+q)*v.u);
  }
}

// ---- The end. `rows` are {birds, name, won, share, text}: how far each of them
// gets, from 0 to 1, and what to say about it from 0 to 1 of the way there.
let end=null,raf=0,glow=false;
const lanes=(up,n)=>M.kept('tally'+up+n,()=>{
  const at=up?Array.from({length:n},(_,i)=>(n>2?276:330)+i*(n>2?116:170)):Array.from({length:n},(_,i)=>n>2?112+i*86:156+i*150),r=up?28:26;
  return {at,r,from:up?66:150,to:up?262:560,size:up?92:n>2?98:128,scene:{...plain,cut:at.map(y=>['strip',-900,y,1700,y,r])}};
});
// Have the last field waiting.
const soon=(cv,n)=>{if(moves())M.have(cv,plain,lanes(M.view(cv).tall,n).scene)};
function finish(cv,{rows,shout='Time!',root,wash=true},then){
  stop();glow=false;
  if(!moves()||!cv?.isConnected){then();return false}
  const last=document.createElement('canvas');
  last.width=cv.width;last.height=cv.height;last.getContext('2d').drawImage(cv,0,0);
  // Four close scores would all stop in a heap, so the gaps are drawn wider than
  // they are. The order and the numbers are the real ones.
  const least=min(...rows.map(r=>r.share)),wide=least<1?clamp(.42/(1-least),1,3):1;
  rows=rows.map(r=>({...r,real:r.share,share:max(0,1-(1-r.share)*wide)}));
  // So the numbers are read off the field: birds that are level show the same one,
  // and each arrives at its own score where it stops.
  const marks=[[0,0],...rows.filter(r=>r.share).map(r=>[r.share,r.real]).sort((a,b)=>a[0]-b[0])];
  const worth=far=>{const i=marks.findIndex(m=>m[0]>=far),[x1,y1]=marks[i],[x0,y0]=marks[i-1]||[0,0];return x1>x0?mix(y0,y1,(far-x0)/(x1-x0)):y1};
  end={cv,rows,worth,shout,root,wash,then,last,t:0,late:900,size:cv.width+'x'+cv.height,from:performance.now(),now:performance.now(),told:new Set()};
  root?.classList.add('tallying');
  C.score.stage('tally');U.sfx('bell');shake(cv,10);
  // Whoever was still tapping when time was called does not skip this by mistake.
  const press=e=>{
    if(e.type==='keydown'&&(e.key==='Tab'||e.repeat))return;
    e.stopPropagation();e.preventDefault();
    if(e.type==='pointerdown')hush();
    enough();
  };
  // On the document, because the button that had the keyboard may just have gone.
  for(const name of ['pointerdown','keydown'])document.addEventListener(name,press,true);
  end.quiet=()=>{for(const name of ['pointerdown','keydown'])document.removeEventListener(name,press,true)};
  tally();raf=requestAnimationFrame(frame);
  return true;
}
function frame(now){
  raf=0;
  if(!end)return;
  if(!end.cv.isConnected)return stop();
  const gone=min(100,max(0,now-end.now));end.now=now;
  if(turned(end,end.cv))end.late=0;
  if(end.late<900&&!M.have(end.cv,plain,lanes(M.view(end.cv).tall,end.rows.length).scene))end.late+=gone;
  else end.t+=gone/1000;
  if(end.t>=HOME)return skip();
  C.score.stage('tally',end.t);
  tally();raf=requestAnimationFrame(frame);
}
function stop(){
  if(!end)return;
  const e=end;
  end=null;cancelAnimationFrame(raf);raf=0;e.quiet();e.root?.classList.remove('tallying');
}
const enough=()=>{if(performance.now()-end?.from>700)skip()};
// A press that skips is over once it has. The click it goes on to make would land
// on whatever the skip has just uncovered.
function hush(){
  const done=()=>{window.removeEventListener('click',eat,true);window.removeEventListener('pointerdown',done,true)};
  const eat=e=>{done();if(e.isTrusted&&e.detail){e.stopPropagation();e.preventDefault()}};
  window.addEventListener('click',eat,true);window.addEventListener('pointerdown',done,true);
}
function skip(){
  if(start)return done();
  if(!end)return;
  const {then,wash}=end;
  stop();glow=wash;then();
}
const once=(key,go)=>{if(!end.told.has(key)){end.told.add(key);go()}};
function tally(){
  const {cv,rows,worth,t,last,shout,wash}=end,v=M.view(cv),up=v.tall,L=lanes(up,rows.length),f=M.begin(cv,L.scene,t);
  if(!f)return;
  const {g}=f,q=clamp((t-GO)/(CLEAR-GO)),cut=[],k=clamp((t-PAN)/.26),pan=1-k*k*(3-2*k);
  // The last moment of the game holds, and then the next field along slides in.
  if(pan===1){
    g.setTransform(1,0,0,1,0,0);g.drawImage(last,0,0,v.w,v.h);
    f.say('shout',shout,v.W/2,up?330:205,'btShout');f.show({layers:[]});
    return;
  }
  rows.forEach((row,i)=>{
    const y=L.at[i],far=min(row.share,q),stopped=q>=row.share&&!row.won,away=row.won?max(0,t-CLEAR+.06):0,pair=row.birds.length>1,x=mix(L.from+(pair?L.size*.4:0),L.to,far)+away*760+away*away*900;
    cut.push([-900,y-L.r-6,900+x,2*L.r+12]);
    row.birds.slice(0,2).forEach((b,j)=>f.bird(b,x-(pair?j*L.size*.5:0),y+L.size*.1-(pair?j*5:0),{size:L.size,side:i?'theirs':'mine',slot:'tally'+i+j,
      pose:stopped?{action:'idle',frame:floor(t*2+i)%4*2,yaw:.7}:run(floor(t*(row.won?17:15)+i*3+j*4)&~1)}));
    if(!stopped&&q>0)f.over(()=>M.chaff(f.box,v,x-L.size*.1,y+4,{time:t+i*.3,n:row.won&&away?18:9,dir:-1,wide:away?120:60,high:away?46:26,seed:i}));
    f.say('who'+i,row.name,up?12:74,up?y-L.size*.62:y-3,'btWho'+(up?' left':'')+(i?'':' mwYou'));
    if(q>0){
      const text=row.text(far<row.share?worth(far)/row.real:1);
      // Whoever runs on leaves their score where they earned it.
      if(text)f.say('sum'+i,text,min(x,L.to)+L.size*.46,y-8,'btSum'+(row.won?' won':''));
    }
    if(stopped)once('stop'+i,()=>U.sfx('step'));
    if(away)once('away',()=>{U.sfx('cheer');shake(cv,6)});
  });
  // The light they are running into.
  const lit=wash?clamp((t-2.2)/(HOME-2.24)):0;
  if(lit)f.over(()=>{
    const from=g.createLinearGradient(v.w,0,0,0),a=n=>'rgba(255,233,176,'+clamp(n).toFixed(3)+')';
    from.addColorStop(0,a(lit*1.9));from.addColorStop(.5,a(lit*lit*1.6));from.addColorStop(1,a(lit**3));
    g.fillStyle=from;g.fillRect(0,0,v.w,v.h);
  });
  g.setTransform(1,0,0,1,0,0);
  f.show({layers:[[plain,null],[L.scene,cut]]});
  if(pan>0){
    // Along the row to the next field. What has just been painted comes in from
    // the right as the game goes out to the left.
    const next=end.next||=document.createElement('canvas'),x=round(pan*v.w);
    next.width=v.w;next.height=v.h;next.getContext('2d').drawImage(cv,0,0);
    g.drawImage(next,x,0);g.drawImage(last,x-v.w,0,v.w,v.h);
  }
}

C.bout={LEAD,hush,begin,opening,standing:cv=>M.have(cv,plain),ready,tick,over,finish,soon,stop,skip,enough,shake,moves,
  ending:()=>!!end,
  // Whether whoever comes next is being run into out of the light.
  lit:()=>glow,dim(){glow=false},
  // Leave the opening without waiting for it.
  drop(){if(start){start.root?.classList.remove('opening');start=null}},
  describe:()=>start?{part:'opening',seconds:start.t,name:start.name}:end?{part:'tally',seconds:end.t,rows:end.rows.map(({name,share,won,text})=>({name,share,won,score:text(1)}))}:null};
})();
