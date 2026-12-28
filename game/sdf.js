// Orthographic signed-distance renderer. Model coordinates are right, up, forward.
// Each sculpt is a union of bounded local fields. Trace each field only in its
// projected bounds. The nearest hit across the union is the visible 3D surface.
(() => {
'use strict';
const C=CTL, {sqrt,abs,max,min,ceil,floor,sin,cos}=Math;
function unit(v){
  const l=Math.hypot(...v)||1;
  return v.map(x=>x/l);
}
function cross(a,b){
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}
function axes(z,up=[0,1,0]){
  z=unit(z);
  let raw=cross(abs(z[1])>.999&&up[1]===1?[0,0,1]:up,z);
  if(Math.hypot(...raw)<1e-6)raw=cross(abs(z[1])>.999?[0,0,1]:[0,1,0],z);
  const x=unit(raw);
  return [x,cross(z,x),z];
}
function camera(yaw,elevation){
  const c=cos(yaw),s=sin(yaw),a=cos(elevation),b=sin(elevation);
  return ([x,y,z])=>[c*x+s*z, b*(c*z-s*x)-a*y, a*(c*z-s*x)+b*y];
}
const EMPTY=-1000;
const scratch=new Map();
function buffers(n){
  if(!scratch.has(n)){
    const f=()=>new Float32Array(n*n);
    if(scratch.size>=5)scratch.clear();
    scratch.set(n,{z:f(),nx:f(),ny:f(),nz:f(),part:new Uint16Array(n*n),tone:f()});
  }
  const dst=scratch.get(n);
  dst.z.fill(EMPTY);
  return dst;
}
// The canonical SDF is a unit sphere with a quadratic bend and a variable
// cross-section. The longitudinal coordinate runs from -1 at the root to +1
// at the tip. Evaluate in object space, including the deformation derivative.
function trace(o,index,cam,n,scale,pivot,dst,height=n,left=n*.5){
  const {z:depth,nx,ny,nz,part,tone}=dst;
  const [ax,ay,az]=cam(o.center),cx=left+scale*ax,cy=pivot+scale*ay;
  const [r,s,t]=o.radii, [a,b,c]=o.axes;
  if(!(r>0&&s>0&&t>0))return;
  const [ax0,ay0,az0]=cam(a),[bx0,by0,bz0]=cam(b),[cx0,cy0,cz0]=cam(c);
  const ux=ax0/r,uy=ay0/r,uz=az0/r,vx=bx0/s,vy=by0/s,vz=bz0/s,wx=cx0/t,wy=cy0/t,wz=cz0/t;
  const {curve,taper}=o;
  const bend=abs(curve),tip=abs(taper);
  const reach=1.015+tip*.39;
  const half=(x,y,z)=>scale*(reach*sqrt(x*x*r*r+y*y*s*s+z*z*t*t)+abs(y)*s*bend)+1;
  const hx=half(ax0,bx0,cx0),hy=half(ay0,by0,cy0);
  const [u0,v0,u1,v1]=dst.window||[0,0,n,height];
  const x0=max(u0,floor(cx-hx)),x1=min(u1,ceil(cx+hx)),y0=max(v0,floor(cy-hy)),y1=min(v1,ceil(cy+hy));
  // Transform the camera ray into the primitive's local metric. The bounded
  // derivative gives a conservative distance step for curved or tapered parts.
  const rate=sqrt(uz*uz+vz*vz+wz*wz);
  if(!(rate>0)||!Number.isFinite(rate))return;
  const inv=1/rate;
  const du=-uz*inv,dv=-vz*inv,dw=-wz*inv;
  const safe=1/(1+abs(dw)*2*(bend+tip)),bound=(reach+bend+.07)**2;
  const eps=min(.024,.085/scale*rate),stepX=1/scale;
  // Nothing on this part comes nearer than its lid, so skip covered pixels.
  const lid=az+reach*sqrt(az0*az0*r*r+bz0*bz0*s*s+cz0*cz0*t*t)+abs(bz0)*s*bend+.5;
  for(let y=y0;y<y1;y++){
    const j=(y+.5-cy)*stepX;
    let i=(x0+.5-cx)*stepX;
    for(let x=x0,idx=y*n+x0;x<x1;x++,idx++,i+=stepX){
      if(depth[idx]>=lid)continue;
      const u=i*ux+j*uy,v=i*vx+j*vy,w=i*wx+j*wy;
      const mid=-(u*du+v*dv+w*dw),span=bound-u*u-v*v-w*w+mid*mid;
      if(span<0)continue;
      const halfSpan=sqrt(span);
      let d=mid-halfSpan;
      if(az-d*inv<=depth[idx])continue;
      // Stop at whatever already covers this pixel.
      const end=min(mid+halfSpan,(az-depth[idx])*rate+.001);
      for(let k=0;k<48&&d<=end;k++){
        const X=u+d*du,Z=w+d*dw,L=max(-1,min(1,Z)),Y=v+d*dv+curve*L*L;
        let A=X,B=Y,G,facetTone=0;
        if(o.bolt){
          // A stroke of lightning is the union of two opposed triangular
          // prisms in the XZ plane. A bevel catches the light on both faces.
          const r=.726*X-.687*Z,s=.226*Z-.974*X;
          const lower=max(r-.352,Z-.133,s-.127),upper=max(-r-.352,-Z-.133,-s-.127);
          const plane=min(lower,upper),cap=abs(Y)-.28,edge=(plane+cap+.072)*.7071;
          const distance=max(cap,plane,edge);
          if(distance>eps){d+=distance;continue}
          const f=lower<=upper?1:-1;
          const slope=r*f-.352===plane,flat=Z*f-.133===plane;
          A=distance===cap ? 0 : f*(slope ? .726 : flat ? 0 : -.974);
          B=distance===plane ? 0 : Y<0 ? -1 : 1;
          G=distance===cap ? 0 : f*(slope ? -.687 : flat ? 1 : .226);
          facetTone=distance===cap ? 1.2 : distance===edge ? 2 : -1;
        }else if(o.crystal){
          // A six-sided prism with a long point and a short bevel at its foot.
          // Each normalized face distance is a lower bound on the safe step.
          const xx=abs(X),yy=abs(Y),diagonal=.5*xx+.8660254*yy;
          const flat=max(xx,diagonal)-.78;
          const point=(flat+1.2*(Z-.35))*.64,base=(flat-.975*(Z+.2))*.715;
          const distance=max(flat,base,point);
          if(distance>eps){d+=distance;continue}
          A=(X<0?-1:1)*(xx>=diagonal?1:.5);
          B=xx>=diagonal?0:(Y<0?-.8660254:.8660254);
          G=distance===point?1.2:distance===base?-.975:0;
          facetTone=G>0 ? .55 : G<0 ? -1.2 : -.5;
          if(abs(xx-diagonal)<.046||abs(Z-.35)<.045)facetTone+=1.65;
        }else{
          const h=sqrt(X*X+Y*Y+Z*Z);
          const distance=h-1+taper*L*(1-L*L);
          if(distance>eps){d+=distance*safe;continue}
          G=Z+(abs(Z)<1?2*curve*Z*Y+h*taper*(1-3*Z*Z):0);
        }
        const z=az-d*inv;
        if(z<=depth[idx])break;
        let l=A*ux+B*vx+G*wx,m=A*uy+B*vy+G*wy,p=A*uz+B*vz+G*wz;
        const norm=1/sqrt(l*l+m*m+p*p+.0000001);
        l*=norm;m*=norm;p*=norm;
        depth[idx]=z;nx[idx]=l;ny[idx]=m;nz[idx]=p;
        part[idx]=index;
        let shift=o.value+facetTone;
        if(o.bars){
          // Markings follow the feather surface as the wing turns.
          const band=L-.31*X*X;
          if((band>.15&&band<.41)||(o.bars===2&&band<-.24&&band>-.47))shift+=o.barsInk;
          if(band>.64)shift+=1.1;
        }
        if(o.rib&&abs(X)<.048&&L<.62)shift+=.72;
        tone[idx]=shift;
        break;
      }
    }
  }
}
const taps=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16-.47);
// Soft scallops for a close-up, where a smooth cheek would read as plastic.
function plume(u,v){
  const row=floor(v/2.5),at=u/3.1+(row&1)*.5,col=floor(at),x=(at-col)*2-1,y=v/2.5-row-.28-.5*(1-x*x);
  // No two feathers sit quite alike.
  const h=Math.sin(col*12.99+row*78.23)*43758.55,power=.15+.85*(h-floor(h));
  return abs(y)<.1?-.75*power:y>.1&&y<.3?.45*power:0;
}
function finish(objects,opts,n,scale,pivot,dst,raw,from=0,to=n){
  const {z,nx,ny,nz,part,tone}=dst;
  const light=[-.51,-.755,.413];
  const near=max(1,Math.round(scale*1.26)),far=max(2,Math.round(scale*3.4));
  const width=n*.5;
  const centerX=width+scale*3.6;
  // Every pixel samples the same neighbors, so work out the offsets once.
  const close=taps.map(([dx,dy])=>Math.round(dx*near)+Math.round(dy*near)*n);
  const wide=taps.map(([dx,dy])=>Math.round(dx*far)+Math.round(dy*far)*n);
  const path=[2,5,8,11,14,17].map(d=>Math.round(.51*d*scale)+n*Math.round(.755*d*scale));
  const [x0,,x1]=dst.window||[0,0,n];
  // The border of a crop is not the edge of a feather.
  const crop=opts.window&&dst.window;
  for(let y=from;y<to;y++)for(let x=x0,p=y*n+x0;x<x1;x++,p++){
    const depth=z[p];
    if(depth===EMPTY){
      const k=((x-centerX)/(scale*29))**2+((y-pivot-scale*1.35)/(scale*12.5))**2;
      if(k<1&&opts.shadow!==false)raw[p]=k<.49?0x56351e35:k<.78?0x34351e35:0x1c351e35;
      continue;
    }
    const o=objects[part[p]],nx0=nx[p],ny0=ny[p],nz0=nz[p];
    const key=nx0*light[0]+ny0*light[1]+nz0*light[2];
    let occlusion=0,edge=0;
    for(let t=0;t<8;t++){
      const dx=taps[t][0],dy=taps[t][1];
      const dz=z[p+close[t]]-depth;
      if(t<4&&dz<-6&&!(crop&&(t<2?x+dx*near<crop[0]||x+dx*near>=crop[2]:y+dy*near<crop[1]||y+dy*near>=crop[3])))edge++;
      if(dz>0)occlusion+=max(0,min(1,(dx*nx0+dy*ny0+dz*nz0*.65)/sqrt(1+dz*dz*.4)));
      const h=z[p+wide[t]]-depth;
      if(h>0)occlusion+=.7*max(0,min(1,(dx*nx0+dy*ny0+h*nz0*.3)/sqrt(1+h*h*.09)));
    }
    // Contact shading and visibility along the light direction, using the
    // raymarched depth field. Fine dark seams pick out overlapping feathers.
    let cast=0;
    if(key>-.3){
      for(let k=0;k<6;k++)if(z[p-path[k]]>depth+.43*(2+3*k)+1.05){cast=1;break}
    }
    const sheen=max(0,-nx0*.30-ny0*.45+nz0*.84);
    const rim=max(0,nx0*.79-ny0*.46-nz0*.36);
    const s2=sheen*sheen,s8=s2*s2*s2*s2,sparkle=o.shine*s8*s8*s2;
    let value=3.95+key*2.9-ny0*.52+rim*2.2+sparkle+tone[p]-occlusion*.43-cast*1.28;
    if(nz0<.42&&ny0>.24)value+=.8;
    if(edge)value-=edge*1.3;
    if(opts.fluff&&o.radii[0]>7)value+=plume((x-width)/scale,(y-pivot)/scale)*opts.fluff;
    if(opts.dither)value+=bayer[(y&3)*4+(x&3)]*opts.dither;
    const level=max(0,min(8,Math.floor(value)));
    const color=o.color[level];
    // A coloured light behind a subject catches the grazing surfaces.
    // Quantize the reflection to match the bands on the sculpt.
    if(opts.backlight&&nz0<.64&&occlusion<1.75){
      const k=opts.backlight;
      const light=min(.8,max(0,floor((.64-nz0)*7)*.18*k.power));
      const channel=shift=>{
        const base=(color>>>shift)&255,lit=(k.color>>>shift)&255;
        return base+Math.round((255-base)*light*lit/255);
      };
      raw[p]=0xff000000|channel(0)|(channel(8)<<8)|(channel(16)<<16);
    }else raw[p]=color;
  }
}
// Single continuous outside keyline, with a narrower colored seam inside.
function outline(n,z,raw,color){
  for(let p=n;p<n*n-n;p++){
    if(z[p]!==EMPTY)continue;
    if(z[p-1]!==EMPTY||z[p+1]!==EMPTY||z[p-n]!==EMPTY||z[p+n]!==EMPTY)raw[p]=color;
  }
}
// A picture that will be turned into an image address stays in ordinary
// memory. Asking the graphics card for it back would stop the whole page.
const canvasFor=readable=>readable?{willReadFrequently:true}:undefined;
function render(objects,opts={}){
  const n=max(1,Math.round(opts.resolution||192)),scale=n/(opts.span||117),pivot=n*(opts.pivot||.765);
  const cam=camera(opts.yaw??0,opts.elevation??Math.atan(Math.SQRT1_2));
  const dst=buffers(n);
  // A close-up can skip whatever falls outside its frame, given as fractions.
  dst.window=opts.window&&opts.window.map(v=>max(0,min(n,Math.round(v*n))));
  for(let i=0;i<objects.length;i++)trace(objects[i],i,cam,n,scale,pivot,dst);
  const cv=document.createElement('canvas');cv.width=cv.height=n;
  const ctx=cv.getContext('2d',canvasFor(opts.readable));
  if(!ctx)return cv;
  const img=ctx.createImageData(n,n);
  const raw=new Uint32Array(img.data.buffer);
  finish(objects,opts,n,scale,pivot,dst,raw);
  outline(n,dst.z,raw,opts.keyline||0xff301b28);
  ctx.putImageData(img,0,0);return cv;
}
// Local distance fields for architectural solids. Box uses a filleted SDF,
// drum uses a capped radial field with a linear taper (roofs and vessels).
// Axes are in model space. All solids share the flock's nearest-hit buffer.
function solid(o,id,cam,W,H,scale,px,py,dst){
  const [x,y,z]=cam(o.center),cx=px+scale*x,cy=py+scale*y;
  const [a,b,c]=cam(o.axes[0]),[d,e,f]=cam(o.axes[1]),[g,h,i]=cam(o.axes[2]);
  const [rx,ry,rz]=o.radii,r=o.round;
  const sx=(abs(a)*rx+abs(d)*ry+abs(g)*rz)*scale;
  const sy=(abs(b)*rx+abs(e)*ry+abs(h)*rz)*scale;
  const sz=abs(c)*rx+abs(f)*ry+abs(i)*rz+.1;
  const x0=max(0,floor(cx-sx)),x1=min(W,ceil(cx+sx));
  const y0=max(0,floor(cy-sy)),y1=min(H,ceil(cy+sy));
  const cyl=o.kind===2,k=o.slope,R=o.radius;
  const safe=cyl?1/sqrt(1+k*k):1,eps=.075/scale;
  const {z:depth,part,nx,ny,nz,tone}=dst;
  for(let Y=y0;Y<y1;Y++){
    const v=(Y+.5-cy)/scale;
    for(let X=x0,p=Y*W+X;X<x1;X++,p++){
      const minT=max(-sz,depth[p]-z);
      if(minT>=sz)continue;
      const u=(X+.5-cx)/scale,U=a*u+b*v,V=d*u+e*v,Q=g*u+h*v;
      let t=sz;
      for(let step=0;step<48&&t>minT;step++){
        const l=U+t*c,m=V+t*f,n=Q+t*i;
        const radial=cyl?sqrt(l*l+n*n):0;
        const A=(cyl?radial-R+k*m:abs(l)-rx)+r,B=abs(m)-ry+r,D=cyl?-1:abs(n)-rz+r;
        let L=max(A,0),M=max(B,0),N=max(D,0);
        const dist=sqrt(L*L+M*M+N*N)+min(0,max(A,B,D))-r;
        if(dist>eps){t-=dist*safe;continue}
        if(L+M+N<1e-6){
          if(A>=B&&A>=D)L=1;else if(B>=D)M=1;else N=1;
        }
        M*=m<0?-1:1;
        if(cyl){
          M+=L*k;
          N=L*n/(radial||1);L*=l/(radial||1);
        }else{L*=l<0?-1:1;N*=n<0?-1:1}
        const inv=1/sqrt(L*L+M*M+N*N+1e-12);
        nx[p]=(L*a+M*d+N*g)*inv;ny[p]=(L*b+M*e+N*h)*inv;nz[p]=(L*c+M*f+N*i)*inv;
        part[p]=id;depth[p]=z+t;
        tone[p]=o.value;
        break;
      }
    }
  }
}
// Rectangular orthographic pass. The same ray/depth convention is used for
// the terrain, individual sculptures and moving parts in cropped viewports.
// The same picture in short steps, for a scene that prepares while it plays.
// Hands back the pixels and their depth. Both are reused by the next bake.
const spare=[];
function* bake(objects,opts){
  const n=opts.resolution,scale=n/(opts.span||117),pivot=n*(opts.pivot||.765);
  const level=camera(opts.yaw??0,opts.elevation??0),tc=cos(opts.roll||0),ts=sin(opts.roll||0);
  // A banked camera tips the whole bird, about its feet or a hub above them.
  const cam=opts.roll?v=>{const [x,y,z]=level(v);return [x*tc-y*ts,x*ts+y*tc,z]}:level;
  const hub=(opts.hub||0)*scale,left=n*.5-hub*ts,foot=pivot-hub*(1-tc);
  const at=spare.findIndex(b=>b.n===n);
  const dst=at<0?{n,z:new Float32Array(n*n),nx:new Float32Array(n*n),ny:new Float32Array(n*n),
    nz:new Float32Array(n*n),tone:new Float32Array(n*n),part:new Uint16Array(n*n),raw:new Uint32Array(n*n)}:spare.splice(at,1)[0];
  dst.z.fill(EMPTY);dst.raw.fill(0);
  const [u0,v0,u1,v1]=(opts.window||[0,0,1,1]).map(v=>max(0,min(n,Math.round(v*n))));
  // Work from the nearest part back, so most hidden surfaces cost nothing.
  const order=objects.map((o,i)=>[cam(o.center)[2]+max(...o.radii)*.5,i]).sort((a,b)=>b[0]-a[0]);
  const band=max(8,ceil(9000/n));
  for(let y=v0;y<v1;y+=band){
    dst.window=[u0,y,u1,min(v1,y+band)];
    for(let k=0;k<order.length;k++){
      const i=order[k][1];
      trace(objects[i],i,cam,n,scale,foot,dst,n,left);
      if(k%12===11)yield;
    }
    yield;
  }
  dst.window=[u0,v0,u1,v1];
  for(let y=v0;y<v1;y+=band){finish(objects,opts,n,scale,pivot,dst,dst.raw,y,min(v1,y+band));yield}
  if(opts.keyline!==0)outline(n,dst.z,dst.raw,opts.keyline||0xff301b28);
  if(spare.length<4)spare.push(dst);
  return dst;
}
function scene(objects,{width,height,scale=1,elevation,yaw=0,origin=[0,0,0],base,shade,readable}){
  const W=max(1,Math.round(width*scale)),H=max(1,Math.round(height*scale)),cam=camera(yaw,elevation);
  const [x,y]=cam(origin),px=(width*.5-x)*scale,py=(height*.5-y)*scale;
  const f=()=>new Float32Array(W*H);
  const dst={W,H,scale,px,py,cam,z:f(),nx:f(),ny:f(),nz:f(),part:new (objects.length>=65535?Uint32Array:Uint16Array)(W*H),tone:f()};
  dst.z.fill(EMPTY);
  if(base)base(dst);
  for(let j=0;j<objects.length;j++){
    const o=objects[j];
    if(o.kind)solid(o,j+1,cam,W,H,scale,px,py,dst);
    else trace(o,j+1,cam,W,scale,py,dst,H,px);
  }
  const cv=typeof document==='undefined'?new OffscreenCanvas(W,H):document.createElement('canvas');
  cv.width=W;cv.height=H;
  const ctx=cv.getContext('2d',canvasFor(readable));
  if(!ctx)return cv;
  const img=ctx.createImageData(W,H);
  shade(dst,objects,new Uint32Array(img.data.buffer));
  ctx.putImageData(img,0,0);
  return cv;
}
C.sdf={render,bake,scene,axes,unit,camera};
})();
