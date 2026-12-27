// Shared orthographic world builder. Coordinates are right, up, toward the
// viewer. A site anchors local geometry by its footprint on the ground plane.
(() => {
'use strict';
const C=CTL,{sin,cos,PI,max,min,abs,floor,round,sqrt}=Math;
const hex=v=>parseInt('ff'+v.slice(4)+v.slice(2,4)+v.slice(0,2),16);
const ramp=s=>s.split(' ').map(hex);
const P={
 cream:'58404a 836054 ac8261 cba47a e0bd91 f1d6a5 ffe9bc fff3d8 fffff0',
 white:'3c3645 626076 86829b b6a7aa d5c4b7 e6dfcf f6f2dc fffbea ffffff',
 amber:'693134 9d4232 c2612c dc8027 f89e2b ffb929 ffd858 ffe88a fffac4',
 tile:'431e32 6f2435 952633 b13529 d14122 ee5825 ff7130 ff9851 ffd486',
 wine:'271e32 4d1b32 772139 992132 bb2934 d6322d ef4541 ff6d52 ff9773',
 teal:'17263e 174055 1b5864 107074 16888a 20aaa7 50cbbb 81e1c2 b6ffdc',
 slate:'22263c 27304a 39405d 425778 546f91 6b8ead 90adbc b4ced1 d3e7e0',
 night:'17142a 201b34 25233e 24324d 293956 334b62 3d6279 51738d 6993a2',
 iron:'292638 424053 5b5867 707888 86909d 9dabb7 b9c9cf deece8 fffff3',
 wood:'362436 532d31 743c2c 914a2d b26536 cb8046 e19659 efb776 ffdb92',
 oak:'231c2c 392431 512a2c 6d382d 844630 995739 b36b40 d68b4d f7b869',
 hay:'80412f 99512a b6732d d79330 ebaa37 f5c64c ffd963 ffea85 fff6c2',
 wheat:'81522a 9b6530 b78735 dba239 efb540 ffc952 ffde6f ffe98e fff4ac',
 pumpkin:'71283c 97312a b04425 dd5921 f8761e ff8b1e ffac2d ffd154 fff194',
 moss:'173240 1e4945 246245 388046 519748 73b445 96c74a bbd95c e4ec8a',
 leaf:'11323b 15463d 1a5e3c 28773e 428e3e 59a53e 7db943 9fd04e d8eb81',
 pine:'142e3c 1c4045 1b524b 1d6550 287958 359352 52a254 74b65a 9dcd6c',
 lime:'284638 42603a 588033 76a131 92bc3c a9ce46 c1da56 ddee75 fafa9d',
 lake:'13365b 185579 157592 1a8fa7 1ba6b3 46c3c1 7adac7 b1eeda f7fff1',
 sky:'5687ab 68acc6 7cbdd8 8ad1e3 99dbea b7e7ee c8eeed e2f5e9 fff7d2',
 hill:'325873 42758b 579292 6aa9a0 7dbba2 99c998 b2dda1 d2e8ac eef3bb',
 pink:'551f43 83203a a92a43 cc3357 ef4871 f36c76 fe8c85 ffb39a ffd7aa',
 violet:'2b2440 473066 5e427e 7a55a3 9468bc ab82d1 c89fe4 e4c5fa ffdcfa',
 dirt:'613c36 845135 9d603e b57243 cb894d e3a85c edba70 f9d586 ffe8aa'
};
for(const k in P)P[k]=ramp(P[k]);
const tiers=[P.violet,P.teal,P.pink,P.tile];
function makeRng(seed){
  let a=seed>>>0;
  return ()=>{
    a=(a+0x6d2b79f5)|0;
    let t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function hash(x,y,seed=0){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041)|0;
  n=Math.imul(n^n>>>13,1274126177);
  return ((n^n>>>16)>>>0)/4294967296;
}
function noise(x,y,s,k=0){
  x/=s;y/=s;
  const i=floor(x),j=floor(y),a=x-i,b=y-j;
  return (hash(i,j,k)*(1-a)+hash(i+1,j,k)*a)*(1-b)+(hash(i,j+1,k)*(1-a)+hash(i+1,j+1,k)*a)*b;
}
function tint(c,r,g,b){
  return (255<<24)|(min(255,(c>>>16&255)*b)<<16)|(min(255,(c>>>8&255)*g)<<8)|min(255,(c&255)*r);
}
const unit=[[1,0,0],[0,1,0],[0,0,1]];
function turn([x,y,z],roll,pitch,yaw){
  if(roll)[x,y]=[x*cos(roll)-y*sin(roll),x*sin(roll)+y*cos(roll)];
  if(pitch)[y,z]=[y*cos(pitch)-z*sin(pitch),y*sin(pitch)+z*cos(pitch)];
  if(yaw)[x,z]=[x*cos(yaw)+z*sin(yaw),z*cos(yaw)-x*sin(yaw)];
  return [x,y,z];
}
function site(list,center,basis,size){
  const vector=([x,y,z])=>[0,1,2].map(j=>x*basis[0][j]+y*basis[1][j]+z*basis[2][j]);
  const point=(x,y,z)=>vector([x,y,z]).map((c,j)=>center[j]+c*size);
  const oriented=(r,p,a)=>r||p||a?unit.map(v=>vector(turn(v,r,p,a))):basis;
  function add(color,x,y,z,a,b,c,kind,r,axes,value,radius=0,slope=0){
    list.push({color,center:point(x,y,z),radii:[a*size,b*size,c*size],axes,kind,
      round:min(a,b,c,r)*size,radius:radius*size,slope,value,curve:0,taper:0});
  }
  // Full dimensions for boxes, radii for ellipsoids. Angles use radians.
  const box=(m,x,y,z,w,h,d,r=.32,roll=0,pitch=0,yaw=0,v=0)=>
    add(m,x,y,z,w/2,h/2,d/2,1,r,oriented(roll,pitch,yaw),v);
  const ball=(m,x,y,z,a,b=a,c=a,v=0,roll=0,pitch=0,yaw=0)=>
    add(m,x,y,z,a,b,c,0,0,oriented(roll,pitch,yaw),v);
  function drum(m,x,y,z,h,lo,hi=lo,r=.4,roll=0,pitch=0,v=0){
    const R=max(lo,hi);
    add(m,x,y,z,R,h/2,R,2,r,oriented(roll,pitch,0),v,(lo+hi)/2,(lo-hi)/h);
  }
  function beam(m,a,b,w,h=w,r=.28,v=0){
    const d=b.map((q,j)=>q-a[j]),p=d.map((q,j)=>q/2+a[j]);
    add(m,...p,w/2,h/2,Math.hypot(...d)/2,1,r,C.sdf.axes(d).map(vector),v);
  }
  const sub=(x,y,z,yaw=0,k=1,roll=0,pitch=0)=>site(list,point(x,y,z),oriented(roll,pitch,yaw),size*k);
  // Place an articulated model using the same units and axes as the buildings.
  function chicken(b,pose){
    for(const part of C.sculpt(b,pose)){
      list.push({...part,center:point(...part.center),axes:part.axes.map(vector),
        radii:part.radii.map(r=>r*size)});
    }
  }
  return {box,ball,drum,beam,sub,point,chicken};
}

// Rays start at the first possible ground hit. Cut the bank out of the soil
// with a signed shoreline field and union the result with a lower water plane.
function terrain(dst,opt){
  const {scale,W,H,px,py,z}=dst;
  const {ground,shore,elevation,yaw=0}=opt;
  const s=sin(elevation),c=cos(elevation),a=cos(yaw),b=sin(yaw);
  const colors=dst.colors=new Uint32Array(W*H);
  for(let j=0,p=0;j<H;j++){
    const v=(j+.5-py)/scale/s;
    for(let i=0;i<W;i++,p++){
      const u=(i+.5-px)/scale;
      let x=a*u-b*v,d=b*u+a*v,t=0,bank=shore?shore(x,d):99;
      if(d<opt.horizon)continue;
      if(bank<0){
        for(let step=0;step<32;step++){
          const dist=min(7-s*t,max(-s*t,-bank*.72));
          if(dist<.055)break;
          t+=dist;
          x=a*u-b*(v-t*c);d=b*u+a*(v-t*c);
          bank=shore(x,d);
        }
      }
      z[p]=v*c-t;
      colors[p]=ground(x,d,bank,s*t);
    }
  }
}
function illuminate(dst,objects,pixels,opt){
  const {W,H,scale,z,part,tone,nx,ny,nz,colors}=dst;
  const {sky,night}=opt;
  const delta=[];
  // Closely spaced taps keep fine crests and wing tips from breaking up
  // on a bird's shadow plane. Scenery keeps its wider sampling interval.
  const fine=opt.fineShadow,step=1/(.71*scale),contactSteps=fine?9:5;
  for(let d=.95;d<74;d=fine?d+step:d*1.24+.62){
    const dx=round(.65*d*scale),dy=round(.71*d*scale);
    delta.push([dx+W*dy,dx,d*.29+.47]);
  }
  const offsets=[-1,1,-W,W];
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
    const Z=z[p];
    if(Z===-1000){
      if(sky)pixels[p]=sky(x/scale,y/scale);
      continue;
    }
    const o=objects[part[p]-1];
    let cast=0,ao=0,rim=0;
    if(!o||o.color!==P.sky){
      for(let j=0;j<delta.length;j++){
        const test=delta[j],q=p-test[0];
        if(q<0||x<test[1])break;
        if(z[q]>Z+test[2]){
          if(fine&&objects[part[q]-1]?.noCast)continue;
          cast=j<contactSteps?1:.87;
          break;
        }
      }
    }
    for(let k=0;k<4;k++){
      const diff=z[p+offsets[k]]-Z;
      if(diff>1.8)ao++;
      if(diff<-3.5)rim++;
    }
    let color;
    if(o){
      const u=nx[p],v=ny[p],w=nz[p];
      const key=-.65*u-.71*v+.29*w;
      const glint=max(0,-.39*u-.45*v+.79*w);
      let value=4.15+2.98*key-.45*v+tone[p]-cast*(key<0? .6:1.53)-ao*.48;
      if(o.color===P.iron||o.color===P.amber||o.color===P.lake)value+=glint**10*1.7;
      if(o.color!==P.sky&&o.color!==P.hill)value-=min(2.5,rim*1.35);
      if(o.color===P.leaf||o.color===P.moss||o.color===P.pine||o.color===P.hay)
        value+=hash(x>>1,y>>1,4)*1.2-.55;
      color=o.color[max(0,min(8,floor(value)))];
    }else{
      const shade=cast*.27+ao*.055;
      // A moving model casts onto the same ground plane as the static
      // world. Keep only its shadow so the grass and path show through.
      if(opt.shadowPlane){
        if(shade)pixels[p]=(round(255*shade*1.32)<<24)|0x421a1b;
        continue;
      }
      color=colors[p];
      if(shade)color=tint(color,1-shade*1.32,1-shade,1-shade*.49);
    }
    if(night&&!(o&&tone[p]>3))color=tint(color,.68,.72,.93);
    pixels[p]=color;
  }
}
function world(width,height,opt={}){
  const list=[],elevation=opt.elevation??PI/6,s=sin(elevation);
  const at=(x,foot,yaw=0,size=1,h=0)=>site(list,[x,h,foot/s],yaw?unit.map(v=>turn(v,0,0,yaw)):unit,size);
  function draw(view={}){
    const settings={...opt,elevation,...view};
    const origin=settings.origin||[width/2,0,height/(2*s)];
    return C.sdf.scene(list,{width,height,origin,...settings,
      base:opt.ground?dst=>terrain(dst,settings):null,
      shade:(dst,objects,pixels)=>illuminate(dst,objects,pixels,settings)});
  }
  return {at,draw,list};
}
// Both outdoor playfields use the same projection, physical size and palette.
const grass=ramp('245944 337745 51963f 6eaf3c 8bc445 a3d34b b5e15e d2ec7c f0f598');
const path=ramp('87402e a35336 be7441 d9914b e7a758 f2ba6a facd7f ffdf97 ffe9b1');
const iso={density:2,elevation:PI/6,birdScale:.36,grass,path};
// Integer scanlines keep the marker on the same pixel grid as a bird's feet.
function ring(ctx,x,y,r,color){
  const d=iso.density,rx=round(r*d),ry=round(rx/2),stroke=round(1.5*d);
  const cx=round(x*d),cy=round(y*d);
  ctx.fillStyle=color;
  for(let i=-ry;i<=ry;i++){
    const edge=round(rx*sqrt(1-(i/ry)**2));
    const hole=abs(i)>=ry-stroke?0:round((rx-stroke)*sqrt(1-(i/(ry-stroke))**2));
    ctx.fillRect((cx-edge)/d,(cy+i)/d,(edge-hole+1)/d,1/d);
    ctx.fillRect((cx+hole)/d,(cy+i)/d,(edge-hole+1)/d,1/d);
  }
}
C.countyArt={P,world,tiers,makeRng,hash,noise,hex,ramp,tint,iso,ring};
})();
