// The season ends in the barn at night, by the light of an egg held to a lamp.
// Everything slow to draw is made here, once, by the art workers: the boards,
// the egg with a chick in it, the flock up close, and the straw at their feet.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{hash,noise,P,makeRng}=A,{blank,grain,clamp,mix}=C.barnArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp}=Math;
const hex=s=>s.split(' ').map(v=>parseInt(v,16));
const rgb=h=>[h>>16&255,h>>8&255,h&255];
const wood=hex('07040c 0e0712 190c18 28121c 3d1c1f 582a21 7a3f25 9f5a2a c37c36 e2a24c f7c76c');
const yolk=hex('24080c 43100f 6b1c11 952f13 bd4b17 df701f f5982f ffbd49 ffdc72 fff0a6 fffbdc');
const tin=hex('0c0710 1a0d17 2c161f 452525 65392a 8c5530 b87c3c e3ae57 fff0b0');
const stalks=['#2a1014','#4a1f18','#74371c','#a15a22','#cb842d','#eab043','#ffd66b','#fff0ac'];
// Paint pixel by pixel. color(x,y) gives 0xrrggbb, or -1 for nothing.
function etch(w,h,color){
  const c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer);
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){const v=color(x,y);if(v>=0)px[p]=(0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0}
  g.putImageData(img,0,0);
  return c;
}
const ink=(list,v,x,y,d=.9)=>list[clamp(floor(v*list.length+(grain(x,y)-.5)*d),0,list.length-1)];
function line(g,c,x0,y0,x1,y1,r=1){
  const n=max(1,ceil(max(abs(x1-x0),abs(y1-y0))));
  g.fillStyle=c;
  for(let i=0;i<=n;i++)g.fillRect(round(mix(x0,x1,i/n)-r/2),round(mix(y0,y1,i/n)-r/2),r,r);
}
// How solid a picture is at each point, softened, from 0 to 1.
function soft(c,blur){
  const {width:w,height:h}=c,px=c.getContext('2d').getImageData(0,0,w,h).data;
  let a=new Float32Array(w*h);
  for(let i=0;i<a.length;i++)a[i]=px[i*4+3]>110?1:0;
  const n=2*blur+1;
  for(let pass=0;pass<(blur?2:0);pass++){
    const o=new Float32Array(w*h),z=new Float32Array(w*h);
    for(let y=0;y<h;y++){let v=0;for(let x=-blur;x<w;x++){v+=(x+blur<w?a[y*w+x+blur]:0)-(x-blur>0?a[y*w+x-blur-1]:0);if(x>=0)o[y*w+x]=v/n}}
    for(let x=0;x<w;x++){let v=0;for(let y=-blur;y<h;y++){v+=(y+blur<h?o[(y+blur)*w+x]:0)-(y-blur>0?o[(y-blur-1)*w+x]:0);if(y>=0)z[y*w+x]=v/n}}
    a=z;
  }
  return (x,y)=>x<0||y<0||x>=w||y>=h?0:a[floor(y)*w+floor(x)];
}

// ---- Boards, lit from one place, and the floor in front of them.
function wall(w,h,u,cx,cy,reach,power,floorY){
  const long=max(1,h/w);
  return etch(w,h,(x,y)=>{
    const X=x/u,Y=(y-floorY)/u+372,n=floor(X/27),q=X-n*27,d=hypot((x-cx)/1.18,(y-cy)/long)/reach;
    let v=power*exp(-d*d*1.15)+.02;
    if(y<floorY){
      const t=(noise(X*2.2+n*50,Y/13,2,4)-.5)*.3+(noise(X*1.1+n*31,Y/40,3,9)-.5)*.26+(hash(n,3,5)-.5)*.2;
      v*=1+t;
      if(q<1.2)v*=.35;else if(q<2.4)v*=1.18;
      // Cross rails, one every so often up the wall.
      const r=((Y-118)%182+182)%182,e=min(r,182-r);
      if(e<7)v*=e>=5.6?.5:1.16;
    }else v*=(.72+.5*(y-floorY)/(h-floorY))*(1+(noise(X/7,Y*1.6,2,5)-.5)*.6);
    return ink(wood,clamp(v),x,y,.95);
  });
}
// ---- The flock, lit by the egg. `look` tints the shade and the light apart,
// catches the edges that face a lamp, and lets the far side fall into the dark.
function bird(src,pose,n,{shade=[1,1,1],light=[1,1,1],rim=[],fall}={}){
  const opt={span:140,pivot:.84,elevation:.03,shadow:false,dither:.6,fluff:n>330?.55:0,...pose,resolution:n};
  const it=C.sdf.bake(src.items||C.sculpt(src,opt),opt);
  let step;while(!(step=it.next()).done);
  const {raw,z}=step.value,c=blank(n,n),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(n,n),out=new Uint32Array(img.data.buffer);
  const lamps=rim.map(({from:[dx,dy],color,width,power=1,inner=.55})=>({color:rgb(color),power,inner,width,
    hops:Array.from({length:width},(_,i)=>[round(dx*(i+1)),round(dy*(i+1))])}));
  for(let y=0,p=0;y<n;y++)for(let x=0;x<n;x++,p++){
    const v=raw[p];if(!v)continue;
    let r=v&255,q=v>>>8&255,b=v>>>16&255;
    const l=clamp((r*.32+q*.56+b*.12)/255*1.12-.04),k=l*l*(3-2*l);
    r*=mix(shade[0],light[0],k);q*=mix(shade[1],light[1],k);b*=mix(shade[2],light[2],k);
    for(const {hops,color,power,inner,width} of lamps){
      let hit=0;
      for(let i=0;i<width;i++){
        const X=x+hops[i][0],Y=y+hops[i][1],e=Y*n+X;
        if(X<0||X>=n||Y<0||Y>=n||!raw[e]){hit=1-i/width;break}
        if(z[p]>-900&&z[e]>-900&&z[p]-z[e]>13){hit=(1-i/width)*inner;break}
      }
      if(!hit)continue;
      const a=power*(hit>.62?1:hit>.3?.72:.34+.2*(grain(x,y)>.5));
      r=mix(r,color[0],a);q=mix(q,color[1],a);b=mix(b,color[2],a);
    }
    if(fall){
      const [side,deep]=fall,a=clamp((side>0?x-n*.23:n*.77-x)/(n*.5)),s=mix(deep,1.08,a*a*(3-2*a))*(.94+grain(x,y)*.12);
      r*=s;q*=s*.98;b*=s*(.9+.1*a);
    }
    out[p]=0xff000000|min(255,b)<<16|min(255,q)<<8|min(255,r);
  }
  g.putImageData(img,0,0);
  return c;
}
// ---- A shadow on the boards, `k` times the size of whoever throws it. A crown
// can sit on its head: 'on' draws both, 'only' leaves the bird out.
const pad=n=>round(n*.16);
function shade(src,pose,n,k,blur,crown){
  const opt={span:140,pivot:.84,elevation:.03,shadow:false,...pose,resolution:n,anchors:{}};
  const it=C.sdf.bake(src.items||C.sculpt(src,opt),opt),p=pad(n),c=blank(n+2*p,n+2*p),g=c.getContext('2d');
  let step;while(!(step=it.next()).done);
  const {raw}=step.value,img=g.createImageData(n,n),px=new Uint32Array(img.data.buffer);
  if(crown!=='only')for(let i=0;i<px.length;i++)if(raw[i])px[i]=0xff000000;
  g.putImageData(img,p,p);
  const {eyes,beak}=opt.anchors;
  if(crown&&eyes){
    // The top of the head lies straight back and up from the eyes.
    const e=eyes[0].map((v,i)=>(v+eyes[1][i])/2),s=n/opt.span,cam=C.sdf.camera(opt.yaw??0,opt.elevation,opt.roll);
    const [x,y]=cam(e.map((v,i)=>v+1.35*(v-beak[i]))),X=p+n/2+x*s,size=s*1.1;
    let top=p+n*opt.pivot+y*s;
    // Rest on the comb if there is one, without floating above it.
    let sum=0,seen=0;
    for(let i=-6;i<=6;i++){const col=round(n/2+x*s+i*size);if(col<0||col>=n)continue;for(let j=0;j<n;j++)if(raw[j*n+col]){sum+=j;seen++;break}}
    if(seen)top=min(top,p+sum/seen+3*size);
    g.fillStyle='#000';g.beginPath();
    for(const [u,v] of [[-9,0],[-11,-12],[-5.4,-6],[0,-15],[5.4,-6],[11,-12],[9,0]])g.lineTo(X+u*size,top+v*size);
    g.fill();
    for(const [u,v] of [[-11,-13],[0,-16],[11,-13]]){g.beginPath();g.arc(X+u*size,top+v*size,2*size,0,2*PI);g.fill()}
  }
  const W=round(c.width*k),big=blank(W,W),b=big.getContext('2d');
  b.drawImage(c,0,0,W,W);
  const at=soft(big,max(1,round(blur*k))),out=b.createImageData(W,W),q=new Uint32Array(out.data.buffer);
  for(let y=0,i=0;y<W;y++)for(let x=0;x<W;x++,i++){
    const a=floor(at(x,y)*8+grain(x,y)*.98)/8;
    if(a>0)q[i]=(round(a*243)<<24|0x0e050a)>>>0;
  }
  b.clearRect(0,0,W,W);b.putImageData(out,0,0);
  return big;
}
// ---- An egg with a lamp behind it. Under 1 is inside; the narrow end is up.
const ovum=(u,v)=>hypot(u/(1+.17*v),v);
let web;
function veins(){
  if(web)return web;
  const c=blank(240,320),g=c.getContext('2d'),r=makeRng(41);
  function grow(x,y,a,l,k,deep){
    for(let i=0;i<l;i++){
      const X=x+cos(a)*3,Y=y+sin(a)*3;
      line(g,'#fff',x,y,X,Y,max(1,round(k)));x=X;y=Y;a+=(r()-.5)*.52;k*=.975;
      if(deep<4&&r()<.105)grow(x,y,a+(r()<.5?-1:1)*(.5+r()*.6),l*.62-i*.3,k*.72,deep+1);
    }
  }
  for(let i=0;i<9;i++)grow(120,176,i/9*2*PI+r()*.4,34,2.9,0);
  return web=soft(c,1);
}
// `see` is how plainly whoever is inside shows through the shell.
function egg(rx,ry,ramp,warm,see,who){
  const vein=veins(),s=rx/92,n=who&&who.n,body=see&&who&&soft(bird(who.src,who.pose,n),max(1,round(3*s)));
  return etch(round(rx*2.4),round(ry*2.4),(i,j)=>{
    const x=i-rx*1.2,y=j-ry*1.2,u=x/rx,v=y/ry,d=ovum(u,v);
    if(d>1)return -1;
    // Brightest low down, where the lamp is, and dimmer where the shell turns away.
    let t=(.34+.66*exp(-(u*u*1.1+(v-.5)**2*.95)))*warm;
    t*=1-.62*d**7;
    t+=(noise(x/s+300,y/s+300,3,6)-.5)*.075+(hash(round(x),round(y),8)>.986?.12:0);
    const cell=-.6+.1*cos(u*3.2)+.02*sin(u*9);
    if(v<cell)t+=.13*warm;else if(v<cell+.022)t-=.12;
    else t-=vein(x/s*1.12+120,y/s*1.1+160)*(see?.2:.085)*clamp((v-cell)*4);
    if(body){
      const q=body(x+n/2-2*s,y+n*who.pose.pivot-ry*.63)*see;
      t*=1-.8*q;if(q>.04&&q<.5)t+=.05*see;
    }
    return ink(ramp,clamp(t*1.02),i,j,.9);
  });
}
// Half a shell, with the light still in it. The far half shows its inside.
function shell(rx,ry,ramp,back){
  const r=makeRng(12),edge=Array.from({length:40},(_,i)=>(i%2?1:-1)*(3+r()*7)),s=rx/78;
  return etch(round(rx*2.3),round(ry*2.3),(i,j)=>{
    const x=i-rx*1.15,y=j-ry*1.15,u=x/rx,v=y/ry;
    if(ovum(u,v)>1)return -1;
    const k=clamp((u+1)*13,0,38),n=floor(k),e=mix(edge[n],edge[n+1],k-n),bow=sqrt(max(0,1-u*u));
    const lip=((back?-6-bow*13:4+bow*9)+e*(back?.7:1))*s;
    if(y<lip)return -1;
    if(back)return ink(ramp,.72+.25*(1-abs(u))+(noise(x/s+50,y/s+50,3,3)-.5)*.1,i,j);
    if(y<lip+2)return ramp[ramp.length-1];
    return ink(ramp,clamp(.44+.42*exp(-(u*u*1.4+(v-.2)**2*2))-.3*ovum(u,v)**6+(noise(x/s+90,y/s+9,3,6)-.5)*.07),i,j,.9);
  });
}
// ---- A punched tin lamp. The egg sits in its collar.
function lamp(w,h,power){
  const holes=[];
  for(let r=0;r<3;r++)for(let i=-4;i<=4;i++)holes.push([(i+(r%2)*.5)/4.6,(r+1)/4.2]);
  const s=w/128;
  return etch(w,h,(i,j)=>{
    const u=(i+.5)/w*2-1,v=j/h,lip=v<.13,k=lip?1:.93;
    if(abs(u)>k)return -1;
    let t=.2+.3*sqrt(1-(u/k)**2)*(1-v*.55)+(noise(i*2,j,3,7)-.5)*.1;
    if(lip)t+=.36*(1-v/.13)+.1;
    for(const [a,b] of holes){
      const X=sin(clamp(a,-1.05,1.05)*1.35)*.93,q=hypot((u-X)*w/2/max(.3,cos(a*1.35)),(v-b-.06)*h);
      if(q<3.4*s)return 0xffe9a0;
      if(q<5*s)t+=.16;
    }
    return ink(tin,clamp(t*power),i,j,.9);
  });
}
// Loose straw in a heap, brightest near `heat`.
function straw(w,h,cx,cy,wide,tall,n,long,[hx,hy,hr]){
  const c=blank(w,h),g=c.getContext('2d'),r=makeRng(7);
  if(!g)return c;
  for(let i=0;i<n;i++){
    const u=r()*2-1,x=cx+u*wide,y=cy+(r()-.5)*tall*(1-abs(u)*.45)+abs(u)**2.2*tall*.42,a=(r()-.5)*1.5+(r()<.5?PI:0),l=long*(.4+r()*.8);
    const k=clamp(clamp(1.12-hypot((x-hx)/1.5,y-hy)/hr)+(r()-.5)*.34),X=x+cos(a)*l,Y=y+sin(a)*l*.42-r()*3;
    if(k>.3)line(g,stalks[0],x,y+1,X,Y+1);
    line(g,stalks[clamp(floor(k*8),0,7)],x,y,X,Y);
  }
  return c;
}
// ---- What the last light stands on, and the prize for winning everything.
function bale(n){
  const g=A.world(n,round(n*.8),{elevation:.2}),s=g.at(n/2,n*.613,.12,n/28.8);
  s.box(P.hay,0,5.4,0,17.5,10.8,12,1.9);
  for(const x of [-5.3,5.3])s.box(P.oak,x,5.4,0,1.1,11.3,12.4,.45);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++)s.box(P.wheat,(i-1)*5+1-j%3,2+j*1.73,6.04,3.4,.5,.4,.18,0,0,0,(i+j)%3-1);
  return warm(g.draw(),y=>clamp(1.15-y/n*.72));
}
function prize(n){
  const g=A.world(n,round(n*1.1),{elevation:.12});
  C.trackArt.eggCup(g.at(n/2,n,-.12,n/47),P.wine);
  return warm(g.draw(),()=>1.04);
}
function warm(c,at){
  const w=c.width,h=c.height,o=blank(w,h),g=o.getContext('2d');
  if(!g)return c;
  g.drawImage(c,0,0);
  const img=g.getImageData(0,0,w,h),px=img.data;
  for(let y=0,p=0;y<h;y++){const v=at(y);for(let x=0;x<w;x++,p+=4)if(px[p+3]){const d=v*(.94+grain(x,y)*.12);px[p]*=d;px[p+1]*=d*.8;px[p+2]*=d*.62}}
  g.putImageData(img,0,0);
  return o;
}
// The auction tent adds its own pictures to these.
const kinds={wall,bird,shade,egg,shell,lamp,straw,bale,prize};
C.finaleArt={yolk,pad,etch,ink,hex,warm,kinds,draw:([kind,...args])=>kinds[kind](...args)};
})();
