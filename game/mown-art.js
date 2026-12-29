// One field of standing wheat in the last hour of the day. Every Olympic event
// is mown into it, and everything that stands in it throws a long shadow away
// from you. Made by the art workers. Positions are field units, 720 across.
(() => {
'use strict';
const C=CTL,F=C.finaleArt,A=C.countyArt,{hash,noise,P}=A,{blank,grain,clamp,mix,smooth}=C.barnArt,{hex,kinds}=F;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot}=Math;
const crop=hex('5b3222 7f4a22 a56a24 c98a2c e0a436 f0ba46 fbcf5c ffe07c fff0a6'),
  stub=hex('8a5c3c b08356 cfa873 e3c48e f0d8a6 f8e7be fdf2d4 fffbe8'),
  mud=hex('3a2018 512e20 6b3f28 855234 a06a45 bd8a5e d8ae80'),
  water=hex('17506b 1f6f8c 2f93a8 52b7bd 8fd8cf d3f3e4');
// The camera looks down this steeply. The sun is behind it and nearly set, so
// a shadow is this many times as long as whoever throws it.
const ABOVE=1.08,LOW=.06,LONG=2.35,CROP=11;
const inks={mine:[.27,.34,.58],theirs:[.5,.2,.36],plain:[.42,.3,.44]};
const abgr=(r,g,b)=>(0xff000000|min(255,b)<<16|min(255,g)<<8|min(255,r))>>>0;
const flip=v=>(0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0;
const css=c=>'rgb('+c.map(v=>round(v*255)).join()+')';
const even=v=>max(2,round(v/2)*2);

// ---- What has been mown. Each shape says how far inside it a point is.
const shapes={
  spot:(cx,cy,r)=>(x,y)=>r-hypot(x-cx,(y-cy)/.9),
  strip(x0,y0,x1,y1,r){
    const dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1;
    return (x,y)=>{const u=clamp(((x-x0)*dx+(y-y0)*dy)/l);return r-hypot(x-x0-u*dx,y-y0-u*dy)};
  },
  // A path that winds along: `amp` up and down, `len` how quickly.
  wave:(x0,x1,y0,amp,len,phase,r)=>(x,y)=>{const c=clamp(x,x0,x1);return r-hypot(x-c,y-y0-amp*sin(c*len+phase))},
  // A strip with square ends, for a stretch that stops at a gap.
  bar(x0,y0,x1,y1,r){
    const dx=x1-x0,dy=y1-y0,l=hypot(dx,dy)||1;
    return (x,y)=>{const t=((x-x0)*dx+(y-y0)*dy)/l;return min(r-abs((x-x0)*dy-(y-y0)*dx)/l,t,l-t)};
  },
  // Letters. The page has the typeface and the workers do not, so it sends how
  // far inside the outline every second unit is, a character for each.
  glyphs(x0,y0,cell,cols,data){
    const at=(i,j)=>i<0||i>=cols?-7:(data.charCodeAt(j*cols+i)||36)/4-16;
    return (x,y)=>{
      const p=(x-x0)/cell,q=(y-y0)/cell,i=floor(p),j=floor(q);
      if(i<-1||j<-1||i>cols||j*cols>data.length)return -7;
      return mix(mix(at(i,j),at(i+1,j),p-i),mix(at(i,j+1),at(i+1,j+1),p-i),q-j);
    };
  },
  // Half a ring, opening to one side. `q` is how much the camera flattens it.
  bend(cx,cy,bend,r,side,q,gap){
    return (x,y)=>min(r-abs(hypot(x-cx,(y-cy)/q)-bend),(x-cx)*side-gap);
  }
};
const cutter=list=>{
  const all=list.map(([kind,...args])=>shapes[kind](...args));
  return (x,y)=>{let d=-1e3;for(const f of all){const v=f(x,y);if(v>d)d=v}return d};
};

// ---- The standing crop and the stubble under it never change, so they are
// kept, and a new shape only has to choose between them.
const grounds=[];
function ground(w,h,u,ox,oy,seed,stripe){
  const key=[w,h,u,ox,oy,seed,stripe].join(),known=grounds.find(g=>g.key===key);
  if(known)return known;
  const n=w*h,tall=new Uint32Array(n),low=new Float32Array(n),wob=new Float32Array(n),ears=crop.map(flip);
  const c=cos(stripe),s=sin(stripe);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){
    const x=(i-ox)/u,y=(j-oy)/u;
    wob[p]=2.2*(noise(x,y,5,seed)-.5)+1.4*(noise(x,y,2,seed+3)-.5);
    const band=((floor((x*c+y*s)/22)%2)+2)%2;
    low[p]=.6+(band?.11:-.07)+(noise(x,y,9,5)-.5)*.2+(hash(floor(i+j*.2),floor(j/2),6)-.5)*.26;
    // Ears lean with the wind, which rolls across the field in long swells.
    const r=x*.94+y*.34,swell=noise(x*.6+y*.8,y*1.5-x*.5,70,2)*.64+noise(x*.8+y*.3,y*1.3,31,4)*.36;
    const ear=noise(i*.55-j*.2,j*1.9+i*.35,5,7),tip=hash(floor((i+j*.4)/2),floor(j/3),7);
    let v=.34+.46*smooth(.15,.88,swell)+(ear-.5)*.26+.07*sin(r*.9)+(tip>.86?.16:tip<.1?-.13:0);
    // Wheel tracks, and poppies where the drill missed.
    const t=((r-46)%236+236)%236;
    if(t<4||t>17&&t<21)v-=.3;else if(t<7||t>14&&t<17)v+=.05;
    if(noise(x,y,24,21)>.85){
      const a=floor(i/3),b=floor(j/3),bloom=hash(a*7+b*3,b*5-a*2,23);
      if(bloom>.86){tall[p]=flip((i%3+j%3)%4===3?0x9c1f28:bloom>.93?0xf0452e:0xd8342c);continue}
    }
    tall[p]=ears[clamp(floor(clamp(v)*9+(grain(i,j)-.5)*.55),0,8)];
  }
  if(grounds.length>3)grounds.shift();
  const g={key,tall,low,wob};
  grounds.push(g);
  return g;
}

// ---- Shadows, soft at the edge, as one map from 0 to 1.
function gather(c,blur){
  const {width:w,height:h}=c,px=c.getContext('2d').getImageData(0,0,w,h).data,n=2*blur+1;
  const a=new Float32Array(w*h),o=new Float32Array(w*h),z=new Float32Array(w*h);
  for(let i=0;i<a.length;i++)a[i]=px[i*4+3]/255;
  if(!blur)return a;
  for(let y=0;y<h;y++){let v=0;for(let x=-blur;x<w;x++){v+=(x+blur<w?a[y*w+x+blur]:0)-(x-blur>0?a[y*w+x-blur-1]:0);if(x>=0)o[y*w+x]=v/n}}
  for(let x=0;x<w;x++){let v=0;for(let y=-blur;y<h;y++){v+=(y+blur<h?o[(y+blur)*w+x]:0)-(y-blur>0?o[(y-blur-1)*w+x]:0);if(y>=0)z[y*w+x]=v/n}}
  return z;
}
// Whoever it is, seen from where the sun is and laid out flat on the ground.
function cast(src,pose,n,ink,long=LONG){
  const c=blank(n,round(n*long)),g=c.getContext('2d');
  if(!g)return c;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(kinds.bird(src,{...pose,elevation:LOW},n),0,0,n,c.height);
  g.globalCompositeOperation='source-in';g.fillStyle=css(inks[ink]);g.fillRect(0,0,n,c.height);
  return c;
}

// ---- What stands in the field. Each is modelled once from above and once
// from the sun, which gives its shadow.
const props={
  bales:(s,n=0)=>{for(const [x,y,a] of [[0,0,0],[19,0,.12],[8,11,-.1]].slice(0,1+n))A.hay(s.sub(x,y,0,a))},
  oak:s=>A.tree(s,3,false,true),
  ramp:(s,k=1)=>{for(let i=0;i<9;i++){const h=(3+i*2.3)*k;s.box(i%2?P.wood:P.oak,-28+i*6.4,h/2,0,6.4,h,27,.7)}},
  // It streams with the wind, and hangs when there is none.
  sock:(s,wind=1)=>{
    const dir=wind<0?-1:1,drop=[1.35,.5,.16][min(2,abs(wind))]??.05,c=cos(drop),d=sin(drop);
    s.drum(P.white,0,24,0,48,1.5);
    for(let i=0;i<6;i++)s.drum(i%2?P.white:P.tile,dir*(3+(2+i*6)*c),46-(2+i*6)*d,0,6.2,5-i*.5,5-i*.5,.6,0,0,PI/2-dir*drop);
  },
  hay:s=>A.hay(s),
  barrels:s=>A.barrel(s),
  basket(s,i=0){
    const m=[P.lake,P.tile,P.violet,P.teal][i];
    s.drum(P.wood,0,5,0,10,10,13);
    for(let k=0;k<4;k++)s.drum(k===1?m:P.hay,0,2+k*3,0,1.7,11+k,11+k);
    s.drum(P.oak,0,12,0,1.2,12);
    for(let k=0;k<14;k++)s.ball(P.wood,12*cos(k*PI/13),12+12*sin(k*PI/13),0,1.5);
  },
  beam(s,l=92){
    for(const x of [-.86,-.3,.3,.86])s.box(P.oak,x*l,4,0,6,8,9,.8);
    for(let i=0;i<14;i++)s.box(i%2?P.wood:P.hay,(i/13*2-1)*l*.94,9.5,0,l*.15,4,9.5,.7);
  },
  // `half` is the side nearest you, which has to go over whoever jumps through.
  hoop(s,half){
    if(!half)s.box(P.oak,0,1.6,0,7,3.2,26,.8);
    for(let i=0;i<24;i++){const a=i/24*2*PI;if(!half||cos(a)>.05)s.ball(i%4<2?P.amber:P.tile,0,21+17*sin(a),15*cos(a),2.7)}
  },
  stone:s=>s.ball(P.stone||P.cream,0,1.5,0,11,3.4,8),
  crate:(s,h=20)=>{s.box(P.hay,0,h/2,0,46,h,30,1.8);for(const x of [-14,14])s.box(P.oak,x,h/2,0,2.4,h+.6,30.6,.45)},
  post:(s,i=0)=>{s.drum(P.white,0,17,0,34,1.5);s.box([P.lake,P.tile,P.violet,P.teal][i],8,28,0,15,10,1.2,.4)}
};
const things=new Map(),reach=(kind,k)=>ceil((kind==='oak'?104:kind==='beam'?100:62)*k);
function thing(kind,k,yaw,arg){
  const key=[kind,k.toFixed(3),yaw,arg].join('/');
  if(things.has(key))return things.get(key);
  if(things.size>70)things.clear();
  const n=reach(kind,k),of=elevation=>{const g=A.world(2*n,2*n,{scale:1,elevation});props[kind](g.at(n,round(n*1.36),yaw,k),arg);return g.draw()};
  const it={n,foot:round(n*1.36),top:of(ABOVE),side:of(LOW)};
  things.set(key,it);
  return it;
}
// The county that came to watch, from behind.
const looks=[{color:1,scarf:3,sex:'H',comb:1,tail:0},{color:3,scarf:4,sex:'H',comb:0,tail:1},{color:0,scarf:6,sex:'R',comb:2,tail:1},
  {color:2,scarf:2,sex:'H',comb:1,tail:1},{color:1,scarf:7,sex:'R',comb:0,tail:1}].map(b=>({owner:1,...b}));
const facing=i=>PI+(i%3-1)*.4;

// ---- The field, with whatever has been mown, chalked and set down in it.
// `scene` is {cut, chalk, pools, props, crowd, seed, stripe, dark}.
function land(w,h,u,ox,oy,scene){
  const {seed=1,stripe=0,chalk=[],pools=[],crowd=[]}=scene,{tall,low,wob}=ground(w,h,u,ox,oy,seed,stripe);
  const c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  const cut=cutter(scene.cut||[]),D=new Float32Array(w*h),img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++)D[p]=cut((i-ox)/u,(j-oy)/u);
  const wall=max(3,round(CROP*u*(scene.stand||1))),near=round(8*u)*w,far=round(17*u)*w,ears=crop.map(flip),straw=stub.map(flip);
  const inside=(q,edge)=>q<0||q>=D.length||D[q]+edge>0;
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){
    const e=wob[p];
    if(D[p]+e<=0){px[p]=tall[p];continue}
    // The far edge shows the standing crop side on. The near edge shades it.
    if(!inside(p-wall*w,e)){
      let k=0;while(k<wall&&inside(p-k*w,e))k++;
      px[p]=ears[clamp(floor((.62-.5*(k/wall)+(hash(i,floor(j/3),8)-.5)*.42)*9+(grain(i,j)-.5)*.9),0,8)];
      continue;
    }
    const v=low[p]-(!inside(p+near,e)?.34:!inside(p+far,e)?.13:0);
    px[p]=straw[clamp(floor(clamp(v)*8+(grain(i,j)-.5)*.9),0,7)];
  }
  // Something wet: [kind, x, y, half-width, half-height].
  for(const [kind,x,y,rx,ry] of pools){
    const list=kind==='water'?water:mud,X=ox+x*u,Y=oy+y*u,a=rx*u,b=ry*u;
    for(let j=max(0,floor(Y-b-2));j<min(h,Y+b+2);j++)for(let i=max(0,floor(X-a-2));i<min(w,X+a+2);i++){
      const dx=(i-X)/a,dy=(j-Y)/b,d=(abs(dx)**3+abs(dy)**3)**(1/3)+(noise(i,j,9*u,12)-.5)*.14;
      if(d>1)continue;
      const lit=.52+(noise(i*.35,j*1.6,6*u,14)-.5)*.62+(d>.9?-.3:0)+(kind==='water'&&noise(i*.3,j*2,5*u,9)>.76?.3:0);
      px[j*w+i]=flip(list[clamp(floor(clamp(lit)*list.length+(grain(i,j)-.5)*.8),0,list.length-1)]);
    }
  }
  // Chalk only takes on stubble: [kind, colour, width, ...points].
  const dot=(x,y,size,col,gap)=>{
    const s=max(1,round(size*u)),X=round(ox+x*u-s/2),Y=round(oy+y*u-s/2);
    for(let j=Y;j<Y+s;j++)for(let i=X;i<X+s;i++){
      const p=j*w+i;
      if(i<0||j<0||i>=w||j>=h||D[p]<2||!inside(p-wall*w,-2)||hash(i,j,3)<gap)continue;
      px[p]=col;
    }
  };
  for(const [kind,colour,size,...at] of chalk){
    const col=flip(parseInt(colour,16)),gap=size>2?.05:.14;
    if(kind==='ring'){
      const [x,y,r]=at,n=ceil(2*PI*r*u);
      for(let i=0;i<n;i++){const a=i/n*2*PI;dot(x+r*cos(a),y+r*.9*sin(a),size,col,gap)}
    }else if(kind==='lap'){
      const [cx,cy,half,bend,q=.8]=at,n=ceil(2*PI*bend*u);
      for(let i=0;i<n;i++){const a=i/n*2*PI;dot(cx+(cos(a)<0?-half:half)+bend*cos(a),cy+bend*q*sin(a),size,col,gap)}
      for(let i=-half*u;i<=half*u;i++)for(const k of [-1,1])dot(cx+i/u,cy+k*bend*q,size,col,gap);
    }else if(kind==='check'){
      // A finishing line: two columns of squares, `r` either side of y.
      const [x,y,r]=at,n=round(2*r/size);
      for(let i=0;i<2;i++)for(let j=0;j<n;j++)dot(x+i*size,y-r+(j+.5)*size,size,(i+j)%2?flip(0xfffbea):col,0);
    }else{
      const [x0,y0,x1,y1,dash=0]=at,l=hypot(x1-x0,y1-y0),n=ceil(l*u);
      for(let i=0;i<=n;i++)if(!dash||i/u%(2*dash)<dash)dot(mix(x0,x1,i/n),mix(y0,y1,i/n),size,col,gap);
    }
  }
  // Everything that stands still has its shadow laid down with the ground.
  const dusk=blank(w,h),d=dusk.getContext('2d'),set=(scene.props||[]).map(([kind,x,y,k=1,yaw=0,arg])=>({x:ox+x*u,y:oy+y*u,it:thing(kind,k*u,yaw,arg)}));
  d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high';
  for(const {x,y,it:{n,foot,side}} of set)d.drawImage(side,round(x-n),round(y-foot*LONG),2*n,2*n*LONG);
  for(const [x,y,i,size=50] of crowd){
    const n=even(size*u);
    d.drawImage(cast(looks[i%5],{action:'idle',frame:i%4*2,yaw:facing(i),pivot:.8},n,'plain'),round(ox+x*u-n/2),round(oy+y*u-n*LONG*.8));
  }
  const dark=gather(dusk,max(1,round(u))),step=round(7*u),[a,b,e]=inks.plain;
  for(let j=0,p=0;j<h;j++){
    const v=smooth(0,450,(j-oy)/u),R=mix(.9,1.06,v),G=mix(.86,1,v),B=mix(.94,.9,v);
    for(let i=0;i<w;i++,p++){
      // Standing wheat catches a shadow sooner than the stubble does.
      const q=D[p]+wob[p]>0?p:p-step*w,s=dark[q<0?i:q],o=px[p];
      px[p]=abgr((o&255)*R*mix(1,a,s),(o>>>8&255)*G*mix(1,b,s),(o>>>16&255)*B*mix(1,e,s));
    }
  }
  g.putImageData(img,0,0);
  for(const {x,y,it:{n,foot,top}} of set.sort((p,q)=>p.y-q.y))g.drawImage(top,round(x-n),round(y-foot));
  return c;
}
// One of them on its own, for something that has to pass in front of a bird.
const prop=(kind,k,yaw,arg)=>thing(kind,k,yaw,arg).top;
// The shadow of one of them, for something that moves.
function pall(kind,k,yaw,arg,ink){
  const {n,side}=thing(kind,k,yaw,arg),c=blank(2*n,round(2*n*LONG)),g=c.getContext('2d');
  if(!g)return c;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(side,0,0,c.width,c.height);
  g.globalCompositeOperation='source-in';g.fillStyle=css(inks[ink]);g.fillRect(0,0,c.width,c.height);
  return c;
}
// The feathered wings a good flap throws on the ground.
function quills(n,ink){
  const s=C.barnArt.draw(['shade','wings',1,3]),c=blank(n,round(n*.67)),g=c.getContext('2d');
  if(!g)return c;
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(s,0,0,c.width,c.height);
  g.globalCompositeOperation='source-in';g.fillStyle=css(inks[ink]);g.fillRect(0,0,c.width,c.height);
  return c;
}
const paints={land,cast,prop,pall,quills,bird:(...args)=>kinds.bird(...args)};
C.mownArt={reach,draw:([kind,...args])=>paints[kind](...args),thing,looks,facing,ABOVE,LOW,LONG,CROP,inks,css};
})();
