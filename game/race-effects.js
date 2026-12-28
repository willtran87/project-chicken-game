// Race signatures in the same half-unit pixels as the chicken sculptures.
// Each frame is a pure sample of the playhead. No emitters survive a seek.
(()=>{
'use strict';
const C=CTL,{PI,sin,cos,min,max,round,floor,ceil}=Math;
const tau=PI*2,cap=n=>min(1,max(0,n)),wave=n=>n-floor(n);
const noise=n=>wave(sin(n*73+9)*31337);
function active(m,b,lane,heat){
  if(!m||!b)return false;
  if(m.triggers)return !!(m.triggers[lane]&(1<<heat));
  const c=C.courses[m.course];
  if(!c)return false;
  return C.signatureActive(b,c.heats[heat],c.ground,m.energy?.[lane]??b.pep,heat,lane?m.wb:m.wa,lane?m.wa:m.wb);
}
function label(m,b,lane,heat){
  return active(m,b,lane,heat)?C.signatures[b.breed]+' +1':'';
}
const start=.09,end=.96;
const inWindow=pct=>pct>start&&pct<end;
const progress=pct=>cap((pct-start)/(end-start));
const energy=t=>smooth(t/.18)*smooth((1-t)/.23);

const {raster,palette,cream,white,shade,greens,pollen,flames,electric,wings}=C.effectArt;
const D=C.farmArt.density,W=224*D,H=192*D,X=W/2,Y=112*D;
const tile=raster(W,H,X,Y);
const {pixels,blit,dot,line,face,star,lance,leaf,flower,prism,feather,motif}=tile;
const {tint,halo,curve,arc,silk,snow,wisp,gear,bat,mushroom,corona}=C.effectArt.details(tile);
const {smooth}=C.effectArt;
const brass=C.countyArt.P.amber;
const pulse=(t,center,r)=>smooth(1-Math.abs(t-center)/r);
const sides=[-1,1];
// Project a ring around an axis parallel to the racing line.
function hoop(f,d,y,r,ink,angle=0,range=tau,w=.69){
  if(r<.4)return;
  curve(u=>{
    const a=angle+u*range;
    return f.at(d+sin(a)*r*.31,cos(a)*r,y+sin(a)*r);
  },38,ink,w);
}

// Place a point at a distance behind the runner, across the lane and
// above its surface. For a jump the trailing end follows the takeoff arc.
function frame(b,p,heat,pct,duel){
  const t=progress(pct),phase=t*tau;
  // The first sound is at .16 of a heat. Anticipation begins at .09.
  const strength=energy(t);
  const attack=pulse(t,.185,.135),release=smooth((t-.61)/.39);
  const dx=sin(p.yaw),dy=cos(p.yaw),leg=C.trackArt.leg;
  const dist=p.distance??p.progress*leg;
  function at(back,side=0,h=0){
    if(duel)side*=.81;
    if(heat<0)return [-dx*back+dy*side,-.5*(dy*back+dx*side)-h];
    const q=C.trackArt.position(heat,p.progress-back/leg,p.lane);
    return [q.x-p.x+cos(q.yaw)*side,q.y-p.y-.5*sin(q.yaw)*side-h];
  }
  function lift(back){
    if(!p.jump)return p.lift*max(0,1-back/50);
    const u=(p.progress-back/leg-.5)/.112;
    return max(0,1-u*u)*p.jump;
  }
  return {b,p,t,heat,phase,strength,attack,release,dist,at,lift,dx,dy,ink:palette(b),set:(b.plume||0)&3,
    breadth:duel?.82:1};
}

// Narrow, overlapping streams radiate heat from the trailing edges of
// the wings. Accumulate the hottest sample at each pixel so the tongues
// merge into a single jet with a bright core and a broken, cooling edge.
const heatField=new Uint8Array(W*H);
function fire(f){
  const {at,phase,strength,lift,t,set,attack,release}=f;
  const colors=flames[set];
  // A compression ring travels down the paired jets on ignition.
  // Its nearest edge always stays behind the shoulders.
  for(let j=0;j<2;j++){
    const u=wave(t*2.14+j*.5),d=14+u*54,r=(9+11*u)*strength;
    const z=sin(PI*u)*strength;
    halo(at(d,0,lift(d)+11),r*1.22,colors[2],.62*z);
    hoop(f,d,lift(d)+11,r, tint(colors[0],z*.81),phase*2,PI*1.62,1.73);
    hoop(f,d,lift(d)+11,r, tint(colors[4],z),phase*2,PI*1.6,.83);
    hoop(f,d,lift(d)+11,r, tint(white,z),phase*2+.3,PI*.56);
  }
  heatField.fill(0);
  function coal([x,y],r,temp){
    const u=X+round(x*D),v=Y+round(y*D),size=r*D,n=ceil(size);
    if(n<=0||u<n||u>=W-n||v<n||v>=H-n)return;
    const inv=1/(size*size);
    for(let j=-n;j<=n;j++)for(let i=-n,k=(v+j)*W+u-n;i<=n;i++,k++){
      const q=1-(i*i+j*j)*inv;
      if(q<=0)continue;
      const heat=min(colors.length,1+floor(colors.length*q*temp));
      if(heat>heatField[k]){
        heatField[k]=heat;
        pixels[k]=colors[heat-1];
      }
    }
  }
  for(const side of [-1,1]){
    // Each pulse travels towards the tail of the trail, never toward the bill.
    const reach=(60+6*sin(phase*4+side)+3*side+9*attack)*strength;
    for(let j=0;j<3;j++){
      const length=reach*[1,.75,.54][j];
      for(let i=0;i<=44;i++){
        const f=i/44,d=6+f*length;
        const a=phase*5-11*f+side+j*2.6;
        const lateral=side*(9+3*f+f*3*sin(a)+j*f*3+release*8*f);
        const h=lift(d)+11+side*1.5+f*(4+sin(a)*2.5+(j===1?8:j===2?-7:0));
        const r=(j===0?5.42:3.44)*strength*(1-f**1.6)*(.88+.13*attack+.21*cos(a)+.09*sin(3*a));
        coal(at(d,lateral,h),r,1.15-.64*f);
      }
    }
    for(let j=0;j<15;j++){
      const f=wave(4*t+j*.618+side*.17),d=13+f*74;
      const lateral=side*(5+12*noise(j)+f*5);
      const h=lift(d)+7+noise(j+side)*9+f*(18*noise(2*j)-5);
      const a=at(d,lateral,h),z=at(d+4+7*noise(11*j),lateral+side,h+2+8*release);
      const s=sin(PI*f)*strength;
      lance(a,z,1.22*s,colors[1],colors[4]);
      if(j%4===0)star(a,s*2.4,colors[3]);
    }
  }
}

// Step across fixed points on the course. New growth is left at the
// footfalls, with the oldest points fading at the back of the wake.
function footprints(dist,spacing,length,draw){
  const last=floor(dist/spacing);
  for(let i=last-floor(length/spacing);i<=last;i++){
    const back=dist-i*spacing;
    if(i>=0&&back<length)draw(i,back,cap(back/22)*cap((length-back)/30));
  }
}
function garden({at,phase,strength,t,ink,dist,attack}){
  const beds=[];
  // New runner shoots curl up through the older stems.
  for(const d of sides){
    const path=u=>at(5+78*u*strength,d*(7+4.6*sin(8*u-phase*1.4)),1+3*sin(PI*u));
    silk(path,u=>2*strength*(1-u),[greens[0],greens[1],greens[2],greens[3]]);
    for(let i=0;i<8;i++){
      const u=(i+.5)/8,q=sin(PI*u)*strength,root=path(u),tip=at(10+78*u*strength,d*(14+4.6*sin(8*u-phase*1.4)),7*q);
      if(q>.1)leaf(root,tip,2.4*q);
    }
  }
  footprints(dist,19,88,(i,d,k)=>{
    const side=(i%2?1:-1)*(6+5*noise(i));
    const root=at(d,side);
    beds.push({root,i,k:k*strength,d,side});
  });
  for(const {root:[x,y],k} of beds)dot(x+1,y+1,9*k,shade,3*k);
  beds.sort((a,b)=>a.root[1]-b.root[1]);
  for(const {root,i,k,d,side} of beds){
    if(k<.09)continue;
    const [u,v]=root,h=k*(7+6*noise(i+11)),x=u+k*1.6*sin(phase*2+i);
    const bloom=[x,v-h];
    line(root,bloom,greens[0],1.7);line(root,bloom,greens[3]);
    for(const s of [-1,1])leaf(root,[u+s*k*(9+2*noise(i+s)),v-k*(s>0?6:3)],2.5*k);
    const r=k*(6.1+2.56*noise(3*i))*(1+.14*sin(d*.25)+.14*attack);
    flower(ink,x,v-h,r,.23*i+.4*sin(phase*2+i));
    if(i%2===0){
      const [a,b]=at(d+3,side*.25);
      flower(ink,a,b-3*k,r*.55,.52*i);
    }
    if(i%3===1)star([x+4,v-h-r],2.9*k,cream);
  }
  for(let j=0;j<2;j++){
    const u=wave(t*1.42+j*.5),s=sin(u*PI)*strength;
    const [x,y]=at(11+60*u,16*sin(phase*2+j*PI),12+15*s+4*sin(phase*4+j));
    const flap=sin(phase*8+j);
    for(const d of sides){
      const w=d*(4+2.5*flap)*s;
      lance([x,y],[x+w,y-5*s],2.7*s,ink[0],ink[4]);
      dot(x+w*.44,y-s,s*1.5,ink[6]);
    }
    if(s>.2)line([x,y-2*s],[x,y+s],ink[0],s);
  }
  for(let j=0;j<16;j++){
    const f=wave(j*.618+t*2.6),s=sin(PI*f)*strength;
    const [u,v]=at(6+67*f,(j%2?1:-1)*(8+7*noise(j))+5*sin(f*5+j),7+s*(12+18*noise(3*j)));
    const spin=8*f+j;
    if(j%5===0){star([u,v],2.7*s,pollen[2]);continue}
    const tip=[u+5*s*cos(spin),v+4*s*sin(spin)];
    lance([u,v],tip,1.85*s,ink[3],ink[7]);
    dot(u,v,s*.67,ink[6]);
  }
}

function ice({at,dist,strength,phase,ink,t}){
  const crystals=[];
  for(let i=0;i<2;i++){
    const path=u=>at(6+u*72*strength,(i?1:-1)*(4+7*sin(10*u-phase)),.5);
    silk(path,u=>strength*sin(PI*u)*3.5,[ink[2],ink[4],ink[7],ink[6]]);
  }
  footprints(dist,16,85,(i,d,k)=>{
    const side=(i%2?1:-1)*(6+6*noise(i));
    const [x,y]=at(d,side);
    const s=k*strength*(1+.12*pulse(d,24,9));
    if(s<.07)return;
    snow([x,y],8.6*s,phase*.24,ink);
    dot(x+1,y+1,10*s,shade,4*s);
    const a=at(d+10*s,side),b=at(d-10*s,side),l=at(d,side-7*s),r=at(d,side+7*s);
    face(ink[3],a,l,b,r);face(ink[6],a,l,b);
    line(a,l,ink[8]);line(r,b,ink[5]);
    crystals.push({x,y,i,s,d});
  });
  crystals.sort((a,b)=>a.y-b.y);
  for(const {x,y,i,s,d} of crystals){
    const h=s*(13+12*noise(i+4)),w=s*(4+1.4*noise(i)),lean=s*(noise(i*3)-.5)*8;
    halo([x,y-h*.73],13*s,ink[4],.66);
    prism(ink,x,y,w,h,lean);
    // A narrow highlight travels from base to tip as the ice grows.
    const u=cap((d-16)/24),cx=x+lean*u*u;
    if(u>0&&u<1)line([cx-w*.6,y-h*u],[cx+w*.49,y-h*u-2*s],white,.9);
    if(i%2===0)prism(ink,x-3*s,y+1.4*s,2.7*s,h*.61,-5*s);
    prism(ink,x+3*s,y+2*s,2.3*s,h*.54,4*s);
    star([x+lean,y-h],s*(2.3+1.6*sin(phase*3+i)),ink[6]);
  }
  for(let j=0;j<19;j++){
    const f=wave(t*2.7+noise(j)),s=sin(PI*f)*strength;
    const [x,y]=at(5+70*f,18*sin(j*5+2.6*f),4+s*(17+18*noise(j+2)));
    if(j%5===0)snow([x,y],4.3*s,phase,ink);else if(j%2===0)lance([x,y],[x+s*2,y-5*s],s*1.5,ink[4],ink[8]);
    else dot(x,y,s,white);
  }
}

function storm({at,phase,t,strength,lift,set}){
  const colors=electric[set],bolts=[];
  // Jagged paths ease between fixed forks. Keep the core continuous
  // and pass a pulse down it, avoiding whole-screen flashes.
  const tick=floor(t*8),u=smooth(wave(t*8));
  const wind=n=>noise(n)*(1-u)+noise(n+13)*u;
  const cloud=C.countyArt.P.slate;
  const [cx,cy]=at(35*strength,0,lift(35)+33+3*sin(phase*2));
  halo([cx,cy],22*strength,colors[1],.58);
  for(let i=0;i<8;i++){
    const x=cx+strength*(i-3.5)*4,y=cy+2.6*sin(i+phase*2);
    const r=strength*(4+3.5*noise(i*2));
    dot(x,y,r,cloud[0],r*.79);dot(x,y-r*.22,r*.94,cloud[2],r*.69);
    dot(x-r*.17,y-r*.51,r*.73,cloud[4],r*.47);
    dot(x,y+r*.32,r*.58,colors[i%2],r*.19);
  }
  for(let i=0;i<2;i++){
    const q=wave(t*2+i/2),power=sin(PI*q)*strength;
    const end=at(21+48*q,11*sin(i*9+phase),lift(21+48*q)+6);
    if(power>.19)bolts.push([power,[[cx,cy],[cx-6,cy+12],[cx+3,cy+10],end]]);
  }
  for(const side of [-1]){
    const arc=[];
    for(let i=0;i<=10;i++){
      const k=side*57+i*17+tick*13,back=4+i*6.3*strength;
      const sideway=side*(11+wind(k)*5+4*sin(phase*3-i*.6));
      const h=lift(back)+10+4.5*sin(i*.8+phase*3)+6*(wind(k+3)-.5);
      const a=at(back,sideway,h);
      if(i===7){
        const end=at(back+12,sideway*.6,h+13*wind(k+2));
        const mid=at(back+8,sideway*.7,h+9);
        bolts.push([.58,[a,mid,[mid[0]+3,mid[1]+1],end]]);
      }
      if(i===4){
        // Two sharply folded elbows give the current an unmistakable zigzag.
        arc.push([a[0]+side*3,a[1]-4],[a[0]-side*2,a[1]+4]);
      }else arc.push(a);
    }
    bolts.push([1,arc]);
  }
  for(const [width,c] of [[4.1,colors[0]],[3.1,colors[1]],[2.5,colors[2]],[1.6,colors[3]],[.9,white]]){
    for(const [scale,points] of bolts){
      for(let j=1;j<points.length;j++){
        const size=width*scale*strength*(1.13-.52*j/points.length);
        if(size>.21)line(points[j-1],points[j],c,size);
      }
    }
  }
  for(const [scale,points] of bolts){
    if(scale<.9)continue;
    const i=floor(wave(t*5)*(points.length-1));
    const [x,y]=points[i],s=strength*scale;
    star([x,y],4*s,colors[2]);
    for(let j=0;j<3;j++){
      const a=phase*2+j*tau/3;
      line([x+4*s*cos(a),y+4*s*sin(a)],[x+7*s*cos(a),y+7*s*sin(a)],colors[3],1);
    }
  }
  for(let j=0;j<14;j++){
    const f=wave(t*4+noise(j)),s=sin(PI*f)*strength;
    const [x,y]=at(8+61*f,sin(j*3.5)*20,5+22*noise(j+4));
    dot(x,y,1.34*s,colors[1]);dot(x,y,.81*s,white);
  }
}

function rebirth({at,p,phase,t,strength,dx,dy,set,breadth}){
  const colors=wings[set];
  const sweep=sin(phase*2.12-1.16);
  // A sweep across the cinders on each downbeat.
  const [x,y]=at(8);
  const q=wave(t*2+.29),r=(9+20*q)*strength;
  for(let j=0;j<3;j++){
    arc([x,y-j],r,r*.38,tint(colors[j+2],sin(PI*q)),phase*3+j,phase*3+j+PI,1);
  }
  halo(at(17,0,p.lift+13),28*strength,colors[2],.68);
  for(let i=0;i<22;i++){
    const f=wave(2.2*t+noise(i)),s=sin(PI*f)*strength;
    const a=at(10+60*f,19*sin(f*4+i*14),5+f*(20+noise(3*i)*17));
    if(i%4===0){
      const m=[a[0]+5*s*sin(phase+i),a[1]-4*s];
      feather(a,m,[a[0]+8*s*cos(i),a[1]-11*s],1.75*s,colors);
    }else star(a,s*(1.2+noise(i+2)*1.9),colors[3],colors[5]);
  }
  const far=dx>0?1:-1;
  for(const side of [far,-far]){
    const tip=(back,span,h)=>[
      (-back*dx+span*breadth*side*dy)*strength,
      -.5*(back*dy+span*breadth*side*dx)*strength-p.lift-12-h*strength
    ];
    const root=tip(2,6,0);
    for(let j=0;j<9;j++){
      const flap=10*sin(phase*2.12-1.16-.158*j);
      const end=tip(5+4.8*j,38-2.5*j-flap*.44,25-j*3.5+flap);
      const mid=tip(8+1.5*j,24-j*.82,4-j*.48+flap*.46);
      feather(root,mid,end,(5.8-.38*j)*strength,colors);
      if(j%2===0)star(end,(1.6+sin(phase*3+j))*strength,colors[4]);
      if(j<5){
        const small=tip(7+4*j,22-j*1.75,11-j*2.3+sweep*4);
        feather(root,tip(6,17,2+sweep),small,(3.6-j*.22)*strength,colors);
      }
    }
  }
}
// The train spirals around its own wake. Each head and its tail share
// the same delayed 3D path, so the tips lag behind over a hurdle.
function spirits({at,phase,strength:s,lift,ink,t}){
  const train=[];
  for(let j=0;j<5;j++){
    const u=wave(j*.2+t*.83),scale=s*sin(PI*u)**.66;
    if(scale<.045)continue;
    const path=v=>{
      const q=u+.24*v*scale,h=phase*1.51-q*12;
      const d=5+62*q;
      return at(d,13*cos(h),lift(d)+19+10*sin(h)+q*7+2*cos(v*6+phase));
    };
    const head=path(0),r=(8.4-1.4*u)*scale;
    halo(head,r*2.6,ink[3],.92);
    train.push({head,path,r,j});
  }
  train.sort((a,b)=>a.head[1]-b.head[1]);
  for(const {head,path,r,j} of train){
    silk(path,u=>r*(1-u)*.8,[ink[1],ink[3],ink[5],ink[7]],19);
    wisp(head,r,phase*3+j,ink);
    for(let i=1;i<4;i++){
      const [x,y]=path(i*.29);
      star([x+sin(i*7+j)*r,y-r*.66],r*(.36-i*.066),ink[5]);
    }
  }
}
function clockwork({at,strength:s,phase,ink:c,lift,t,attack,breadth}){
  // Accelerating pawl, latch and spinning governor.
  const ticks=[0,.11,.19,.252,.301,.338,.419];
  const sec=(t-.08)*1.448;
  const latch=smooth((sec-.418)/.17);
  const click=ticks.reduce((n,v)=>n+smooth((sec-v)/.042),0);
  const angle=click*PI/12+latch*(sec-.418)*5;
  const [x,y]=at(37*s,0,lift(37*s)+19),dial=[x,y],r=breadth*s*(16+3*attack+2*sin(latch*PI));
  if(r<.4)return;
  dot(...at(37*s),r*1.35,shade,r*.31);
  halo(dial,r*1.65,c[5],.8);dot(x,y,r,tint(c[0],.88));
  for(const [scale,k,w] of [[1,0,3],[1.07,5,1],[.93,4,1.3],[.87,7,.58]])
    arc(dial,r*scale,r*scale,c[k],0,tau,w);
  for(let i=0;i<24;i++){
    const a=i*tau/24,p=z=>[x+r*z*cos(a),y+r*z*sin(a)];
    line(p(i%2?.78:.68),p(.88),i%2?c[5]:c[7],i%2?.55:1.24);
  }
  const hand=(a,v)=>lance([x-r*.18*sin(a),y+r*.18*cos(a)],[x+r*v*sin(a),y-r*v*cos(a)],1.5*s,c[4],white);
  hand(angle*2,.85);hand(angle*.5+.6,.53);
  dot(x,y,r*.153,c[5]);dot(x,y,r*.078,c[8]);
  for(const [i,[dir,rad]] of [[-1,9],[1,7.5],[-1,5]].entries()){
    const a=phase*.59+2.38*i,d=r+rad*s*.73;
    const p=[x+d*cos(a),y+d*.87*sin(a)];
    gear(p,rad*s*breadth,dir*(angle*1.6+i),c,9-i);
    if(i===0)star([p[0]-3*s,p[1]-5*s],(2+sin(phase*4))*s,c[5]);
  }
  for(let i=0;i<10;i++){
    const u=wave(i*.1+t*2),v=sin(PI*u)*s;
    line(at(7+66*u,14,1),at(7+66*u,14+(i%3?4:8)*v,1),c[6],v);
  }
}
function water({at,phase,ink:c,strength:s,t,lift,dx}){
  for(const d of [dx>0?1:-1,dx>0?-1:1]){
    // Water fans out, then curls down and back toward the bird. The
    // moving foam rides the same edge as the shaded underside.
    const curl=wave(t*1.94+(d===1?.33:0)),swell=sin(PI*curl);
    const reach=s*(51+12*curl);
    const h=s*(12+10*swell);
    const lip=u=>{
      // Carry a steepening crest back over the trough. Its tip leans
      // forward into the running direction before falling into spray.
      const turn=smooth((u-.55)/.45);
      const back=6+reach*(.88*sin(min(1,u/.55)*PI/2)-(.31+.07*swell)*turn);
      const side=d*(7+9*u+2*sin(u*5-phase*2));
      const up=h*(.16*u+.91*smooth((u-.32)/.5)-(.32+.3*curl)*smooth((u-.78)/.22));
      return at(back,side,lift(back)+2+up);
    };
    const width=u=>s*(1+6.6*sin(u*PI)**.83+2.6*max(0,1-2*u))*(1-u**6);
    silk(lip,width,[c[1],c[3],c[6],c[5]],48);
    for(let j=0;j<2;j++){
      const spray=u=>{const [x,y]=lip(u);return [x+d*2*sin(u*PI),y+(j?1:-1)*width(u)*.52]};
      curve(spray,35,c[5+j],s*.74);
    }
    for(let i=0;i<33;i++){
      const u=.41+.59*i/32,[x,y]=lip(u),r=(.64+noise(i)*2.13)*s*(.84+.16*sin(phase*4+i));
      const dx=sin(i*7)*width(u)*.47,dy=-width(u)*.62+1.3*cos(i+phase*4);
      dot(x+dx,y+dy,r+.61,c[6]);dot(x+dx,y+dy-.43,r,white);
    }
    for(let i=0;i<14;i++){
      const u=wave(t*2.6+noise(i)+d*.19),q=sin(PI*u)*s;
      const [x,y]=lip(.62+.38*u),z=[x+9*u*sin(i*4),y-q*(5+11*noise(i+6))];
      if(i%3===0&&q>.08)motif(8,c,z,q*(2.3+2*noise(i+1)));
      else lance(z,[z[0]-2*q*d,z[1]+4*q],1.31*q,c[5],white);
    }
  }
}
function refraction({at,phase,ink:c,strength:s,lift,t}){
  const gems=[],source=at(5,0,lift(5)+12),center=at(36*s,0,lift(36*s)+20);
  // A rotating prism splits the pulse into three different planes.
  for(let i=0;i<5;i++){
    const a=phase*1.22+tau*i/5;
    const d=39+cos(a)*21*s,side=sin(a)*14*s;
    const p=at(d,side,lift(d)+18+14*sin(a+.61));
    gems.push({p,r:s*(5+1.78*sin(a)),a});
    halo(p,12*s,c[4],.65);
  }
  halo(center,22*s,c[3],.85);
  const ray=(p,q,j)=>{
    const u=wave(t*3.5+j*.17);
    const v=p.map((n,i)=>n+(q[i]-n)*u);
    line(p,q,c[1],2.22*s);line(p,q,c[5],1.3*s);line(p,q,c[8],.5);
    star(v,2.48*sin(PI*u)*s,c[6]);
  };
  ray(source,center,0);
  for(let j=0;j<gems.length;j++){
    const {p}=gems[j];ray(center,p,j+1);
    const tip=p.map((v,i)=>v+(v-center[i])*.71);
    lance(p,tip,1.34*s,c[4],c[7]);
  }
  for(const {p,r,a} of gems.sort((a,b)=>a.p[1]-b.p[1])){
    if(r>.3)motif(9,c,p,r,phase*2+a);
  }
  motif(9,c,center,12*s,phase*2);
  star([center[0]-4*s,center[1]-6*s],s*(4+sin(phase*3)),c[5]);
}
function bats({at,phase,ink:c,strength:s,t,lift,breadth}){
  const d=39*s,[x,y]=at(d,1,lift(d)+23+3*sin(phase));
  const r=breadth*s*(14+1.25*sin(phase*2));
  // The dark limb slides across the lit disc as the roost scatters.
  halo([x,y],2.03*r,c[2],.9);
  dot(x,y,r,c[0]);dot(x,y,.94*r,c[3]);dot(x-r*.13,y-r*.1,r*.78,c[4]);
  for(let i=0;i<10;i++)dot(x+r*.64*cos(i*4),y+r*.59*sin(7*i),r*(.04+.09*noise(i)),c[3]);
  dot(x+r*(.33+.055*sin(phase*1.7)),y-r*.15,r*.73,0xff381833);
  arc([x,y],r*.83,r*.83,c[5],1.21,4.1,1.5);
  arc([x,y],r*.92,r*.92,c[4],0,tau,.9);
  const a=phase*1.12;
  star([x+r*cos(a),y+r*sin(a)],4*s,c[5]);
  arc([x,y],r,r,c[6],2.36,4.4,.77);
  for(let j=0;j<2;j++){
    const path=u=>at(6+d*u,j*14-7+sin(6*u+phase)*3,lift(6+d*u)+9+u*12+sin(5*u+phase*2+j)*6);
    silk(path,u=>s*1.86*sin(PI*u),[c[0],c[1],c[3],c[4]],20);
  }
  for(let i=0;i<9;i++){
    const u=wave(t*1.64+i*.398),q=sin(PI*u)**.65*s;
    const p=at(d+(u-.38)*57,18*sin(i*2+u*4),lift(d)+15+u*(9+14*noise(i+7))+12*sin(u*6+i*3));
    bat(p,(5+5*noise(i))*q,phase*6+i*7,c);
  }
}
function spores({at,dist,ink:c,strength:s,phase,t}){
  const bed=[];
  footprints(dist,20,89,(i,d,k)=>{
    const side=i%2?1:-1;
    const p=at(d,side*(7+noise(i)*4)),u=cap(d/89);
    const r=s*k*(8+3*noise(i+99))*(1+.21*sin(u*PI*5));
    dot(...p,r*1.14,shade,r*.41);
    halo(p,r*1.68,greens[1],.65,r*.88);
    bed.push({p,r,side,u,i});
  });
  bed.sort((a,b)=>a.p[1]-b.p[1]);
  for(const {p:[x,y],r,side:d,u,i} of bed){
    if(r<.4)continue;
    const lean=d*r*.19*sin(phase*3+i),h=r*(.87-.16*sin(u*PI*5));
    for(const j of sides)leaf([x,y],[x+j*r*1.35,y-r*.54],r*.31);
    mushroom([x,y],r,h,c,lean);
    mushroom([x+r*d*.78,y+1],r*.57,r*.39,c,r*.13*d);
    for(let j=0;j<9;j++){
      const v=cap((u-.18-noise(j)*.26)/.54),w=sin(PI*v)*s;
      if(w<.05)continue;
      const px=x+lean+v*(noise(i+j)-.5)*23,py=y-h-r*.69-v*(9+17*noise(j));
      dot(px,py,1.59*w,c[2]);dot(px,py-.5,1.14*w,j%2?cream:c[7]);
      if(j%4===0)star([px,py],w*2.63,c[5]);
    }
  }
}
function stars({at,ink:c,phase,strength:s,t,lift}){
  // An inclined orbit, traced in the order the notes of the call sound.
  const nodes=[],p=(i)=>at((7+i*8.6)*s,13*sin(i*2.26+phase*.47),
    lift((7+i*8.6)*s)+18+10*cos(i*2.26+phase*.47)+i*.65);
  const time=(t-.08)*1.448;
  const night=C.countyArt.P.violet;
  const path=u=>{
    const d=5+66*s*u;
    return at(d,7*sin(phase+u*6),lift(d)+18);
  };
  // Twilight in the wake gives the points of light contrast on dry clay.
  for(let i=0;i<12;i++){
    const u=i/12;
    halo(path(u),s*21,night[1],.79,17*s);
  }
  for(const [i,onset] of [0,.05,.096,.194,.227,.29,.373,.414,.51].entries()){
    const q=smooth((time-onset+.08)/.12);
    if(q<=0)break;
    const v=p(i),old=nodes.at(-1);
    if(old){
      const n=v.map((x,k)=>old.p[k]+(x-old.p[k])*q);
      line(old.p,n,c[0],1.72*s);line(old.p,n,c[6],.73*s);
    }
    nodes.push({p:v,q});
  }
  for(const [i,{p:z,q}] of nodes.entries()){
    const k=s*q*(1.23+.37*sin(phase*3-i));
    if(i%3===0)motif(12,c,z,6.16*k,phase*.52+i);
    else star(z,k*3.6,c[4]);
  }
  for(const j of sides){
    const u=wave(t*1.32+j*.23),q=s*sin(PI*u);
    const path=v=>{
      const a=u-v*.35,dist=9+68*a;
      return at(dist,j*14*cos(6*a),lift(dist)+18+j*16*sin(PI*2*a)+7*a);
    };
    if(q>.08){
      silk(path,v=>q*(1-v)*2.13,[c[2],c[4],c[6],c[8]]);
      star(path(0),q*5,c[5]);
    }
  }
  for(let i=0;i<15;i++){
    const u=wave(t*2+noise(i));
    star(at(6+66*u,18*sin(i*9),3+36*noise(2*i)),s*sin(PI*u)*2.3,c[4]);
  }
}
// Each double is a real run pose seen from the turn where it appeared.
// No feedback buffer, so seeking the replay backwards gives the same pose.
const doubles=new Map();
function mirrors(f){
  const {b,p,phase,ink:c,strength:s,lift,t,heat,at}=f;
  const copies=[];
  for(const j of sides){
    const q=s*smooth((t-(j===1?.17:.02))/.14);
    if(q<.05)continue;
    const d=(j>0?32:54)*(.76+.24*q),side=j*12*cos(phase*1.33);
    const [x,y]=at(d,side,lift(d)+14+5*j*sin(phase*1.33));
    const ink=j>0?brass:c;
    const path=u=>at(6+u*(d-6),u*side,lift(6+u*(d-6))+12+u*(2+5*j*sin(phase*1.33))+5*sin(u*PI*j));
    silk(path,u=>q*(1-u)*2,[ink[1],ink[4],ink[5],ink[7]]);
    const r=12*q*f.breadth;
    halo([x,y],r*1.86,ink[4],.84);
    dot(x,y,r,ink[0],r*1.22);
    arc([x,y],r,r*1.22,ink[2],0,tau,2.66);
    arc([x,y],r,r*1.22,ink[6],0,tau,1.15);
    const z=phase*2*j;
    star([x+r*cos(z),y+r*1.22*sin(z)],3*q,ink[4]);
    motif(13,c,[x,y-r*1.17],q*5,z);
    const yaw=heat<0?p.yaw:C.trackArt.position(heat,p.progress-d/C.trackArt.leg,p.lane).yaw;
    const angle=round(yaw*12/PI),frame=(floor(t*34)+(j>0?4:0))%10;
    const key=[b.sex,b.plume,b.tail,b.comb,b.stripe,angle,frame].join('/');
    if(!doubles.has(key)){
      if(doubles.size>=80)doubles.delete(doubles.keys().next().value);
      doubles.set(key,C.sprite(b,{action:'run',frame,yaw:angle*PI/12,elevation:PI/6,resolution:56,
        span:117,pivot:.78,shadow:false,scarf:false,backlight:{color:c[6],power:.78}}));
    }
    copies.push({sprite:doubles.get(key),x,y,w:round(r*2)});
  }
  return copies;
}
function comet({at,phase,ink:c,strength:s,lift,t}){
  // Two comets braid around a stream of stardust. Rear comet first.
  const tails=[];
  for(const j of sides){
    const ink=j===1?c:brass;
    const path=u=>{
      const a=phase*1.65-u*8.16,d=5+u*72*s;
      return at(d,j*(4+sin(a)*14),lift(d)+15+u*9+j*11*cos(a));
    };
    const k=.36+.55*wave(t*1.53+.25*j),head=path(k);
    halo(head,s*16,ink[4],.93);tails.push({path,k,head,ink});
  }
  tails.sort((a,b)=>a.head[1]-b.head[1]);
  for(const {path,k,head,ink} of tails){
    silk(path,u=>s*(.5+2.3*sin(u*PI)),[ink[1],ink[3],ink[5],ink[7]],47);
    const q=s*sin((k-.36)/.55*PI)**.64;
    silk(v=>path(k-.34*v),v=>q*5.4*(1-v)**1.75,[ink[2],ink[4],ink[6],white],24);
    if(q>.035)motif(14,ink,head,q*7.2,phase*2);
    for(let i=0;i<16;i++){
      const u=wave(i*.618+t*2.8),r=s*sin(PI*u),[x,y]=path(u);
      star([x+(noise(i)-.5)*13,y+(noise(i*7)-.5)*22],r*(1.6+noise(i)),ink[5]);
    }
  }
}
function eclipse({at,phase,ink:c,strength:s,t,lift,dx,dy,breadth}){
  const d=(29+7*sin(phase))*s,[x,y]=at(d,0,lift(d)+21);
  const dark=C.countyArt.P.night;
  const colors=[dark[0],dark[1],dark[3],c[3],c[5],c[7]];
  const flare=pulse(t,.41,.21),open=breadth*s*(.5+.5*smooth((t-.16)/.22));
  halo([x,y],34*s,c[4],.93);
  for(const j of sides){
    for(let i=0;i<7;i++){
      const a=i*.223-.84+.25*sin(phase*2-i*.28);
      const span=open*(20+13*cos(a));
      const tip=[x+j*span*(1-.25*Math.abs(dx))-dx*i*open,y+(27*sin(a)-.39*dx*j*span)*open];
      const mid=[x+open*(j*16-dx*i),y-open*(4+7*cos(phase+i*.21)+dy*3)];
      feather([x,y+5*s],mid,tip,open*(4.6-i*.19),colors);
      if(i%3===0)star(tip,(1.5+flare)*s,c[5]);
    }
  }
  corona([x,y],breadth*s*(14+3*flare),phase*1.17,c,cos(PI*t));
  for(let i=0;i<17;i++){
    const u=wave(t*1.65+noise(i)),r=s*sin(PI*u);
    const z=at(13+64*u,19*cos(phase+i),lift(13+64*u)+5+noise(i+1)*28);
    if(i%4===0)feather(z,[z[0]+sin(phase+i)*4,z[1]-6*r],[z[0]+7*r,z[1]-9*r],2.23*r,colors);
    else star(z,r*2.88,c[4]);
  }
}
const emit=[null,fire,garden,ice,storm,rebirth,spirits,clockwork,water,refraction,bats,spores,stars,mirrors,comet,eclipse];
function draw(ctx,b,p,heat,pct,duel=false){
  if(!inWindow(pct)||!b?.breed||!emit[b.breed])return;
  const sample=frame(b,p,heat,pct,duel);
  pixels.fill(0);
  const echoes=emit[b.breed](sample);
  const opacity=smooth(min(sample.t*7,(1-sample.t)*5.3));
  blit(ctx,p.x,p.y,opacity);
  if(echoes?.length){
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=opacity;
    for(const {sprite,x,y,w} of echoes){
      ctx.drawImage(sprite,p.x+round(x*D)/D-w/2,p.y+round((y-w*.47)*D)/D,w,w);
    }
    ctx.restore();
  }
}
C.raceFX={active,label,draw,inWindow,progress,energy};
})();
