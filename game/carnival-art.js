// The party games share the league's scenery and jointed chicken poses.
(()=>{
'use strict';
const C=CTL,D=C.carnival,{sin,cos,PI,round,floor,ceil,min,max,abs}=Math;
const colors=['#1559a4','#b02e22','#72349b','#086447'];
const ink='#361c23',paper='#fff4cb',gold='#ffce44';
function surface(cv,w,h){
  const g=cv.getContext('2d');
  g.setTransform(cv.width/w,0,0,cv.height/h,0,0);g.imageSmoothingEnabled=false;
  g.clearRect(0,0,w,h);
  return g;
}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function disk(g,x,y,r,c,ry=r){
  g.fillStyle=c;g.beginPath();g.ellipse(round(x),round(y),r,ry,0,0,PI*2);g.fill();
}
function line(g,x,y,u,v,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
}
function label(g,text,x,y,size=14,bg=ink,fg=paper){
  g.font=size+'px Coop, sans-serif';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(text).width+9;
  rect(g,x-w/2-1,y-size/2-3,w+2,size+6,ink);
  rect(g,x-w/2,y-size/2-2,w,size+3,bg);
  g.fillStyle=fg;g.fillText(text,round(x),round(y));
}
function spark(g,x,y,t,s=1){
  for(let i=0;i<7;i++){
    const a=PI*2*i/7,r=(8+24*t)*s;
    rect(g,x+cos(a)*r,y+sin(a)*r-9*t,4*(1-t)+1,4*(1-t)+1,i%2?'#fffad0':gold);
  }
}
function bird(g,p,x,y,size){
  const pic=C.sprite(p.bird,{action:'idle',yaw:1.26,elevation:.24,resolution:96,span:133,pivot:.8,shadow:false});
  g.drawImage(pic,round(x)-size/2,round(y)-size*.8,size,size);
}
// ---- The five games, out in the same field of wheat as the Olympics. The
// numbers are the game's own. These only decide where in the field they are.
const M=C.mown,G=C.obstacleField,{clamp,mix}=M;
const still=()=>!!C.ui.prefs.calm;
const oaks={wide:[['oak',2,190,1.9],['oak',716,214,2],['oak',716,440,1.9]],tall:[['oak',398,250,1.5],['oak',2,700,1.7]]};
const scene=(key,up,make)=>M.kept('live'+key+up,()=>({chalk:[],pools:[],crowd:up==='short'?[]:up==='tall'?M.flock(664,24,376,9,{size:44}):[22,612].flatMap(x=>M.flock(386,x,x+86,3,{rows:2})),...make()}));
const own=p=>p.id?'theirs':'mine';
// What a player just did, over the bird that did it.
function burst(f,p,t,x,y){
  const age=(t-p.flash)/29;
  if(age<0||age>=1)return;
  if(p.good&&!still())f.over((g,{X,Y,u})=>{
    for(let i=0;i<9;i++){
      const a=PI*2*i/9,r=(10+34*age),w=(4*(1-age)+1)*u;
      f.box(i%2?'#fffad0':gold,X(x+cos(a)*r),Y(y+sin(a)*r*.8),w,w);
    }
  });
  f.say('burst'+p.id,p.effect,x,y-16*(still()?0:age),p.good?'mwGood':'mwLost');
}
const who=(f,p,x,y)=>f.say('who'+p.id,(p.key?'P'+(p.id+1):p.name),x,y,'mwP'+p.id);
const disc=(f,c,x,y,r)=>{const n=max(1,round(r*f.u));for(let j=-n;j<=n;j++){const w=round(Math.sqrt(max(0,n*n+n*.6-j*j)));f.box(c,f.X(x)-w,f.Y(y)+j,2*w+1,1)}};
const idle=(t,i)=>still()?0:floor(t/34+i*1.3)%4*2;
const layouts={
  worms:{
    wide:{size:104,reach:70,r:32,holes:[[246,306],[246,182],[474,182],[474,306]],hub:[360,240,46],cue:[360,240],worm:3},
    tall:{size:82,reach:58,r:27,holes:[[128,492],[128,352],[272,352],[272,492]],hub:[200,422,40],cue:[200,422],worm:2.5}
  },
  obstacles:{
    wide:{size:74,x:152,r:18,px:4.6,end:800,lanes:[330,267,204,141],cue:[440,110]},
    tall:{size:72,x:74,r:19,px:3.2,end:460,lanes:[548,468,388,308],cue:[230,274]}
  },
  flight:{
    wide:{size:88,k:1.12,base:326,top:96,r:50,xs:[120,280,440,600]},
    tall:{size:70,k:1.62,base:546,top:228,r:38,xs:[52,151,249,348]}
  },
  relayRace:{
    wide:{size:74,x0:142,x1:578,from:210,span:300,r:18,lanes:[330,267,204,141],cue:[58,300]},
    tall:{size:72,x0:46,x1:354,from:92,span:216,r:19,lanes:[548,468,388,308],cue:[200,262]}
  },
  tug:{
    wide:{size:134,mid:360,row:276,at:[88,190],strip:58,edge:60,shift:1.4,sums:[[150,128],[570,128]],cue:[360,128]},
    tall:{size:86,mid:200,row:450,at:[54,124],strip:44,edge:22,shift:.8,sums:[[84,276],[316,276]],cue:[200,320]}
  }
};
function garden(f,l,s,t){
  const c=D.cue(s),show=t>=c.show;
  for(const p of s.players){
    const i=p.id,[x,y]=l.holes[i],dir=i<2?-1:1,peck=t-p.last<12,u=(t-p.last)/12,bx=x+dir*(l.reach-(peck?sin(u*PI)*l.reach*.36:0));
    if(show&&p.spent!==c.start){
      if(c.trap){
        f.fall('plain',(g,{X,Y,u})=>{g.beginPath();g.ellipse(X(x),Y(y-20),13*u,28*u,0,0,2*PI);g.fill()});
        f.put(y,()=>{
          for(let j=0;j<9;j++){const a=PI*2*j/9;disc(f,'#33140f',x+19*cos(a),y-9+17*sin(a),3.4)}
          disc(f,'#33140f',x,y-9,16);disc(f,'#d8342c',x,y-9,13);disc(f,'#ff7a55',x-4,y-14,3.4);
          for(let j=-7;j<=7;j++)for(const k of [-1,1])f.box('#fff6da',f.X(x+j)-2*f.u,f.Y(y-9+j*k)-1.6*f.u,4*f.u,3.4*f.u);
        });
      }else C.wormGarden.crawl(f,x,y,t/20,{gold:c.gold,size:l.worm*min(1,.4+(t-c.show)/9),order:y-30});
    }else if(!show)f.put(y-30,()=>{for(let j=0;j<4;j++)disc(f,j%2?'#d8ae80':'#855234',x-12+j*8,y-4+sin(t*.18+j)*3,2.4)});
    f.bird(p.bird,bx,y+l.size*.1,{size:l.size,side:own(p),slot:'live'+i,long:.8,pose:peck?{action:'interact',frame:min(5,floor(u*6)),frames:6,yaw:-dir*1.2}:{action:'idle',frame:idle(t,i),yaw:-dir*1.1}});
    who(f,p,x+dir*l.reach*1.1,y+l.size*.34);
    if(p.chain>=2)f.say('chain'+i,'×'+p.chain,x+dir*l.reach*1.1,y-l.size*.62,'mwGood');
    burst(f,p,t,x,y-l.size*.44);
  }
  if(show)f.say('cue',c.trap?'Wait':c.gold?'×2':'Peck',...l.cue,'mwCue'+(c.trap?' stop':''));
}
garden.scene=l=>({cut:[['spot',...l.hub],...l.holes.flatMap(([x,y],i)=>[['strip',x+(i<2?-1:1)*(l.reach+16),y,x,y,l.r],['strip',x,y,l.hub[0]+(x-l.hub[0])*.3,l.hub[1]+(y-l.hub[1])*.3,7]])],
  chalk:[['ring','fffbea',2.2,l.hub[0],l.hub[1]+3,l.hub[2]-8]],pools:l.holes.map(([x,y])=>['mud',x,y,l.r*.95,l.r*.62])});
garden.poses=(l,p)=>[{action:'interact',frames:6,yaw:p.id<2?1.2:-1.2}].flatMap(q=>[0,1,2,3,4,5].map(frame=>({...q,frame})));

// Bales and barrels come rolling down the lane, and nobody else is going to move.
function hurdles(f,l,s,t){
  const c=D.cue(s);
  for(const p of s.players){
    const y=l.lanes[p.id],h=D.height(p,t),stumble=t-p.flash<15&&!p.good,kick=stumble?floor((t-p.flash)/2):0,u=(t-p.jump)/42;
    for(const gate of s.cues){
      const x=l.x+(gate.hit-t)*l.px;
      if(x<-30||x>l.end+20)continue;
      const bump=still()?0:abs(sin(x*.11))*2;
      f.roll(gate.tall?'barrels':'hay',x,y+4-bump,(gate.tall?2.3:1.7)*l.size/88,gate.tall?.25:1.57);
      if(x>l.x&&!still())f.over(()=>M.chaff(f.box,f.v,x+14,y+4,{time:t/60,n:5,dir:1,wide:26,high:8,seed:gate.hit}));
    }
    f.bird(p.bird,l.x,y,{size:l.size,side:own(p),slot:'live'+p.id,long:.8,up:h*.55,away:h*2.4,pose:stumble?G.posture('stumble',kick):h?G.posture('leap',round(3+14*clamp(u))):G.posture('run',floor(t/4)%10)});
    who(f,p,l.x-l.size*.1,y+l.size*.2);
    burst(f,p,t,l.x+l.size*.62,y-l.size*.4);
  }
  if(c.hit-t>0&&c.hit-t<=31)f.say('cue',c.tall?'High jump!':'Jump!',...l.cue,'mwCue');
}
hurdles.scene=l=>({cut:l.lanes.map(y=>['strip',l.x-46,y,l.end,y,l.r]),chalk:l.lanes.map(y=>['line','1c9db8',3,l.x+l.size*.36,y-l.r,l.x+l.size*.36,y+l.r])});
hurdles.poses=()=>[...Array.from({length:10},(_,k)=>G.posture('run',k)),...Array.from({length:15},(_,k)=>G.posture('leap',3+k))];

// The gap between a bird and her shadow is her height. Keep the shadow in the frame.
function sky(f,l,s,t){
  const cy=D.band(t),close=(89-t%90)/90,at=y=>l.base-26-(190-y)*l.k-l.size*.4,mid=at(cy);
  for(const p of s.players){
    const x=l.xs[p.id],h=max(0,190-p.y),on=abs(p.y-cy)<=D.lane(p),r=D.lane(p)*l.k+l.size*.2,w=l.r-3;
    const frame=(g,R,c,b)=>{
      const x0=f.X(x-w),x1=f.X(x+w),y0=f.Y(mid-R),y1=f.Y(mid+R),q=max(1,b*f.u),leg=(y1-y0)*.3;
      for(const [X,Y,W,H] of [[x0,y0,x1-x0,q],[x0,y1-q,x1-x0,q],[x0,y0,q,leg],[x1-q,y0,q,leg],[x0,y1-leg,q,leg],[x1-q,y1-leg,q,leg]])f.box(c,X,Y,W,H);
    };
    f.put(-9e3,g=>{
      if(on)f.box('rgba(255,222,92,.42)',f.X(x-w),f.Y(mid-r),2*w*f.u,2*r*f.u);
      frame(g,r+1,'#33140f',5.4);frame(g,r,on?gold:'#fffbea',3.4);
      if(close<.64)frame(g,r+34*close,close<.12?'#fffbea':'#1c9db8',2.6);
    });
    f.bird(p.bird,x,l.base-h*.16,{size:l.size,side:own(p),slot:'live'+p.id,up:h*.1,away:26+h*l.k-h*.16,long:.5,
      pose:G.posture('vault',floor(t/(p.vy<0?2:4))%10)});
    if(on&&!still())f.over((g,{X,Y,u})=>{for(let j=0;j<5;j++){const a=t*.09+j*1.256;f.box('#fff3a0',X(x+cos(a)*w*.8),Y(mid+sin(a)*r*.8),2.6*u,2.6*u)}});
    who(f,p,x,l.base+l.size*.2);
    burst(f,p,t,x,mid-r-10);
  }
}
sky.scene=l=>({cut:l.xs.map(x=>['strip',x,l.base-4,x,l.top,l.r])});
sky.poses=()=>Array.from({length:10},(_,k)=>G.posture('vault',k));

function race(f,l,s,t){
  const c=D.cue(s),u=clamp(D.baton(c,t));
  for(const p of s.players){
    const y=l.lanes[p.id],spent=p.spent===c.start,mid=l.from+l.span/2,half=l.span*D.target(p),sweet=l.span*D.bull(p);
    f.put(-9e3,()=>{
      const bar=(c,w,h)=>f.box(c,f.X(mid-w),f.Y(y-h),2*w*f.u,2*h*f.u);
      f.box('#33140f',f.X(l.from-3),f.Y(y-2.4),(l.span+6)*f.u,4.8*f.u);
      // Painted on the stubble, so the ground shows through.
      bar('rgba(92,158,58,.78)',half,l.r*.74);bar('rgba(255,206,68,.9)',sweet,l.r*.74);
      for(const [w,c] of [[half,'#fffbea'],[sweet,'#fffbea']])for(const k of [-1,1])f.box(c,f.X(mid+k*w)-f.u,f.Y(y-l.r*.74),2*f.u,2*l.r*.74*f.u);
    });
    const mouth=[0,1].map(side=>f.bird(side&&p.partner||p.bird,side?l.x1:l.x0,y+4,{size:l.size,side:own(p),slot:'live'+p.id+side,long:.8,flip:!!side,
      pose:{action:'idle',frame:idle(t,p.id+side*2),yaw:1.3}}));
    const to=c.reverse?0:1,good=spent&&p.good&&t-p.flash<80;
    const x=spent?mouth[good?to:1-to].x:mix(l.from,l.from+l.span,u),by=spent?mouth[good?to:1-to].y:y-8-12*sin(PI*u),spin=spent||still()?0:t*.16*(c.reverse?-1:1);
    if(!spent)f.fall(own(p),(g,{X,Y,u})=>{g.fillRect(X(x-9),Y(y-10),18*u,7*u)});
    f.over((g,{X,Y,u})=>{
      const a=spent?1.2:.35+spin,m=ceil(15*u),w=max(3,round(5*u));
      for(const [c,q] of [['#33140f',2],[0,0]])for(let j=-m;j<=m;j++){
        const k=j/m;f.box(c||(abs(abs(k)-.55)<.16?'#fffbea':colors[p.id]),X(x)+cos(a)*j-(w+q)/2,Y(by)+sin(a)*j-(w+q)/2,w+q,w+q);
      }
    });
    who(f,p,l.x0,y+l.size*.27);
    if(p.chain>=2)f.say('chain'+p.id,'×'+p.chain,l.x1,y+l.size*.27,'mwGood');
    if(spent)burst(f,p,t,mid,y-22);
  }
  f.say('cue','Pass '+(1+c.start/90)+' of 8',...l.cue,'mwCount');
}
race.scene=l=>({cut:l.lanes.map(y=>['strip',l.x0,y,l.x1,y,l.r])});
race.poses=()=>[];

function rope(f,l,s,t){
  const sums=[D.teamScore(s,0),D.teamScore(s,1)],bonus=D.surge(t),k=l.size/134;
  const knot=l.mid+max(-64,min(64,(sums[1]-sums[0])*.4))*l.shift,held=[[],[]];
  for(const side of [0,1]){
    const dir=side?1:-1;
    s.players.filter(p=>p.team===side).forEach((p,j)=>{
      const pull=p.held&&!p.locked,x=knot+dir*(l.at[j]+(pull?9*k:0)),y=l.row-j*7;
      const lean=pull?round(3+sin(t*.16+j)*1.4):p.locked?-1:1;
      held[side][j]=f.bird(p.bird,x,y,{size:l.size,flip:!!side,side:side?'theirs':'mine',slot:'live'+p.id,slant:lean*.06,pose:C.tugField.haul(lean,pull&&!still()?floor(t/7)%4*2:0,false)});
      if(pull&&!still())f.over(()=>M.chaff(f.box,f.v,x+dir*l.size*.12,y,{time:t/60,n:8,dir,wide:28*k,seed:p.id}));
      who(f,p,x,y+l.size*.2);
      f.over((g,{X,Y,u})=>{
        const w=l.size*.42,Y0=Y(y+l.size*.31),low=p.locked||p.grip<20;
        f.box('#24121f',X(x-w/2)-2*u,Y0-2*u,(w+4)*u,9*u);f.box('#5b4f66',X(x-w/2),Y0,w*u,5*u);f.box(low?'#ff7a55':gold,X(x-w/2),Y0,w*u*p.grip/100,5*u);
      });
      if(p.locked)f.say('rest'+p.id,'Rest',x,y-l.size*.62,'mwLost');
    });
    f.say('sum'+side,sums[side],...l.sums[side],'mwBig');
  }
  const [[lead,rear],[lead2,rear2]]=held,mid={x:knot,y:(lead.y+lead2.y)/2+3},tie={x:knot,y:(lead.sy+lead2.sy)/2+6},on=p=>({x:p.sx,y:p.sy});
  const laid=(side,a,b)=>f.fall(side,(g,v)=>M.strand(g,v,a,b,4,5*k));
  laid('mine',on(rear),on(lead));laid('mine',on(lead),tie);laid('theirs',tie,on(lead2));laid('theirs',on(lead2),on(rear2));
  f.over((g,{X,Y,u})=>{
    const px=p=>({x:X(p.x),y:Y(p.y)}),w=max(3,round(4.6*k*u));
    for(const [a,b] of [[rear,lead],[lead,mid],[mid,lead2],[lead2,rear2]])M.rope(g,px(a),px(b),1.4*u,w);
    const r=7*k*u,x=X(knot),y=Y(mid.y);
    f.box('#762433',x-r-1,y-6*k*u,2*r+2,24*k*u);f.box(bonus?gold:'#ef3027',x-r,y-5*k*u,2*r,22*k*u);f.box(bonus?'#fff3a0':'#ff8252',x-r,y-5*k*u,3*k*u,22*k*u);
  });
  if(bonus)f.say('cue','Surge ×2',...l.cue,'mwCue');
}
rope.scene=l=>({cut:[['strip',l.edge,l.row-6,l.mid*2-l.edge,l.row-6,l.strip]],
  chalk:[-1,0,1].map(i=>['line',i<0?'1389b0':i?'d8362c':'fffbea',i?4:2.4,l.mid+i*64*l.shift,l.row-l.strip-4,l.mid+i*64*l.shift,l.row+l.strip-10])});
rope.poses=(l,p)=>[2,3,4].flatMap(n=>[0,2,4,6].map(k=>C.tugField.haul(n,k,false)));

const scenes={worms:garden,obstacles:hurdles,flight:sky,relayRace:race,tug:rope};
function place(cv,s){
  const v=M.view(cv),up=v.tall?'tall':'wide',l=layouts[s.key][up],play=scenes[s.key];
  // There is no room for a crowd beside the buttons on a sideways phone.
  return {l,play,land:scene(s.key,!v.tall&&v.small?'short':up,()=>({props:oaks[up],...play.scene(l)}))};
}
function paint(cv,s){
  const {l,play,land}=place(cv,s),f=M.begin(cv,land,s.tick/60);
  if(!f)return;
  play(f,l,s,s.tick);
  const me=s.players[0];
  f.show({cheer:me.good&&s.tick-me.flash<60&&s.tick>me.flash,calm:still()});
}
// Its field, before it is wanted.
const soon=(cv,s)=>{M.have(cv,place(cv,s).land)};
// The count gives the art workers time to get everybody's poses ready.
function warm(cv,s){
  const {l,play}=place(cv,s);
  M.warm(cv,s.players.map(p=>[p.bird,l.size,s.key==='tug'?p.team?'theirs':'mine':own(p),play.poses(l,p)]));
}
function point(i){
  const k=i%D.slots;
  if(k<7)return [43+62*k,214];
  if(k<10)return [477,214-57*(k-7)];
  if(k<17)return [477-62*(k-10),43];
  return [43,43+57*(k-17)];
}
function board(cv,s,age){
  const g=surface(cv,520,258),rows=s.history.at(-1)?.rows;
  const moving=s.phase!=='brief'&&!C.ui.prefs.calm&&age<1700;
  for(const [w,c] of [[17,'#361621'],[12,'#fff19e'],[7,'#d38741']]){
    for(let i=0;i<20;i++)line(g,...point(i),...point(i+1),w,c);
  }
  for(let i=0;i<20;i++){
    const [x,y]=point(i),spring=D.spring(i),gift=s.round+1<s.order.length&&D.feather(i);
    disk(g,x,y+3,20,ink);disk(g,x,y,19,spring?'#b64e12':'#462320');
    disk(g,x,y,16,spring?gold:paper);disk(g,x,y,13,spring?'#ffde4a':gift?'#9336a4':'#216987');
    if(spring||i===0)label(g,i?'+2':'GO',x,y,14,i?'#8a350d':'#146344');
    else if(gift){
      g.save();g.translate(x,y);g.rotate(.74);
      disk(g,0,-2,5,'#ffe5fc',9);rect(g,0,-6,1.5,18,'#ffcb50');
      for(const k of [-3,1])line(g,1,k+3,6,k,1.5,'#9336a4');
      g.restore();
    }
    else{
      const d=i<7?[1,0]:i<10?[0,-1]:i<17?[-1,0]:[0,1];
      for(const k of [-1,1])line(g,x+d[0]*4,y+d[1]*4,x-d[0]*3+d[1]*6*k,y-d[1]*3+d[0]*6*k,3,paper);
    }
  }
  const tokens=s.players.map(p=>{
    const r=rows?.[p.id],n=moving?min(r.from+age/188,r.total):p.total,a=floor(n),u=n-a;
    const [x,y]=point(a),[b,c]=point(a+1);
    return {p,n,x:x+(b-x)*u,y:y+(c-y)*u-abs(sin(u*PI))*10};
  });
  for(const {p,n,x,y} of tokens){
    const r=rows?.[p.id];
    if(moving&&r&&(r.bounce||r.pickup)){
      const hit=(age-188*r.steps)/390;
      if(hit>=0&&hit<=1)spark(g,...point(r.from+r.steps),hit,1.6);
    }
    const stack=tokens.filter(k=>abs(k.n%D.slots-n%D.slots)<.2);
    const idx=stack.findIndex(k=>k.p===p),small=stack.length>1;
    const px=x+(small?idx%2*26-13:0),py=y+(stack.length>2?floor(idx/2)*25-13:0),radius=small?14:21;
    disk(g,px,py+2,radius+2,ink);disk(g,px,py,radius,colors[p.id]);
    if(!small)bird(g,p,px,py+8,46);
    label(g,''+(p.id+1),px+(small?0:15),py+(small?0:12),14,colors[p.id]);
  }
  if(s.phase==='final'&&!C.ui.prefs.calm){
    for(let i=0;i<46;i++)rect(g,(i*69+7*sin(i+age*.004))%520,(i*53+age*(.04+i%5*.013))%260,4,6,[gold,paper,'#65ffe9','#ff7771'][i%4]);
  }
}
C.carnivalArt={board,paint,warm,soon,colors};
})();
