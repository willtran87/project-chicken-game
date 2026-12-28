// The camera for the race in the cold open. It rides with the pack through a
// stadium in true perspective: low in the clay, banked, or out in front.
(() => {
'use strict';
const C=CTL,{surface,clamp}=C.openingArt,{mix,grain}=C.openingLight,{noise,makeRng:rng}=C.countyArt;
const {sin,cos,abs,floor,ceil,min,max,round,hypot,sqrt,atan2,log2}=Math;
// One unit is a hundred model units, about the height of a bird. x runs
// across the track, y is up and yaw 0 looks along +z.
function lens(w,h,{x=0,y=1,z=0,yaw=0,pitch=0,roll=0,zoom=1}){
  const f=zoom*max(w*.62,h*.62),cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
  // Where a point in the world lands on screen, and how big one unit is there.
  function at(X,Y,Z){
    const dx=X-x,dy=Y-y,dz=Z-z,a=dx*cy-dz*sy,d=dx*sy+dz*cy,b=dy*cp+d*sp,depth=d*cp-dy*sp;
    if(depth<.12)return null;
    const k=f/depth;
    return {x:w/2+(a*cr-b*sr)*k,y:h/2-(a*sr+b*cr)*k,k,depth};
  }
  // The direction a pixel looks in.
  function ray(i,j,out){
    const u=i-w/2,v=h/2-j,a=u*cr+v*sr,b=v*cr-u*sr,far=f*cp+b*sp,L=1/hypot(u,v,f);
    out[0]=(a*cy+far*sy)*L;out[1]=(b*cp-f*sp)*L;out[2]=(far*cy-a*sy)*L;
  }
  return {w,h,f,x,y,z,yaw,pitch,roll,at,ray};
}

// What the stadium is made of. Each texture holds one tone per texel. It is
// colored after lighting, so every distance shares the same few inks.
const inks={
  clay:[0x130a22,0x23112c,0x3d1c2e,0x60302a,0x87482c,0xb06a38,0xd2965a,0xf3dfbd],
  grass:[0x0a1022,0x10202c,0x183430,0x265036,0x3f6e40,0x739a55],
  boards:[0x120a26,0x36143a,0x74203f,0xb23a3c,0xe39a58,0xfff0cf],
  crowd:[0x0c0a24,0x1a1240,0x30205c,0x523272,0x844f7c,0xc28478,0xf6cd9e],
  roof:[0x06071a,0x0d0f2c,0x181a44,0x2a2c60,0x4a4c86]
};
const kinds=Object.keys(inks);
// Copies squeezed along and across, so a grazing surface stays sharp one way
// while it settles the other.
function squeeze(w,h,tone){
  const parts=[],set=[];
  let size=0;
  const add=(w,h,px)=>{const at=size;parts.push(px);size+=px.length;return {w,h,at,px}};
  const half=({w,h,px},along)=>{
    const W=along?w>>1:w,H=along?h:h>>1,out=new Uint8Array(W*(H+1));
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)out[y*W+x]=along?(px[y*w+2*x]+px[y*w+2*x+1]+1)>>1:(px[2*y*w+x]+px[(2*y+1)*w+x]+1)>>1;
    out.copyWithin(H*W,(H-1)*W,H*W);
    return add(W,H,out);
  };
  let row=add(w,h,tone);
  for(;;){
    const line=[row];
    while(line.at(-1).w>4)line.push(half(line.at(-1),true));
    set.push(line);
    if(row.h<=8)break;
    row=half(row,false);
  }
  return {w,h,set,parts,size};
}
let stock;
function* textures(){
  if(stock)return stock;
  const out={};
  function* tex(name,w,h,along,across,tone){
    const px=new Uint8Array(w*(h+1));
    for(let y=0;y<h;y++){for(let x=0;x<w;x++)px[y*w+x]=clamp(tone(x,y),0,1)*255;if(y%12===11)yield}
    px.copyWithin(w*h,w*(h-1),w*h);
    out[name]={...squeeze(w,h,px),along:w/along,across:h/across};
    yield;
  }
  // The last eighth blends back into the start, so the pattern repeats.
  const loop=(x,y,w,fx,fy,s)=>{const a=x/w*8-7,v=noise(x/fx,y/fy,1,s);return a>0?v*(1-a)+noise((x-w)/fx,y/fy,1,s)*a:v};
  // Raked, rained-on clay: ruts along the lanes, clods, chalk, standing water.
  yield* tex('clay',1024,256,8,6.4,(x,y)=>{
    const q=y/40-3.2,rut=loop(x,y,1024,150,3.1,4),clod=loop(x,y,1024,9,3.4,9),grit=loop(x,y,1024,3,1.4,2),wet=loop(x,y,1024,95,15,31);
    if([-2.1,-.7,.7,2.1].some(v=>abs(q-v)<.034+.012*(clod-.5))&&grit+clod>.62)return .9+.1*grit;
    if(wet>.69)return .02+.04*rut;
    return .47+(rut-.5)*.5+(clod-.5)*.36+(grit-.5)*.2-max(0,wet-.6)*1.8;
  });
  yield* tex('grass',256,32,4,1.2,(x,y)=>.42+(loop(x,y,256,2,3,5)-.5)*.7+(loop(x,y,256,24,9,8)-.5)*.5);
  yield* tex('boards',512,32,12,.62,(x,y)=>{
    const n=floor(x/64),u=x%64;
    if(y<3)return .95;
    // Every sponsor is an egg.
    return y>29||u<2?.06:hypot((u-32)/(8+(y-16)*.12),(y-16)/10)<1?.96:[.5,.24,.62,.36][n%4];
  });
  // A packed house, twelve rows deep.
  const [fans]=yield* C.openingLight.seatFans(34,[{shade:[.24,.24,.24],light:[1.05,1.05,1.05],rim:[{from:[0,-1],color:0xffffff,width:1,power:.7}]}]);
  const house=surface(512,256),r=rng(71);
  for(let j=0;j<12;j++){
    const y=j*256/12;
    house.fillStyle=j%2?'#262626':'#1d1d1d';house.fillRect(0,y,512,22);house.fillStyle='#5b5b5b';house.fillRect(0,y+19,512,1);
    for(let x=(j%2)*9;x<512;x+=512/28){
      if(r()<.06)continue;
      const f=fans[floor(r()*7)][r()<.4?1:r()<.6?2:0],Y=round(y+22-f.n*.86+f.y-r()*2),X=round(x-f.n/2+f.x);
      for(const over of [-512,0,512])house.drawImage(f.cv,X+over,Y);
    }
    yield;
  }
  const seen=house.getImageData(0,0,512,256).data;
  yield* tex('crowd',512,256,7,7.6,(x,y)=>{const o=(y*512+x)*4;return (seen[o]*.35+seen[o+1]*.5+seen[o+2]*.15)/255*.86});
  yield* tex('roof',256,64,6,4.6,(x,y)=>x%128<7?.85:x%32<2?.5:y%21<2?.55:.18+y/640);
  turbulence();yield;
  let size=0,from=0;
  for(const name of kinds)size+=out[name].size;
  const all=new Uint8Array(size);
  for(const name of kinds){
    const t=out[name];
    t.from=from;
    for(const p of t.parts){all.set(p,from);from+=p.length}
    t.parts=null;for(const line of t.set)for(const m of line)m.px=null;
  }
  return stock={all,...out};
}
// The stadium in cross-section, from the middle of the track outward.
// Each span is [texture, q0, y0, q1, y1, light].
const wall=3.15,verge=2.62,section=[
  ['boards',wall,0,wall,.62,.95],['crowd',wall+.25,.62,10,5.1,1.12],['roof',10,5.1,10,6.6,.35],['roof',10,6.6,5.9,7.5,.55]
];
const dir=[0,0,0],hit=[0,0];
// Follow one pixel out into the stadium. `turn` is the radius of the bend, or
// 0 on the straight.
function look(cam,i,j,turn,out,only){
  cam.ray(i,j,dir);
  const [X,Y,Z]=dir,A0=X*X+Z*Z,ox=cam.x+turn,oz=cam.z;
  let best=1e9,kind=-1,v=0,light=1;
  const across=t=>turn?hypot(ox+X*t,oz+Z*t)-turn:cam.x+X*t;
  if(Y<-1e-5){
    const t=-cam.y/Y,q=across(t),a=abs(q),inner=turn&&q<-wall;
    if(a<=wall||inner){best=t;kind=a<=verge?0:1;v=kind?(a-verge)%1.2:q+3.2}
  }
  // Nothing stands in front of the ground, and a ray stops at the first stand.
  if(kind<0)for(const [name,q0,y0,q1,y1,lit] of section){
    if(kind>=0)break;
    const steep=q0===q1,m=steep?0:(y1-y0)/(q1-q0);
    for(let side=turn||X>0?1:-1,go=1;go;go=0){
      if(only&&side!==only)continue;
      if(!turn){
        const a=side*cam.x,b=side*X;
        hit[0]=steep?(q0-a)/b:(m*(a-q0)+y0-cam.y)/(Y-m*b);hit[1]=-1;
      }else{
        const c=turn+q0+(steep?0:(cam.y-y0)/m),d=steep?0:Y/m,A=A0-d*d,B=ox*X+oz*Z-c*d,D=B*B-A*(ox*ox+oz*oz-c*c);
        if(D<0)continue;
        hit[0]=(-B-sqrt(D))/A;hit[1]=(-B+sqrt(D))/A;
      }
      for(const t of hit){
        if(!(t>.05)||t>=best)continue;
        const y=cam.y+Y*t,q=turn?across(t):side*(cam.x+X*t);
        if(steep?y<y0||y>y1:q<min(q0,q1)||q>max(q0,q1))continue;
        best=t;kind=kinds.indexOf(name);light=lit;v=steep?y1-y:hypot(q1-q,y1-y);
      }
    }
  }
  out[0]=kind;
  if(kind<0)return;
  out[1]=turn?atan2(oz+Z*best,ox+X*best)*turn:cam.z+Z*best;out[2]=v;out[3]=best;out[4]=light;
}
// Work out every pixel once. After that a frame is a lookup, however the
// camera is tilted, because the view of a moving track never changes shape.
// `blur` is how far the ground travels while the shutter is open.
function* ride(w,h,cam,{turn=0,blur=0,haze=0x3b3f78,reach=34,lamps=[],pool=()=>0,dim=1,trim=0,only=0}={}){
  const T=yield* textures(),n=w*h,first=trim*w,end=n-first,out=[];
  const kind=new Int8Array(n),U=new Float32Array(n),V=new Float32Array(n),far=new Float32Array(n),lit=new Float32Array(n);
  for(let j=trim,o=first;j<h-trim;j++){
    for(let i=0;i<w;i++,o++){look(cam,i+.5,j+.5,turn,out,only);kind[o]=out[0];U[o]=out[1];V[o]=out[2];far[o]=out[3];lit[o]=out[4]}
    if(j%6===5)yield;
  }
  const base=new Int32Array(n),row=new Uint16Array(n),part=new Uint8Array(n),soft=new Uint8Array(n),along=new Float32Array(n),rate=new Float32Array(n),mask=new Uint16Array(n),add=new Int16Array(n),ink=new Uint8Array(n);
  // Neighbors on the same surface show how much of it one pixel covers.
  const step=(A,o,a,b,k)=>{const v=min(a&&kind[o-k]===kind[o]?abs(A[o]-A[o-k]):1e9,b&&kind[o+k]===kind[o]?abs(A[o]-A[o+k]):1e9);return v>1e8?0:v};
  for(let j=trim,o=first;j<h-trim;j++){
    for(let i=0;i<w;i++,o++){
      const K=kind[o];
      if(K<0){base[o]=-1;continue}
      const t=T[kinds[K]],up=j>trim,down=j<h-trim-1,du=max(step(U,o,i>0,i<w-1,1),step(U,o,up,down,w),K===2?blur*.35:blur),dv=max(step(V,o,i>0,i<w-1,1),step(V,o,up,down,w));
      const line=t.set[clamp(floor(log2(max(1,dv*t.across*1.1))),0,t.set.length-1)],m=line[clamp(round(log2(max(1,du*t.along*.8))),0,line.length-1)];
      const q=clamp(V[o]*t.across/t.h*m.h-.5,0,m.h-1),y=floor(q);
      base[o]=t.from+m.at+y*m.w;row[o]=m.w;part[o]=(q-y)*255;mask[o]=m.w-1;
      rate[o]=t.along*m.w/t.w;along[o]=U[o]*rate[o]+m.w*4096;
      soft[o]=step(U,o,i>0,i<w-1,1)*rate[o]<.8?1:0;
      const d=grain(i,j)-.5,fog=clamp((far[o]/reach)**1.35+d*.12)*7.99|0;
      // Standing water throws the floodlights back in long columns.
      let wet=0;
      if(K===0)for(const [x,wide] of lamps)wet=max(wet,1-abs(i-x)/(wide*(.6+j/h)));
      ink[o]=K<<4|fog<<1|(wet>.4+d*.35?1:0);
      add[o]=round(((lit[o]*dim-1)*.42+pool(i/w,j/h,far[o],K)*.4+d*.13)*255);
    }
    if(j%10===9)yield;
  }
  const lut=new Uint32Array(kinds.length*16*768),hz=[haze>>16&255,haze>>8&255,haze&255];
  kinds.forEach((name,K)=>{for(let f=0;f<8;f++)for(let s=0;s<2;s++)for(let i=0;i<768;i++){
    const list=inks[name],a=f/8,q=(c,k,z)=>round(mix(c>>k&255,z,a));
    let c=list[min(list.length-1,floor(clamp((i-256)/255)*list.length))];
    if(s&&!K&&i<284)c=i<264?0xf4f6ff:i<272?0x9fa9e2:0x4a5396;
    lut[(K<<4|f<<1|s)*768+i]=(0xff000000|q(c,0,hz[2])<<16|q(c,8,hz[1])<<8|q(c,16,hz[0]))>>>0;
  }});
  const g=surface(w,h),img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer),all=T.all;
  let last;
  // Draw the world after the pack has run `s` units.
  function draw(q,s,x=0,y=0){
    if(s!==last){
      for(let o=first;o<end;o++){
        const b=base[o];
        if(b<0)continue;
        const v=along[o]+s*rate[o],i=v|0,m=mask[o],k=b+(i&m),a=all[k];
        let c=a+((all[k+row[o]]-a)*part[o]>>8);
        // Up close, blend along the track as well, so speed reads as streaks.
        if(soft[o]){const q=b+(i+1&m),d=all[q];c+=(d+((all[q+row[o]]-d)*part[o]>>8)-c)*(v-i)|0}
        px[o]=lut[ink[o]*768+256+c+add[o]];
      }
      g.putImageData(img,0,0);last=s;
    }
    q.drawImage(g.canvas,round(x),round(y));
  }
  return {draw,cam};
}

// Fire, smoke and dust share one field. Every puff adds to it, then the whole
// body is shaded at once, so billows merge and lick instead of overlapping.
let billow;
function turbulence(){
  if(billow)return billow;
  billow=new Float32Array(65536);
  let a=.5;
  for(const s of [64,32,16,8]){
    const q=256/s,knot=Float32Array.from({length:q*q},(_,o)=>{const h=sin((o%q)*127.1+(o/q|0)*311.7+s)*43758.55;return h-floor(h)});
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const I=x/s|0,J=y/s|0,f=x/s-I,g=y/s-J,F=f*f*(3-2*f),G=g*g*(3-2*g),K=(I+1)%q,L=(J+1)%q;
      billow[y<<8|x]+=a*((knot[J*q+I]*(1-F)+knot[J*q+K]*F)*(1-G)+(knot[L*q+I]*(1-F)+knot[L*q+K]*F)*G);
    }
    a*=.55;
  }
  return billow;
}
const cell=4;
let field;
// puffs are [x, y, radius, strength]. tones run from the thin edge to the core.
// flow is the way it streams, in pixels a second. lit is [dx, dy, amount] and
// shades smoke from one side.
function plume(g,puffs,tones,{t=0,flow=[0,-200],lit,rough=.8,size=60,stretch=2.2,cut=.16,gain=.8,melt=lit?.3:.05}={}){
  const w=g.canvas.width,h=g.canvas.height,W=ceil(w/cell)+2,H=ceil(h/cell)+2;
  if(!field||field.w!==w||field.h!==h){const c=surface(w,h),img=c.createImageData(w,h);field={w,h,g:c,img,heat:new Float32Array(W*H),px:new Uint32Array(img.data.buffer)}}
  const {heat,px}=field;
  let x0=W,y0=H,x1=0,y1=0;
  for(const [x,y,r,s] of puffs){
    const R=max(1.2,r/cell),X=x/cell,Y=y/cell,a=max(0,ceil(X-R)),b=min(W-1,floor(X+R)),c=max(0,ceil(Y-R)),d=min(H-1,floor(Y+R));
    if(!(a<=b&&c<=d)||s<=0)continue;
    x0=min(x0,a);x1=max(x1,b);y0=min(y0,c);y1=max(y1,d);
    for(let j=c;j<=d;j++)for(let i=a,o=j*W+a;i<=b;i++,o++){const q=1-((i-X)**2+(j-Y)**2)/(R*R);if(q>0)heat[o]+=q*q*s}
  }
  if(x0>x1||y0>y1)return;
  x0=max(0,x0-1);y0=max(0,y0-1);x1=min(W-2,x1);y1=min(H-2,y1);
  // A slow device works the billows out in small blocks. The dither stays fine.
  const D=C.openingLight.fine()?1:2;
  const N=turbulence(),ink=tones.map(c=>(0xff000000|(c&255)<<16|c&0xff00|c>>16)>>>0),top=ink.length,fit=min(1,hypot(w,h)/560),z=64/(size*fit);
  const speed=hypot(...flow)||1,fx=flow[0]/speed,fy=flow[1]/speed,za=z/stretch,run=speed*fit*t*za,lx=lit?round(lit[0]/cell):0,ly=lit?round(lit[1]/cell):0,side=lx+ly*W;
  for(let J=y0;J<=y1;J++)for(let I=x0;I<=x1;I++){
    const o=J*W+I,a=heat[o],b=heat[o+1],c=heat[o+W],d=heat[o+W+1],X=I*cell,Y=J*cell,ye=min(cell,h-Y),xe=min(cell,w-X);
    const empty=a+b+c+d<.03,e=lit&&I>=lx&&J>=ly?a-(heat[o-side]||0):0;
    if(empty){for(let j=0;j<ye;j++)px.fill(0,(Y+j)*w+X,(Y+j)*w+X+xe);continue}
    for(let j=0;j<ye;j+=D){
      const l=a+(c-a)*j/cell,m=b+(d-b)*j/cell;
      for(let i=0;i<xe;i+=D){
        const x=X+i,y=Y+j,s=l+(m-l)*i/cell,v=1.2*s/(s+.42),A=(x*fx+y*fy)*za-run,B=(y*fx-x*fy)*z;
        const n=N[(B&255)<<8|A&255],q=N[(B*2.3+n*22&255)<<8|A*2.1&255],u=v*(1-rough+rough*2*n)-rough*.55*(1-q)*min(1,v*2);
        const tone=(lit?.36+e*lit[2]+(n-.5)*.8+(q-.5)*.45:(u-cut)*gain)*top-.5;
        for(let J=y;J<y+D&&J<h;J++)for(let I=x;I<x+D&&I<w;I++){
          // Thin edges come apart pixel by pixel.
          const d=grain(I,J),k=tone+d;
          px[J*w+I]=u<cut+melt*d?0:ink[k<=0?0:k>=top?top-1:k|0];
        }
      }
    }
  }
  const X=x0*cell,Y=y0*cell,wide=min(w,(x1+1)*cell)-X,tall=min(h,(y1+1)*cell)-Y;
  if(wide>0&&tall>0){field.g.putImageData(field.img,0,0,X,Y,wide,tall);g.drawImage(field.g.canvas,X,Y,wide,tall,X,Y,wide,tall)}
  for(let j=y0;j<=y1+1;j++)heat.fill(0,j*W+x0,j*W+x1+2);
}
C.openingLens={lens,ride,textures,plume};
})();
