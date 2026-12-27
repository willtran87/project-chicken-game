// Race signatures in the same half-unit pixels as the chicken sculptures.
// Each frame is a pure sample of the playhead. No emitters survive a seek.
(()=>{
'use strict';
const C=CTL,{PI,sin,cos,min,max,round,floor,ceil}=Math;
const tau=PI*2,cap=n=>min(1,max(0,n)),wave=n=>n-floor(n);
const noise=n=>wave(sin(n*73+9)*31337);
function active(m,b,lane,heat){
  if(m.triggers)return !!(m.triggers[lane]&(1<<heat));
  const c=C.courses[m.course];
  return C.signatureActive(b,c.heats[heat],c.ground,m.energy?.[lane]??b.pep);
}
function label(m,b,lane,heat){
  return active(m,b,lane,heat)?C.signatures[b.breed]+' +1':'';
}
const start=.09,end=.96;
const inWindow=pct=>pct>start&&pct<end;

const {raster,palette,cream,white,shade,greens,pollen,flames,electric,wings}=C.effectArt;
const D=C.farmArt.density,W=224*D,H=192*D,X=W/2,Y=112*D;
const {pixels,blit,dot,line,face,star,lance,leaf,flower,prism,feather,motif}=raster(W,H,X,Y);

// Place a point at a distance behind the runner, across the lane and
// above its surface. For a jump the trailing end follows the takeoff arc.
function frame(b,p,heat,pct){
  const t=(pct-start)/(end-start),phase=t*tau;
  const strength=cap(min(t*6,(1-t)*7));
  const dx=sin(p.yaw),dy=cos(p.yaw),leg=C.trackArt.leg;
  const dist=p.distance??p.progress*leg;
  function at(back,side=0,h=0){
    if(heat<0)return [-dx*back+dy*side,-.5*(dy*back+dx*side)-h];
    const q=C.trackArt.position(heat,p.progress-back/leg,p.lane);
    return [q.x-p.x+cos(q.yaw)*side,q.y-p.y-.5*sin(q.yaw)*side-h];
  }
  function lift(back){
    if(!p.jump)return p.lift*max(0,1-back/50);
    const u=(p.progress-back/leg-.5)/.112;
    return max(0,1-u*u)*p.jump;
  }
  return {p,t,phase,strength,dist,at,lift,dx,dy,ink:palette(b),set:b.plume||0};
}

// Narrow, overlapping streams radiate heat from the trailing edges of
// the wings. Accumulate the hottest sample at each pixel so the tongues
// merge into a single jet with a bright core and a broken, cooling edge.
const heatField=new Uint8Array(W*H);
function fire({at,phase,strength,lift,t,set}){
  const colors=flames[set];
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
    const reach=(63+5*sin(phase*4+side)+3*side)*strength;
    for(let j=0;j<3;j++){
      const length=reach*[1,.75,.54][j];
      for(let i=0;i<=44;i++){
        const f=i/44,d=6+f*length;
        const a=phase*5-11*f+side+j*2.6;
        const lateral=side*(9+3*f+f*2*sin(a)+j*f*3);
        const h=lift(d)+11+side*1.5+f*(4+sin(a)*2.5+(j===1?8:j===2?-7:0));
        const r=(j===0?4.9:3.2)*strength*(1-f**1.6)*(.95+.19*cos(a)+.07*sin(3*a));
        coal(at(d,lateral,h),r,1.15-.64*f);
      }
    }
    for(let j=0;j<15;j++){
      const f=wave(4*t+j*.618+side*.17),d=13+f*74;
      const lateral=side*(5+12*noise(j)+f*5);
      const h=lift(d)+7+noise(j+side)*9+f*(18*noise(2*j)-5);
      const a=at(d,lateral,h),z=at(d+4+7*noise(11*j),lateral+side,h+2);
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
function garden({at,phase,strength,t,ink,dist}){
  const beds=[];
  footprints(dist,14,84,(i,d,k)=>{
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
    const r=k*(6.3+2.1*noise(3*i));
    flower(ink,x,v-h,r,.23*i);
    if(i%2===0){
      const [a,b]=at(d+3,side*.25);
      flower(ink,a,b-3*k,r*.55,.52*i);
    }
    if(i%3===1)star([x+4,v-h-r],2.9*k,cream);
  }
  for(let j=0;j<21;j++){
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
  footprints(dist,13,81,(i,d,k)=>{
    const side=(i%2?1:-1)*(6+6*noise(i));
    const [x,y]=at(d,side);
    const s=k*strength;
    if(s<.07)return;
    dot(x+1,y+1,10*s,shade,4*s);
    const a=at(d+10*s,side),b=at(d-10*s,side),l=at(d,side-7*s),r=at(d,side+7*s);
    face(ink[3],a,l,b,r);face(ink[6],a,l,b);
    line(a,l,ink[8]);line(r,b,ink[5]);
    crystals.push({x,y,i,s});
  });
  crystals.sort((a,b)=>a.y-b.y);
  for(const {x,y,i,s} of crystals){
    const h=s*(13+12*noise(i+4)),w=s*(4+1.4*noise(i)),lean=s*(noise(i*3)-.5)*8;
    prism(ink,x,y,w,h,lean);
    if(i%2===0)prism(ink,x-3*s,y+1.4*s,2.7*s,h*.61,-5*s);
    prism(ink,x+3*s,y+2*s,2.3*s,h*.54,4*s);
    star([x+lean,y-h],s*(2.3+1.6*sin(phase*3+i)),ink[6]);
  }
  for(let j=0;j<19;j++){
    const f=wave(t*2.7+noise(j)),s=sin(PI*f)*strength;
    const [x,y]=at(5+70*f,18*sin(j*5+2.6*f),4+s*(17+18*noise(j+2)));
    if(j%5===0){
      for(let k=0;k<6;k++){
        const a=phase+k*PI/3;
        line([x,y],[x+4*s*cos(a),y+4*s*sin(a)],white);
        dot(x+2.8*s*cos(a),y+2.8*s*sin(a),.8*s,ink[6]);
      }
    }else if(j%2===0)lance([x,y],[x+s*2,y-5*s],s*1.5,ink[4],ink[8]);
    else dot(x,y,s,white);
  }
}

function storm({at,phase,t,strength,lift,set}){
  const colors=electric[set],bolts=[];
  const tick=floor(t*10);
  for(const side of [-1,1]){
    const arc=[];
    for(let i=0;i<=10;i++){
      const k=side*57+i*17+tick*13,back=4+i*6.3*strength;
      const sideway=side*(11+noise(k)*5+4*sin(phase*3-i*.6));
      const h=lift(back)+10+4.5*sin(i*.8+phase*3)+6*(noise(k+3)-.5);
      const a=at(back,sideway,h);
      if(i===3||i===7){
        const end=at(back+12,sideway*.6,h+13*noise(k+2));
        const mid=at(back+8,sideway*.7,h+9);
        bolts.push([.58,[a,mid,[mid[0]+3,mid[1]+1],end]]);
      }
      if(i===4||i===8){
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

function rebirth({at,p,phase,t,strength,dx,dy,set}){
  const colors=wings[set];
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
      (-back*dx+span*side*dy)*strength,
      -.5*(back*dy+span*side*dx)*strength-p.lift-12-h*strength
    ];
    const root=tip(2,6,0);
    for(let j=0;j<7;j++){
      const flap=6*sin(phase*2-.24*j);
      const end=tip(6+5*j,38-2.5*j+flap*.3,24-j*4.7+flap);
      const mid=tip(9+1.2*j,21-j*.7,1-j*1.4+flap*.3);
      feather(root,mid,end,(5.8-.38*j)*strength,colors);
      if(j%2===0)star(end,(1.4+sin(phase*3+j))*strength,colors[4]);
    }
  }
}
// A sweep is sampled in the runner's moving coordinate system. All
// strands bend with the lane and follow the same jump as their owner.
function ribbon(f,span,width,point,colors=f.ink){
  const l=span*f.strength;
  const edge=[point(0,5)];
  for(let i=1;i<=38;i++)edge.push(point(i/38,5+i*l/38));
  for(const [band,w] of [[1,1.22],[4,1],[7,.31]]){
    for(let i=1;i<edge.length;i++){
      const r=width*f.strength*(1-i*.84/38);
      if(r>.26)line(edge[i-1],edge[i],colors[band],r*w);
    }
  }
}
function spirits(f){
  const {at,phase,strength:s,lift,ink,t}=f;
  for(const j of [-1,1]){
    const path=(u,d)=>at(d,j*(10+6*sin(u*8-phase*2)),lift(d)+10+16*u+4*sin(phase*3-u*9+j));
    ribbon(f,64,4.2,path);
    for(let i=0;i<3;i++){
      const u=wave(i/3+t*2+j*.13);
      motif(6,ink,path(u,11+61*u),s*(9-3*u)*sin(PI*u)**.5,phase*4+i);
    }
  }
}
function clockwork({at,dist,strength:s,phase,ink,lift}){
  footprints(dist,18,87,(i,d,k)=>{
    const j=i%2?1:-1,r=(i%3?8.4:11.5)*s*k;
    const p=at(d,j*9,lift(d)+13+6*j+2*cos(phase*3+i));
    motif(7,ink,p,r,j*phase*1.75);
    if(r>7){
      const a=phase*3+i;
      const x=[p[0]+r*cos(a)*.51,p[1]+r*sin(a)*.51];
      line(p,x,white,1.2);star(x,2.3,ink[4]);
    }
    for(let h=0;h<3;h++){
      const a=at(d+h*3,j*14,1);
      line(a,at(d+h*3,j*(h?17:20),1),ink[7],k*s*1.4);
    }
  });
}
function water(f){
  const {at,phase,ink,strength:s,t,lift}=f;
  for(const j of [-1,1]){
    const path=(u,d)=>at(d,j*(9+11*u+3*sin(phase*2-u*9)),lift(d)+2+(6+5*cos(phase*3-u*11+j))*u);
    ribbon(f,68,8,path);
    for(let i=0;i<28;i++){
      const u=wave(t*3+i*.618+j*.17),d=9+63*u,k=sin(PI*u)*s;
      const a=path(u,d);
      dot(...a,k*2.8,i%3?ink[6]:white,k*1.8);
      if(i%2)continue;
      const b=at(d,j*(8+u*13+6*noise(i)),lift(d)+3+k*(6+22*noise(i+3)));
      if(i%4===0)motif(8,ink,b,k*(2.5+3*noise(i+1)));
      else lance(b,[b[0]+2*j*k,b[1]-k*6],1.45*k,ink[3],white);
    }
  }
}
function refraction({at,phase,ink,strength:s,lift}){
  // Two prismatic paths cross at each hanging diamond.
  for(const j of [-1,1]){
    let p=at(4,7*j,lift(4)+10);
    for(let i=1;i<=5;i++){
      const v=j*cos(i*1.4+phase),d=5+14*i*s;
      const q=at(d,9*j,lift(d)+15+v*11+sin(phase*3+i)*3);
      line(p,q,ink[2],s*3);line(p,q,ink[7],s*1.3);
      if(j>0||i%2)motif(9,ink,q,s*(i===3?10:6),phase*2+i);
      star([q[0],q[1]-5*s],s*(2+1.8*cos(phase*4+i)),ink[5]);
      p=q;
    }
  }
}
function bats({at,phase,ink,strength:s,t,lift}){
  for(let i=0;i<20;i++){
    const u=wave(i*.618+t*2),d=8+64*u,k=sin(PI*u)*s;
    const p=at(d,15*sin(phase+5*u+4*i),lift(d)+10+u*18+9*sin(i*3+6*u));
    if(i%2)motif(10,ink,p,k*(6+4*noise(i)),phase*6+i*7);
    else lance(p,at(d+9*k,10*sin(phase+i),lift(d)+8+u*20),1.6*k,ink[1],ink[4]);
  }
}
function spores({at,dist,ink,strength:s,phase,t}){
  const garden=[];
  footprints(dist,15,86,(i,d,k)=>{
    const j=i%2?1:-1;
    const p=at(d,j*(6+noise(i)*6));
    const r=s*k*(8+noise(3*i)*4);
    dot(...p,r*1.18,shade,r*.4);
    garden.push({p,r,j});
  });
  garden.sort((a,b)=>a.p[1]-b.p[1]);
  for(const {p:[x,y],r,j} of garden){
    motif(11,ink,[x,y-r*.72],r);
    motif(11,ink,[x+j*r*.73,y-r*.19],r*.51);
  }
  for(let i=0;i<24;i++){
    const u=wave(t*2+i*.618),k=sin(PI*u)*s;
    const p=at(12+65*u,14*sin(phase+i*3),6+25*noise(i)*u);
    dot(...p,2.08*k,ink[3]);dot(...p,1.25*k,cream);
  }
}
function stars({at,ink,phase,strength:s,t,lift}){
  const dots=[];
  for(let i=0;i<8;i++){
    const d=(6+i*9)*s;
    dots.push(at(d,14*sin(i*2.36+phase),lift(d)+19+12*cos(i*2.36+phase)+4*i/8));
    if(i){
      line(dots[i-1],dots[i],ink[1],2*s);
      line(dots[i-1],dots[i],ink[6],s);
    }
  }
  dots.forEach((p,i)=>{
    if(i%3===0)star(p,4*s,ink[4]);
    else motif(12,ink,p,s*(6.6+1.8*sin(phase*3+i)),phase+i);
  });
  for(let i=0;i<15;i++){
    const u=wave(t*2+noise(i));
    star(at(6+66*u,18*sin(i*9),3+36*noise(2*i)),s*sin(PI*u)*2.5,ink[5]);
  }
}
function mirrors(f){
  const {at,phase,ink,strength:s,lift,t}=f;
  for(const j of [-1,1]){
    const path=(u,d)=>at(d,13*j*cos(u*7-phase),lift(d)+16+11*j*sin(u*7-phase));
    ribbon(f,64,2.8,path);
    for(let i=0;i<3;i++){
      const u=wave(t*2+i/3),k=s*sin(PI*u);
      const p=path(u,8+63*u);
      motif(13,ink,p,k*10,phase*3);
      star([p[0]+j*k*7,p[1]-6*k],k*3,ink[4]);
    }
  }
}
function comet(f){
  const {at,phase,ink,strength:s,lift,t}=f;
  for(const j of [-1,1,0]){
    const path=(u,d)=>at(d,j*(8+9*sin(phase*2-u*9)),lift(d)+12+j*9*cos(phase*2-u*9)+11*u);
    ribbon(f,j?66:77,j?3.5:7,path);
    for(let i=0;i<9;i++){
      const u=wave(i*.618+t*3+j*.32),k=s*sin(PI*u),d=10+69*u;
      const [x,y]=path(u,d);
      if(i%3===0)motif(14,ink,[x,y],k*(j?4:8),phase*2);
      else star([x,y+(noise(i*7)-.5)*24],k*2.5,ink[4]);
    }
  }
}
function eclipse({at,phase,ink,strength:s,t,lift}){
  const [x,y]=at(30,0,lift(30)+18);
  for(const j of [-1,1]){
    for(let i=0;i<6;i++){
      const a=i*.45+.18*sin(phase*2+i);
      const tip=[x+j*(14+13*cos(a))*s,y+s*(24*sin(a-1)-5)];
      feather([x,y+9*s],[x+j*18*s,y+7*s],tip,s*(4-i*.28),ink);
    }
  }
  motif(15,ink,[x,y],s*15,phase*1.5);
  for(let i=0;i<18;i++){
    const u=wave(t*2+noise(i)),r=s*sin(PI*u);
    star(at(16+55*u,19*cos(phase+i),5+noise(i+1)*31),r*2.88,ink[4]);
  }
}
const emit=[null,fire,garden,ice,storm,rebirth,spirits,clockwork,water,refraction,bats,spores,stars,mirrors,comet,eclipse];
function draw(ctx,b,p,heat,pct){
  if(!inWindow(pct)||!b.breed)return;
  const sample=frame(b,p,heat,pct);
  pixels.fill(0);
  emit[b.breed](sample);
  blit(ctx,p.x,p.y,min(1,sample.strength*1.6));
}
C.raceFX={active,label,draw,inWindow};
})();
