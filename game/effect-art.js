// Shared native-pixel shapes and color ramps for track and pasture.
// Separate reusable buffers let a single footstep use a small local tile.
(()=>{
'use strict';
const C=CTL,{PI,sin,cos,min,max,round,abs,floor,ceil,sqrt}=Math;
const D=C.farmArt.density,tau=2*PI;
const rgb=s=>parseInt('ff'+s.slice(5,7)+s.slice(3,5)+s.slice(1,3),16);
const ramps=new Map();
function palette(b){
  const source=C.raceInk(b)||C.raceInk({breed:1,plume:0});
  if(!ramps.has(source))ramps.set(source,source.map(rgb));
  return ramps.get(source);
}
const cream=rgb('#fff9c8'),white=rgb('#fffffe'),shade=0x55281428;
const greens=['#14433c','#207342','#50af37','#96df4b','#e0ff9a'].map(rgb);
const pollen=['#943820','#ed8520','#ffcf37','#fff099'].map(rgb);
const flames=[
  ['#9b1d30','#e42b13','#ff5120','#ff8414','#ffb616','#ffe44a','#fffda0','#ffffed'],
  ['#59148c','#9321ef','#c543ff','#f56dff','#ff97fb','#ffd5fa','#fff5ff','#ffffff'],
  ['#152891','#1b58ed','#008dff','#00caff','#20f5fd','#92fff6','#d7ffff','#ffffff'],
  ['#861046','#cb0e43','#ff2552','#ff4978','#ff7f99','#ffb7ad','#fff19c','#fffde3']
].map(a=>a.map(rgb));
const electric=[
  ['#481a72','#d76b20','#ffc405','#fffa80'],
  ['#251a85','#2776ef','#22ebee','#a9ffff'],
  ['#711855','#ef1a65','#ff8528','#ffed6a'],
  ['#162865','#128b76','#98ec00','#edff79']
].map(a=>a.map(rgb));
const wings=[
  ['#88173d','#dc2620','#ff7010','#ffb714','#ffec52','#ffffd0'],
  ['#ba4231','#f27313','#ffac0a','#ffe24b','#ffffba','#ffffff'],
  ['#281278','#3020cd','#0078ff','#01d8ff','#8ffff5','#ffffff'],
  ['#521460','#9120ac','#ec38ac','#ff79b9','#ffccb4','#fffde3']
].map(a=>a.map(rgb));

function raster(W,H,X=W/2,Y=H/2){
  const tile=document.createElement('canvas');
  tile.width=W;tile.height=H;
  const brush=tile.getContext('2d'),image=brush.createImageData(W,H);
  const pixels=new Uint32Array(image.data.buffer);
  function blit(ctx,x,y,alpha=1){
    brush.putImageData(image,0,0);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha*=alpha;
    ctx.drawImage(tile,x-X/D,y-Y/D,W/D,H/D);
    ctx.restore();
  }
  function span(y,x,x1,c){
    if(y>=0&&y<H)pixels.fill(c,y*W+max(0,min(x,W)),y*W+max(0,min(x1+1,W)));
  }
  function dot(x,y,r,c,ry=r){
    if(r<=0||ry<=0)return;
    const u=round(x*D)+X,v=round(y*D)+Y;
    const a=max(.5,r*D),b=max(.5,ry*D);
    for(let j=1-ceil(b);j<ceil(b);j++){
      const n=floor(a*sqrt(1-j*j/(b*b)));
      span(v+j,u-n,u+n,c);
    }
  }
  function line(a,b,c,width=.5){
    const x=round(a[0]*D)+X,y=round(a[1]*D)+Y;
    const u=round(b[0]*D)+X-x,v=round(b[1]*D)+Y-y;
    const steps=max(1,abs(u),abs(v)),w=max(1,round(width*D)),off=w>>1;
    for(let i=0;i<=steps;i++){
      const xx=x+round(i*u/steps)-off,yy=y+round(i*v/steps)-off;
      for(let j=0;j<w;j++)span(yy+j,xx,xx+w-1,c);
    }
  }
  // Convex facets, rasterized with shared integer scanlines.
  function face(c,...points){
    let lo=H,hi=0;
    for(const a of points){lo=min(lo,a[1]);hi=max(hi,a[1])}
    for(let y=ceil(D*lo);y<D*hi;y++){
      let left=W,right=-W;
      for(let j=0;j<points.length;j++){
        const a=points[j],b=points[(j+1)%points.length];
        if((D*a[1]>y)===(D*b[1]>y))continue;
        const x=D*a[0]+(y-D*a[1])*(b[0]-a[0])/(b[1]-a[1]);
        left=min(left,x);right=max(right,x);
      }
      if(left<=right)span(y+Y,X+round(left),X+round(right),c);
    }
  }
  function star([x,y],r,color,light=white){
    if(r<.55)return;
    const e=r*.74;
    dot(x,y,r*.55,color);
    line([x-e,y],[x+e,y],color,1);line([x,y-r],[x,y+r],color,1);
    line([x-e,y],[x+e,y],light);line([x,y-r],[x,y+r],light);
    dot(x,y,r*.26,light);
  }
  // A two-sided lance, used for sparks, leaves and shards of ice.
  function lance(a,z,w,c,lit){
    if(w<.19)return;
    const u=z[0]-a[0],v=z[1]-a[1],d=w/(Math.hypot(u,v)||1);
    const l=[a[0]+.42*u-v*d,a[1]+.42*v+u*d],r=[l[0]+2*v*d,l[1]-2*u*d];
    face(c,a,l,z,r);face(lit,a,r,z);
  }

  function leaf(base,tip,w){
    lance(base,tip,w+.55,greens[0],greens[0]);
    lance(base,tip,w,greens[1],greens[3]);
    line(base,tip,greens[2]);
  }
  // Cupped flowers in three value bands. The nearest petals overlap the
  // back row, with a warm stamen and a small reflected rim at the top.
  function flower(ink,x,y,r,a){
    if(r<1)return;
    const petals=[];
    for(let j=0;j<6;j++){
      const u=a+j*tau/6;
      petals.push([x+r*.61*cos(u),y+r*.48*sin(u)]);
    }
    petals.sort((a,b)=>a[1]-b[1]);
    for(const [u,v] of petals)dot(u,v+r*.08,r*.49,ink[0],r*.42);
    for(const [u,v] of petals){
      dot(u,v,r*.43,ink[2],r*.37);
      dot(u,v-.1*r,r*.39,ink[4],r*.3);
      dot(u-.04*r,v-.18*r,r*.32,ink[6],r*.21);
      dot(u-.11*r,v-.25*r,r*.17,ink[8],r*.09);
    }
    dot(x,y+.2,r*.4,pollen[0],r*.34);
    dot(x,y-.3,r*.32,pollen[1],r*.29);
    dot(x,y-.15*r,r*.29,pollen[2],r*.2);
    dot(x-.09*r,y-.22*r,r*.13,pollen[3],r*.09);
  }
  function prism(ink,x,y,r,h,lean){
    const base=[x,y],l=[x-r,y-h*.14],m=[x+r*.23,y-h*.55],a=[x-r+lean*.4,y-h*.65];
    const b=[x+r+lean*.4,y-h*.71],right=[x+r,y-h*.16],tip=[x+lean,y-h];
    face(ink[1],base,l,a,m);face(ink[3],base,m,b,right);
    face(ink[4],base,m,[x+r,y-h*.4]);face(ink[6],a,tip,m);
    face(ink[5],m,tip,b);face(ink[7],tip,a,[m[0],m[1]-h*.16]);
    line(base,l,ink[0]);line(l,a,ink[2]);line(right,b,ink[2]);
    line(b,tip,ink[7]);line(a,tip,white);line(a,m,white);
    line(m,[x+.2*r,y-h*.19],ink[6]);
    if(h>12)line([x-r*.71+lean*.32,y-h*.56],[x-r*.47,y-h*.29],ink[5]);
  }
  // Curved feather shafts, stepped barbs and a narrow white-hot leading edge.
  // The roots are attached to the shoulder frame, so the far wing foreshortens
  // and passes behind the neck as the chicken rounds the oval.
  function feather(a,m,b,w,colors){
    if(w<.36)return;
    let left,right,last;
    for(let i=0;i<=14;i++){
      const f=i/14,u=1-f;
      const mid=[0,1].map(k=>a[k]*u*u+2*m[k]*u*f+b[k]*f*f);
      const dx=u*(m[0]-a[0])+f*(b[0]-m[0]),dy=u*(m[1]-a[1])+f*(b[1]-m[1]);
      const r=w*(.33*u+sin(PI*f)**.75*(1-.55*f))/(Math.hypot(dx,dy)||1);
      const l=[mid[0]-dy*r,mid[1]+dx*r],q=i===7||i===11?.58:1;
      const z=[mid[0]+dy*r*q,mid[1]-dx*r*q];
      if(i){
        face(colors[f<.45?2:3],left,l,mid,last);
        face(colors[f<.4?1:2],last,mid,z,right);
        line(left,l,colors[4]);line(right,z,colors[0]);
        line(last,mid,colors[f<.7?5:4],u*1.8+.45);
      }
      last=mid;left=l;right=z;
    }
  }
  // Shared miniature motifs. A yard step leaves one small impression.
  // The course animates them along a separate path for each ability.
  function motif(type,c,[x,y],r,a=0){
    if(r<.85)return;
    const pt=(u,v)=>[x+r*u,y+r*v];
    const spot=(u,v,w,color,h=w)=>dot(...pt(u,v),w*r,color,h*r);
    const radial=(theta,d)=>pt(sin(theta)*d,cos(theta)*d);
    switch(type){
      case 6:{ // A little wisp with a scalloped, wavering hem.
        spot(0,0,.83,c[1]);spot(0,-.1,.74,c[4]);spot(-.1,-.22,.59,c[7]);
        for(let j=-1;j<=1;j++){
          const w=.13*sin(a+j);
          spot(.48*j+w,.55,.31,c[2],.47);
          spot(.48*j+w,.48,.24,c[5],.39);
          if(j)spot(.29*j,-.13,.11,c[0],.21);
        }
        break;
      }
      case 7:{
        for(let i=0;i<8;i++){
          const v=a+i*PI/4;
          line(radial(v,.55),radial(v,.91),c[0],.37*r);
          line(radial(v,.56),radial(v,.85),c[5],.22*r);
        }
        for(const [w,k] of [[.83,0],[.73,4],[.6,7],[.49,2],[.31,0],[.19,6]])spot(0,0,w,c[k]);
        break;
      }
      case 8:{
        spot(0,.03,1,c[1]);spot(0,0,.92,c[6]);spot(0,0,.79,c[3]);
        spot(.12,.12,.61,c[4]);spot(-.34,-.41,.26,white,.18);
        spot(.38,.38,.15,c[8]);
        break;
      }
      case 9:{
        const top=pt(0,-1.2),bottom=pt(0,1.2),mid=pt(.1,.2),w=.56+.26*cos(a);
        const l=pt(-w,-.08),z=pt(w,-.08);
        face(c[1],top,l,bottom,z);face(c[4],top,l,mid);face(c[6],mid,z,top);
        face(c[3],mid,z,bottom);line(l,top,c[8]);line(top,z,white);line(l,mid,c[7]);line(bottom,z,c[5]);
        break;
      }
      case 10:{ // Bat wings fold up independently of forward speed.
        for(const j of [-1,1]){
          const v=-.52+.46*cos(a),tip=pt(j,v),root=pt(0,-.12);
          face(c[0],root,pt(.44*j,v-.17),tip,pt(.61*j,v+.47),pt(0,.4));
          face(c[3],root,pt(.47*j,v),tip,pt(.45*j,.17));
          line(root,pt(.46*j,v-.19),c[6]);line(pt(.46*j,v-.19),tip,c[5]);
          face(c[0],pt(0,.08),pt(j*.21,-.45),pt(j*.19,.18));
        }
        spot(0,.17,.21,c[0],.4);spot(0,.04,.09,c[7]);
        break;
      }
      case 11:{
        spot(0,.78,.65,shade,.21);spot(0,.37,.39,c[0],.52);spot(0,.37,.29,cream,.44);
        spot(0,0,.87,c[1],.41);spot(0,-.28,.83,c[3],.64);
        spot(-.12,-.47,.63,c[4],.42);
        spot(-.29,-.55,.22,white,.15);spot(.35,-.28,.16,cream);spot(-.55,-.14,.12,cream);
        break;
      }
      case 12:{
        for(let i=0;i<5;i++){
          const v=PI+i*tau/5+a;
          face(c[i%2?4:5],pt(0,.1),radial(v-.67,.45),radial(v,1.05),radial(v+.67,.45));
          line(radial(v-.67,.45),radial(v,1.05),c[7]);
        }
        star([x,y],r*.51,c[6]);
        break;
      }
      case 13:{
        // Two-tone theatre mask with swept outer corners and eye slits.
        for(const j of [-1,1]){
          const p=pt(j,-.6+.12*sin(a));
          face(c[0],pt(0,.68),pt(0,-.24),p,pt(.8*j,.37));
          face(j<0?c[4]:cream,pt(0,.5),pt(0,-.21),p,pt(.65*j,.28));
          line(pt(j*.22,.1),pt(.59*j,-.13),c[0],.19*r);
        }
        break;
      }
      case 14:{
        for(let j=0;j<4;j++){
          const v=a+PI/2*j;
          lance(radial(v,-.14),radial(v,1.32),r*.3,c[3],c[7]);
        }
        spot(0,0,.56,c[1]);spot(0,0,.46,c[5]);spot(-.06,-.06,.3,white);
        break;
      }
      case 15:{
        for(let j=0;j<10;j++){
          const v=a+j*tau/10;
          lance(radial(v,.52),radial(v+.18,1.15),.16*r,c[2],c[4]);
        }
        spot(0,0,.85,c[3]);spot(0,0,.71,c[7]);spot(.12,-.11,.61,0xff291330);
        spot(.16,-.18,.48,0xff42233f);spot(-.54,.34,.14,white);
      }
    }
  }
  return {pixels,W,H,X,Y,blit,dot,line,face,star,lance,leaf,flower,prism,feather,motif};
}

// The body and the light follow the same beat. Stride and jump contacts
// still come from the race, so a power never slides a bird along its lane.
//                   pitch  wing  height  roll  beats
const gestures=[null,[ .14,.31,-1.5,.04,3],[-.08,.21,2.0,.12,2.5],
  [ .04,.12,-1.0,.06,2], [.14,.21,-1.7,.09,4],[-.14,.48,2.6,.09,2],
  [-.06,.23,2.4,.13,1.5],[.12,.18,-1.4,.04,4],[.02,.25,.7,.15,2.5],
  [-.05,.23,1.4,.07,2], [.11,.38,-.8,.12,3],[-.02,.20,1.9,.14,3],
  [-.13,.29,2.1,.08,1.5],[.01,.27,1.1,.18,2],[.09,.41,1.2,.12,2],
  [-.10,.45,2.3,.09,1.5]];
const clamp=v=>max(0,min(1,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v));
function accent(b,t,walk=false){
  if(!b?.breed||!gestures[b.breed])return;
  const [lean,open,lift,roll,hz]=gestures[b.breed];
  const wind=walk?0:smooth(1-abs(t-.064)/.066);
  const hit=walk?0:smooth(1-abs(t-.21)/.13);
  const k=walk?.33:smooth((t-.038)/.15)*smooth((1-t)/.21);
  const a=walk?tau*t:tau*hz*(t-.12);
  const tilt=cos(a),power=k*(.8+.22*sin(a))+.36*hit;
  return {pitch:lean*power+.065*wind,spread:open*(power+.52*k*sin(a))-.15*wind,
    rise:lift*power-3.8*wind+1.2*k*sin(a),tilt:roll*k*tilt,
    nod:.11*wind-.14*hit-.56*lean*power,call:hit*4.2,
    light:palette(b)[5],intensity:walk?.18+.12*tilt:.6*power+.19*hit};
}

// Small, hard-edged forms shared by a full signature and a single step.
// All coordinates are expressed in the original isometric world scale.
function details(fx){
  const {dot,line,face,star,lance,pixels,W,H,X,Y}=fx;
  const tint=(color,k)=>(color&0xffffff)|(round(255*clamp(k))<<24);
  function halo([x,y],r,c,energy=.64,h=r){
    if(r<.5||h<=0)return;
    // Keep the brighter overlapping falloff. A dim halo must never cut
    // a hole through a brighter one or through the facets above it.
    const cx=round(D*x)+X,cy=round(D*y)+Y,w=r*D,v=h*D,inv=1/(w*w);
    for(let j=max(0,ceil(cy-v));j<min(H,cy+v);j++){
      const q=1-((j-cy)/v)**2;
      const half=floor(w*sqrt(max(0,q)));
      for(let i=max(0,cx-half);i<=min(W-1,cx+half);i++){
        const k=q-(i-cx)**2*inv;
        const a=round(255*energy*floor(16*k*k*k)/16);
        if(a>(pixels[j*W+i]>>>24))pixels[j*W+i]=(c&0xffffff)|(a<<24);
      }
    }
  }
  function curve(point,n,c,w=.5){
    let last=point(0);
    for(let i=1;i<=n;i++){
      const p=point(i/n);
      if(last&&p)line(last,p,c,w);
      last=p;
    }
  }
  function arc([x,y],r,h,c,a=0,b=tau,w=.5){
    if(r>.2)curve(u=>[x+r*cos(a+u*(b-a)),y+h*sin(a+u*(b-a))],max(9,ceil(r*abs(b-a)*.6)),c,w);
  }
  // Join both edges of a taper at the local normal. A thin strip of
  // reflected light follows the outside of a turning or rolling surface.
  function silk(point,width,c,n=30){
    const p=[];
    for(let i=0;i<=n;i++)p.push(point(i/n));
    let l,r;
    for(let i=0;i<=n;i++){
      const a=p[max(0,i-1)],z=p[min(n,i+1)],m=p[i],dx=z[0]-a[0],dy=z[1]-a[1];
      const q=width(i/n)/(Math.hypot(dx,dy)||1);
      const L=[m[0]-dy*q,m[1]+dx*q],R=[m[0]+dy*q,m[1]-dx*q];
      if(i){
        face(c[0],l,L,m,p[i-1]);face(c[1],p[i-1],m,R,r);
        line(l,L,c[2]);line(p[i-1],m,c[3],max(.5,.42*width(i/n)));
      }
      l=L;r=R;
    }
  }
  function snow(p,r,a,c){
    if(r<.6)return;
    for(let i=0;i<6;i++){
      const v=a+i*PI/3;
      const at=(d,u=0)=>[p[0]+r*(d*cos(v)-u*sin(v)),p[1]+r*(d*sin(v)+u*cos(v))];
      line(p,at(1),c[6],1);line(p,at(1),white);
      if(r>3)for(const s of [-1,1])line(at(.53),at(.8,.22*s),c[7]);
    }
    dot(...p,r*.24,c[8]);
  }
  function wisp([x,y],r,a,c){
    if(r<.7)return;
    const at=u=>[x+r*sin(u*5.2+a)*.51*u,y+r*u*1.68];
    silk(at,u=>r*(1-u)*.89,[c[2],c[4],c[6],c[5]],10);
    for(let i=0;i<3;i++)dot(x-i*r*.044,y-i*r*.092,r*(.93-.14*i),c[1+i*2]);
    dot(x-r*.24,y-r*.51,r*.35,c[7],r*.22);
    for(const d of [-1,1]){
      dot(x+d*r*.32,y+.05*r,r*.115,c[0],r*.21);
      dot(x+d*r*.48,y+.43*r,r*.28,c[4],r*.38);
    }
  }
  function gear([x,y],r,a,c,teeth=9){
    if(r<.6)return;
    const at=(v,k)=>[x+k*r*cos(v),y+k*r*sin(v)];
    for(let j=0;j<teeth;j++){
      const u=a+j*tau/teeth,w=1.37/teeth;
      face(c[0],at(u-w*1.35,.61),at(u-w,1),at(u+w,1),at(u+w*1.35,.61));
      face(c[4],at(u-w*.94,.66),at(u-w*.68,.93),at(u+w*.68,.93),at(u+w*.94,.66));
      line(at(u-w*.81,.94),at(u+w*.81,.94),c[7]);
    }
    dot(x,y,r*.79,c[1]);dot(x,y,r*.69,c[4]);dot(x,y,r*.58,c[0]);
    arc([x,y],r*.68,r*.68,c[7],PI,5.79);
    for(let j=0;j<5;j++)line([x,y],at(a+j*tau/5,.63),c[5],r*.15);
    dot(x,y,.31*r,c[2]);dot(x,y-.07*r,.21*r,c[6]);dot(x-.05*r,y-.1*r,.1*r,white);
  }
  function bat([x,y],r,a,c){
    if(r<.6)return;
    for(const d of [-1,1]){
      const beat=sin(a),p=(u,v)=>[x+d*r*u,y+r*v];
      const shoulder=p(.37,-.43+.28*beat),tip=p(1-.17*beat**2,-.34+.67*beat);
      const mid=p(.56,.04+.43*beat);
      face(c[0],p(0,0),shoulder,tip,mid);face(c[0],p(0,.3),p(0,-.11),mid,p(.4,.25+.25*beat));
      face(c[3],p(.07,.03),shoulder,tip,mid);
      line(p(.07,0),shoulder,c[5]);line(shoulder,tip,c[7]);
      line(shoulder,p(.42,.19+.25*beat),c[1]);
      face(c[0],p(.02,.04),p(.2,-.32),p(.17,.18));
    }
    dot(x,y+.1*r,.16*r,c[0],.32*r);dot(x,y,.09*r,c[6]);
  }
  function mushroom([x,y],r,h,c,lean=0){
    if(r<.5)return;
    const stem=[x+lean,y-h],p=(i,j)=>[stem[0]+i*r,stem[1]+r*j];
    line([x,y],stem,c[0],r*.65);
    line([x,y-.4],stem,pollen[1],r*.5);
    line([x-r*.08,y-.5],p(-.08,0),cream,r*.29);
    dot(...p(0,.02),r*.99,c[0],.38*r);
    dot(...p(0,.04),r*.83,pollen[1],.26*r);
    for(let j=-3;j<=3;j++)line(p(0,.07),p(j*.21,.27-j*j*.017),cream,.5);
    dot(...p(0,-.24),r,c[1],.54*r);
    dot(...p(-.04,-.34),r*.93,c[3],.49*r);
    dot(...p(-.14,-.49),r*.71,c[4],.37*r);
    for(const [a,b,v] of [[-.35,-.54,.23],[.24,-.34,.19],[.62,-.54,.105],[-.7,-.18,.11]]){
      dot(...p(a,b),r*v,c[7],r*v*.75);dot(...p(a,b-.055),r*v*.79,white,r*v*.52);
    }
  }
  function corona([x,y],r,a,c,phase){
    if(r<.55)return;
    const at=(z,h)=>[x+h*r*cos(z),y+h*r*sin(z)];
    for(let j=0;j<26;j++){
      const z=a+j*tau/26;
      lance(at(z,.76),at(z+.1,1.09+.23*(1+sin(j*8.5+a*5))),.108*r,c[2],c[5]);
    }
    dot(x,y,r,c[3]);dot(x,y,r*.91,c[6]);dot(x,y,.84*r,cream);
    dot(x+phase*r*.36,y-.05*r,.77*r,0xff331427);
    dot(x+phase*r*.29,y-.1*r,.66*r,0xff26102a);
    star(at(a,.89),.39*r,c[5],white);
  }
  return {tint,halo,curve,arc,silk,snow,wisp,gear,bat,mushroom,corona};
}
C.effectArt={details,accent,smooth,clamp,raster,palette,white,cream,shade,greens,pollen,flames,electric,wings};
})();
