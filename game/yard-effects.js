// A few short-lived marks in the pasture. Only the unsaved walker knows
// about them. Distance drives emission, the farm clock drives their decay.
(()=>{
'use strict';
const C=CTL,{sin,cos,PI,min,max,floor,round}=Math;
const {raster,palette,greens,flames,electric,wings,shade,white}=C.effectArt;
const {pixels,blit,dot,star,lance,leaf,flower,prism,line,feather,motif}=raster(64,64);
const D=C.farmArt.density,snap=n=>round(n*D)/D;
const lifetime=[0,.74,1.24,1.11,.64,1.08,1.02,.96,.93,1,.85,1.25,1.08,.96,.97,1.06];
const spacing=[0,1,1.5,1.5,1,1.5,1.5,1.5,1,1.5,1.5,1.5,1.5,1.5,1,1.5];

// Called only after a successful move. Interpolate the footfall in the
// completed step so a long frame never drags a mark along with the bird.
function step(actor,breed,stride,previous,x,y,now,dt){
  const every=stride*spacing[breed],first=stride*.25;
  const index=floor((actor.travel-first)/every);
  const contact=first+index*every;
  if(index<0||previous>=contact)return;
  const delta=actor.travel-previous;
  const dx=(actor.x-x)/delta,dz=2*(actor.y-y)/delta;
  const remaining=actor.travel-contact,side=(index+actor.id)%2?1:-1;
  const ground=breed===2||breed===3||breed===11;
  // A forward-facing model hides both wing tips in projection. Give its
  // motes a little more lateral clearance as it approaches the camera.
  const back=(ground?7:15)+remaining;
  const across=side*((ground?11:13)+5*max(0,dz)**2);
  const marks=actor.marks;
  const born=now-dt*remaining/delta;
  while(marks.length&&born-marks[0].born>=lifetime[breed])marks.shift();
  marks.push({born,side,dx,dz,
    x:snap(actor.x-dx*back+dz*across),y:snap(actor.y-(dz*back+dx*across)*.5)});
  return index+1;
}
function renderMark(b,mark,t){
  const {side,dx,dz}=mark,look=b.plume||0;
  const s=min(1,t*6,(1-t)*3),pulse=sin(PI*t);
  if(s<=0)return;
  const drift=side*sin(PI*t);
  switch(b.breed){
    case 1:{
      // A warm cinder slips off the back of one wing and floats up.
      const c=flames[look],x=-dx*t*5+drift*2,y=-10-6*t;
      const end=[x-dx*5.5*s+side*pulse,y-(5+dz)*s];
      lance([x,y+1],end,2.35*s,c[1],c[3]);
      dot(x,y,1.83*s,c[2]);dot(x,y,1.25*s,c[4]);dot(x,y,.78*s,c[7]);
      star([x+side*3,y-6*t],2.6*pulse,c[4],c[6]);
      dot(x-3*dx+drift*2,y-6*s,.91*pulse,c[3]);
      break;
    }
    case 2:{
      const ink=palette(b),y=-3.65*s;
      dot(.5,0,4*s,shade,1.4*s);
      line([0,0],[0,y],greens[1],1);
      leaf([0,0],[side*4.5*s,-2*s],1.25*s);
      flower(ink,0,y,3.86*s,side*.4);
      lance([4*drift,y-2*t],[6*drift,y-3.1*t-2.1],1.27*pulse,ink[3],ink[7]);
      dot(-4*drift,y-3*t,pulse,ink[7]);
      break;
    }
    case 3:{
      const ink=palette(b);
      dot(.5,0,3.4*s,shade,1.35*s);
      prism(ink,0,0,2.63*s,7.83*s,side*s);
      if(s>.4)prism(ink,-1.4*side,s*.42,1.55*s,4.2*s,-1.35*side*s);
      star([side*2,-5.5-3.6*t],2.72*pulse,ink[6]);
      break;
    }
    case 4:{
      // One short fork of static. It fades continuously with no flashing.
      const c=electric[look],x=-dx*6*t+drift*1.6,y=-10-1.7*pulse;
      const a=[x+side*s,y-4.2*s],m=[x-side*3.1*s,y+.5],n=[x+side*1.3*s,y],z=[x-3.9*side*s,y+4.4*s];
      for(const [width,color] of [[2.1,c[0]],[1.46,c[2]],[.6,white]]){
        line(a,m,color,width);line(m,n,color,width);line(n,z,color,width);
      }
      star(z,2.4*pulse,c[3]);dot(x+side*3.8,y-2,pulse,c[3]);
      break;
    }
    case 5:{
      // A loose flame feather tumbles gently back to the grass.
      const c=wings[look],x=4*drift-2*t*dx,y=-10+10*t*t;
      const tilt=side*cos(PI*t)*4.7;
      feather([x,y],[x+tilt-4*side*s,y-3*s],[x+tilt,y-8.15*s],2.33*s,c);
      star([x-4*side,y-3-2*t],2.35*pulse,c[3],c[5]);
      break;
    }
    default:{
      const c=palette(b),kind=b.breed;
      const r=[4.2,4.35,3.25,4,5.3,4.9,4.4,5.1,4.25,4.1][kind-6]*s;
      const x=kind===11?0:drift*3-dx*4*t;
      const y=kind===11?-r*.76:kind===8?-5-t*11:kind===7?-8+7*t*t:-9-5*pulse-3*t;
      motif(kind,c,[x,y],r,side*t*(kind===10?13:kind===12?1:3.4));
      if(kind===8)motif(kind,c,[x-side*4,y+4],1.66*pulse);
      else if(kind===14)lance([x,y], [x-8*dx*pulse,y+4*pulse],1.14*s,c[3],c[6]);
      else if(kind!==10)star([x+5*side,y-3*t-2],2.1*pulse,c[4],c[8]);
    }
  }
}
// Composite under all bodies, labels, selection rings and scattered grain.
function paint(ctx,b,actor,time){
  const marks=actor.marks,life=lifetime[b.breed];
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
function racing(ctx,b,p,heat,active,fade=1){
  if(!b.breed||fade<=0)return;
  const {position,leg}=C.trackArt,dist=p.distance??leg*p.progress;
  const interval=spacing[b.breed]*17,span=active?99:85;
  const ground=[2,3,11].includes(b.breed);
  for(let n=max(0,Math.ceil((dist-span)/interval));n*interval<dist;n++){
    const d=n*interval,behind=dist-d,t=behind/span;
    if(p.jump&&Math.abs(d/leg-.5)<.112)continue;
    const q=heat<0?p:position(heat,d/leg,p.lane);
    const dx=sin(q.yaw),dz=cos(q.yaw),side=(n+p.lane)%2?1:-1;
    const lateral=side*(active?15:10);
    const x=q.x+dz*lateral-(heat<0?dx*behind:0);
    const y=q.y-.5*(dx*lateral+(heat<0?dz*behind:0));
    pixels.fill(0);
    renderMark(b,{side,dx,dz},t);
    blit(ctx,snap(x),snap(y+(ground?0:3)),fade*(active?.78:.96)*min(1,t*7,(1-t)*3));
  }
}
// A sample walk for the Farm book. Reconstruct only recent contacts from
// distance along the path. Scrubbing or changing colors needs no live actor.
function preview(canvas,b,fraction){
  const {footX,footY,birdScale}=C.farmArt;
  const ctx=canvas.getContext('2d'),stride=32*birdScale,span=6*stride;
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
  ctx.drawImage(image,snap(a.x)-footX,snap(a.y)-footY,image.width/D,image.height/D);
  ctx.restore();
}
C.yardFX={step,paint,preview,racing};
})();
