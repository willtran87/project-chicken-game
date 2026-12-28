// The cold open starts in the last of the night and ends in the first of the
// sun. Each shot is drawn from its own local clock, so pausing, resizing and
// the frame exporter all see the same picture.
(() => {
'use strict';
const C=CTL,{surface,box,oval,stroke,gleam,paste,clamp,cached,model,motes}=C.openingArt;
const {mix,ramp,css,grain,etch,gradient,glow,rays,shaft,flare,sun,cumulus,ridge,fog,vignette,veil,
  dust,feather,roll,seatFans,readyRelic,cup}=C.openingLight;
const {sin,cos,PI,abs,floor,ceil,min,max,round}=Math;
const {makeRng:rng,noise}=C.countyArt;
// Cuts land on a 120 BPM grid shared with the score and the title theme.
const reel=[
  [0,'First light'],[4.5,'Rain or shine'],[6.5,'The fence run'],[8.5,'Fire practice'],[10.5,'The road in'],
  [14.5,'The Golden Egg'],[18,'The tunnel'],[20,'Three abreast'],[22,'The rivals'],[25,'On your marks'],
  [28,'Breakaway'],[29.25,'Shoulder to shoulder'],[31.25,'The water jump'],[33.25,'The bend'],
  [34.3,'Down'],[36.3,'One small voice'],[38.3,'One claw'],
  [39,'The chase'],[41,'The wall of fire'],[43,'Crown sprint'],[44.25,'The lunge'],[45.65,'Photo finish'],[47.5,'Morning']
];
const duration=51.5;
const shot=t=>t<duration?(reel.findLast(([start])=>t>=start)||reel[0])[1]:'Title';
// Arena effects stand in for the score when the stereo mix cannot load.
const sounds=[
  [2.4,'cluck-low'],[4.5,'thud'],[5,'step'],[5.9,'splash'],[6.27,'splash'],[6.9,'step'],[7.4,'step'],[7.9,'step'],[9,'gasp'],
  [10.95,'cheer'],[11.92,'crowd'],[13.42,'cheer'],[14.5,'thud'],[15.5,'thud'],[16,'thud'],[16.5,'cheer'],[17.1,'crowd'],
  [18,'thud'],[18.5,'step'],[19,'step'],[19.5,'step'],[20,'stamp'],[20.5,'flash'],[21,'stamp'],[21.5,'flash'],
  [22,'cluck-high'],[22.75,'cluck-low'],[24.25,'cluck'],[25.5,'bell'],[26,'bell'],[26.35,'rattle'],[26.5,'bell'],
  [28,'whistle'],[28.05,'crowd'],[28.3,'step'],[28.8,'step'],[29.3,'step'],[30,'thud'],[30.5,'thud'],[31.75,'gasp'],[32.8,'splash'],
  [33.68,'gasp'],[33.78,'thud'],[37,'cluck-high'],[37.62,'cluck-high'],[37.9,'crowd'],[38.62,'splash'],
  [39,'step'],[39.5,'step'],[40,'step'],[40.5,'gasp'],[41.75,'gasp'],[43,'step'],[43.5,'step'],[44.25,'gasp'],
  [46.25,'flash'],[46.75,'cheer'],[47.5,'crowd'],[49,'cluck-low'],[49.05,'cluck-high'],[49.5,'cheer']
];
// A set or a pose that builds in short steps. Asking for one that isn't
// finished completes it on the spot.
function prep(make){
  let it,done=false,value;
  const step=()=>{
    if(done)return true;
    const r=(it??=make()).next();
    if(r.done){done=true;value=r.value}
    return done;
  };
  return {step,get(){while(!step());return value}};
}
const range=(n,from=0)=>Array.from({length:n},(_,i)=>i+from);
const haze=[0x3a1a3c,0x64304a,0xa04e4c,0xe08a55,0xffc27a];
const fire=[0xb8201e,0xf0481f,0xff8a22,0xffcf45,0xfff6c0];
const still={rise:0,feet:0,pitch:0,spread:.05,bank:0,dip:0,look:0,tilt:0,tuck:0,gape:0};
const jolt=(t,k=4,span=.32)=>t<0||t>span?[0,0]:[round(k*(1-t/span)**1.6*sin(t*88)),round(k*(1-t/span)**1.6*cos(t*67))];
// One dark shape with the light behind it.
function shadowed(cv,fill,lit,dx,dy){
  const g=surface(cv.width,cv.height),W=cv.width,H=cv.height;
  g.drawImage(cv,0,0);
  const img=g.getImageData(0,0,W,H),a=img.data,on=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&a[4*(y*W+x)+3]>99;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(on(x,y))box(g,on(x+dx,y+dy)?fill:lit,x,y);
  return g.canvas;
}
// A stem bends more toward its tip. Straight stretches go down in one stroke.
function blade(g,x,y,n,bend,wide,tip=0){
  for(let j=0;j<n;){
    const X=round(x+bend*(j/n)**2);
    let e=j+1;while(e<n&&round(x+bend*(e/n)**2)===X)e++;
    g.fillRect(X,round(y-e+1),tip||j<n*.6?wide:1,e-j);j=e;
  }
}
function truss(g,x,y,Y,wide,fill,lit,side=1){
  for(let j=y,k=0;j<Y;j+=wide*1.5,k++){
    const e=min(Y,j+wide*1.5);
    stroke(g,fill,k%2?x:x+wide,j,k%2?x+wide:x,e,2);
  }
  box(g,fill,x-1,y,3,Y-y);box(g,fill,x+wide-1,y,3,Y-y);
  box(g,lit,side>0?x+wide+1:x-1,y,1,Y-y);
}
function confetti(g,w,h,t,n){
  const r=rng(604),k=max(1,h/300);
  for(let i=0;i<n;i++){
    const x=(r()*w+sin(t*3+i)*12+45*t)%(w+18),y=(h*r()+t*(r()*90+80))%h,spin=cos(t*(6+r()*5)+i),c=i%5;
    const tone=['#ffbf1f','#fff7c2','#fe4735','#1aa5a8','#ff6598'][c],back=['#b8700f','#d9b98a','#9c1f2c','#0c5f6e','#a93468'][c];
    box(g,spin>0?tone:back,x-abs(spin)*3*k,y,max(1,abs(spin)*6*k),(2+i%2)*k*.8);
  }
}
const lampScale=n=>max(2,round(n/58));

// 1. A lone rooster on a fence post calls up the sun.
const crow=[
  [-2,.15,.34,3,.03,0],[-1.2,.14,.3,2.4,.05,0],               // dozing
  [0,.06,.1,1,.08,0],[1,-.02,-.02,-1.5,.12,0],                 // stirring
  [2.5,-.05,-.04,-2,0,0,1.02,.92],[.5,.04,.02,-1,0,0,-.3,.8],  // wing beats
  [-2.5,.1,.2,2.5,0,0,-.75,.55],                              // breath in
  [2,-.15,-.12,-4.5,0,3.5,.3,.85],                            // and out
  [3.4,-.24,-.24,-7,0,6.4,.86,1],[3.9,-.26,-.27,-7.5,0,7.4,.98,1.03],[3.2,-.23,-.22,-6.8,0,5.6,.72,.98],
  [2,-.12,-.08,-4,0,2,.1,.85],[1,-.06,.02,-2.4,.1,0],[.6,-.05,.05,-2,.06,0]
].map(([rise,pitch,dip,tuck,spread,gape,soar,reach])=>({...still,rise,pitch,dip,tuck,spread,gape,soar,reach}));
const crowCue=[[0,0],[.45,1],[.95,0],[1.25,2],[1.38,3],[1.5,4],[1.6,5],[1.71,4],[1.81,5],[1.92,4],[2.02,5],[2.12,6],[2.34,7]];
// He throws the note, holds it with everything shaking, then lets it fall.
function crowFrame(t){
  if(t<2.42)return crowCue.findLast(([at])=>t>=at)[1];
  if(t<2.62)return t<2.5?8:9;
  if(t<3.95)return [9,8,9,9,8,10][floor((t-2.62)*11)%6];
  return t<4.12?11:t<4.3?12:13;
}
function daybreak(w,h){
  const tall=h>w,cx=round(w*.5),R=round(min(h*.3,w*.44)),post=round(h*(tall?.68:.7)),rest=round(post-R*.8);
  const bird=round(min(h*.7,w*1.08)),pad=40,k=min(h/400,w/300);
  const hill=x=>post+h*(.02+.045*sin(x*.009+1)+.02*sin(x*.026));
  const crest=x=>post+h*.085+((x-pad-cx)/w)**2*h*.32+3*k*sin(x*.05)+2*k*sin(x*.13);
  const night=prep(function*(){return gradient(w,h,[[0,0x04050f],[.3,0x0b0c28],[.5,0x1f1440],[.66,0x481d43],[.76,0x7c2c36],[1,0x7c2c36]])});
  const dawn=prep(function*(){return gradient(w,h,[[0,0x1c1c58],[.17,0x432a74],[.34,0x8b3673],[.5,0xd84f5c],[.62,0xff8a4c],[.73,0xffc566],[.82,0xffe39a],[1,0xffe39a]])});
  const bank=(ys,ks,n,tones,seed)=>prep(function*(){
    const g=surface(w+2*pad,h),r=rng(seed);
    for(let i=0;i<n;i++){cumulus(g,(i+.2+r()*.6)/n*(w+2*pad),h*mix(...ys,r()),k*mix(...ks,r()),tones,seed*7+i);yield}
    return g.canvas;
  });
  const high=bank([.1,.27],[.5,.95],tall?4:6,['#ff8f5e','#c44a68','#6d2c67','#3d1f56'],31);
  const low=bank([.36,.5],[.8,1.45],tall?4:6,['#ffd07a','#ff8a52','#cf4a5c','#8a3366'],47);
  // The farm sleeps along the skyline, each ridge a little nearer the dark.
  const distant=prep(function*(){
    const g=surface(w+2*pad,h),W=w+2*pad;
    const at=(y,a,s,seed)=>x=>post+h*(y+a*(noise(x,9,60*k*s,seed)-.5)+a*.5*(noise(x,3,22*k*s,seed+4)-.5));
    ridge(g,W,at(-.085,.12,1.5,3),'#b1506a','#ffc07c',0,3);fog(g,W,post-h*.03,h*.07,0xffa663,.5);yield;
    ridge(g,W,at(-.035,.09,1.1,8),'#7e3760','#ff9a62',.12,4);fog(g,W,post+h*.01,h*.055,0xff8c58,.4);yield;
    return g.canvas;
  });
  const barn=w*(tall?.16:.15)+pad,mill=w*(tall?.86:.86)+pad;
  const farm=prep(function*(){
    const g=surface(w+2*pad,h),W=w+2*pad;
    const place=(name,x,q,dx)=>{const cv=shadowed(model(name),'#391539','#ff9d58',dx,-1);paste(g,cv,x-76*q,hill(x)+4-125*q,152*q,150*q)};
    place('silo',barn-36*k,.82*k,1);yield;place('barn',barn,.82*k,1);yield;place('mill',mill,.74*k,-1);yield;
    for(const [i,x] of [.29,.33,.71,.97,.02].entries()){place(String(1+i%4),x*w+pad,(.42+.13*(i%3))*k,x<.5?1:-1);yield}
    ridge(g,W,hill,'#391539','#e8703f',.34,6);
    return g.canvas;
  });
  const rotor=prep(function*(){return shadowed(model('rotor'),'#391539','#d9643f',-1,-1)});
  const near=prep(function*(){
    const g=surface(w+2*pad,h),dark='#12081c';
    for(let x=0;x<w+2*pad;x++){const y=crest(x);box(g,dark,x,y,1,h);if((x*7)%11<4)box(g,'#4a1a34',x,y)}
    yield;
    const step=round(min(w*.18,96*k)),rail=x=>crest(x)-h*.058;
    for(let i=-6;i<=6;i++){
      const x=cx+pad+i*step,y=i?rail(x):post,wide=i?round(5*k)+1:round(9*k)+1;
      if(i<6)for(const dy of [.012,.034])for(let j=0;j<step;j++){
        const u=j/step,X=x+j,a=i?rail(x):post+h*.012,b=i===-1?post+h*.012:rail(x+step),Y=mix(a,b,u)+h*dy+4*k*sin(PI*u);
        box(g,dark,X,Y,1,max(2,2.4*k));if(j%7<5)box(g,'#7e2d3b',X,Y);
      }
      box(g,dark,x-(wide>>1),y,wide,h*.2);box(g,'#ffb566',x-(wide>>1),y,wide,1);
      box(g,'#a3423f',x+(i>0?-(wide>>1):(wide>>1)),y+1,1,h*.045);
    }
    return g.canvas;
  });
  const r=rng(64),blades=range(round(w*(tall?1.5:1.05))).map(()=>[r()*(w+2*pad),(4+r()*12)*k,r()*6-3,r()]);
  const stalks=range(tall?9:18).map(i=>[(i%2?1-r()*.24:r()*.24)*(w+80)-40,h*(.2+r()*.2),r()*6-3,r()]);
  const W=lampScale(bird);
  const actor=roll(0,'crow',bird,i=>({motion:crow[i],profile:true,yaw:1.12,span:138,pivot:.84,dither:.5,wind:{phase:i*1.7,power:.35+(i>3)*.35}}),[
    {shade:[.075,.06,.15],light:[.25,.2,.42],rim:[{from:[.5,-1],color:0x6a6fc4,width:max(2,W-1),power:.55}]},
    {shade:[.15,.075,.19],light:[.52,.27,.33],rim:[{from:[-.9,-.35],color:0xff8a4a,width:W,power:.95},{from:[.95,-.4],color:0xffe2a0,width:W+1}]}
  ]);
  function draw(g,t){
    const light=ramp(t,.5,3.9),y=mix(post+R*1.12,rest,ramp(t,.35,4.2)),call=ramp(t,2.38,2.62)*(1-ramp(t,3.7,4.3));
    const strip=(cv,x,y,top,deep)=>{const a=max(0,round(top)),b=min(round(deep),cv.height-a);g.drawImage(cv,0,a,cv.width,b,x,y+a,cv.width,b)};
    // The camera rises out of the grass. Each plane moves by its distance.
    const lift=1-ramp(t,0,3.4),shift=(q,rate=1)=>[-pad+round(q*(9-t*4)),round(q*lift*h*.085*rate)];
    if(light<1)paste(g,night.get(),0,0);
    if(light){g.globalAlpha=light;paste(g,dawn.get(),0,0);g.globalAlpha=1}
    const q=rng(119);
    for(let i=0;i<110;i++){const X=w*q(),Y=h*.55*q(),a=(1-light*1.25)*(1.2+sin(t*3+i*2)*.9);if(a>.35)gleam(g,X,Y,i%9?min(1.4,a):a*1.6)}
    glow(g,cx,y,R*3.1,0xff6a3c,.35+.6*light);glow(g,cx,y,R*1.9,0xffc468,.9*light);
    g.globalAlpha=.16+.84*light;strip(high.get(),-pad+round(t*2.5),shift(.12)[1],0,h*.36);g.globalAlpha=1;
    rays(g,cx,y,w*.95+h*.3,t*2.2,0xffdb8c,.2*light+.5*call,14,.085);
    sun(g,cx,y,R,t);
    g.globalAlpha=.12+.88*light;strip(low.get(),-pad+round(t*5),shift(.2)[1],h*.18,h*.46);g.globalAlpha=1;
    const [fx,fy]=shift(.3);strip(distant.get(),fx,fy,post-h*.22,h);
    const [mx,my]=shift(.5);strip(farm.get(),mx,my,post-h*.34,h);
    g.save();g.translate(round(mill+mx-3.8*k),round(hill(mill)+my+4-45.5*k));
    g.rotate(floor(t*12)*PI/80+.4);const d=round(56*k);paste(g,rotor.get(),-d,-d,2*d,2*d);g.restore();
    fog(g,w,post+h*.05+my,h*.075,0xff9a62,.42*light);
    // Startled off the barn roof, a flock crosses the sun.
    if(t>2.48)for(let i=0;i<23;i++){
      const u=t-2.48-(i%6)*.045,side=i%4?1:-1;
      if(u<0)continue;
      const X=w*(tall?.2:.15)+side*u*w*(.1+.035*(i*5%7))+(i*7%23)*2.4*k,Y=post-h*(.05+u*(.12+.05*(i*3%7)))-9*k*sin(i*2),s=(2.6+(i%3)*1.1)*k,v=sin(t*20+i*2);
      for(const e of [-1,1]){stroke(g,'#220b2a',X,Y,X+e*s,Y-v*s*.9,max(1,k*1.5));stroke(g,'#220b2a',X+e*s,Y-v*s*.9,X+e*s*1.9,Y-v*s*.35,1)}
    }
    const [nx,ny]=shift(1);
    strip(near.get(),nx,ny,post-2,h);
    flare(g,cx,y-R*.1,w*.75,ramp(t,2.3,2.7)*(1.2-.6*ramp(t,3,4.4)));
    const i=crowFrame(t),px=cx+nx+pad,py=post+ny+2;
    if(light<1)actor.draw(g,i,px,py,0);
    if(light){g.globalAlpha=light;actor.draw(g,i,px,py,1);g.globalAlpha=1}
    // Loose down shakes free with each beat of his wings.
    if(t>1.5)for(let j=0;j<9;j++){
      const u=(t-1.5-j%3*.21)*.8;
      if(u>0&&u<1.9)feather(g,px+(j%2?1:-1)*bird*(.16+u*(.1+.03*j))+sin(t*3+j)*5*k,py-bird*(.5-.13*u*u-.05*(j%4)),max(2,round((2+j%2)*k)),sin(t*4+j)*1.1,'#ffd9a4','#a5505a');
    }
    // Warm breath hangs in the cold air.
    if(t>2.42&&t<4.4)for(let j=0;j<11;j++){
      const u=(t-2.42)*1.15-j*.135;
      if(u>0&&u<1)glow(g,px+bird*(.17+u*.27),py-bird*(.8+u*.2)+sin(j*3)*5*u,(4+u*24)*k,0xffc98c,.5*(1-u));
    }
    // Wind runs through the grass at his feet.
    g.fillStyle='#12081c';
    const gust=x=>sin(t*1.9-x*.021)*3.4*k+sin(t*3.4-x*.07)*1.5*k;
    for(const [x,n,lean] of blades){
      const X=x+nx,Y=crest(x)+ny+2,b=lean+gust(x);
      blade(g,X,Y,n,b,2);
    }
    g.fillStyle=light>.4?'#ff9a52':'#6a3158';
    for(const [x,n,lean,v] of blades)if(v<.4)g.fillRect(round(x+nx+lean+gust(x)),round(crest(x)+ny+2-n),1,v<.12?2:1);
    for(const [x,n,lean,v] of stalks){
      const X=x-40+round(2.2*(9-t*4)),b=(lean+gust(x)*2)*1.4,Y=h+lift*h*.12;
      g.fillStyle='#0b0513';blade(g,X,Y,n,b,max(2,round(2.2*k)),1);
      // Ripe wheat, heavy at the tip.
      for(let j=0;j<11;j++){const sag=b*(1+(10-j)*.035),y=Y-n+j*2.3*k,e=j%2?1:-1;stroke(g,'#0b0513',X+sag,y+2*k,X+sag+e*3.4*k,y-2.4*k,2*k);if(v<.75&&e>0)box(g,light>.5?'#c2573f':'#2c1735',X+sag+3.4*k,y-2.4*k,1,1)}
    }
    motes(g,w,h,t,round(50*light));
    vignette(g,w,h,.62);
    veil(g,'#030309',1-ramp(t,.1,1.4),w,h);
  }
  return {draw,sun:{x:cx,y:rest,r:R},jobs:[night,...actor.jobs([0,1,2,3,4,5]),near,farm,distant,rotor,dawn,low,high,...actor.jobs([6,7,8,9]),...actor.jobs([10,11,12,13],true)]};
}

// 2. Match the sun to the Golden Egg, then let the floodlights show its size.
const lamps=[1,1.5,2];
function venue(w,h){
  const tall=h>w,cx=w/2,n=tall?10:8,top=h*.185,floorY=round(h*(tall?.76:.735));
  const pitch=j=>(tall?w/26:w/62)*(.74+.62*j/n);
  const line=(j,x)=>{const u=(x-cx)/cx;return mix(top,floorY,(j/n)**1.12)+h*(.032-.095*(j/n))*u*u*-1+h*.02*u*u};
  const towers=[[w*(tall?.1:.15),h*.12],[w*(tall?.9:.85),h*.12]];
  const seats=prep(function*(){
    const tint=[
      {shade:[.2,.14,.4],light:[.6,.42,.74],rim:[{from:[0,-1],color:0xbcaeff,width:1,power:.5}]},
      {shade:[.27,.16,.37],light:[.84,.62,.72],rim:[{from:[0,-1],color:0xffe3bd,width:1,power:.65}]}
    ],out=[];
    for(let g=0;g<3;g++){out.push(yield* seatFans(max(12,round(pitch([1,n*.5,n-1][g])*1.75)),tint));yield}
    return out;
  });
  const bowl=[0,1,2].map(beat=>prep(function*(){
    const g=surface(w,h),r=rng(42),fans=seats.get();
    paste(g,gradient(w,h,[[0,0x070922],[.12,0x141a4e],[.24,0x343a80],[1,0x343a80]]),0,0);
    for(let i=0;i<50;i++)box(g,'#aebdff',r()*w,r()*top*.8);
    yield;
    for(let j=0;j<=n;j++){
      for(let x=0;x<w;x++){
        const y=line(j,x),deep=line(j+1,x)-y+3;
        box(g,j%2?'#2f1a48':'#291642',x,y,1,deep);box(g,'#6d4270',x,y);box(g,'#1c0f33',x,y+1,1,2);
      }
      const group=min(2,floor(j/n*3)),p=pitch(j);
      if(j<n)for(let x=(j%2)*p*.5-2;x<w+p;x+=p){
        const a=r(),b=r(),c=r();
        if(a<.05)continue;
        const pose=beat===0?+(b<.18):beat===1?(b<.45?1:b<.7?2:0):(b<.62?2:1);
        const f=fans[group][group&&abs(x-cx)<w*.42?1:0][floor(c*7)][pose];
        g.drawImage(f.cv,round(x-f.n/2+f.x),round(line(j,x)+2-f.n*.86+f.y+(line(j+1,x)-line(j,x))*.62));
      }
      yield;
    }
    // A scalloped canopy and its truss close off the top of the bowl.
    for(let x=0;x<w;x++){
      const u=(x-cx)/cx,y=top-h*.062-u*u*h*.025,s=(x/(w/34))%1,flap=floor(x/(w/34))%2,drop=h*.018+sin(s*PI)*h*.012;
      box(g,'#160c2a',x,y-h*.02,1,h*.022);box(g,flap?'#a02f43':'#f0d3ae',x,y,1,drop);box(g,flap?'#6a1d38':'#b98a82',x,y,1,2);
      box(g,'#1a0d2c',x,y+drop,1,1);if(x%6===0)box(g,'#4a3462',x,y-h*.018,1,h*.016);
    }
    yield;
    for(const [i,[x,y]] of towers.entries()){
      truss(g,x-4,y,line(0,x)+2,8,'#150b28','#6a5590',i?-1:1);
      box(g,'#100820',x-h*.066,y-h*.045,h*.132,h*.084);box(g,'#5d4a86',x-h*.066,y-h*.045,h*.132,1);
    }
    // Light pools in the middle of the house and dies in the corners.
    g.globalCompositeOperation='multiply';
    const f=g.createRadialGradient(cx,h*.5,h*.1,cx,h*.5,w*(tall?.9:.62));
    f.addColorStop(0,'#fff');f.addColorStop(.5,'#c9b3dc');f.addColorStop(1,'#43306f');g.fillStyle=f;g.fillRect(0,0,w,h);
    g.globalCompositeOperation='source-over';
    return g.canvas;
  }));
  const dark=prep(function*(){
    const g=surface(w,h);paste(g,bowl[0].get(),0,0);
    g.globalCompositeOperation='multiply';box(g,'#25225c',0,0,w,h);g.globalCompositeOperation='source-over';veil(g,'#04040f',.42,w,h);
    return g.canvas;
  });
  // A cheer rolls around the house in a wave.
  function crowd(g,t,y=0,wild=1){
    const step=max(8,round(w/44));
    for(let x=0;x<w;x+=step){
      const v=sin(t*5.2-x/w*9)*.5+.5,beat=wild*v>.7?2:wild*v>.36||floor(t*6+x/step*1.7)%5===0?1:0;
      const cv=bowl[beat].get();g.drawImage(cv,x,0,step,h,x,round(y),step,h);
    }
  }
  return {crowd,dark,bowl,line,towers,n,floorY,top,jobs:[seats,...bowl,dark]};
}
function trophy(w,h,from,house){
  const tall=h>w,cx=round(w*.5),foot1=round(h*(tall?.79:.86)),q1=min(h*.0043,w*.0072),q0=from.r/31,{towers,line,floorY}=house;
  let mirror;
  const cast=prep(()=>readyRelic(max(q1,q0*.62)));
  const stage=prep(function*(){
    const g=surface(w,h),H=h-floorY;
    // Lacquered boards run to the back of the stage.
    paste(g,yield* etch(w,H,(x,y)=>{
      const p=y/H,u=(x-cx)/(w*(.42+p*1.5)),board=floor(u*26),seam=abs(u*26-board-.5)>.5-.03/(p+.12),n=noise(board*31,y,9,2)*.5+noise(x,y,34,board)*.3;
      const v=clamp(.16+.62*max(0,1-abs(u)*2.2)*(1-p*.25)+n*.16-(seam?.2:0)+(grain(x,y)-.5)*.14);
      return [0xff1c0b16,0xff2a1022,0xff3b1730,0xff4e213c,0xff6a3148,0xff8d4a55,0xffb56c60][floor(v*6.99)];
    }),0,floorY);
    box(g,'#ffcf86',0,floorY,w,1);box(g,'#12071d',0,floorY+1,w,2);
    return g.canvas;
  });
  function draw(g,t){
    const e=ramp(t,.7,2.8),q=mix(1/q0,1/q1,e)**-1,hit=t<.4?t:t-(lamps.findLast(a=>t>=a)||0),[dx,dy]=jolt(hit,t<.4?5:4);
    const foot=round(mix(from.y+131.5*q0,foot1,e)),X=cx+dx,eggY=foot-131.5*q,sink=round((1-e)*h*.07)+dy;
    // Relays kick in with one flicker before each bank holds.
    const on=lamps.map(a=>t<a||t-a>.06&&t-a<.115?0:1),all=on[0]+on[1]+on[2],pop=i=>max(0,1-(t-lamps[i])/.45);
    box(g,'#04040d',0,0,w,h);
    g.globalAlpha=ramp(t,.15,.8);paste(g,house.dark.get(),dx,sink);g.globalAlpha=1;
    // The dark is full of eyes.
    if(t>.3&&all<3){
      const r=rng(77),k=max(1,round(h/330));
      for(let i=0;i<150;i++){
        const x=r()*w,row=floor(r()*house.n),y=line(row,x)-h*.004+sink,wake=r()*.5+.3,blink=(t*1.3+r()*3)%3;
        if(t<wake||blink<.13||on[0]&&x<cx||on[1]&&x>cx)continue;
        box(g,'#ffdc7e',x-2*k,y,k,2*k);box(g,'#ffdc7e',x+2*k,y,k,2*k);
      }
    }
    if(all){
      // Each bank opens a wedge of the house.
      g.save();g.beginPath();
      if(all>1)g.rect(0,0,w,h);
      else for(const [i,[x,y]] of towers.entries())if(on[i]){
        const edge=i?w:0,mid=cx+(i?-1:1)*w*.03;
        g.moveTo(x,y);g.lineTo(edge,0);g.lineTo(edge,h);g.lineTo(mid,h);g.lineTo(cx+(i?1:-1)*w*.05,h*.1);
      }
      g.clip();house.crowd(g,t,sink,on[2]?1.1:.7);
      if(!on[2])veil(g,'#120f3a',.34,w,h);
      g.restore();
    }
    const near=1+.05*(1-e);
    g.save();if(all<2){g.globalAlpha=all?.8:ramp(t,.5,1)*.55}
    paste(g,stage.get(),round(cx-w*near/2)+dx,sink+round((1-e)*h*.1),w*near,h*near);g.restore();
    towers.forEach(([x,y],i)=>{
      const s=h*.0125,Y=y+sink;
      for(let a=0;a<5;a++)for(let b=0;b<3;b++){
        const px=x+dx+(a-2)*s*1.95,py=Y+(b-1)*s*1.95;
        oval(g,on[i]?'#ffe9b4':'#1f1838',px,py,s*.8);oval(g,on[i]?'#fffef2':'#352b56',px,py,s*.55);
      }
      if(!on[i])return;
      const a=.36+.5*pop(i);
      shaft(g,x+dx,Y,X+(i?-1:1)*w*.02,foot+h*.03,w*(tall?.3:.17),0xfff0cc,a);
      shaft(g,x+dx,Y,x+(i?-1:1)*w*.05,floorY+h*.1,w*.13,0xcfc4ff,a*.5);
      glow(g,x+dx,Y,h*(.2+.12*pop(i)),0xfff1cf,.95);flare(g,x+dx,Y,w*(.2+.5*pop(i)),.6+pop(i));
    });
    // One warm beam from the roof, then the round stage it lands on.
    shaft(g,X,-h*.1,X,foot+4*q,46*q,0xffdf9a,.5+.5*max(0,1-t/.6));
    glow(g,X,eggY,min(from.r*2.7,96*q),0xffa437,.85);
    if(on[2])rays(g,X,eggY,w*.8,t*2,0xffe6a4,.2+.4*pop(2),16,.07);
    for(const [r,color,y] of [[86,'#0c0516',13],[84,'#8a3a28',9],[84,'#ffcf6a',7],[82,'#4b1530',6],[66,'#0c0516',5],[64,'#b4562c',3],[64,'#ffdd86',1],[62,'#74203a',0]])
      oval(g,color,X,foot+y*q,r*q,r*.17*q);
    glow(g,X,foot,58*q,0xffc26a,.4+.2*all);
    // Light found by the gold: the roof beam, each bank and one slow search.
    const sweep=t*1.5-2.2,set=[[.05,.86,.5,.75],[sin(sweep)*.8,.45,.5+.3*cos(sweep),.55]];
    if(on[0])set.push([-.66,.56,.5,.8+1.1*pop(0)]);if(on[1])set.push([.66,.56,.5,.8+1.1*pop(1)]);if(on[2])set.push([0,.3,.95,.25+.8*pop(2)]);
    cup(g,X,foot,q,set,.86+.07*all+.22*max(0,1-t/.5),t);
    // Polished lacquer holds a dim, broken reflection.
    const deep=min(h-foot-round(14*q),round(56*q));
    if(deep>4&&all){
      const rw=round(120*q),rh=ceil(deep*1.5+6),rx=round(X-60*q);
      mirror??=surface(w,h);mirror.drawImage(g.canvas,rx,foot-rh,rw,rh,0,0,rw,rh);
      g.save();g.globalCompositeOperation='screen';
      for(let j=0;j<deep;j+=2){
        const y=foot+round(14*q)+j;g.globalAlpha=.24*(1-j/deep);
        g.drawImage(mirror.canvas,0,round(rh-j*1.5-4),rw,2,round(rx+sin(j*.6+t*3)*1.5),y,rw,2);
      }
      g.restore();
    }
    gleam(g,X-12*q,eggY-15*q,20*q1*max(0,1-abs(t-.35)*2.6));
    lamps.forEach((a,i)=>gleam(g,X+[-17,19,-4][i]*q,eggY+[-8,-12,-30][i]*q,17*q1*max(0,1-abs(t-a-.12)*4)));
    if(on[2]){
      const r=rng(8+floor(t*13));
      for(let i=0;i<6;i++){const x=r()*w,y=line(floor(r()*house.n),x)+sink;glow(g,x,y,h*.045,0xffffff,.9);gleam(g,x,y,2+r()*4)}
      veil(g,'#fff6da',.5*(1-ramp(t,2,2.22)),w,h);
    }
    flare(g,X,eggY,w*.6,1.1*max(0,1-t/.7),0xffd980);
    motes(g,w,h,t+20,80);
    vignette(g,w,h,.6);
    veil(g,'#fff4c4',.85*(1-ramp(t,0,.18)),w,h);
  }
  return {draw,jobs:[cast,stage]};
}

// 3. A standoff in three close-ups. The bars close to a slit on the eyes.
function standoff(w,h){
  const tall=h>w,size=tall?w*1.62:w*1.04,span=62,half=(h*(tall?.24:.27)+14)/size,W=lampScale(size*.62);
  const lens={span,pivot:.5+62.4/span,elevation:.05,window:[0,.5-half,1,.5+half],dither:.85,fluff:.6,eyes:true};
  const soft=(a,b)=>(u,v)=>clamp(mix(1.06,.16,ramp(u,a,b)));
  const buff=roll(1,'glare',size,i=>({...lens,yaw:[.98,.76,.58][i],expression:i>1?'focused':undefined,motion:{...still,dip:[-.03,0,.05][i]}}),
    {shade:[.5,.2,.3],light:[1.06,.82,.66],fade:soft(.52,-.12),rim:[{from:[.95,-.3],color:0xffc27a,width:W,power:.9}]});
  const dragon=roll(2,'glare',size,i=>({...lens,yaw:[-.98,-.76,-.58][i],expression:i>1?'focused':undefined,motion:{...still,dip:[-.03,0,.05][i]}}),
    {shade:[.16,.26,.38],light:[.94,1,.86],fade:soft(.46,1.1),rim:[{from:[-.95,-.3],color:0xffbe62,width:W,power:.9}]});
  const cold={shade:[.07,.08,.25],light:[.36,.41,.82],fade:(u,v)=>clamp(1.12-.95*ramp(abs(u-.42),.05,.42)),rim:[{from:[.9,-.5],color:0x8fa4ff,width:W-1,power:.6},{from:[-.9,-.5],color:0x5a6be0,width:W-2,power:.5}]};
  const gold={shade:[.62,.3,.34],light:[1.12,.98,.8],rim:[{from:[-.9,-.4],color:0xfff0b8,width:W+1},{from:[.9,-.3],color:0xb04a78,width:W-1,power:.6}]};
  const hero=roll(0,'wake',size,i=>({...lens,yaw:[.1,.04,0,0,0][i],expression:['asleep','asleep',undefined,undefined,'focused'][i],
    motion:{...still,dip:[.16,.05,0,-.02,.03][i]}}),[cold,gold]);
  // Lamps across the arena, thrown far out of focus.
  const bokeh=(deep,mid,hot,seed)=>prep(function*(){
    const g=surface(w*1.3,h),r=rng(seed),V=g.canvas.width;
    paste(g,gradient(V,h,[[0,deep],[.32,deep],[.62,mid],[1,deep]]),0,0);
    g.globalCompositeOperation='screen';
    for(let i=0;i<34;i++){
      const x=r()*V,y=h*(.24+r()*.5),s=h*(.022+r()*r()*.1),a=.1+r()*.22;
      const f=g.createRadialGradient(x,y,0,x,y,s);
      f.addColorStop(0,css(hot,a*.6));f.addColorStop(.8,css(hot,a));f.addColorStop(.93,css(0xfff2d0,a*1.3));f.addColorStop(1,css(hot,0));
      g.fillStyle=f;g.fillRect(x-s,y-s,s*2,s*2);
    }
    return g.canvas;
  });
  const sets=[bokeh(0x1d0812,0x5c2224,0xff8a4a,4),bokeh(0x03141a,0x0d4748,0x4fe0b8,5),bokeh(0x05071c,0x1b2458,0x7f95ff,11),bokeh(0x2a0f2a,0x8a3540,0xffb35c,12)];
  function embers(g,t,color,n=40){
    const r=rng(21);
    for(let i=0;i<n;i++){
      const v=r(),x=(r()*w+t*(50+v*170))%w,y=(r()*h-t*(14+r()*52)+h*9)%h,s=1+floor(v*v*3);
      if(v>.8)glow(g,x,y,s*6,color,.55);box(g,css(color,.45+.55*v),x,y,s+(v>.6),s);
    }
  }
  const put=(g,who,i,x,y,look=0)=>who.draw(g,i,w/2+x,h/2+y+who.size*(lens.pivot-.5),look);
  // Each eye keeps a small picture of what it is looking at.
  function eyes(g,who,i,x,y,paint){
    const k=who.size/span;
    for(const [ex,ey] of who.eyes(i)||[]){
      const X=w/2+x-who.size/2+ex,Y=h/2+y-who.size/2+ey;
      g.save();g.beginPath();g.ellipse(X,Y,3.7*k,4.5*k,0,0,2*PI);g.clip();paint(X,Y,k);g.restore();
    }
  }
  function draw(g,t){
    const n=t<.75?0:t<1.5?1:2,u=t-n*.75;
    if(n<2){
      const side=n?1:-1,who=n?dragon:buff,i=u<.1?0:u<.2?1:2,[jx,jy]=jolt(u-.2,5);
      const x=round(side*(w*.13*(1-ramp(u,0,.24))-w*.02-u*w*.022))+jx,y=jy+round(h*.01*sin(u*9));
      paste(g,sets[n].get(),-w*.15+side*round(u*w*.06),0);
      embers(g,t,n?0x8dffcf:0xff9a5a,20);
      put(g,who,i,x,y);
      if(i>1)eyes(g,who,i,x,y,(X,Y,k)=>{
        glow(g,X-side*1.2*k,Y+2.2*k,3.4*k,n?0xffc05a:0xff8a40,.5);
        gleam(g,X-side*1.4*k,Y-2.1*k,3.1*k*max(0,1-abs(u-.29)*7));
      });
      embers(g,t+3,n?0xffc56a:0xffb35c,22);
      veil(g,'#fff0c8',.6*max(0,1-u/.08),w,h);
    }else{
      // The hero breathes out, opens his eyes and the lamps find his face.
      const wake=u-.75,i=wake<-.4?0:wake<0?1:wake<.07?2:wake<.3?3:4,day=ramp(wake,.2,.56);
      const x=0,y=round(h*.012*(1-ramp(u,0,.8))+sin(u*3)*h*.004);
      paste(g,sets[2].get(),-w*.15-round(u*w*.03),0);
      if(day){g.globalAlpha=day;paste(g,sets[3].get(),-w*.15-round(u*w*.03),0);g.globalAlpha=1}
      embers(g,t*.6,0x9db0ff,round(18*(1-day)));
      put(g,hero,i,x,y);
      if(day){
        // Light slides over him along the slant of the gate.
        const cut=mix(-w*.35,w*1.3,day);
        g.save();g.beginPath();g.moveTo(0,0);
        for(let Y=0;Y<=h;Y+=4)g.lineTo(round(cut-(Y-h/2)*.55+(Y>>2&1)*3),Y);
        g.lineTo(0,h);g.clip();put(g,hero,i,x,y,1);
        g.restore();
        glow(g,cut,h*.5,h*.42,0xffe2a0,.9*(1-day)*ramp(day,0,.1));
        if(i>2)eyes(g,hero,i,x,y,(X,Y,k)=>{
          const a=ramp(wake,.3,.52);
          glow(g,X,Y+1.2*k,4.2*k,0xffa02e,.8*a);
          // He is looking at the Golden Egg.
          if(a>.2){
            g.globalAlpha=a;box(g,'#3a0f1e',X-4*k,Y+2.3*k,8*k,3*k);box(g,'#ffc56a',X-4*k,Y+2.3*k,8*k,max(1,.18*k));
            oval(g,'#8a3a14',X,Y+.7*k,1.3*k,1.72*k);oval(g,'#f0a02c',X-.05*k,Y+.62*k,1.16*k,1.58*k);oval(g,'#ffdf7c',X-.25*k,Y+.35*k,.78*k,1.1*k);oval(g,'#fffbe0',X-.42*k,Y-.1*k,.28*k,.42*k);
            g.globalAlpha=1;
          }
          gleam(g,X-1.5*k,Y-2.3*k,3.4*k*max(0,1-abs(wake-.46)*6));
        });
        embers(g,t,0xffc56a,round(34*day));
      }
      if(u<.8)for(let j=0;j<7;j++){const v=(u*1.5-j*.09);if(v>0&&v<1)glow(g,w/2+(j-3)*w*.02*v,h*.62+v*h*.1,h*(.03+v*.12),0xaab8ff,.24*(1-v))}
    }
    vignette(g,w,h,.7);
  }
  return {draw,jobs:[...sets,...buff.jobs([2,0]),...dragon.jobs([2,0]),...hero.jobs([1,3,4]),...buff.jobs([1],true),...dragon.jobs([1],true),...hero.jobs([0,2],true)]};
}

// 4. Behind the gate. Three red lamps, one road and every light in the house.
function gate(w,h){
  const tall=h>w,cx=round(w*.5),hz=round(h*.5),R=round(min(h*.16,w*.26)),size=tall?min(w*.84,h*.42):h*.7;
  const gap=tall?w*.3:min(w*.27,h*.5),gw=tall?w*.42:min(w*.3,h*.54),top=round(h*(tall?.25:.21)),W=lampScale(size);
  // The camera stands where the birds' lanes meet their feet.
  const {masts,bank,heaven}=C.openingRace,cam=C.openingLens.lens(w,h,{y:tall?2.7:1.43,zoom:tall?.8:1});
  const sky=heaven(w,h,cam,0x5a62a4);
  const ground=prep(function*(){
    const g=surface(w,h),world=yield* C.openingLens.ride(w,h,cam,{haze:0x6d76ba,reach:40,lamps:[[cx,w*.09],[cx-w*.2,w*.03],[cx+w*.2,w*.03]],
      pool:(u,v,far,K)=>K===0?.75*max(0,1-abs(u-.5)*2.1)-.12:-.12});
    paste(g,sky.get(),0,0);yield;
    glow(g,cx,hz,h*.62,0x9fb0ff,.6);masts(g,cam,{power:.5,gap:7,n:5});
    world.draw(g,0);fog(g,w,hz+2,h*.09,0xc6d0ff,.75);
    return g.canvas;
  });
  const back=[0,1,2].map(id=>roll(id,'back',size*(id?.95:1),i=>({yaw:PI+[.2,-.55,.55][id],elevation:.13,dither:.5,wind:{phase:i*2,power:.4},
    motion:{...still,rise:[-.8,.5,0,-4][i],spread:[.05,.1,.1,.3][i],look:i===2?[0,-.75,.75][id]:0,pitch:i===3?.2:0,dip:i===3?.1:0,tuck:i===3?2:0}}),[
    {shade:[.14,.12,.3],light:[.5,.46,.62],rim:[{from:[[0,.7,-.7][id],-1],color:0xe6ecff,width:W+1},{from:[id===1?1:-1,-.1],color:0x8f9fe8,width:W-1,power:.8}]},
    {shade:[.34,.05,.12],light:[.95,.18,.2],rim:[{from:[0,-1],color:0xff5a48,width:W+3}]}
  ]));
  // A long lens finds one set of claws taking a grip.
  const paw=tall?w*.68:w*.45,dig0=paw-(tall?w*.22:0),reach=max(tall?h*.98:h*1.3,paw*2+20,(w-paw)*2+20),cs=46*reach/(tall?w*2.35:h*1.25);
  const claw=roll(0,'claw',reach,i=>({span:cs,pivot:.8,window:[max(0,.5-paw/reach-.02),max(0,.79-h*.8/reach),min(1,.52+(w-paw)/reach),1],yaw:1.15,elevation:.05,
    action:'walk',frame:[0,1,2,3,4,4][i],dither:.8,fluff:.6}),{shade:[.24,.16,.36],light:[1.02,.84,.74],rim:[{from:[.9,-.45],color:0xeaf0ff,width:lampScale(reach)},{from:[-.8,.3],color:0xc02a3a,width:3,power:.6}]});
  const close=prep(function*(){
    const g=surface(w+40,h),V=w+40,y=round(h*.76);
    paste(g,gradient(V,h,[[0,0x05071c],[.3,0x11163e],[.62,0x343b7c],[.76,0x6670b4],[1,0x6670b4]]),0,0);
    glow(g,w*.72+20,h*.42,h*.8,0xa9b8ff,.85);bank(g,w*.72+20,h*.4,h*.3,.06);yield;
    paste(g,yield* etch(V,h-y,(x,Y,A,H)=>{
      const p=Y/H,v=clamp(.6-p*.5+(noise(x,Y*3,5+p*16,3)-.5)*.75+(noise(x*.5,Y*2,3,7)-.5)*.35+max(0,.4-abs(x/V-.72))*.8*(1-p)+(grain(x,Y)-.5)*.12);
      return [0xff220a13,0xff2c1123,0xff2e1c3d,0xff2a3060,0xff2c4887,0xff386ab0,0xff5a96d2,0xffc8e4f4][floor(v*7.99)];
    }),0,y);box(g,'#e6ecff',0,y,V,1);
    return g.canvas;
  });
  function signal(g,t,n,dy){
    const r=h*(tall?.024:.036),y=top+dy,X=round(cx-gw),V=round(cx+gw),foot=h*.8;
    for(const [x,s] of [[X-12,1],[V+2,-1]])truss(g,x,y-r*2.6,foot,10,'#0e0f2a','#8f9be0',s);
    // Checked fascia with a lit lower lip.
    const tile=max(6,round(r*1.35)),count=round((V-X)/tile/2)*2,wide=(V-X)/count;
    box(g,'#190a24',X-14,y-r*3.4-2,V-X+28,tile*2+6);
    for(let i=0;i<count;i++)for(let j=0;j<2;j++)box(g,(i+j)%2?'#ffe6c4':'#33163c',X+i*wide,y-r*3.4+j*tile,ceil(wide),tile);
    box(g,'#cfd8ff',X-14,y-r*3.4-3,V-X+28,1);
    const bw=r*6.3,by=y-r*.55;
    box(g,'#0e0616',cx-bw,by-2,bw*2,r*3.5+4);box(g,'#2a1534',cx-bw+2,by,bw*2-4,r*3.5);box(g,'#5c3350',cx-bw+2,by,bw*2-4,1);
    for(let i=0;i<3;i++){
      const x=round(cx+(i-1)*r*3.9),Y=round(by+r*1.75),live=i<n,age=t-(i+1)*.5,pop=live?max(0,1-age/.35):0;
      oval(g,'#07030d',x,Y,r*1.45);oval(g,'#4a2a48',x,Y,r*1.32);oval(g,'#07030d',x,Y,r*1.18);
      for(const [q,c,o] of live?[[1.04,'#b31224',0],[.92,'#ff2f2c',0],[.66,'#ff7a5a',.06],[.36,'#ffe2c4',.12]]:[[1.04,'#2b0d1c',0],[.86,'#3d1424',.06]])oval(g,c,x-o*r,Y-o*r,r*q);
      oval(g,live?'#ffffff':'#84506a',x-r*.42,Y-r*.46,r*.2,r*.13);
      if(live){glow(g,x,Y,r*(5+5*pop),0xff2620,.85);flare(g,x,Y,r*(7+16*pop),.6+pop,0xff6a55)}
    }
  }
  function draw(g,t){
    if(t>=1.25&&t<2){
      const u=t-1.25,[dx]=jolt(u,4),i=[0,1,2,3,4,5,4,3,2][min(8,floor(u*12))],y=h*.79,drift=round(u*14);
      paste(g,close.get(),-20-drift+dx,0);
      oval(g,'#120a20',dig0+dx+(tall?0:reach*.02),y+h*.02,reach*.16,h*.018);
      claw.draw(g,i,paw+dx,y);
      const r=rng(6),dig=ramp(u,.18,.5);
      for(let j=0;j<30;j++){
        const v=(u*2.1+r())%1,a=.3+r(),s=(1+r()*3.4)*h/400;
        if(u<.16&&v>u*3)continue;
        const X=dig0-w*.01-v*w*.3*a*dig,Y=y-sin(v*PI)*h*.2*r()*dig;box(g,'#3a1230',X,Y,s+1,s+1);box(g,j%2?'#ffc678':'#b0573e',X,Y,s,s*.6);
      }
      for(let j=0;j<11;j++){const v=(u*1.35+j/11)%1;dust(g,haze,dig0-w*.02-v*w*.27,y-v*h*.09*(j%3),h*(.05+v*.17)*dig,v*.95,j)}
      flare(g,w*.72-drift,h*.4,w*.6,.8,0xdfe6ff);vignette(g,w,h,.6);
      return;
    }
    const tight=t>=2,u=tight?t-2:t,n=t<.5?0:t<1?1:t<1.5?2:3,push=tight?h*.035+u*h*.012:u*h*.012;
    paste(g,ground.get(),0,0);
    const k=h/400;
    rays(g,cx,hz,w*.6,t,0xcfd8ff,.3,13,.08);glow(g,cx,hz,h*.2,0xf2f5ff,.6+.06*sin(t*5));flare(g,cx,hz,w*.62,.7+.15*sin(t*5),0xdfe6ff);
    signal(g,t,n,-round(push*.7));
    fog(g,w,h*.76,h*.12,0x7f8cd8,.26);
    // Rivals look across. The hero only looks ahead.
    const y=round(h*(tall?.93:.99)+push),pose=id=>tight&&u>.62?3:id&&tight&&u>.12&&u<.56?2:floor(t*1.7+id*.6)%2,red=n?.16*n+.4*max(0,1-(t%.5)/.26)*(t<1.75):0;
    for(const id of [2,1,0]){
      const x=cx+[0,-gap,gap][id],Y=y-(id?h*.03:0);
      g.globalAlpha=.6;oval(g,'#0b0618',x,Y+3,size*.27,size*.05);g.globalAlpha=1;
      back[id].draw(g,pose(id),x,Y,0);
      if(red){g.globalAlpha=min(.85,red);back[id].draw(g,pose(id),x,Y,1);g.globalAlpha=1}
      // Hot breath, right before the off.
      if(tight)for(let j=0;j<5;j++){const v=(u*1.4+j/5+id*.3)%1;glow(g,x+(j-2)*4+v*10*(id===2?-1:1),Y-size*(.62+v*.16),(4+v*18)*k,0xc4d0ff,.3*(1-v))}
    }
    if(tight&&u>.62)for(let j=0;j<12;j++){const v=(u-.62)*2.2;dust(g,haze,cx+(j%3-1)*gap+(j-5.5)*7*k,y-v*8*k,(10+v*26)*k,.2+v*.7,j)}
    motes(g,w,h,t,46);
    if(n)veil(g,'#ff2418',.03*n+.12*max(0,1-(t%.5)/.2)*(t<1.7),w,h);
    vignette(g,w,h,.62);
  }
  return {draw,jobs:[sky,ground,...[0,1,2].flatMap(id=>back[id].jobs([0])),close,...claw.jobs([1,4]),...[0,1,2].flatMap(id=>back[id].jobs([1],true)),...claw.jobs([2,0,3,5],true),...back[1].jobs([2,3],true),...back[2].jobs([2,3],true),...back[0].jobs([3],true)]};
}

// Pick a height that maps every drawn pixel to a whole number of screen
// pixels. A slower device gets a coarser grid, not a choppier film.
function frame(width,height,density=1){
  const W=max(1,Number(width)||1),H0=max(1,Number(height)||1),D=max(.5,Number(density)||1);
  const H=H0*D,tall=W/H0<=1.1,pace=C.openingLight.speed(),want=pace<5.5?tall?560:360:pace<8?tall?400:250:tall?300:200;
  const k=max(1,round(H/want));
  return {w:max(1,ceil(W*D/k)),h:max(1,ceil(H/k)),k:k/D};
}
// Everything is prepared in the order it is needed, a few milliseconds at a
// time. Each shot gets its set and main poses before the one ahead of it is
// polished. A slow device secures the next few sets first.
function schedule(shots){
  const queue=shots.map((shot,i)=>shot.jobs.map(job=>{
    let it;
    // A finished job lets go of its working buffers. The queue can outlive it
    // by half the film, and together they come to hundreds of megabytes.
    const step=()=>{
      if(job&&(job.get?job.step():(it??=job.step()).next().done))it=job=null;
      return !job;
    };
    return {later:!!job.later,until:reel[i+1]?.[0]??duration,step,run(){while(!step());}};
  }));
  const early=queue.map(q=>q.filter(j=>!j.later)),late=queue.map(q=>q.filter(j=>j.later)),lead=C.openingLight.fine()?1:4;
  return [...early.slice(0,lead),...late.flatMap((q,i)=>[early[i+lead]||[],q])].flat();
}
function film(w,h){
  // Nothing is worked out under the black bars, bar a margin for the shakes.
  const race=C.openingRace,story=C.openingStory,rest=h>w?h*.085:clamp((h-w/2.39)/2,h*.06,h*.13),trim=max(0,floor(rest)-14);
  const house=venue(w,h),first=daybreak(w,h);
  const stage=[
    ()=>first,()=>story.rain(w,h),()=>story.harvest(w,h),()=>story.kiln(w,h),()=>story.arrival(w,h,first.sun),
    ()=>{const it=trophy(w,h,first.sun,house);it.jobs.push(...house.jobs);return it},
    ()=>story.tunnel(w,h),()=>story.parade(w,h),()=>standoff(w,h),()=>gate(w,h),
    ()=>race.launch(w,h,trim),()=>story.jostle(w,h,trim),()=>story.leap(w,h,trim),()=>race.bend(w,h,trim),
    ()=>story.down(w,h,trim),()=>story.rail(w,h),()=>race.resolve(w,h,trim),
    ()=>story.gain(w,h,trim),()=>story.inferno(w,h,trim),()=>race.surge(w,h,trim),()=>race.lunge(w,h,trim),
    ()=>race.finish(w,h,0,confetti),()=>story.win(w,h,confetti)
  ],shots=stage.map(f=>f());
  // Widescreen bars open like an eye, narrow for the standoff and the last
  // reach, and fall away in the morning so the menu can take the full frame.
  const slit=h*(h>w?.31:.25);
  function matte(t){
    if(t<1.6)return mix(h*.42,rest,ramp(t,.1,1.6));
    if(t>=22&&t<25){const u=(t-22)%.75;return t<23.5?mix(slit*.8,slit,ramp(u,0,.7)):mix(slit*1.15,slit*.78,ramp(t,24.2,24.6))}
    if(t>=44.25&&t<47.5)return mix(rest,rest*1.3,ramp(t,44.25,45.6));
    return mix(rest,0,ramp(t,49.1,50.8));
  }
  function draw(g,t){
    const i=max(0,reel.findLastIndex(([start])=>t>=start));
    // A set is struck two shots after it was last seen, and put back up if
    // anyone asks for it again.
    if(i>1)shots[i-2]=null;
    g.globalAlpha=1;(shots[i]??=stage[i]()).draw(g,t-reel[i][0]);
    const bar=round(matte(t));
    if(bar){box(g,'#05040b',0,0,w,bar);box(g,'#05040b',0,h-bar,w,bar+1)}
  }
  draw.jobs=schedule(shots);
  return draw;
}
C.openingFilm={film,frame,shot,sounds,duration};
})();
