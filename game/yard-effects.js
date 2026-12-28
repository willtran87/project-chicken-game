// A few short-lived marks in the pasture. Only the unsaved walker knows
// about them. Distance drives emission, the farm clock drives their decay.
(()=>{
'use strict';
const C=CTL,{sin,cos,PI,min,max,floor,round}=Math;
const {raster,palette,greens,flames,electric,wings,shade,cream,white}=C.effectArt;
const tile=raster(96,96,48,62);
const {pixels,blit,dot,star,lance,leaf,flower,prism,line,feather,motif}=tile;
const {halo,arc,silk,snow,wisp,gear,bat,mushroom,corona,tint}=C.effectArt.details(tile);
const {clamp,smooth}=C.effectArt;
const pollenMask=C.countyArt.P.amber,tau=2*PI;
const D=C.farmArt.density,snap=n=>round(n*D)/D;
const lifetime=[0,.98,1.26,1.13,.86,1.15,1.19,1.14,1.07,1.18,1.15,1.25,1.22,1.16,1.07,1.17];
const spacing=[0,1,1.5,1.5,1,1.5,1.5,1.5,1,1.5,1.5,1.5,1.5,1.5,1,1.5];

// Called only after a successful move. Interpolate the footfall in the
// completed step so a long frame never drags a mark along with the bird.
function step(actor,breed,stride,previous,x,y,now,dt){
  if(!spacing[breed]||!(stride>0))return;
  const every=stride*spacing[breed],first=stride*.25;
  const index=floor((actor.travel-first)/every);
  const contact=first+index*every;
  if(index<0||previous>=contact)return;
  const delta=actor.travel-previous;
  if(!(delta>0))return;
  const dx=(actor.x-x)/delta,dz=2*(actor.y-y)/delta;
  const remaining=actor.travel-contact,side=(index+actor.id)%2?1:-1;
  const ground=breed===2||breed===3||breed===11;
  // A forward-facing model hides both wing tips in projection. Give its
  // motes a little more lateral clearance as it approaches the camera.
  const back=(ground?6:10)+remaining;
  const across=side*((ground?9:11)+5*max(0,dz)**2);
  const marks=actor.marks;
  const born=now-dt*remaining/delta;
  while(marks.length&&born-marks[0].born>=lifetime[breed])marks.shift();
  marks.push({born,side,dx,dz,
    x:snap(actor.x-dx*back+dz*across),y:snap(actor.y-(dz*back+dx*across)*.5)});
  return index+1;
}
// One step begins with contact, follows a breed-specific arc, and
// dissipates in place. The same local animation plays on the track.
function renderMark(b,mark,t){
  const {side:d,dx,dz}=mark,look=(b.plume||0)&3,c=palette(b),a=t*2*PI;
  const s=smooth(t/.18)*smooth((1-t)/.32),p=sin(PI*t),rise=1-(1-t)**2;
  if(s<.015)return;
  const at=(back=0,cross=0,height=0)=>[-dx*back+dz*cross,-(dz*back+dx*cross)*.5-height];
  const ground=(r,col=c[4])=>{
    dot(.5,.7,r*s,shade,.37*r*s);
    halo([0,0],r*1.62*s,col,.48,.66*r*s);
  };
  const shine=(origin,t0=.42,r=2.8)=>{
    const u=smooth(1-Math.abs(t-t0)/.24);
    if(u>0)star(origin,r*u,c[5],white);
  };
  switch(b.breed){
    case 1:{ // Cinder curls away from the wing, breaking into hot sparks.
      const fire=flames[look];
      const path=u=>at(3*t+7*s*u,d*(1.4*sin(a-5*u)+u*2),7+rise*5+u*7*s+sin(PI*u)*2);
      const root=path(0);
      halo(root,9*s,fire[2],.73);
      silk(path,u=>s*(.2+2.3*(1-u)**.72),[fire[0],fire[2],fire[4],fire[6]],18);
      dot(...root,1.95*s,fire[2]);dot(...root,1.24*s,fire[5]);dot(...root,.63*s,white);
      for(let j=0;j<3;j++){
        const z=at(3+j*3,d*(2+sin(a+j*2)*3),8+rise*(8+3*j));
        lance(z,[z[0]+d*2*p,z[1]-p*3],.81*p,fire[2],fire[6]);
      }
      break;
    }
    case 2:{ // A seed pushes through two leaves and sheds a petal.
      const grow=smooth(t/.33),bud=smooth((t-.11)/.32)*smooth((1-t)/.23);
      const h=grow*(5.4-.74*sin(a*2))*s,x=d*sin(a)*1.16*s;
      ground(6,greens[3]);
      line([0,0],[x,-h],greens[0],1.65);line([0,0],[x,-h],greens[3],.7);
      for(const sign of [-1,1])leaf([0,-.4],[s*sign*5.5,-s*(2.5+sign*d)],1.76*s);
      flower(c,x,-h,(4.7+.44*sin(a*3))*bud,a*.14);
      const z=at(8*t,d*4*p,6+5*p);
      lance(z,[z[0]+3*p*cos(a),z[1]+p*2*sin(a)],1.49*p,c[3],c[7]);
      shine([x+3,-h-3],.52,1.8);break;
    }
    case 3:{ // A frost print grows three needles and releases a flake.
      ground(6);
      arc([0,0],s*5.2,2.25*s,c[6]);
      for(let i=-1;i<=1;i++){
        const q=smooth((t-.055*(i+1))/.2)*s;
        if(q>.07)prism(c,i*2,0,(i?1.8:2.35)*q,(i?5:9)*q,i*3*q+d);
      }
      snow(at(5*t,2*d*p,6+9*t),p*2.32,a*.32,c);
      shine([d,-9],.37);break;
    }
    case 4:{ // Branching static runs down into a short ring of sparks.
      const e=electric[look],charge=smooth(t/.23),r=6*rise;
      const path=[at(2*t,0,13+3*p),at(2,-4*d,9),at(4,2*d,8),at(6,-d,5),at(4,2*d,1)];
      halo(path[2],8*s,e[2],.59);
      for(const [w,col] of [[2.2,e[0]],[1.34,e[2]],[.6,white]]){
        for(let i=1;i<path.length;i++){
          const u=smooth(charge*4-i+1);
          if(u)line(path[i-1],path[i].map((v,k)=>v*u+(1-u)*path[i-1][k]),col,w*s);
        }
        line(path[2],at(8,5*d,10),col,w*s*.7);
      }
      arc(path[4],r,r*.42,tint(e[3],p),a,a+PI*1.43);
      shine(path[4],.3);break;
    }
    case 5:{ // A burning vane tumbles, then comes to rest on the grass.
      const w=wings[look],angle=d*(1.7*t+.6*sin(a)),x=d*4*p-3*dx*t,y=-12+11*t*t;
      const z=[x+sin(angle)*10*s,y-cos(angle)*10*s];
      halo([x,y-3],8*s,w[2],.55);
      feather([x,y],[x-3*d*s,y-6*s],z,2.98*s,w);
      for(let j=0;j<4;j++)dot(x-3*d+cos(j*4+a)*3,y-j*2+t*1.5,s*.67,w[3+j%3]);
      shine(z,.47);break;
    }
    case 6:{
      const z=at(6*t,d*sin(a)*3,5+10*rise);
      halo(z,10*s,c[4],.69);
      const trail=u=>at(6*t-4*u,d*3*sin(a-3*u),5+10*rise-u*10*p);
      silk(trail,u=>1.85*s*(1-u),[c[2],c[3],c[5],c[7]],15);
      wisp(z,4.2*s,a*1.3,c);
      shine(at(5,3*d,14+2*t),.51,1.8);break;
    }
    case 7:{ // A ratcheting wheel skips once, then clicks into the turf.
      const bounce=max(0,sin(t*PI*1.53))*8+max(0,sin((t-.66)*PI*3)) * 2.3;
      const z=at(8*t,0,3.2+bounce);
      dot(...at(8*t),4.3*s,shade,1.22*s);
      halo(z,8*s,c[4],.54);
      const tick=floor(6*t)+smooth((6*t%1)*2);
      gear(z,5.2*s,d*tick*.38,c,8);
      shine([z[0]-3,z[1]-3],.34);
      for(let j=0;j<3;j++)dot(...at(10*t-4+j*1.4,-4*d,1),.78*p,c[7]);break;
    }
    case 8:{ // The first contact sends out a ripple. Bubbles break above it.
      const r=8.5*rise;
      ground(4);
      arc([0,0],r,r*.41,c[2],a,a+PI*1.5,1.35*s);
      arc([0,-.44],r,r*.41,c[7],a,a+PI*1.5);
      for(let j=0;j<3;j++){
        const u=clamp((t-.09*j)/.76),z=at(t*5+2*j,d*(2-j*2),3+u*(16-j*3));
        const w=(3.53-j*.85)*sin(PI*u);
        if(w>.38)motif(8,c,z,w);
        if(u>.8)arc(z,3*u,2.9*u,tint(c[8],(1-u)*4));
      }
      break;
    }
    case 9:{ // A single facet catches a reflection and splits it in two.
      const z=at(4*t,d*sin(a)*2,4+7*p);
      ground(4);halo(z,9*s,c[4],.48);
      for(const j of [-1,1]){
        const tip=[z[0]+8*p*j,z[1]+sin(a)*4*j];
        lance(z,tip,1.1*s,c[2],c[7]);
        dot(...tip,p*.85,c[8]);
      }
      motif(9,c,z,5.5*s,a*1.4);shine([z[0]-2,z[1]-3],.42,3.5);break;
    }
    case 10:{
      const z=at(3+6*t,3*d*sin(a),8+9*p);
      const r=4.9*s;
      halo(z,10*s,c[1],.56);
      dot(...z,r,c[5]);dot(z[0]+1.35*d*s,z[1]-.29*r,r*.72,0xff321329);
      bat([z[0]-d*4*p,z[1]+2],4.58*s,a*2.7,c);
      bat([z[0]+d*6*p,z[1]+6],2.73*s,a*2.7+2,c);
      break;
    }
    case 11:{
      const q=s*(1+.21*sin(PI*4*t)*p);
      ground(6,greens[2]);
      leaf([0,0],[-5*d*q,-2.6*q],1.65*q);
      mushroom([0,0],4.95*q,4.63*q,c,1.2*d*sin(a));
      if(t>.23)mushroom([4*d,-.3],2.65*s,2.35*s,c);
      for(let j=0;j<5;j++){
        const u=clamp((t-.18-j*.052)/.57);
        dot(d*5*sin(u*4+j)*u,-5-u*(6+j),sin(PI*u)*.9,j%2?cream:c[6]);
      }
      break;
    }
    case 12:{ // A short constellation draws itself, node by node.
      const pts=[[-6,-6],[-3,-11],[2,-9],[6,-15]];
      for(let j=0;j<pts.length;j++){
        const q=s*smooth((t-j*.079)/.13);
        if(!q)continue;
        const z=pts[j];z[0]*=d;z[1]-=4*rise;
        if(j){line(pts[j-1],z,c[1],1.5);line(pts[j-1],z,c[7])}
        if(j===1)motif(12,c,z,4*q,a*.31);
        else star(z,(1.6+.6*sin(a*2-j))*q,c[4]);
      }
      break;
    }
    case 13:{ // A mask turns edge-on as a second reflection opens.
      for(const j of [-1,1]){
        const z=at(t*5,0,8+5*p+j*1.2),q=smooth((t-(j>0?.14:0))/.16)*s;
        if(!q)continue;
        z[0]+=j*4.3*p;
        const ink=j===1?c:pollenMask;
        arc(z,q*4.6,q*6.2,ink[2],0,tau,1.3);
        arc(z,q*4.6,q*6.2,ink[6],a,a+PI);
        motif(13,ink,z,q*4.7,a*d);
        shine([z[0]+j*3,z[1]-4],.4+j*.13,1.6);
      }
      break;
    }
    case 14:{
      const path=u=>at((1-u)*10+2*t,3*d*sin(a+u*2.8),7+9*t-u*6+3*sin(u*4+a));
      const head=path(0);
      halo(head,8*s,c[5],.75);
      silk(path,u=>s*2.4*(1-u),[c[1],c[4],c[6],c[7]],17);
      motif(14,c,head,4.12*s,a*.41);
      star(path(.7),1.78*p,c[4]);break;
    }
    case 15:{
      const z=at(3*t,d*2*sin(a),8+6*p);
      halo(z,10*s,c[3],.74);
      corona(z,5.27*s,a*.82,c,cos(a*.5));
      for(let j=1;j<=3;j++)dot(z[0]+j*d*2.4,z[1]+j*2.17,.95*p,c[3+j]);
      break;
    }
  }
}
// Composite under all bodies, labels, selection rings and scattered grain.
function paint(ctx,b,actor,time){
  const marks=actor.marks,life=lifetime[b?.breed];
  if(!life)return;
  while(marks.length&&time-marks[0].born>=life)marks.shift();
  for(const mark of marks){
    const t=(time-mark.born)/life;
    pixels.fill(0);
    renderMark(b,mark,t);
    blit(ctx,mark.x,mark.y,.93*min(1,t*6,(1-t)*3));
  }
}
// Reconstruct planted steps from distance, never from the frame count.
// On a bend each mark keeps the heading of its own point on the oval.
// One pair of footfalls advances a full run cycle. Lane zero starts
// with the left foot, lane one with the right.
const stepLength=17;
function runFrame(dist,lane,interval=stepLength){
  return round((dist/(2*interval)+(lane ? .25 : .75))*10)%10;
}
function racing(ctx,b,p,heat,active,fade=1,pct=p.progress){
  if(!b?.breed||fade<=0||!spacing[b.breed])return;
  const {position,leg}=C.trackArt,dist=p.distance??leg*p.progress;
  const interval=p.interval??stepLength,span=85/spacing[b.breed];
  const gain=active?C.raceFX.energy(C.raceFX.progress(pct)):0;
  const ground=[2,3,11].includes(b.breed);
  for(let n=max(0,Math.ceil((dist-span)/interval));n*interval<dist;n++){
    const d=n*interval,behind=dist-d,t=behind/span;
    if(p.jump&&Math.abs(d/leg-.5)<.112)continue;
    const q=heat<0?p:position(heat,d/leg,p.lane);
    const dx=sin(q.yaw),dz=cos(q.yaw),side=(n+p.lane)%2?1:-1;
    const lateral=side*11;
    const x=q.x+dz*lateral-(heat<0?dx*behind:0);
    const y=q.y-.5*(dx*lateral+(heat<0?dz*behind:0));
    pixels.fill(0);
    renderMark(b,{side,dx,dz},t);
    blit(ctx,snap(x),snap(y+(ground?0:3)),fade*(.96-.46*gain)*min(1,t*7,(1-t)*3));
  }
}
// A sample walk for the Farm book. Reconstruct only recent contacts from
// distance along the path. Scrubbing or changing colors needs no live actor.
function preview(canvas,b,fraction){
  if(!canvas||!canvas.width||!canvas.height)return;
  const {footX,footY,birdScale}=C.farmArt;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const stride=32*birdScale,span=6*stride;
  const width=canvas.width/D,height=canvas.height/D;
  const period=3.2,walkTime=2.6,now=(fraction%1+1)*2*period;
  const leg=floor(now/period),sec=now-leg*period;
  const angle=3*PI/8,dx=sin(angle),dz=cos(angle);
  // Start every sample on the same foot for side-by-side color comparisons.
  const a={id:0,marks:[],time:0,travel:0};
  for(let n=leg-1;n<=leg;n++){
    const forward=n%2?-1:1;
    const until=min(walkTime,now-period*n);
    const position=t=>{
      const dist=span*t/walkTime;
      a.x=width/2+dx*forward*(dist-span/2);
      a.y=height*.64+dz*forward*(dist-span/2)*.5;
      a.travel=span*n+dist;
    };
    position(0);
    // Less than one contact per interval, even at the end of a leg.
    for(let i=1;i<=8;i++){
      const {travel,x,y}=a,t=until*i/8;
      position(t);
      if(b.breed)step(a,b.breed,stride,travel,x,y,n*period+t,until/8);
    }
  }
  a.action=sec<walkTime?'walk':'idle';
  a.time=max(0,sec-walkTime);
  a.yaw=angle+PI*(leg%2+a.time/(period-walkTime));
  const image=C.yardScene.sprite(b,a);
  ctx.save();ctx.setTransform(D,0,0,D,0,0);
  ctx.imageSmoothingEnabled=false;
  C.county.pastureCrop(ctx,width,height);
  if(b.breed)paint(ctx,b,a,now);
  if(image)ctx.drawImage(image,snap(a.x)-footX,snap(a.y)-footY,image.width/D,image.height/D);
  ctx.restore();
}
C.yardFX={stepLength,step,paint,preview,racing,runFrame};
})();
