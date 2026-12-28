// A season is one long day: misty dawn on day 1, noon, gold, dusk, and lamps
// on Fair night. The models never change. This file only moves the light on
// them, so the farm, its birds and every racetrack agree about the time.
(() => {
'use strict';
const C=CTL,{P,hash,noise,iso,tint}=C.countyArt;
const {sin,cos,PI,abs,floor,min,max,round,hypot,exp}=Math;
const clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n,mix=(a,b,n)=>a+(b-a)*n;
const grain=(x,y)=>{const v=(x*.06711056+y*.00583715)%1*52.9829189;return v-floor(v)};
// A direction towards the sun: how far round (0 is behind the scene, minus to
// the left) and how high, in the axes of the picture: right, down, to the viewer.
function sunAt(turn,high,elevation=PI/6){
  const x=sin(turn)*cos(high),up=sin(high),z=-cos(turn)*cos(high),c=cos(elevation),s=sin(elevation);
  return [x,-up*c+z*s,up*s+z*c];
}
// The light always comes from the upper left. The hour changes how low it is
// and its colour. Noon is the light that world.js has always had.
const hours={
  dawn:{turn:-1.22,high:.36,base:4.25,key:2.9,cast:1.45,lit:[1.1,.94,1.04],shade:[.6,.63,1.04],ground:.36,
    sky:[0xffd9c0,0xf6b9b4,0xb9a6d6],windows:.35,mist:.66,mistInk:[255,226,222],water:[1,.98,1.02,0xf0c4d2,.36],dip:[.97,.85,.98]},
  gold:{turn:-1.3,high:.5,base:4.2,key:3.1,cast:1.5,lit:[1.18,.99,.68],shade:[.66,.6,.84],ground:.36,
    sky:[0xfff0b8,0xffcf86,0xf0a878],windows:.2,water:[1.1,1,.94,0xffbe80,.22],dip:[1,.9,.7]},
  dusk:{turn:-1.18,high:.48,base:3.75,key:3.2,cast:1.5,lit:[1.13,.77,.62],shade:[.47,.4,.8],ground:.42,
    sky:[0xffc478,0xf47f5e,0x8a4a86],windows:1,water:[.9,.62,.86,0xa05a96,.42],dip:[.94,.68,.68]},
  night:{turn:-.95,high:.75,base:3.5,key:2.3,cast:1.1,lit:[.46,.56,1],shade:[.27,.32,.68],ground:.34,
    sky:[0x3c5a9a,0x24386e,0x141f48],windows:1,dark:1,water:[.5,.62,.98,0x24386e,.3],dip:[.5,.58,.94]},
  rain:{turn:-.8,high:.95,base:3.6,key:2.1,cast:.75,lit:[.7,.79,.92],shade:[.5,.58,.79],ground:.18,
    sky:[0xc3d3de,0x93aac0,0x647a94],windows:.7,wet:1,water:[.86,.92,.98,0xa9bccd,.34],dip:[.74,.81,.92]}
};
// Days one to eight. Rain takes over from the sun, but not from the lanterns.
const clock=[,'dawn','dawn','noon','noon','gold','gold','dusk','night'];
const hourOf=(day,ground)=>day>=8?'night':ground==='Mud'?'rain':clock[max(1,day)]||'noon';
const course=list=>C.courses[C.matchOf(list||[])?.course]?.ground;
const of=s=>!s?clock[1]:hourOf(s.phase==='fair'?8:s.day,course(s.fixtures));
// Tomorrow's light, so its picture can be ready before the day turns.
const after=s=>s.day>=8?clock[1]:hourOf(s.day+1,s.day<7?course(s.schedule?.[s.day]):null);
// The farm, its enlarged roofs and the islands are drawn ahead for each hour.
const stamp='';
const sheet=(name,hour)=>'./assets/'+name+(hour==='noon'?'.png':'-'+hour+'.webp')+stamp;
// Pictures made inside `within` are lit by that hour, on the page and in the
// workers alike. Everything else, such as a portrait, keeps the plain light.
let now=null;
function within(name,run){
  const was=now;
  now=name;
  try{return run()}finally{now=was}
}

const LEAF=1,GLINT=2,PANE=4,LAMP=8,GHOST=16,NOCAST=32,SOFT=64;
const paints=new Set(Object.values(P)),trail=new Set(iso.path);
const channel=(c,i)=>c>>>i&255;
const lampInk=k=>k===P.cream?[255,226,170]:k===P.tile?[255,140,80]:k===P.teal?[110,235,215]:
  k===P.violet?[205,160,255]:k===P.pink?[255,140,160]:[255,190,96];
function survey(objects,m){
  const n=objects.length+1,traits=new Uint8Array(n),ramps=new Uint32Array(n*9);
  for(let i=1;i<n;i++){
    const o=objects[i-1],k=o.color;
    for(let j=0;j<9;j++)ramps[i*9+j]=k[j];
    traits[i]=(k===P.leaf||k===P.moss||k===P.pine||k===P.hay?LEAF:0)|(k===P.iron||k===P.amber||k===P.lake?GLINT:0)|
      (k===P.teal&&o.value===.35?PANE:0)|(o.value>3&&paints.has(k)&&(m.windows>.5||o.value>5)?LAMP:0)|
      (o.ghost?GHOST:0)|(o.noCast||k===P.sky?NOCAST:0)|(k===P.sky||k===P.hill?SOFT:0);
  }
  return {traits,ramps};
}
// Window glass and lanterns light whatever stands near them.
function lamps(dst,objects,traits,m,extra=[]){
  const {W,H,scale,px,py,cam}=dst,out=[];
  if(m.windows<=.5)return out;
  const add=l=>{
    l.X=l.x*scale+px;l.Y=l.y*scale+py;l.R=l.r*scale;
    if(l.X>-l.R&&l.X<W+l.R&&l.Y>-l.R&&l.Y<H+l.R)out.push(l);
  };
  for(const l of extra){const [x,y,z]=cam(l.at);add({...l,x,y,z})}
  for(let i=1;i<traits.length;i++){
    const o=objects[i-1],pane=traits[i]&PANE;
    if(!pane&&!(traits[i]&LAMP)||traits[i]&GHOST||o.color===P.cream&&o.value>5)continue;
    const [x,y,z]=cam(o.center),small=clamp(max(...o.radii)/5,.35,1.5);
    add({x,y,z:z+(pane?6:0),r:(pane?46:26+48*small)*(m.dark?1.3:1),power:(pane?.75:.35+.8*small)*(m.dark?1.25:1),color:pane?[255,176,84]:lampInk(o.color)});
  }
  // Lamps that crowd together share their bloom.
  for(const l of out)l.crowd=out.reduce((n,o)=>n+(hypot(o.X-l.X,o.Y-l.Y)<l.R*.62?1:0),0);
  return out;
}
// A pixel only meets the lamps that can reach its corner of the picture.
const cell=32;
function sort(list,W,H){
  const cols=Math.ceil(W/cell),rows=Math.ceil(H/cell),bins=Array.from({length:cols*rows},()=>[]);
  for(const l of list)
    for(let j=max(0,floor((l.Y-l.R)/cell));j<=min(rows-1,floor((l.Y+l.R)/cell));j++)
      for(let i=max(0,floor((l.X-l.R)/cell));i<=min(cols-1,floor((l.X+l.R)/cell));i++)bins[j*cols+i].push(l);
  return {bins,cols};
}
// Walking towards the sun, a pixel's ray stays level once each row's depth is
// tilted by the same slope. The highest point on or above a row then says at
// once whether anything beyond it could still cast a shadow.
function shadows(dst,traits,[lx,ly,lz],flat,reach=143,thin=0){
  const {W,H,scale,z,part}=dst,slope=lz/(-ly*scale),tall=new Float32Array(W*H),crest=new Float32Array(H+1).fill(-1e4);
  let left=W,east=-1;
  for(let y=0,p=0;y<H;y++){
    let top=crest[y];
    for(let x=0;x<W;x++,p++){
      const v=tall[p]=z[p]+slope*y,o=part[p];
      if(flat&&!o)continue;
      if(o){if(x<left)left=x;if(x>east)east=x}
      if(v>top)top=v;
    }
    crest[y+1]=top;
  }
  const dx=[],dy=[],end=reach/hypot(lx,ly);
  for(let d=1.1;d<end;d+=d<40?.55:1.1){dx.push(round(lx*d*scale));dy.push(round(ly*d*scale))}
  const X=Int32Array.from(dx),Y=Int32Array.from(dy),n=X.length,far=62;
  // 0 is sunlit, 1 a contact shadow, .86 a longer one and .8 the longest.
  return function at(x,y,p){
    const need=tall[p]+.5,o=part[p];
    if(need>=crest[y+1])return 0;
    let found=0;
    for(let j=0;j<n;j++){
      const v=y+Y[j],u=x+X[j];
      if(v<0||u<0||flat&&u<left||need>=crest[v+1])return found;
      const q=v*W+u;
      if(tall[q]<=need)continue;
      const other=part[q];
      if(flat&&!other||o&&other===o&&j<6||traits[other]&NOCAST)continue;
      // The picture underneath already holds the shadow of its own building.
      if(traits[other]&GHOST)return traits[o]&GHOST||!o?0:1;
      // Light passes under something `thin` that stands high above the ground.
      if(thin){if(tall[q]-need<thin)found=1;continue}
      return j<12?1:j<far?.86:.8;
    }
    return found;
  };
}
// How a model's shadow falls on ground that is already lit and drawn.
function veil(m){
  // The yard is grass and warm earth, so judge the shadow's ink on those.
  const c=[170,138,76],q=m.shade.map((s,i)=>(1-m.ground)*s/m.lit[i]),a=min(.82,1-min(...q)*.82);
  const ink=q.map((k,i)=>clamp(c[i]*(k-1+a)/a,0,255));
  return {alpha:a,ink:round(ink[2])<<16|round(ink[1])<<8|round(ink[0])};
}
// The flock has to stay easy to tell apart, so a bird takes only part of the
// hour's colour and never sinks into the dark.
const faces=new Map();
function face(name){
  const base=name&&typeof name==='object'?name:hours[name];
  if(!base)return null;
  const build=()=>{
    const soft=(k,a)=>k.map(v=>mix(v,1,a));
    return {...base,base:base.base+(base.dark?.75:.55),lit:soft(base.lit,base.dark?.5:.42),shade:soft(base.shade,base.dark?.44:.4)};
  };
  if(typeof name==='object')return build();
  if(!faces.has(name))faces.set(name,build());
  return faces.get(name);
}
function shade(dst,objects,pixels,opt,name){
  const spec=name&&typeof name==='object'?name:hours[name];
  if(!spec)return;
  const m=opt.hero?face(name):opt.adjust?{...spec,...opt.adjust}:spec,{W,H,z,part,nx,ny,nz,tone,colors,scale,px,py}=dst;
  const elevation=opt.elevation??PI/6,s=sin(elevation),c=cos(elevation),flat=opt.shadowPlane&&!opt.shore;
  const accent=opt.accent&&opt.accent.intensity>0&&opt.accent.light!=null?opt.accent:null;
  const sun=opt.sun||sunAt(m.turn,m.high,elevation),[lx,ly,lz]=sun;
  const {traits,ramps}=survey(objects,m),lights=lamps(dst,objects,traits,m,opt.lamps),{bins,cols}=sort(lights,W,H);
  const shadowAt=shadows(dst,traits,sun,flat,opt.reach,opt.thin),cover=flat&&veil(m);
  const lit=flat?null:new Float32Array(W*H*3),wet=flat?null:new Uint8Array(W*H),skyMask=!flat&&opt.sky?new Uint8Array(W*H):null;
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
    const Z=z[p],o=part[p],trait=traits[o];
    if(Z<=-1000){
      if(skyMask){
        const k=opt.sky(x/scale,y/scale);
        if(k){skyMask[p]=1;lit[p*3]=channel(k,0);lit[p*3+1]=channel(k,8);lit[p*3+2]=channel(k,16)}
      }
      continue;
    }
    const shadow=shadowAt(x,y,p);
    if(flat&&(!o||trait&GHOST)){
      if(shadow){pixels[p]=round(255*cover.alpha*shadow)<<24|cover.ink;continue}
      // Lamplight pools on the grass around a lantern.
      if(!m.dark||!lights.length)continue;
    }
    let ao=0,rim=0;
    if(x>0){const d=z[p-1]-Z;if(d>1.8)ao++;else if(d<-3.5)rim++}
    if(x<W-1){const d=z[p+1]-Z;if(d>1.8)ao++;else if(d<-3.5)rim++}
    if(y>0){const d=z[p-W]-Z;if(d>1.8)ao++;else if(d<-3.5)rim++}
    if(y<H-1){const d=z[p+W]-Z;if(d>1.8)ao++;else if(d<-3.5)rim++}
    let u=0,v=-c,w=s,sheen=1-shadow,color,water=0;
    if(o&&!(trait&GHOST)){
      u=nx[p];v=ny[p];w=nz[p];
      const dot=u*lx+v*ly+w*lz;
      let value=m.base+m.key*max(-.75,dot)-.45*v+tone[p]-shadow*(dot<0?.5:m.cast)-ao*.48-(trait&SOFT?0:min(2.4,rim*1.3));
      if(trait&GLINT)value+=max(0,-.39*u-.45*v+.79*w)**10*1.7*(m.dark?.5:1);
      if(trait&LEAF)value+=hash(x>>1,y>>1,4)*1.2-.55;
      if(m.wet){let q=max(0,-.3*u-.75*v+.58*w);q*=q;q*=q;q*=q;value+=q*q*2.6}
      sheen=clamp((dot+.12)*1.5)*(1-shadow);
      color=ramps[o*9+clamp(floor(value),0,8)];
      const pane=trait&PANE&&m.windows>.3;
      if(pane||trait&LAMP&&tone[p]>3){
        const cream=ramps[o*9]===P.cream[0],k=ramps[o*9+5];
        const f=pane?[[255,150,60],[255,196,96],[255,232,160]][min(2,floor(grain(x,y)*1.2+(1-abs(u))*1.6))]:
          cream?[255,240,190]:[0,8,16].map(i=>min(255,channel(k,i)*1.12+18));
        const a=pane?m.windows:1,r=mix(channel(color,0),f[0],a),g=mix(channel(color,8),f[1],a),b=mix(channel(color,16),f[2],a);
        if(flat)pixels[p]=0xff000000|b<<16|g<<8|r;
        else{lit[p*3]=r;lit[p*3+1]=g;lit[p*3+2]=b}
        continue;
      }
    }else if(!flat){
      color=colors[p];
      if(!color)continue;
      const v=(y+.5-py)/scale/s,wx=(x+.5-px)/scale;
      water=s*(v*c-Z)>6.6?1:0;
      if(m.wet&&!water){
        // Rain gathers in the hollows of a path and darkens the rest of it.
        const path=trail.has(color),pool=noise(wx,v*.6,26,71)*.7+noise(wx,v*.6,9,72)*.3;
        if(path&&pool>.63)water=2;
        else if(path)color=pool>.58?tint(color,.55,.52,.6):tint(color,.8,.76,.78);
      }
      wet[p]=water;
      // Open water is one colour for one depth, so it meets the live sea. Only
      // what stands right beside it throws a shadow there.
      if(water===1)color=sea(color,name);
      if(water===1&&shadow<.86&&!m.dark){
        lit[p*3]=channel(color,0);lit[p*3+1]=channel(color,8);lit[p*3+2]=channel(color,16);continue;
      }
      const q=1-m.ground*(water===1&&shadow<.86?0:shadow)*(water===1?.7:1)-ao*.05;
      color=tint(color,q,q,q);
    }
    // Two tints with a dithered edge between them keep the light in steps.
    const t=clamp(floor(sheen*4+.3+grain(x,y)*.35)/4);
    let r=mix(m.shade[0],m.lit[0],t),g=mix(m.shade[1],m.lit[1],t),b=mix(m.shade[2],m.lit[2],t),R=0,G=0,B=0;
    if(water===1)r=g=b=1;
    const near=bins[floor(y/cell)*cols+floor(x/cell)];
    for(let i=0;i<near.length;i++){
      const l=near[i],dx=l.X-x,dy=l.Y-y,dz=(l.z-Z)*scale,d=hypot(dx,dy,dz)||1;
      if(d>l.R)continue;
      const f=1-(d/l.R)**2,e=f*f*max(.12,(u*dx+v*dy+w*dz)/d)*l.power;
      R+=e*l.color[0]/255;G+=e*l.color[1]/255;B+=e*l.color[2]/255;
    }
    const sum=max(R,G,B);
    if(sum>.02){
      const e=floor((1-exp(-sum*1.25))*7+grain(x,y)*.95)/7;
      if(flat&&(!o||trait&GHOST)){if(e>0)pixels[p]=round(110*e)<<24|round(255*B/sum)<<16|round(255*G/sum)<<8|round(255*R/sum);continue}
      const k=e/sum*(m.dark?1.05:.42);r+=k*R;g+=k*G;b+=k*B;
    }else if(!color)continue;
    r=min(255,channel(color,0)*min(1.5,r));g=min(255,channel(color,8)*min(1.42,g));b=min(255,channel(color,16)*min(1.35,b));
    if(o&&!(trait&GHOST)&&accent&&nz[p]<.65&&ao<2){
      const k=min(.84,accent.intensity*floor((.65-nz[p])*7)*.24);
      if(k>0){
        r=min(255,r+round((255-r)*k*channel(accent.light,0)/255));
        g=min(255,g+round((255-g)*k*channel(accent.light,8)/255));
        b=min(255,b+round((255-b)*k*channel(accent.light,16)/255));
      }
    }
    if(flat)pixels[p]=0xff000000|b<<16|g<<8|r;
    else{lit[p*3]=r;lit[p*3+1]=g;lit[p*3+2]=b}
  }
  if(flat)return;
  mirror(dst,lit,wet,m,s,c);
  if(m.mist&&m.mistInk)fog(dst,lit,wet,m,s,c,opt);
  if(m.windows>.5)for(const l of lights)bloom(lit,W,H,l,(m.dark?.42:.2)*l.power/l.crowd**.85);
  for(let p=0;p<W*H;p++){
    if(z[p]<=-1000){
      if(!skyMask){
        // Nothing stands here, so a lantern's glow is laid over what is behind.
        const R=lit[p*3],G=lit[p*3+1],B=lit[p*3+2],a=min(230,max(R,G,B));
        if(a>3)pixels[p]=round(a)<<24|min(255,B/a*255)<<16|min(255,G/a*255)<<8|min(255,R/a*255);
        continue;
      }
      if(!skyMask[p])continue;
    }else if(!part[p]&&colors&&!colors[p])continue;
    pixels[p]=0xff000000|min(255,lit[p*3+2])<<16|min(255,lit[p*3+1])<<8|min(255,lit[p*3]);
  }
}
// Water repeats what stands behind it, broken into short ripples.
function mirror(dst,lit,wet,m,s,c){
  const {W,H,z,part,scale}=dst,step=2*s*c*scale,near=1-2*s*s,sky=(m.sky||[0,0,0]).map(k=>[k>>16,k>>8&255,k&255]);
  const copy=lit.slice();
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
    if(!wet[p])continue;
    const pool=wet[p]===2,Z=z[p],u=clamp(x+round((noise(x,y*3,9,5)-.5)*(pool?2:7)),0,W-1);
    let hit=-1;
    for(let d=1;d<110;d+=.6){
      const v=y-round(step*d);
      if(v<0)break;
      const q=v*W+u;
      if(part[q]&&z[q]>Z-near*d+.6){hit=q*3;break}
    }
    if(hit<0&&!pool)continue;
    const q=hit<0?sky[clamp(floor(noise(x*.6,y*3,14,8)*2.4+grain(x,y)*.8),0,2)]:null,a=pool?(q?.86:.8):.42;
    for(let i=0;i<3;i++)lit[p*3+i]=mix(copy[p*3+i],q?q[i]:copy[hit+i],a);
  }
}
// Mist lies low, never covers a roof, and thins out before the open sea.
function fog(dst,lit,wet,m,s,c,opt){
  const {W,H,z,part,scale,px,py}=dst;
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
    if(z[p]<=-1000)continue;
    const v=(y+.5-py)/scale/s,wx=(x+.5-px)/scale,h=part[p]?max(0,(z[p]-v*c)*s):0;
    if(h>26)continue;
    const thick=noise(wx*1.1,v*.95,51,3)*.65+noise(wx*2,v*1.4,34,4)*.35;
    const a=floor(clamp((thick-.42)*2.4)*m.mist*(opt.mist?opt.mist(wx,v):1)*clamp(1-h/26)*5+.35+grain(x,y)*.3)/5*.8;
    if(a<=0)continue;
    for(let i=0;i<3;i++)lit[p*3+i]=mix(lit[p*3+i],m.mistInk[i],a);
  }
}
// A dithered glow round a lantern, in the same steps as the light.
function bloom(lit,W,H,l,power){
  const r=l.R*.62;
  for(let y=max(0,floor(l.Y-r));y<min(H,l.Y+r);y++)for(let x=max(0,floor(l.X-r));x<min(W,l.X+r);x++){
    const f=1-hypot(x-l.X,y-l.Y)/r;
    if(f<=0)continue;
    const a=floor(f*f*5+grain(x,y)*.95)/5*power,p=(y*W+x)*3;
    if(a>0)for(let i=0;i<3;i++)lit[p+i]=min(255,lit[p+i]+l.color[i]*a);
  }
}
// The colour of open water at an hour, for the sea around the county.
const waters=new Map();
function sea(color,name){
  const m=name&&typeof name==='object'?name:hours[name];
  if(!m||!m.water||!color)return color;
  let tones=null;
  if(m!==name){tones=waters.get(name);if(!tones)waters.set(name,tones=new Map())}
  let k=tones?.get(color);
  if(k===undefined){
    const q=[0,8,16].map((n,i)=>min(255,mix(channel(color,n)*m.water[i],m.water[3]>>16-n&255,m.water[4])));
    k=0xff000000|q[2]<<16|q[1]<<8|q[0];
    tones?.set(color,k);
  }
  return k;
}
const css=name=>{const d=hours[name]?.dip;return d?`rgb(${d.map(v=>round(v*255)).join()})`:null};
// Small animals and the crowd are drawn once and dipped in the hour's colour.
const dipped=new WeakMap();
function dip(image,name){
  const ink=css(name);
  if(!ink||!image||!image.width||!image.height)return image;
  let map=dipped.get(image);
  const known=map?.get(name);
  if(known)return known;
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const g=canvas.getContext('2d');
  if(!g)return image;
  g.drawImage(image,0,0);
  g.globalCompositeOperation='multiply';g.fillStyle=ink;g.fillRect(0,0,canvas.width,canvas.height);
  g.globalCompositeOperation='destination-in';g.drawImage(image,0,0);
  if(!map)dipped.set(image,map=new Map());
  if(map.size>=5)map.delete(map.keys().next().value);
  map.set(name,canvas);
  return canvas;
}
C.daylight={hours,sunAt,hourOf,of,after,sheet,within,shade,sea,dip,css,clock,get now(){return now},set now(v){now=v}};
})();
