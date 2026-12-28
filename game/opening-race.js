// The race in the cold open, staged from the concept art in
// design/opening-concepts. He is quick, he is burned, he gets up, and he wins
// by a beak. Every shot is under the floodlights.
(() => {
'use strict';
const C=CTL,{surface,box,oval,stroke,gleam,paste,clamp,cached,motes}=C.openingArt;
const {mix,ramp,grain,gradient,glow,rays,shaft,flare,vignette,veil,feather,roll}=C.openingLight;
const {lens,ride,plume}=C.openingLens,{makeRng:rng}=C.countyArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot}=Math;
const fire=[0x8a2018,0xd8401a,0xf56a1c,0xff9a2a,0xffc84a,0xffeb96,0xfffdea];
const steam=[0x1b1430,0x3a2740,0x5f4150,0x8f6a5e,0xc49c7a,0xe8caa0];
const smoke=[0x0e0a1c,0x1b1430,0x2e2342,0x4a3a58,0x72586c,0xa58478];
const clay=[0x2a1730,0x4b2a36,0x74443c,0x9c6648,0xbd8a60,0xd8b084];
const cold=0xdfe6ff,still={rise:0,feet:0,pitch:0,spread:.05,bank:0,dip:0,look:0,tilt:0,tuck:0,gape:0};
const jolt=(t,k=4,span=.32)=>t<0||t>span?[0,0]:[round(k*(1-t/span)**1.6*sin(t*88)),round(k*(1-t/span)**1.6*cos(t*67))];
const range=n=>Array.from({length:n},(_,i)=>i);
// The league's quiet trot, opened up into a sprint.
const gaits=[
  {bob:6,lean:.2,lift:12,air:6,reach:19,wing:.42,beat:.55,thrust:4,duck:2.4,soar:.3,open:.74},
  {bob:5,lean:.17,lift:11,air:4.5,reach:17,wing:.5,beat:.5,thrust:3.4,duck:1.4,soar:.2,open:.62},
  {bob:5,lean:.11,lift:10,air:4,reach:18,wing:.5,beat:.42,thrust:3,duck:0}
];
const sprint=(id,i,n=8,over={})=>({action:'run',frames:n,frame:i,gait:{...gaits[id],...over},wind:{phase:i/n*4*PI,power:1}});
const night={shade:[.36,.3,.56],light:[1.1,1.02,.95]};
// A set that builds in short steps.
function prep(make){
  let it,done=false,value;
  const step=()=>{if(done)return true;const r=(it??=make()).next();if(r.done){done=true;value=r.value}return done};
  return {step,get(){while(!step());return value}};
}

// Birds are sculpted at the size they have when it matters most. `k` is how
// many pixels one unit takes up at that moment.
function actor(id,name,k,span,pose,looks){
  const who=roll(id,name,k*span/100,i=>({span,pivot:.84,dither:.6,...pose(i)}),looks);
  who.unit=who.size/span*100;
  return who;
}
function stand(g,who,i,p,look=0,up=0){
  if(!p)return;
  const k=p.k/who.unit;
  who.draw(g,i,p.x,p.y-up*p.k,look,abs(k-1)<.035?1:k);
}
// A point on the track: q units from its middle, y up, u ahead of the lens.
function spot(cam,turn,q,y,u){
  if(!turn)return cam.at(q,y,u);
  const a=u/turn,r=turn+q;
  return cam.at(r*cos(a)-turn,y,r*sin(a));
}
function shade(g,p,cam,wide=.33,a=.55){
  if(!p)return;
  g.save();g.translate(round(p.x),round(p.y));g.rotate(-cam.roll);g.globalAlpha=a;g.fillStyle='#0b0618';
  g.beginPath();g.ellipse(0,0,wide*.8*p.k,wide*p.k*.15+1,0,0,2*PI);g.fill();
  g.restore();
}
// Lay the set down once without the shake, so its edges are never uncovered.
function plate(g,sky,world,s,dx,dy){paste(g,sky.get(),0,0);world.get().draw(g,s);if(dx||dy)paste(g,sky.get(),dx,dy)}
// Night over the open roof, with haze where the lamps run out.
const heaven=(w,h,cam,warm=0x3d4488)=>prep(function*(){
  const g=surface(w,h),y=clamp(h/2-cam.f*Math.tan(cam.pitch),0,h)/h,r=rng(23);
  paste(g,gradient(w,h,[[0,0x05071c],[max(.02,y-.42),0x0a0e30],[max(.04,y-.16),0x1b2156],[min(1,y+.02),warm],[1,warm]]),0,0);
  for(let i=0;i<90;i++)gleam(g,r()*w,r()*h*y*.8,r()<.85?.7:1.6);
  return g.canvas;
});
// A bank of floodlights on its mast.
function bank(g,x,y,s,tilt,power=1){
  const n=max(10,round(s/6)*6),cv=cached(['bank',n].join(),()=>{
    const q=surface(n,ceil(n*.62)),d=n/5.4;
    box(q,'#0a0c20',0,0,n,ceil(n*.62));box(q,'#3d4474',0,0,n,1);
    for(let a=0;a<5;a++)for(let b=0;b<3;b++){
      const X=n/2+(a-2)*d,Y=n*.31+(b-1)*d;
      oval(q,'#8f9ad8',X,Y,d*.47);oval(q,'#dfe6ff',X,Y,d*.38);oval(q,'#ffffff',X-d*.04,Y-d*.04,d*.27);
    }
    return q.canvas;
  });
  g.save();g.translate(round(x),round(y));g.rotate(-tilt);g.drawImage(cv,-n>>1,round(-n*.31));g.restore();
  glow(g,x,y,s*1.7,0xc4d0ff,.8*power);glow(g,x,y,s*.8,0xffffff,.55*power);
}
// Masts stand along both sides. Their light falls in shafts through the haze.
function masts(g,cam,{turn=0,s=0,gap=11,n=4,power=.34,q=4.2,top=5.4,sides=[-1,1],aim=.6}){
  const list=[];
  for(const side of sides)for(let j=0;j<n;j++){
    const u=(((j+(side>0?.45:0))*gap+s)%(n*gap)+n*gap)%(n*gap)+1.2,p=spot(cam,turn,side*q,top,u);
    if(p)list.push({p,side,u});
  }
  list.sort((a,b)=>b.u-a.u);
  for(const {p,side,u} of list){
    const foot=spot(cam,turn,side*q,.7,u),fade=clamp(1.25-u/(n*gap)),aimed=spot(cam,turn,side*-aim,0,max(1,u-1.5));
    if(p.x<-w2(cam)||p.x>cam.w+w2(cam))continue;
    if(foot){
      const d=max(1,.09*p.k);
      for(const e of [-1,1])stroke(g,'#0c0e26',p.x+e*d,p.y,foot.x+e*d,foot.y,max(1,round(.05*p.k)));
      stroke(g,'#5a639c',p.x-d,p.y,foot.x-d,foot.y,1);
    }
    if(aimed)shaft(g,p.x,p.y,aimed.x,aimed.y,1.5*aimed.k,0xc9d4ff,power*fade);
    bank(g,p.x,p.y,1.9*p.k,cam.roll,fade);
  }
}
const w2=cam=>cam.w*.35,h2=g=>g.canvas.height*.7;
// Wet clay thrown off the ground, stretched along the way it flies.
function clod(g,x,y,dx,dy,s,light='#c98a58',dark='#2a1326'){
  if(s<1.6){box(g,light,x,y,1,1);box(g,dark,x,y+1,1,1);return}
  if(s<2.6){box(g,dark,x-1,y-1,3,3);box(g,light,x-1,y-1,2,1);return}
  const l=hypot(dx,dy)||1,n=s*clamp(l/500,.2,.9);
  // A round head and a drop or two trailing.
  oval(g,dark,x-dx/l*n,y-dy/l*n,s*.55);oval(g,dark,x,y,s*.8);oval(g,light,x-s*.15,y-s*.25,s*.5,s*.36);
  if(s>3)box(g,'#f0cc9a',x-s*.35,y-s*.45,max(1,s*.25),max(1,s*.2));
}
function spray(g,t,x,y,k,seed,n,way=0,power=1){
  if(t<=0||t>1.1)return;
  const r=rng(seed);
  for(let i=0;i<n;i++){
    const a=PI*(.12+.76*r()),v=(.5+r()*1.5)*power,vx=(cos(a)+way)*v*k,vy=-sin(a)*v*k*1.25,X=x+vx*t,Y=y+vy*t+1.9*k*t*t;
    if(Y<y+k*.12)clod(g,X,Y,vx,vy+3.8*k*t,(.5+r()*r()*3.4)*min(k,h2(g))/150);
  }
}
function embers(g,t,w,h,n,drift,seed=5){
  const r=rng(seed);
  for(let i=0;i<n;i++){
    const v=r(),x=(((r()*w+t*(drift+v*drift*.8))%w)+w)%w,y=(((r()*h-t*(30+v*90))%h)+h)%h,s=v>.82?2:1;
    if(v>.7)glow(g,x,y,5,0xff7a22,.6);box(g,v>.5?'#ffd070':'#ff7a2a',x+sin(t*6+i)*3,y,s,s);
  }
}
// Light and dust drawn out along the way we travel.
function lines(g,cam,t,n,alpha,color=['#dfe6ff','#ffe0b0'],inner=.3){
  const v=cam.at(0,cam.y,400)||{x:cam.w/2,y:cam.h/2},r=rng(61),R=hypot(cam.w,cam.h)*.62;
  g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<n;i++){
    const a=r()*2*PI,d=1-(r()+t*(1.6+r()))%1,L=R*mix(inner,1.05,d*d),q=.04+.16*d;
    g.globalAlpha=alpha*d;stroke(g,color[i%2],v.x+cos(a)*L,v.y+sin(a)*L,v.x+cos(a)*L*(1+q),v.y+sin(a)*L*(1+q),d>.8?2:1);
  }
  g.restore();
}
// Everything a running bird throws up behind it, as puffs for one plume.
function wake(list,p,t,id,back=[0,-.02],n=7,big=1){
  if(!p)return;
  for(let j=0;j<n;j++){
    const v=(t*2.3+j/n+id*.31)%1,s=sin(j*5.1+id)*.22;
    list.push([p.x+(s*(1+v)+back[0]*v)*p.k,p.y-(v*.16+.02)*p.k+back[1]*v*p.k,(.1+v*.26)*p.k*big,.62*(1-v)**.7]);
  }
}

// 5. The gate slams open and they come straight at the lens.
function launch(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{x:-.18,y:.38,yaw:.1,pitch:-.17,roll:.06,zoom:1.08}:{x:-.52,y:.36,yaw:.27,pitch:-.07,roll:.085,zoom:.95});
  const place=tall?[[.04,1.55],[-.5,2.5],[.66,2.9]]:[[.16,1.62],[-.98,2.25],[1.36,2.5]];
  const yaw=[tall?.12:.3,tall?-.05:-.02,tall?.3:.62],rim=[{from:[-.85,-.55],color:cold,width:max(2,round(h/150))},{from:[.85,-.45],color:0xffc890,width:max(1,round(h/210)),power:.8}];
  const field=[0,1,2].map(id=>actor(id,'launch',cam.f/place[id][1],140,i=>({...sprint(id,i,8,{lean:[.36,.32,.24][id]}),yaw:yaw[id],elevation:.04,roll:-cam.roll}),{...night,rim}));
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{blur:.1,trim,lamps:[[w*.3,w*.07],[w*.62,w*.09]],pool:(u,v,far)=>.55*max(0,1-abs(far-2.4)/3.4)}));
  // Off the blocks, a breath in the air, then flat out.
  const warp=t=>t<.2?t*1.5:t<.68?.3+(t-.2)*.5:.54+(t-.68)*1.3+(t-.68)**2*1.1;
  function gate(g,s,open,flash){
    const z=3.55+s,at=(x,y,d=0)=>cam.at(x,y,z+d),lit='#d08a50',mid='#7c4230',dark='#2a1428';
    const quad=(pts,fill)=>{if(pts.some(p=>!p))return;g.fillStyle=fill;g.beginPath();for(const p of pts)g.lineTo(round(p.x),round(p.y));g.fill()};
    const beam=(x0,y0,x1,y1,t,fill,d=0)=>quad(x0===x1?[at(x0-t,y0,d),at(x0+t,y0,d),at(x1+t,y1,d),at(x1-t,y1,d)]:[at(x0,y0-t,d),at(x1,y1-t,d),at(x1,y1+t,d),at(x0,y0+t,d)],fill);
    quad([at(-2.3,0,.5),at(2.3,0,.5),at(2.3,1.5,.5),at(-2.3,1.5,.5)],'#0a0718');
    for(const q of [-1.4,0,1.4]){
      // Two doors to a stall, swinging out on their hinges.
      for(const e of [-1,1]){
        const a=open*1.9,hx=q+e*.64,X=v=>hx-e*cos(a)*v*.62,D=v=>-sin(a)*v*.62;
        const c=(v,y)=>at(X(v),y,D(v));
        quad([c(0,.06),c(1,.06),c(1,1.12),c(0,1.12)],e<0===open>.5?mid:'#5a2c2c');
        for(const v of [.2,.4,.6,.8])quad([c(v,.06),c(v+.03,.06),c(v+.03,1.12),c(v,1.12)],dark);
        for(const y of [.24,.9])quad([c(0,y),c(1,y),c(1,y+.09),c(0,y+.09)],'#8a90b8');
        quad([c(.96,.06),c(1,.06),c(1,1.12),c(.96,1.12)],lit);
      }
    }
    for(const x of [-2.1,-.7,.7,2.1]){beam(x,0,x,1.75,.075,dark,-.02);beam(x-.03,0,x-.03,1.75,.03,lit,-.03)}
    beam(-2.3,1.56,2.3,1.56,.2,'#171a38',-.04);beam(-2.3,1.74,2.3,1.74,.025,'#aab4e8',-.05);
    for(const [i,q] of [-1.4,0,1.4].entries()){
      const p=at(q,1.56,-.1);
      if(!p)continue;
      oval(g,'#05040c',p.x,p.y,.17*p.k);oval(g,'#2bd873',p.x,p.y,.13*p.k);oval(g,'#e6ffe9',p.x-.02*p.k,p.y-.02*p.k,.07*p.k);
      glow(g,p.x,p.y,p.k*(.7+flash*1.6),0x48ff96,.8);flare(g,p.x,p.y,p.k*(1.2+flash*4),.5+flash,0x9dffc4);
    }
  }
  function draw(g,t){
    const W=warp(t),s=7.5*max(0,W-.08)**1.35,[dx,dy]=jolt(t,8),shake=round(sin(t*70)*2*ramp(t,.65,1));
    plate(g,sky,world,-s,dx,dy+shake);
    g.save();g.translate(dx,dy+shake);
    masts(g,cam,{s,power:.4});world.get().draw(g,-s);
    gate(g,s,ramp(t,0,.13),max(0,1-t/.3));
    // Steam and grit roll out of the stalls after them.
    const haze=[],back=[];
    for(let j=0;j<26;j++){
      const v=clamp(W*2.2-(j%5)*.06),p=cam.at(-1.9+j%13*.32,.15+(j%4)*.2*v,3.4+s*.9-v*(j%3)*.35);
      if(p&&v>0)haze.push([p.x,p.y-v*.2*p.k,(.24+v*.55)*p.k,.55*(1-v*.4)]);
    }
    plume(g,haze,steam,{t:W,flow:[60,-90],lit:[-4,-12,.8],rough:.95,size:64,stretch:1.2});
    const run=[2,1,0].map(id=>{
      const [q,u]=place[id],e=ramp(W,.02,.5),z=mix(3.6,u,e)-(t>.74?(t-.74)**2*(id===2?8.4:id===1?7.6:1.1):0);
      return {id,p:cam.at(mix([0,-1.4,1.4][id],q,e),0,z),z};
    }).filter(b=>b.p&&b.z>.74);
    for(const {id,p} of run)wake(back,p,W*1.5,id,[-.35,-.05]);
    plume(g,back,clay,{t:W,flow:[-160,-60],lit:[-7,-10,.75],rough:.8,size:44,stretch:1.6});
    for(const {id,p} of run.sort((a,b)=>b.z-a.z)){
      const beat=W*17+id*2.6,i=floor(beat)%8;
      shade(g,p,cam);stand(g,field[id],i,p);
      if(id===2)glow(g,p.x+.2*p.k,p.y-.55*p.k,.5*p.k,0xff6a22,.35);
      for(let j=0;j<3;j++){const v=(W*2.4+j/3+id*.2)%1;spray(g,v*.6,p.x+(j-1)*.18*p.k,p.y,p.k,40+id*9+j+floor(W*2.4+j/3+id*.2)*7,7,.25,.9)}
    }
    // The first push throws half the track at the lens.
    spray(g,W*1.1,w*.5,h*.86,h*.9,8,46,.1,1.25);
    lines(g,cam,W,30,.5*ramp(t,.6,.95));
    for(let i=0;i<9;i++){const v=W*.8+i*.03;feather(g,w*(.2+i*.083)+v*(i%2?50:-40),h*(.62-.42*v+.5*v*v)+(i%3)*h*.07,max(2,round(h/130)),t*4+i,['#fff6e0','#f2b45a','#4fae7c'][i%3],['#a89ac0','#8a4a30','#1d4a4a'][i%3])}
    g.restore();
    glow(g,w*.4,h*.4,h*.9,0x8dffc0,.9*max(0,1-t/.22));veil(g,'#eafff2',.8*max(0,1-t/.09),w,h);
    vignette(g,w,h,.55);
  }
  return {draw,jobs:[sky,world,...[0,1,2].flatMap(id=>field[id].jobs([0,4])),...[0,1,2].flatMap(id=>field[id].jobs([2,6,1,3,5,7],true))]};
}

// 6. Into the bend. He draws level, and the dragon turns its head.
function bend(w,h,trim){
  const tall=h>w,turn=9,cam=lens(w,h,tall?{x:.35,y:1.05,yaw:-.17,pitch:.01,roll:-.1,zoom:1}:{x:.32,y:1.02,yaw:-.3,pitch:.13,roll:-.13,zoom:.95});
  const posts=tall?{hen:[-1.05,4.2],dragon:[-.38,3],hero:[.42,2.35]}:{hen:[-1.65,3.1],dragon:[-.35,2.7],hero:[.95,2.2]};
  const u=cam.f,rimmed=(a,b)=>[{from:[-.8,-.6],color:a,width:max(2,round(h/150))},{from:[.85,-.4],color:b,width:max(2,round(h/170)),power:.85}];
  const plain={...night,rim:rimmed(cold,0xffc890)},burn={shade:[.5,.18,.24],light:[1.25,.84,.56],rim:rimmed(0xffc24a,0xff7a2a)},lee={shade:[.4,.2,.36],light:[1.15,.86,.66],rim:rimmed(cold,0xffa03a)};
  const hen=actor(1,'bend',u/3.2,140,i=>({...sprint(1,i,6,{open:0}),yaw:tall?-.25:-.42,elevation:.3,roll:-cam.roll}),[plain,lee]);
  const dragon=actor(2,'bend',u/2.8,140,i=>({...sprint(2,i,6),yaw:-.05,elevation:.3,roll:-cam.roll}),[plain]);
  // Head back, then everything it has.
  const roar=actor(2,'roar',u/2.8,140,i=>({...sprint(2,[1,2,3,4,5][i],6,{look:[.5,.95,1.05,1.1,1.05][i],gape:[1,4,9,9,8][i],wing:[.6,.9,1.15,1.05,1.1][i]}),yaw:-.05,elevation:.28,roll:-cam.roll}),[lee]);
  const chase=actor(0,'bend',u/2.25,140,i=>({...sprint(0,i*2,8),yaw:tall?.2:.4,elevation:.3,roll:-cam.roll}),[plain,burn]);
  const hurt=actor(0,'hurt',u/1.75,150,i=>({yaw:[.5,.6,.7,.75,.8][i],elevation:.12,pivot:.76,hub:42,roll:[.25,-.5,-1.25,-2.1,-2.9][i],expression:'asleep',wind:{phase:i*2,power:1.3},
    motion:{...still,rise:4,feet:[9,14,16,15,13][i],pitch:[-.3,-.35,-.25,-.2,-.15][i],dip:[-.15,-.1,.05,.1,.1][i],soar:[1.1,.8,.3,.75,1][i],reach:1,gape:[5,5,4,3,3][i]}}),[burn]);
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{turn,blur:.1,haze:0x40376e,trim,lamps:[[w*.36,w*.06],[w*.7,w*.08]],pool:(a,b,far)=>.5*max(0,1-abs(far-2.8)/4)}));
  const go=.42,struck=.5;
  function draw(g,t){
    const s=10*t,[dx,dy]=jolt(t-struck,11,.4),hot=clamp((t-go)/.08)*(1-ramp(t,.86,1.05)),heat=min(1,hot*(.85+.15*sin(t*70)));
    const sway=dx+round(sin(t*51)*1.2);
    plate(g,sky,world,-s,sway,dy);
    g.save();g.translate(sway,dy);
    masts(g,cam,{turn,s,power:.3,sides:[1],n:3});world.get().draw(g,-s);
    // The inside rail, with its posts running past.
    for(let j=11;j>=0;j--){
      const v=((j*1.2+s)%14.4+14.4)%14.4+.5,a=spot(cam,turn,-2.95,.36,v),b=spot(cam,turn,-2.95,.36,v+1.2),f=spot(cam,turn,-2.95,0,v);
      if(a&&f)stroke(g,'#8b93c4',a.x,a.y,f.x,f.y,max(1,round(.06*a.k)));
      if(a&&b){stroke(g,'#cfd8ff',a.x,a.y,b.x,b.y,max(1,round(.09*a.k)));stroke(g,'#5c639a',a.x,a.y+.07*a.k,b.x,b.y+.07*b.k,max(1,round(.04*a.k)))}
    }
    const near=ramp(t,0,.36),P=(q,y,z)=>spot(cam,turn,q,y,z);
    const H=P(posts.hen[0],0,posts.hen[1]-.35*t),D=P(posts.dragon[0]+.1*sin(t*6),0,posts.dragon[1]);
    const back=[],hq=posts.hero[0],hero=P(hq,0,mix(posts.hero[1]+1.1,posts.hero[1],near));
    wake(back,H,t,1,[.25,-.02]);wake(back,D,t,2,[.1,-.03]);if(t<struck)wake(back,hero,t,0,[-.1,-.02]);
    plume(g,back,clay,{t,flow:[90,-70],lit:[-7,-10,.75],rough:.8,size:44,stretch:1.6});
    if(heat)glow(g,mix(D.x,hero.x,.7),D.y-.35*D.k,h*.9,0xff6a1e,.75*heat);
    shade(g,H,cam);stand(g,hen,floor(t*16)%6,H,heat>.3?1:0);
    shade(g,D,cam);
    const wind=t-(go-.1);
    if(wind<0)stand(g,dragon,floor(t*15)%6,D);else stand(g,roar,wind<.05?0:wind<.1?1:2+floor(wind*13)%3,D);
    const mouth=[D.x+.3*D.k,D.y-.52*D.k];
    if(wind>0&&heat<.1)glow(g,...mouth,.4*D.k,0xffa030,ramp(wind,0,.1));
    // Thrown clear, turning over in the air.
    const f=t-struck,fly=f>0?P(mix(hq,hq+(tall?.12:.32),ramp(f,0,.5)),0,mix(posts.hero[1],tall?1.25:1.3,clamp(f/.5))):hero,up=f>0?1.9*f-2.5*f*f:0;
    shade(g,fly,cam,.33,f>0?.4:.6);
    const body=[fly.x,fly.y-(.4+up)*fly.k];
    if(f<=0)stand(g,chase,floor(t*9)%4,fly,heat>.4?1:0);
    if(heat>.02){
      // One river of fire from the beak, breaking over him and rolling up.
      const front=clamp((t-go)/.09),black=[],blaze=[],n=44;
      for(let j=0;j<n;j++){
        const v=(j/n+t*2.6)%1;
        if(v>front)continue;
        const reach=v*1.25,x=mix(mouth[0],body[0],reach),y=mix(mouth[1],body[1]+.1*fly.k,reach)+sin(j*2.3+t*13)*v*.16*fly.k-max(0,v-.72)*1.5*fly.k*(j%3?1:.2);
        const r=(.05+v*.42+max(0,v-.7)*.5)*mix(D.k,fly.k,v);
        blaze.push([x,y,r,(.62-v*.3)*heat]);
        if(v>.4)black.push([x+.1*fly.k,y-(.15+v*.45)*fly.k,r*1.2,.34*heat]);
      }
      const way=[(body[0]-mouth[0])*5,(body[1]-mouth[1])*5-60];
      plume(g,black,smoke,{t,flow:[way[0]*.4,-160],lit:[-6,10,1],rough:.95,size:56,stretch:1.2});
      plume(g,blaze,fire,{t,flow:way,rough:1.05,size:40,stretch:2.6,gain:.95});
      if(f>0){stand(g,hurt,min(4,floor(f*10.5)),{...fly,y:body[1]+.084*fly.k});plume(g,blaze.filter((_,j)=>j%4===0).map(([x,y,r,a])=>[x,y+r*.35,r*.62,a]),fire,{t:t+1,flow:way,rough:1.1,size:34,stretch:2.8,gain:.9})}
      glow(g,...body,1.1*fly.k,0xff8a2a,.6*heat);
    }else if(f>0)stand(g,hurt,min(4,floor(f*10.5)),{...fly,y:body[1]+.084*fly.k});
    if(f>0){
      const r=rng(19);
      for(let i=0;i<16;i++){const a=r()*2*PI,v=(.4+r())*(1-(1-min(1,f*2))**2);feather(g,body[0]+cos(a)*v*fly.k*.9,body[1]+sin(a)*v*fly.k*.6+f*f*50,max(2,round((.5+r())*h/130)),a+f*9,i%4?'#fff1d8':'#ffb45a',i%4?'#c07a5a':'#8a2a20')}
      spray(g,f*1.1,fly.x,fly.y,fly.k,77,26,.3,1);
    }
    embers(g,t,w,h,round(10+50*heat),130);
    g.restore();
    veil(g,'#ffb04a',.45*max(0,1-abs(t-struck)/.07),w,h);
    // Smoke closes over the lens.
    const shut=ramp(t,.8,1.03);
    if(shut){
      const list=range(18).map(j=>[w*(1.15-(j%6)*.24-shut*.1),h*(.98-floor(j/6)*.36)-shut*h*.08,h*(.16+.5*shut),1.1*shut]);
      plume(g,list,smoke,{t,flow:[-300,-120],lit:[8,8,.6],rough:.5,size:110,stretch:1.4});veil(g,'#0c0919',.75*ramp(t,.93,1.05),w,h);
    }
    vignette(g,w,h,.6);
  }
  return {draw,jobs:[sky,world,...chase.jobs([0,2]),...dragon.jobs([0,3]),...roar.jobs([2,1]),...hurt.jobs([1,3]),...hen.jobs([0,3]),...hurt.jobs([0,2,4],true),...roar.jobs([0,3,4],true),...chase.jobs([1,3],true),...dragon.jobs([1,2,4,5],true),...hen.jobs([1,2,4,5],true)]};
}

// 7. The hush. One claw comes down on the biggest drum in the film.
function resolve(w,h,trim){
  const tall=h>w,turn=9,cam=lens(w,h,tall?{x:1.2,y:.26,yaw:-.1,pitch:-.17,zoom:1.2}:{x:1.2,y:.2,yaw:-.13,pitch:-.105,roll:-.03,zoom:1});
  const u=tall?1.75:1.31,q=tall?1.12:1.44,P=spot(cam,turn,q,0,u),hitAt=.32;
  const dark={shade:[.12,.12,.3],light:[.4,.4,.68],rim:[{from:[.9,-.4],color:0xff7a30,width:max(2,round(h/160)),power:.75},{from:[-.9,-.4],color:0x5f6cc0,width:max(1,round(h/220)),power:.7}]};
  const bright={shade:[.36,.32,.6],light:[1.16,1.1,1.04],rim:[{from:[-.75,-.75],color:0xf2f6ff,width:max(3,round(h/110))},{from:[.9,-.1],color:0xff8a38,width:max(2,round(h/170))}]};
  const hero=actor(0,'resolve',cam.f/u,150,i=>({action:'run',frames:20,frame:5,yaw:-.62,elevation:-.05,roll:-cam.roll,expression:i<2?'asleep':'focused',gait:{...gaits[0],open:0,reach:[6,14,25,25,26][i],lean:0,duck:0,thrust:0},
    wind:{phase:[0,1,3,4.6,6][i],power:[.1,.2,1.3,1.2,1.4][i]},dither:.75,fluff:.4,
    motion:{...still,step:[0,15,0,0,0][i],rise:[-11,-4,-2,-7,-10][i],pitch:[.3,.1,.34,.46,.54][i],dip:[.34,.24,-.02,-.06,-.1][i],tuck:[5,3,0,0,-1][i],spread:[.25,.2,.42,.2,.12][i]}}),[dark,bright]);
  const far=[1,2].map(id=>actor(id,'gone',cam.f/8,140,i=>({...sprint(id,i,4),yaw:PI-.5,elevation:.03}),{shade:[.1,.1,.26],light:[.26,.26,.5],rim:[{from:[0,-1],color:0x8f9ce0,width:1,power:.8}]}));
  const sky=heaven(w,h,cam,0x2c3270),world=prep(()=>ride(w,h,cam,{turn,haze:0x2c3270,reach:22,dim:.5,trim,lamps:[[w*.2,w*.05],[P.x-w*.06,w*.11]]}));
  const claw=[P.x-(tall?.2:.235)*P.k,P.y+.045*P.k];
  function draw(g,t){
    const hit=t-hitAt,on=hit>0,[dx,dy]=jolt(hit,12,.4),drift=t*-10,lit=on?min(1,.75+.25*sin(hit*90)*max(0,1-hit*8)):0;
    plate(g,sky,world,0,dx,dy);
    g.save();g.translate(dx,dy);
    masts(g,cam,{turn,power:.2+.12*lit,n:3,gap:8});world.get().draw(g,0);
    // The other two are already small.
    for(const id of [2,1]){const p=spot(cam,turn,id===1?-1.1:.2,0,6.6+t*4+id*.5);if(p){shade(g,p,cam,.3,.4);stand(g,far[id-1],floor(t*13+id)%4,p)}}
    const fog=range(20).map(j=>[w*((j*.137+t*.12)%1.2-.1),h*(.62+.05*sin(j*2.1)),h*(.1+.07*(j%3)),.24]);
    plume(g,fog,smoke,{t:t+3,flow:[60,-10],lit:[8,-8,.7],rough:.9,size:90,stretch:2.4,melt:.6});
    // One lamp finds him.
    if(lit){shaft(g,w*(tall?.2:.42),-h*.1,P.x,P.y+.1*P.k,.75*P.k,0xf4f6ff,1.05*lit);glow(g,P.x,P.y,1.1*P.k,0xdfe6ff,.55*lit)}
    const i=t<.18?0:hit<0?1:hit<.1?2:hit<.24?3:4,go=max(0,hit-.27);
    const X=P.x+drift-go*go*w*6,Y=P.y+(t<hitAt?sin(t*8)*1.5:0);
    shade(g,{...P,x:X},cam,.4,.75);
    // The ring of clay goes out flat, and a crown of it goes up.
    if(on){
      const e=1-(1-min(1,hit*3))**2;
      g.save();g.translate(claw[0],claw[1]);
      for(const [r,a,c] of [[1,.9,'#e2b480'],[.93,.7,'#6a3a34'],[.62,.45,'#c99a78']]){g.globalAlpha=a*(1-e*.75);g.strokeStyle=c;g.lineWidth=max(1,.03*P.k*(1-e*.6));g.beginPath();g.ellipse(0,0,e*r*.95*P.k,e*r*.2*P.k,0,0,2*PI);g.stroke()}
      g.restore();
      crown(g,hit,claw[0],claw[1],P.k,-1);spray(g,hit*1.3,claw[0],claw[1],P.k,12,50,-.1,1.35);
    }
    stand(g,hero,i,{...P,x:X,y:Y},on?1:0);
    if(on){
      const r=rng(33);
      crown(g,hit,claw[0],claw[1],P.k,1);
      spray(g,hit*1.3,claw[0]-.1*P.k,claw[1],P.k,15,14,-.9,.9);
      for(let j=0;j<22;j++){const a=PI*r(),v=(.5+r()*1.3)*(1-(1-min(1,hit*2))**2)*P.k;clod(g,claw[0]+cos(a)*v,claw[1]-sin(a)*v*.7+hit*hit*P.k,cos(a)*200,-sin(a)*140,1.6,'#fff0b0','#ff9a34')}
      glow(g,claw[0],claw[1],P.k*.9,0xffe8c0,.9*max(0,1-hit/.16));
      gleam(g,P.x-.23*P.k+drift,P.y-.6*P.k,P.k*.1*max(0,1-abs(hit-.12)*9));
    }
    embers(g,t*(on?1:.35),w,h,34,on?-160:-24,9);
    g.restore();
    veil(g,'#0a0818',.55*(1-ramp(t,0,.2)),w,h);
    veil(g,'#f4f6ff',.42*max(0,1-abs(hit-.02)/.04)*(on?1:0),w,h);
    vignette(g,w,h,on?.6:.82);
  }
  // A crown of wet clay stands up around the claw and falls outward.
  function crown(g,t,x,y,k,half){
    const R=(.1+.5*(1-(1-min(1,t*2.4))**2))*k,H=max(0,3.6*t-8.4*t*t)*k*.62;
    if(H<1)return;
    for(let i=-R;i<=R;i+=2){
      const u=i/R,rim=Math.sqrt(1-u*u),Y=y+half*rim*R*.2,n=abs(sin(u*8.3+half*1.7)*sin(u*19+half*4)),up=H*(.22+.78*n**1.5)*(half<0?1:.72)*(.45+.55*rim),X=x+i,lean=u*up*.55;
      stroke(g,half<0?'#2a1326':'#3a1b2a',X,Y,X+lean*.5,Y-up*.5,3);stroke(g,half<0?'#5c3230':'#7a4636',X+lean*.35,Y-up*.4,X+lean*.85,Y-up*.85,2);
      if(n>.55){box(g,'#e2b27c',X+lean,Y-up,2,2);if(n>.86)clod(g,X+lean*1.25,Y-up*1.18,lean,-up,k*.014)}
    }
  }
  return {draw,jobs:[sky,world,...hero.jobs([2,0]),...far.flatMap(f=>f.jobs([0,2])),...hero.jobs([3,1,4],true),...far.flatMap(f=>f.jobs([1,3],true))]};
}

// 8. Through the fire, up the middle, straight down the lens.
function surge(w,h,trim){
  const tall=h>w,cam=lens(w,h,{x:0,y:.33,pitch:tall?-.17:-.09,zoom:tall?1:.84}),side=tall?.56:1.12,flank=tall?2.6:1.9;
  const rim=(a,b)=>[{from:[-.85,-.5],color:a,width:max(2,round(h/140))},{from:[.85,-.5],color:b,width:max(2,round(h/140))}];
  const hero=actor(0,'bullet',cam.f/1.15,130,i=>({...sprint(0,i,8,{open:0,lean:.52,wing:.04,beat:.07,duck:7,thrust:7}),wind:{phase:i,power:.5},yaw:0,elevation:0,dither:.75,fluff:.4}),
    [{shade:[.4,.28,.5],light:[1.16,1.06,.94],rim:rim(0xffb84a,0xffb84a)},{shade:[.2,.03,.08],light:[.5,.12,.08],rim:rim(0xffe08a,0xffe08a)}]);
  const awe=[1,2].map(id=>actor(id,'awe',cam.f/flank,140,i=>({...sprint(id,i,6,{look:id===1?1:-1,gape:id===1?4:6,awe:1,open:0,wing:id===1?.8:.7}),yaw:(id===1?-1:1)*(tall?.12:.3),elevation:.02}),
    {...night,shade:[.4,.24,.44],rim:id===1?rim(cold,0xffa040):rim(0xffa040,cold)}));
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{blur:.18,haze:0x4a3f7c,trim,lamps:[[w*.36,w*.06],[w*.64,w*.06]],pool:(a,b,far)=>.6*max(0,1-abs(far-1.8)/3)}));
  function draw(g,t){
    const s=14*t,u=t<.14?mix(3.4,2.5,t/.14):mix(2.5,.9,((t-.14)/1.11)**.8),H=cam.at(.05*sin(t*7),0,u),out=ramp(t,.1,.2);
    const drop=ramp(t,.5,1.15),[dx,dy]=[round(sin(t*47)*2),round(sin(t*63)*2)],[jx,jy]=jolt(t-.13,8);
    plate(g,sky,world,-s,dx+jx,dy+jy);
    g.save();g.translate(dx+jx,dy+jy);
    masts(g,cam,{s,power:.34,q:4.6});world.get().draw(g,-s);
    const mid=[w/2,cam.at(0,.42,3)?.y??h/2],heat=1-ramp(t,.75,1.2)*.65;
    rays(g,mid[0],mid[1],w*.8,t*9,0xffc27a,.5*out*heat,18,.06);
    glow(g,mid[0],mid[1],h*(.6+.3*out),0xff7a24,.9*heat);
    const rivals=id=>{const p=cam.at((id===1?-1:1)*(side+drop*.5),0,flank-.12*ramp(t,0,.4)+drop*1.5);return p};
    // He tears a hole in it. The edges curl back around him.
    const curtain=[],soot=[],wide=tall?.3:.5;
    for(let j=0;j<64;j++){
      const v=(j/64+t*1.5)%1,e=j%2?1:-1,z=u+.15+v*3.2,x=e*out*(.24+.2*v+wide*.35*ramp(t,.1,.5)*(1-v))+(1-out)*(j*.618%1-.5)*1.7,y=(j*.7549%1)*(.95+.5*(1-out)),p=cam.at(x,y,z);
      if(!p)continue;
      curtain.push([p.x,p.y,(.22+.1*(j%3))*p.k*(1-v*.3),(.95-v*.45)*(.3+.7*heat)]);
      if(j%3===0)soot.push([p.x+e*.12*p.k,p.y-.45*p.k,.34*p.k,.3*heat]);
    }
    const split=1-ramp(t,.16,.5);
    if(split>0)for(let j=0;j<60;j++){
      const x=((j*.618)%1-.5)*2.5,p=cam.at(x*(1+out*.9)+Math.sign(x)*out*.75,(j*.7549%1)**1.3*1.3-.05,2.15);
      curtain.push([p.x,p.y+sin(t*21+j)*.05*p.k,(.26+.12*(j%3)/2)*p.k,.75*split]);
    }
    plume(g,soot,smoke,{t,flow:[0,-240],lit:[0,10,.8],rough:1,size:70,stretch:1.3});
    plume(g,curtain,fire,{t,flow:[0,-460],rough:.95,size:44,stretch:2.8,gain:1.1});
    const dirt=[];
    for(const id of [1,2])wake(dirt,rivals(id),t*1.4,id,[0,-.04],7);
    wake(dirt,H,t*1.6,0,[0,-.05],8);
    plume(g,dirt,clay,{t,flow:[0,-90],lit:[0,-10,.75],rough:.8,size:44,stretch:1.4});
    const flankers=()=>{for(const id of [1,2]){const p=rivals(id);shade(g,p,cam);stand(g,awe[id-1],floor(t*15+id*2)%6,p)}};
    const own=()=>{
      shade(g,H,cam,.36);
      // Flame still clings to his back as he leaves it behind.
      const trail=[];
      for(let j=0;j<26;j++){const v=(j/26+t*3)%1,e=j%2?1:-1;trail.push([H.x+e*(.24+.13*v)*H.k,H.y-(.16+.8*v)*H.k,(.15*(1-v)+.05)*H.k,.6*(1-v)*heat])}
      plume(g,trail,fire,{t,flow:[0,-620],rough:1.05,size:.16*H.k,stretch:2.8});
      const i=floor(t*19)%8,ghost=1-ramp(t,.1,.24);
      stand(g,hero,i,H,0);if(ghost){g.globalAlpha=ghost;stand(g,hero,i,H,1);g.globalAlpha=1}
      for(let j=0;j<4;j++){const v=t*2.6+j/4;spray(g,(v%1)*.55,H.x+(j-1.5)*.34*H.k,H.y,H.k,50+j+floor(v)*5,9,(j-1.5)*.7,.7)}
    };
    if(u>flank+drop*1.5){own();flankers()}else{flankers();own()}
    lines(g,cam,t,44,.7*out,['#ffe6b8','#dfe6ff'],.36);
    embers(g,t*2,w,h,44,0,12);
    g.restore();
    flare(g,mid[0],mid[1],w*.8,1.2*max(0,1-abs(t-.15)/.12),0xffd9a0);veil(g,'#ffe2a8',.75*max(0,1-abs(t-.02)/.09)+.35*max(0,1-abs(t-.16)/.05),w,h);
    vignette(g,w,h,.55);
  }
  return {draw,jobs:[sky,world,...hero.jobs([0,4]),...awe.flatMap(a=>a.jobs([0,3])),...hero.jobs([2,6,1,3,5,7],true),...awe.flatMap(a=>a.jobs([1,2,4,5],true))]};
}

// How a bird leaves the ground, reaches, and hangs there. n runs 0 to 1.
const throwSelf=(id,n)=>({expression:'focused',wind:{phase:1+n*2.6,power:1.1},motion:{...still,rise:mix(2,7,n),feet:mix(5,15,n),trail:mix(4,25,n),pitch:mix(.24,.62,n),dip:mix(-.12,-.46,n),tuck:mix(0,-7,n),
  spread:id===2?mix(1.1,.8,n):mix(.7,.3,n),gape:id===2?mix(3,7,n):id===1?1:mix(0,2.5,n),...(id===2?{}:{soar:mix(1.05,.12,n**.8),reach:id===1?.7:.92})}});
function silver(g,w,h,cam,t,k=1){
  // Cold haze with every lamp behind them.
  glow(g,w*.5,h*.3,h*.95,0xaebcff,.55*k);
  rays(g,w*.52,h*.06,w*.75,t,0xdfe6ff,.4*k,11,.09,3);
}
function drops(g,t,w,h,n,seed,mud=true,drift=-14){
  // Water and clay stay where the last stride left them.
  const r=rng(seed);
  for(let i=0;i<n;i++){
    const z=.4+r()*1.4,x=((r()*w*1.1+t*drift*z)%(w*1.1)+w*1.1)%(w*1.1)-w*.05,y=h*(.2+r()*.62)+t*(r()*16-5)*z,s=max(1,round(z*h/240*(.6+r())));
    if(!mud||i%3){box(g,'#7f8fd4',x,y,s,s*1.6);box(g,'#ffffff',x,y,max(1,s*.5),max(1,s*.6))}else clod(g,x,y,20,-60+t*50,s*1.3);
  }
}

// 9. Slow motion, and all three are off the ground.
function lunge(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{x:.3,y:.46,yaw:-.2,pitch:-.11,roll:-.05,zoom:1.06}:{x:1.02,y:.5,yaw:-.42,pitch:-.055,roll:-.055,zoom:1.08});
  const at=tall?[[.02,2.05],[-.7,2.75],[.46,3.1]]:[[.16,2.1],[-1.18,2.45],[1.08,2.8]],yaw=tall?[-.42,-.5,-.2]:[-.55,-.78,-.32];
  const look={shade:[.34,.34,.6],light:[1.02,.99,1],rim:[{from:[.35,-1],color:0xf4f7ff,width:max(3,round(h/120))},{from:[-.9,-.3],color:0xaebcff,width:max(2,round(h/200)),power:.75}]};
  const field=[0,1,2].map(id=>actor(id,'lunge',cam.f/at[id][1],150,i=>({...throwSelf(id,i/(id?5:8)),yaw:yaw[id],elevation:.03,roll:-cam.roll,dither:.7}),look));
  const sky=heaven(w,h,cam,0x55609c),world=prep(()=>ride(w,h,cam,{haze:0x55609c,reach:17,trim,lamps:[[w*.3,w*.08],[w*.66,w*.1]],pool:(a,b,far)=>.4*max(0,1-abs(far-2.2)/3)}));
  const mist=prep(function*(){
    const g=surface(w,h),puffs=range(22).map(j=>[w*((j*.151)%.9+.05),h*(.56+.07*sin(j*1.7)),h*(.12+.07*(j%3)),.2]);
    plume(g,puffs,[0x252b5c,0x3b437c,0x5a659e,0x8893c4,0xc0c9ea],{t:2,flow:[40,-10],lit:[0,10,.8],rough:.9,size:100,stretch:2.4,melt:.6});
    return g.canvas;
  });
  const satin=[0x8f1230,0xbd1f34,0xe33640,0xff6a58].map(c=>0xff000000|(c&255)<<16|c&0xff00|c>>16);
  let cloth;
  // One wide ribbon. The folds roll along it under one bright edge.
  function tapeAcross(g,A,B,t,near){
    const x0=max(0,floor(min(A.x,B.x)+near)),x1=min(w,ceil(max(A.x,B.x)+near)),W=x1-x0;
    if(W<2)return;
    cloth??=surface(w,h);
    const img=cloth.createImageData(W,h),px=new Uint32Array(img.data.buffer);
    let top=h,low=0;
    for(let i=0;i<W;i++){
      const v=clamp((x0+i-near-A.x)/((B.x-A.x)||1)),k=1/mix(1/A.k,1/B.k,v),wave=sin(v*11-t*5)*.012+sin(v*23+t*7)*.006,y=mix(A.y,B.y,v)+(sin(PI*v)*.05+wave)*k,d=.052*k,a=max(0,round(y-d)),b=min(h-1,round(y+d));
      top=min(top,a);low=max(low,b);
      for(let j=a;j<=b;j++){
        const f=sin(v*15-t*3+(j-a)/d*.45)*.5+.5+(grain(x0+i,j)-.5)*.3;
        px[j*W+i]=j===a||j===b?0xff220a3a:j-a<d*.22+1?0xffb0c2ff:satin[clamp(floor(f*4),0,3)];
      }
    }
    cloth.clearRect(0,0,w,h);cloth.putImageData(img,0,0);g.drawImage(cloth.canvas,0,top,W,low-top+1,x0,top,W,low-top+1);
  }
  function draw(g,t){
    const n=t/1.4,e=1-(1-n)**1.5,s=t*.55,slide=round(mix(w*.02,-w*.02,n));
    paste(g,sky.get(),round(slide*.3),0);
    masts(g,cam,{s:s+3,power:.42,q:4.4,gap:8,n:4});world.get().draw(g,-s);silver(g,w,h,cam,t);
    paste(g,mist.get(),round(t*14-10),0);drops(g,t,w,h,46,12);
    const grit=[];
    for(const id of [2,1,0]){
      const [q,u]=at[id],p=cam.at(q,0,u+.35-e*.2);
      for(let j=0;j<7;j++)grit.push([p.x+(.1+j*.085+t*.05)*p.k,p.y-(.03+(j%3)*.07+t*.03)*p.k,(.09+j*.02+t*.03)*p.k,.5]);
    }
    plume(g,grit,clay,{t:t*.25,flow:[60,-40],lit:[4,-10,.75],rough:.85,size:40,stretch:1.3});
    for(const id of [2,1,0]){
      const [q,u]=at[id],go=e*(id?.2:.32),p=cam.at(q-go*.25,0,u-go),arc=.13+.12*sin(PI*min(1,.12+n*.8)),poses=id?5:8;
      p.x+=slide*(1.2-u*.2);
      shade(g,p,cam,.34-.06*arc,.55);stand(g,field[id],min(poses,round(n*poses)),p,0,arc);
      if(id===2){
        const m=[p.x-.2*p.k,p.y-(.5+arc)*p.k],puffs=range(9).map(j=>[m[0]-j*.05*p.k,m[1]+sin(j*2+t*3)*.03*p.k,(.07+j*.009)*p.k,1.5-j*.14]);
        plume(g,puffs,fire,{t:t*.4,flow:[-160,-60],rough:.9,size:16,gain:1.3});glow(g,...m,.45*p.k,0xff7a24,.5);
      }
    }
    const r=rng(33);
    for(let i=0;i<17;i++){const x=w*(.12+r()*.8)+t*(r()*22-11),y=h*(.2+r()*.5)+t*r()*13;feather(g,x+slide*2,y,max(2,round((1.6+r()*2.8)*h/400)),sin(t*1.6+i*2)*1.1+i,['#ffffff','#ffd58a','#7ad0a0'][i%3],['#98a2d0','#a8683c','#22604e'][i%3])}
    drops(g,t,w,h,18,45,false);
    // The tape cuts across the frame between them and us.
    const A=cam.at(tall?-.9:-1.75,.52,tall?1.9:1.75),B=cam.at(tall?.72:1.34,.4,tall?.95:.72),near=slide*2.2;
    for(const [p,k] of [[A,1],[B,1]]){const f=.055*p.k;box(g,'#1c1836',p.x+near-f-1,p.y-.16*p.k,f*2+2,h);box(g,'#eef0ff',p.x+near-f,p.y-.15*p.k,f*2,h);box(g,'#9aa2cc',p.x+near+f*.3,p.y-.15*p.k,f*.7,h);box(g,'#c8283a',p.x+near-f-1,p.y-.05*p.k,f*2+2,.13*p.k)}
    tapeAcross(g,A,B,t,near);
    flare(g,w*.5,h*.2,w*.7,.5,0xdfe6ff);
    vignette(g,w,h,.55);
  }
  return {draw,jobs:[sky,world,mist,...field[0].jobs([0,4,8]),...field[1].jobs([0,3]),...field[2].jobs([0,3]),...field[0].jobs([2,6,1,3,5,7],true),...field[1].jobs([5,1,2,4],true),...field[2].jobs([5,1,2,4],true)]};
}

// 10. Side on, three beaks and one line. The flash, one frozen frame, then day.
function finish(w,h,trim,confetti){
  const tall=h>w,cam=lens(w,h,tall?{x:6,y:2.3,yaw:-PI/2,pitch:.24,zoom:2.45}:{x:6,y:2.3,yaw:-PI/2,pitch:.262,zoom:2.4});
  const lane=[0,1.05,-1.1],lead=[0,tall?-.36:-.46,-.2],tape=w*(tall?.7:.6),lineAt=(tape-w/2)/(cam.f/hypot(6,2.3));
  const look={shade:[.3,.3,.56],light:[1.08,1.02,.98],rim:[{from:[.95,-.3],color:0xffffff,width:max(3,round(h/115))},{from:[-.3,-1],color:0xbac6ff,width:max(2,round(h/190)),power:.8}]};
  const field=[0,1,2].map(id=>actor(id,'finish',cam.f/(cam.x-lane[id]),id===1?150:150,i=>({...throwSelf(id,.62+i*(id?.1:.076)),profile:true,yaw:1.3,elevation:.27,dither:.7}),look));
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{haze:0x2c3270,blur:.12,only:-1,reach:60,pool:(a,b,far,K)=>K===0?.35:K===3?-.12:-.1}));
  function scene(g,T,snap){
    // T runs 0 to 1 at the tape. snap is how long ago the flash went.
    const e=T,s=e*.9+snap*1.2,[dx,dy]=[round(sin(T*40)*.6),0];
    paste(g,sky.get(),0,0);g.save();g.translate(dx,dy);
    world.get().draw(g,s+40);
    const Z=lineAt+(1-e)*.36-snap*1.6,post=cam.at(-2.75,0,Z),near=cam.at(2.6,0,Z);
    // Chalk across the track, and the post the tape is tied to.
    {
      const a=cam.at(-2.6,0,Z-.07),b=cam.at(2.6,0,Z-.07),c=cam.at(2.6,0,Z+.07),d=cam.at(-2.6,0,Z+.07);
      g.fillStyle='#f3e6d0';g.beginPath();for(const p of [a,b,c,d])g.lineTo(round(p.x),round(p.y));g.fill();
      const f=.06*post.k;box(g,'#14132c',post.x-f-1,0,2*f+2,post.y);box(g,'#eef0ff',post.x-f,0,2*f,post.y);box(g,'#8c95c6',post.x+f*.3,0,f*.7,post.y);
    }
    // Speed is still written across the background.
    const r=rng(71);
    g.save();g.globalCompositeOperation='screen';
    for(let i=0;i<34;i++){const y=h*(.16+r()*.66),x=((r()*w*1.4-T*60-snap*300)%(w*1.4)+w*1.4)%(w*1.4)-w*.3;g.globalAlpha=.14+r()*.3;box(g,'#cfd8ff',x,y,w*(.05+r()*.16),1)}
    g.restore();
    if(snap<=0){const f=rng(5+floor(T*22));for(let i=0;i<3;i++){const x=f()*w,y=h*(.17+f()*.2);glow(g,x,y,h*.05,0xffffff,.95);gleam(g,x,y,3+f()*3)}}
    drops(g,T*.6+snap*2,w,h,34,28);
    const grit=[],P=[];
    for(const id of [2,0,1]){
      const p=cam.at(lane[id],0,0),gain=id?lead[id]+(1-e)*(id===1?.1:.05):mix(-.15,.035,e);
      p.x=tape+(gain-.44+snap*(id?.5:.8))*p.k;p.up=.11+.05*sin(PI*min(1,.3+T*.6))-snap*.12;P[id]=p;
      for(let j=0;j<7;j++)grit.push([p.x-(.3+j*.1+T*.06)*p.k,p.y-(.02+(j%3)*.05)*p.k,(.08+j*.018)*p.k,.5]);
    }
    plume(g,grit,clay,{t:T*.3+snap,flow:[-90,-30],lit:[8,-8,.75],rough:.9,size:38,stretch:1.8});
    const pose=id=>min(5-(id?1:0),floor(T*(id?4.4:5.4)));
    // The tape: tied to the post, bowed over his chest, then torn in two.
    const chest=[max(cam.at(0,0,Z).x,P[0].x+.43*P[0].k),P[0].y-(.44+P[0].up)*P[0].k],ends=[[post.x,post.y-.55*post.k],[near.x,near.y-.5*near.k]];
    const ribbon=n=>{
      const from=ends[n],wide=max(3,round(.05*P[0].k)),pts=[];
      for(let i=0;i<=46;i++){
        const v=i/46;
        if(snap>0){const a=snap*9+v*6;pts.push([from[0]+w*v*(.24+snap*.12)+sin(a)*v*.1*P[0].k,from[1]+(n?-1:1)*v*h*(.16-snap*.1)+cos(a*1.2)*v*.13*P[0].k])}
        else pts.push([mix(from[0],chest[0],v)+(1-v)*v*2,mix(from[1],chest[1],v)]);
      }
      pts.forEach(([x,y],i)=>{if(i)stroke(g,'#3a0a22',...pts[i-1],x,y,wide+2)});
      pts.forEach(([x,y],i)=>{if(i){const f=sin(i*.32+snap*9+T*3+n);stroke(g,f>.45?'#ff6a58':f>-.1?'#e33640':f>-.7?'#bd1f34':'#8f1230',...pts[i-1],x,y,wide)}});
    };
    for(const id of [2,0,1]){
      if(id===0)ribbon(0);
      shade(g,P[id],cam,.34,.5);stand(g,field[id],pose(id),P[id],0,P[id].up);
      if(id===0)ribbon(1);
    }
    for(let i=0;i<20;i++){const x=P[0].x-r()*w*.42+T*r()*12+snap*w*.3*(r()-.3),y=h*(.24+r()*.5)+T*r()*9+snap*30;feather(g,x,y,max(2,round((1.6+r()*3)*h/400)),sin(T*3+snap*5+i*2)+i,['#ffffff','#ffd58a','#7ad0a0'][i%3],['#98a2d0','#a8683c','#22604e'][i%3])}
    drops(g,T*.6+snap*2,w,h,14,81,false);
    g.restore();
    // The lamp on the line warms up before it goes.
    glow(g,post.x+dx,h*.36,h*(.2+.3*e),0xffffff,.25+.25*e);
    vignette(g,w,h,.5);
    return {mark:P[0].x+.445*P[0].k,flash:[post.x,h*.4]};
  }
  // Print the winning frame as a two-ink photograph.
  const print=prep(function*(){
    const g=surface(w,h),{mark}=scene(g,1,0);yield;
    const img=g.getImageData(0,0,w,h),a=img.data,ink=[[12,10,34],[48,34,74],[142,84,84],[238,182,124],[255,250,232]];
    for(let p=0;p<a.length;p+=4){
      const x=(p>>2)%g.canvas.width,y=(p>>2)/g.canvas.width|0,v=(a[p]*.35+a[p+1]*.5+a[p+2]*.15)/255;
      [a[p],a[p+1],a[p+2]]=ink[clamp(floor((v*1.2-.08)*4+.5+(grain(x,y)-.5)*.62),0,4)];
    }
    g.putImageData(img,0,0);
    return {cv:g.canvas,mark};
  });
  function draw(g,t){
    if(t<.6){scene(g,t/.6,0);return}
    if(t<1.1){
      const u=t-.6,{cv,mark}=print.get();
      g.drawImage(cv,0,0);box(g,'#ff4b38',mark,0,1,h);
      const m=round(min(w,h)*.05),a=round(h*(tall?.14:.2)),b=max(1,round(h/250));
      for(const x of [m,w-m])for(const y of [a,h-a]){box(g,'#fff8dc',x-(x>w/2?m:0),y,m,b);box(g,'#fff8dc',x,y-(y>h/2?m:0),b,m)}
      veil(g,'#fffdf0',1-ramp(u,.03,.2),w,h);
      return;
    }
    // The flash never quite fades. It turns into morning.
    const u=t-1.1,{flash:[x,y]}=scene(g,1,.02+u*.5),bloom=ramp(u,.06,.66);
    confetti(g,w,h,u+.3,150);
    rays(g,x,y,w*1.1,u*4,0xfff0b0,.5+bloom,16,.08);glow(g,x,y,h*(.5+bloom*2.4),0xfff3b8,.6+bloom*1.2,1.2);
    veil(g,'#fff6d2',ramp(u,.2,.7),w,h);
  }
  return {draw,jobs:[sky,world,...field[0].jobs([0,3,5]),...field[1].jobs([0,3]),...field[2].jobs([0,3]),...field[0].jobs([1,2,4],true),...field[1].jobs([4,1,2],true),...field[2].jobs([4,1,2],true),{later:true,step:()=>(function*(){while(!print.step())yield})()}]};
}
C.openingRace={launch,bend,resolve,surge,lunge,finish,masts,bank,heaven,
  kit:{fire,steam,smoke,clay,cold,still,jolt,range,gaits,sprint,night,prep,actor,stand,spot,shade,plate,clod,spray,embers,lines,wake,throwSelf,drops}};
})();
