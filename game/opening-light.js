// Light, weather, metal and performers for the cold open. Every layer is drawn
// at the size it is shown, so the whole film sits on one pixel grid.
(() => {
'use strict';
const C=CTL,{surface,box,clamp,cached,cast}=C.openingArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,hypot}=Math;
const {makeRng:rng,noise}=C.countyArt;
const mix=(a,b,n)=>a+(b-a)*n;
const ramp=(t,a,b)=>{const n=clamp((t-a)/(b-a));return n*n*(3-2*n)};
const rgb=hex=>[hex>>16&255,hex>>8&255,hex&255];
const pack=hex=>0xff000000|(hex&255)<<16|hex&0xff00|hex>>16;
const css=(hex,a)=>'rgba('+rgb(hex)+','+a+')';
const bayer=Float32Array.from([0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],v=>(v+.5)/16);
const grain=(x,y)=>bayer[(y&3)*4+(x&3)];

// Paint a picture pixel by pixel, a few rows at a step.
function* etch(w,h,color){
  const g=surface(w,h),W=g.canvas.width,H=g.canvas.height,rows=ceil(9000/W);
  const img=g.createImageData(W,H),px=new Uint32Array(img.data.buffer);
  for(let y=0,p=0;y<H;y++){
    for(let x=0;x<W;x++)px[p++]=color(x,y,W,H);
    if(y%rows===rows-1)yield;
  }
  g.putImageData(img,0,0);
  return g.canvas;
}
function finishAll(it){let r;while(!(r=it.next()).done);return r.value}
const image=(w,h,color)=>finishAll(etch(w,h,color));
// Ordered dithering spreads a whole sunrise across the pixel grid.
function gradient(w,h,stops,steps=52){
  const tones=[];
  for(let i=0;i<=steps;i++){
    const at=i/steps,k=max(1,stops.findIndex(([v])=>v>=at)),[a,from]=stops[k-1],[b,to]=stops[k];
    const n=clamp((at-a)/((b-a)||1)),[r,g,c]=rgb(from).map((v,j)=>round(mix(v,rgb(to)[j],n)));
    tones.push(pack(r<<16|g<<8|c));
  }
  return image(w,h,(x,y,W,H)=>tones[min(steps,floor(y/max(1,H-1)*steps+grain(x,y)))]);
}
// Soft light adds to whatever it falls on.
function glow(g,x,y,r,color,alpha=1,curve=2.3){
  if(alpha<=.004||r<2)return;
  const size=r<20?16:r<60?40:96,[cr,cg,cb]=rgb(color);
  const cv=cached(['light',size,color,curve].join(),()=>image(size*2,size*2,(px,py)=>{
    const a=max(0,1-hypot(px+.5-size,py+.5-size)/size)**curve;
    return (a*255+grain(px,py)|0)<<24|cb<<16|cg<<8|cr;
  }));
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=min(1,alpha);g.imageSmoothingEnabled=true;
  g.drawImage(cv,x-r,y-r,r*2,r*2);g.restore();
}
// Beams through haze: soft across, fading along, slowly turning.
function rays(g,x,y,reach,t,color,alpha,n=12,open=.075,seed=0){
  if(alpha<=.004)return;
  const R=224,cv=cached(['rays',color,n,open,seed].join(),()=>{
    const r=rng(900+seed+n),turn=new Float32Array(1024),[cr,cg,cb]=rgb(color);
    for(let i=0;i<n;i++){
      const a=(i+r()*.7)/n*1024,wide=open*163*(.45+r()*1.1),power=.35+.65*r();
      for(let j=-4*wide|0;j<=4*wide;j++)turn[(a+j+4096|0)%1024]+=power*Math.exp(-((j/wide)**2));
    }
    return image(2*R,2*R,(px,py)=>{
      const dx=px+.5-R,dy=py+.5-R,d=hypot(dx,dy)/R;
      if(d>=1)return 0;
      const a=min(1,turn[(Math.atan2(dy,dx)/(2*PI)*1024+1024|0)%1024])*(1-d)**1.35*min(1,d*7);
      return (a*255+grain(px,py)|0)<<24|cb<<16|cg<<8|cr;
    });
  });
  g.save();g.globalCompositeOperation='screen';g.imageSmoothingEnabled=true;g.translate(x,y);
  g.rotate(.035*t);g.globalAlpha=min(1,alpha*(1.15+.2*sin(t*1.7)));g.drawImage(cv,-reach,-reach,reach*2,reach*2);
  g.restore();
}
// A shaft from a lamp, soft at its edges and gone before it reaches the floor.
function shaft(g,x,y,X,Y,wide,color,alpha){
  if(alpha<=.004)return;
  const f=g.createLinearGradient(x,y,X,Y);
  f.addColorStop(0,css(color,.9));f.addColorStop(.5,css(color,.34));f.addColorStop(1,css(color,.03));
  g.save();g.globalCompositeOperation='screen';g.fillStyle=f;
  for(const [k,power] of [[1,.3],[.72,.3],[.42,.4]]){
    g.globalAlpha=alpha*power;g.beginPath();g.moveTo(x-1,y);g.lineTo(x+1,y);g.lineTo(X+wide*k,Y);g.lineTo(X-wide*k,Y);g.fill();
  }
  g.restore();
}
// A bright source smears sideways, as it would through a widescreen lens.
function flare(g,x,y,length,power,color=0xffe7ae){
  if(power<=.01)return;
  const f=g.createLinearGradient(x-length,0,x+length,0);
  for(const [at,a] of [[0,0],[.3,.1],[.46,.5],[.5,1],[.54,.5],[.7,.1],[1,0]])f.addColorStop(at,css(color,a));
  g.save();g.globalCompositeOperation='screen';g.fillStyle=f;
  for(const [thick,a] of [[1,.42],[3,.24],[7,.12]]){g.globalAlpha=min(1,a*power);g.fillRect(x-length,round(y)-(thick>>1),length*2,thick)}
  g.restore();
}
// The low sun swells and shimmers toward the horizon.
const flame=[0xfffdf0,0xfff8cf,0xffefa0,0xffdf74,0xffca55,0xffae43,0xff8c3c,0xf66a41,0xdb4b4c].map(pack);
const disc=(R,heat)=>cached(['disc',R,heat].join(),()=>image(2*R+1,2*R+1,(x,y)=>{
  const d=hypot(x-R,y-R);
  if(d>R+.3)return 0;
  return flame[clamp(floor((y/(2*R))**1.25*heat*8+.55*grain(x,y)+(d/R)**6*.6),0,8)];
}));
function sun(g,x,y,r,t,heat=1){
  if(r<1)return;
  const R=max(1,round(r)),cv=disc(R,heat),X=round(x)-R,Y=round(y)-R,still=round(R*.9);
  g.drawImage(cv,0,0,2*R+1,still,X,Y,2*R+1,still);
  for(let i=still;i<=2*R;i++){
    const u=(i-still)/(2*R-still);
    g.drawImage(cv,0,i,2*R+1,1,X+round(heat*u*2.1*sin(i*.55+t*4.6)+u*sin(i*.21-t*3)),Y+i,2*R+1,1);
  }
}
// Cumulus with the sun beneath it. The belly burns and the crown stays dark.
function cumulus(g,x,y,k,tones,seed){
  const r=rng(seed),lumps=[];
  for(let i=0;i<15;i++){
    const a=r()*2-1,d=(1-abs(a)**1.6)*(9+10*r())+3.5;
    lumps.push([a*56,-d*(.4+.25*r()),d*(1.2+r()*.6),d]);
  }
  tones.forEach((c,j)=>{
    const up=[0,1.6,4,8.5][j],trim=[0,.4,1.4,3.4][j];
    for(const [dx,dy,rx,ry] of lumps)if(ry>trim+1)C.openingArt.oval(g,c,x+(dx-j*.7)*k,y+(dy-up)*k,max(1,(rx-trim*1.5)*k),max(1,(ry-trim)*k));
    if(j<3)C.openingArt.oval(g,c,x-j*k,y-(up+.5)*k,(66-j*13)*k,max(1,(2.6-j*.5)*k));
  });
  for(let j=0;j<7;j++)box(g,tones[j%3],x+(r()-.5)*150*k,y+(r()-.35)*9*k,(8+r()*26)*k,1);
}
// Distance fades toward the sky. Each ridge keeps a lit crest.
function ridge(g,w,line,fill,crest,trees,seed){
  const r=rng(seed);
  for(let x=0;x<w;x++){
    const y=round(line(x));
    box(g,fill,x,y,1,g.canvas.height-y);
    if(r()<trees){const n=2+floor(r()*4);for(let i=0;i<n;i++)box(g,fill,x-(i>>1),y-n+i,(i>>1)*2+1,1)}
    else if(crest&&r()<.86)box(g,crest,x,y);
  }
}
function fog(g,w,y,deep,color,alpha){
  if(!(deep>0&&alpha>0))return;
  const f=g.createLinearGradient(0,y-deep,0,y+deep);
  f.addColorStop(0,css(color,0));f.addColorStop(.5,css(color,alpha));f.addColorStop(1,css(color,0));
  g.save();g.globalCompositeOperation='screen';g.fillStyle=f;g.fillRect(0,round(y-deep),w,round(deep*2));g.restore();
}
function vignette(g,w,h,power=.5){
  // Corners darken along an ellipse. The clear middle costs nothing to draw.
  const cv=cached(['vignette',w,h,power].join(),()=>image(w,h,(x,y)=>{
    const d=hypot(x/w-.5,y/h-.5)*1.99,u=clamp((d-.6)/.82);
    return (255*power*u*(.55+.45*u)+grain(x,y)|0)<<24|0x160309;
  }));
  g.drawImage(cv,0,0);
}
function veil(g,color,alpha,w,h){
  if(alpha<=0)return;
  g.globalAlpha=min(1,alpha);box(g,color,0,0,w,h);g.globalAlpha=1;
}

// Dust is one soft body with a lit crown and a shaded belly. It thins by
// losing pixels from its edges, never by turning to glass.
const sizes=[4,5,7,9,12,16,21,28,37,49,65,86,114,150,200,266,350];
const puff=(n,kind,age,tones)=>cached(['puff',n,kind,age,tones].join(),()=>{
  const r=rng(71+kind*29),balls=[[.5,.56,.27]],ink=tones.map(pack);
  for(let i=0;i<6+floor(n/70);i++){
    const a=r()*2*PI,d=.12+.15*r();
    balls.push([.5+cos(a)*d*1.3,.57+sin(a)*d*.9,.13+.1*r()]);
  }
  const holes=age/6;
  return image(n,n,(x,y)=>{
    const u=(x+.5)/n,v=(y+.5)/n;
    let sum=0,nx=0,ny=0,top=0;
    for(const [a,b,R] of balls){
      const dx=(u-a)/R,dy=(v-b)/R,q=1-dx*dx-dy*dy;
      if(q>0){const z=sqrt(q)*R,w=Math.exp(z*17);sum+=w;nx+=dx*w;ny+=dy*w;top=max(top,z)}
    }
    if(!sum)return 0;
    nx/=sum;ny/=sum;
    const wisp=noise(u*30,v*30,5,kind)*.6+noise(u*30,v*30,2.2,kind+9)*.4;
    if(top*3.4+wisp*.75-(1-v)*.1+(grain(x,y)-.5)*.1<.16+holes*1.25)return 0;
    const light=.47-nx*.2-ny*.36+(.5-v)*.42+(wisp-.5)*.24;
    return ink[clamp(floor(light*ink.length+(grain(x,y)-.5)*.9),0,ink.length-1)];
  });
});
function dust(g,tones,x,y,size,age,kind=0){
  if(size<3||age>=1)return;
  let i=0;while(i<sizes.length-1&&sizes[i+1]<=size*1.12)i++;
  const s=sizes[i],n=fine()?s:min(s,65),big=n>140,cv=puff(n,abs(kind)%(big?2:4),big?2*floor(clamp(age)*3.4):floor(clamp(age)*6),tones);
  g.drawImage(cv,round(x-s/2),round(y-s/2),s,s);
}
// Each turn of a feather is drawn once and kept.
function feather(g,x,y,k,a,pale,shade){
  const turns=40,n=((round(a/(2*PI)*turns)%turns)+turns)%turns,R=ceil(k*1.4)+1;
  const cv=cached(['feather',k,n,pale,shade].join(),()=>{
    const q=surface(2*R+1,2*R+1),c=cos(n/turns*2*PI),s=sin(n/turns*2*PI);
    for(let i=-k;i<=k;i++){
      const u=i/k,bend=u*u*k*.35,wide=(1-abs(u)**2.2)*k*.42;
      for(let j=-wide;j<=wide;j+=.8)box(q,j<0?pale:shade,R+c*i-s*(j+bend),R+s*i+c*(j+bend));
    }
    return q.canvas;
  });
  g.drawImage(cv,round(x)-R,round(y)-R);
}

// Colour a finished sculpt for its scene. Shadows and lights take their own
// tint, then each lamp catches the edge of the outline that faces it.
function grade(film,look){
  const {raw,z,n,window:[u0,v0,u1,v1]}=film;
  let x0=u1,x1=u0,y0=v1,y1=v0;
  for(let y=v0;y<v1;y++)for(let x=u0,p=y*n+u0;x<u1;x++,p++)if(raw[p]){
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  }
  if(x1<x0){x0=u0;x1=u0;y0=v0;y1=v0}
  const w=x1-x0+1,h=y1-y0+1,g=surface(w,h),img=g.createImageData(w,h),out=new Uint32Array(img.data.buffer);
  const shade=look.shade||[1,1,1],light=look.light||shade,fade=look.fade;
  const lamps=(look.rim||[]).map(({from:[dx,dy],color,width,power=1,inner=.55})=>{
    const steps=[],hops=[];
    for(let i=1;i<=width;i++){const a=round(dx*i),b=round(dy*i);steps.push([a,b]);hops.push(b*n+a)}
    return {steps,hops,color:rgb(color),power,inner,width};
  });
  const edge=max(0,...lamps.map(l=>l.width))+1;
  for(let y=y0,o=0;y<=y1;y++)for(let x=x0,p=y*n+x0;x<=x1;x++,p++,o++){
    const c=raw[p];
    if(!c)continue;
    const inside=x>=u0+edge&&x<u1-edge&&y>=v0+edge&&y<v1-edge;
    let r=c&255,q=c>>>8&255,b=c>>>16&255;
    const v=clamp((r*.32+q*.56+b*.12)/255*1.12-.04),k=v*v*(3-2*v);
    r*=mix(shade[0],light[0],k);q*=mix(shade[1],light[1],k);b*=mix(shade[2],light[2],k);
    if(fade){const f=fade((x-u0)/((u1-u0)||1),(y-v0)/((v1-v0)||1))+(grain(x,y)-.5)*.1;r*=f;q*=f;b*=f}
    for(let j=0;j<lamps.length;j++){
      const {steps,hops,color,power,inner,width}=lamps[j],depth=z[p];
      let hit=0;
      for(let i=0;i<hops.length;i++){
        // A crop is not an edge.
        if(!inside){const X=x+steps[i][0],Y=y+steps[i][1];if(X<u0||X>=u1||Y<v0||Y>=v1)break}
        const e=p+hops[i];
        if(!raw[e]){hit=1-i/width;break}
        if(depth>-900&&z[e]>-900&&depth-z[e]>13){hit=(1-i/width)*inner;break}
      }
      if(!hit)continue;
      const a=power*(hit>.62?1:hit>.3?.72:.34+.2*(grain(x,y)>.5));
      r=mix(r,color[0],a);q=mix(q,color[1],a);b=mix(b,color[2],a);
    }
    out[o]=0xff000000|min(255,b)<<16|min(255,q)<<8|min(255,r);
  }
  g.putImageData(img,0,0);
  return {cv:g.canvas,x:x0,y:y0,n};
}

// A roll is one performance: every pose of one bird through one lens. Poses are
// sculpted in short steps between frames. If one is late, the nearest
// finished pose covers for it, so the cut never waits.
// Held weakly: once a shot is over, its poses can go.
const rolls=new Map();
function roll(id,name,size,pose,looks){
  // A slow device sculpts at two thirds of the size and scales up.
  const c=fine()?1:1.5,n=clamp(round(size/c/2)*2,24,1100),key=[id,name,n].join();
  const kept=rolls.get(key)?.deref();
  if(kept)return kept;
  looks=(Array.isArray(looks)?looks:[looks]).map(look=>({...look,rim:look.rim?.map(l=>({...l,width:max(1,round(l.width/c))}))}));
  const set=[],now={};
  function* make(i){
    if(set[i])return;
    const opt={span:118,pivot:.885,elevation:.06,shadow:false,...pose(i),resolution:n};
    if(opt.eyes)opt.anchors={};
    const film=yield* C.sdf.bake(opt.build?opt.build(opt):C.sculpt(cast[id],opt),opt);
    const done=looks.map(look=>grade(film,look));
    if(opt.eyes){
      const cam=C.sdf.camera(opt.yaw??0,opt.elevation),k=n/opt.span;
      done.eyes=opt.anchors.eyes.map(v=>cam(v)).map(([x,y])=>[(n*.5+x*k)*c,(n*opt.pivot+y*k)*c]);
    }
    set[i]=done;now.pivot=opt.pivot;
  }
  function at(i){
    if(set[i])return set[i];
    let near;
    set.forEach((v,j)=>{if(near===undefined||abs(j-i)<abs(near-i))near=j});
    if(near===undefined){for(const _ of make(i));near=i}
    return set[near];
  }
  const it={size:n*c,at,make,eyes:i=>at(i).eyes,
    // Stand the bird with its feet at x, y.
    draw(g,i,x,y,look=0,k=1){
      if(!(k>0))return at(i)[look];
      k*=c;
      const f=at(i)[look],s=n*k;
      if(k===1)g.drawImage(f.cv,round(x-n/2)+f.x,round(y-n*now.pivot)+f.y);
      else g.drawImage(f.cv,round(x-s/2+f.x*k),round(y-s*now.pivot+f.y*k),round(f.cv.width*k),round(f.cv.height*k));
      return f;
    },
    // Poses in the order they should be prepared. The rest can wait.
    jobs:(order,later=false)=>order.map(i=>({later,step:()=>make(i)}))};
  rolls.set(key,new WeakRef(it));
  return it;
}
// Everyone in the stands is a real, very small chicken.
const fanCast=[{color:0,sex:'H',comb:1},{color:3,sex:'R',comb:2,tail:1},{color:1,sex:'H',comb:0},{color:2,sex:'H',comb:1},
  {color:0,sex:'R',comb:0,tail:1},{color:3,sex:'H',comb:1,stripe:1},{color:1,sex:'R',comb:2,tail:0}];
function* seatFans(px,looks,yaw=0){
  const set=[];
  for(const [i,bird] of fanCast.entries())for(let pose=0;pose<3;pose++){
    const opt={resolution:px,span:104,pivot:.86,elevation:.12,yaw:yaw+(i%3-1)*.28,keyline:0xff1c1026,shadow:false,
      motion:{rise:[0,2,7][pose],feet:0,pitch:0,spread:[.05,.7,1.25][pose],bank:0,dip:[.05,-.1,-.24][pose],look:0,tilt:(i%2-.5)*.16,tuck:0,gape:[0,1,3][pose]}};
    const film=yield* C.sdf.bake(C.sculpt(bird,opt),opt);
    looks.forEach((look,k)=>{((set[k]??=[])[i]??=[])[pose]=grade(film,look)});
  }
  return set;
}

// The cup is turned on a lathe and stored as surface directions, so moving
// lamps slide across the gold at any zoom.
const metals={
  1:[0x2b0c14,0x521a16,0x833414,0xb65812,0xdc7e12,0xf6a522,0xffc940,0xffe170,0xfff2ab,0xfffce2,0xffffff],
  2:[0x1c0614,0x350a1d,0x560f25,0x7e162b,0xa82131,0xcc3437,0xe85544,0xff8560,0xffc09a,0xffeede],
  3:[0x0d0713,0x180c1f,0x26132c,0x371c38,0x4b2843,0x65394e,0x8a5460,0xb98078,0xf0c6a4],
  4:[0x3b2032,0x64384a,0x92596a,0xb98078,0xd8a78c,0xeccaa6,0xf8e3c2,0xfff5de,0xffffff]
};
for(const k in metals)metals[k]=metals[k].map(pack);
const relic={k:0,busy:null};
function* forge(k){
  const W=ceil(196*k),H=ceil(200*k),cx=W/2,base=H-ceil(14*k),N=W*H;
  const nx=new Float32Array(N),ny=new Float32Array(N),z=new Float32Array(N).fill(-1e9),mat=new Uint8Array(N);
  const ce=cos(.15),se=sin(.15);
  function put(X,Y,Z,a,b,c,m){
    const front=c*ce+b*se;
    if(front<=0)return;
    const row=round(base-(Y*ce-Z*se)*k),col=round(cx+X*k);
    if(row<0||row>=H||col<0||col>=W)return;
    const p=row*W+col,d=Z*ce+Y*se;
    if(d<=z[p])return;
    z[p]=d;nx[p]=a;ny[p]=b*ce-c*se;mat[p]=m;
  }
  function* lathe(line,m,flute=0,count=0){
    const slope=line.map(([r,y],i)=>{
      const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;
      return [(b[1]-a[1])/l,-(b[0]-a[0])/l];
    });
    for(let i=1;i<line.length;i++){
      const [r0,y0]=line[i-1],[r1,y1]=line[i],steps=ceil(hypot(r1-r0,y1-y0)*k*1.4)+1;
      for(let s=0;s<=steps;s++){
        const u=s/steps,r=mix(r0,r1,u),y=mix(y0,y1,u),a=mix(slope[i-1][0],slope[i][0],u),b=mix(slope[i-1][1],slope[i][1],u);
        const turn=.75/(r*k+.6);
        for(let f=-PI;f<PI;f+=turn){
          const S=sin(f),K=cos(f),w=flute&&flute*sin(f*count),l=1/hypot(a,b,w);
          put(r*S,y,r*K,(a*S+w*K)*l,b*l,(a*K-w*S)*l,m);
        }
      }
      yield;
    }
  }
  const arc=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  yield* lathe([[62,0],[62,9]],3);yield* lathe([[62,9],[59,11]],1);yield* lathe([[59,11],[53,12]],3);
  yield* lathe([[52,12],[51,33]],2);
  yield* lathe(arc(8,u=>[52+3*sin(u*PI),14+3*u]),1);yield* lathe(arc(8,u=>[51+4*sin(u*PI),32+5*u]),1);
  yield* lathe([[51,37],[31,38]],4);
  yield* lathe(arc(14,u=>[31-24*sin(u*PI/2)**.8,38+22*u**1.7]),1);
  yield* lathe(arc(12,u=>[7+7*sin(u*PI),59+11*u]),1,.35,10);
  yield* lathe(arc(22,u=>[7+37*sin(u*PI/2)**.85,70+34*u**1.35]),1,.42,18);
  yield* lathe(arc(8,u=>[44+3.4*sin(u*PI),103+6*u]),1);
  yield* lathe([[44,109],[38,104],[20,100]],1);
  yield* lathe(arc(64,u=>{const v=-cos(u*PI);return [27.5*sqrt(max(0,1-v*v))*(1-.13*v),133+36*v]}),1);
  // A gilt wing grows from each side of the bowl, five feathers to a wing.
  for(const side of [-1,1])for(let j=0;j<5;j++){
    const turn=1.32-j*.3,long=50-j*6.5,a=[37,93-j*3.4],c=[43+cos(turn)*long*1.05,90-j*3+sin(turn)*long],b=[56+j*1.5,86-j*3.6];
    for(let u=0;u<=1;u+=.3/(k*60)){
      const v=1-u,X=v*v*a[0]+2*v*u*b[0]+u*u*c[0],Y=v*v*a[1]+2*v*u*b[1]+u*u*c[1];
      let tx=v*(b[0]-a[0])+u*(c[0]-b[0]),ty=v*(b[1]-a[1])+u*(c[1]-b[1]);
      const l=hypot(tx,ty);tx/=l;ty/=l;
      const R=5.4*min(1,.55+u*1.4)*sqrt(max(0,1-max(0,(u-.72)/.28)**2));
      for(let q=-R;q<=R;q+=.6/k){
        const n=q/(R||1),e=sqrt(max(0,1-n*n)),rib=abs(n)<.13?-.5:0;
        put(side*(X-ty*q),Y+tx*q,e*2.6+j*1.5-2,side*(-ty*n+rib*-ty),tx*n+rib*tx,e*.9+.1,1);
      }
    }
    yield;
  }
  return {W,H,cx,base,nx,ny,mat,k};
}
function* readyRelic(k){
  if(relic.k>=k*.96)return;
  Object.assign(relic,yield* forge(k));
}
const table=new Float32Array(4096),dull=new Float32Array(4096);
function shine(lamps,warm,t){
  for(let j=0,p=0;j<64;j++)for(let i=0;i<64;i++,p++){
    const a=(i-31.5)/31,b=(j-31.5)/31,c=sqrt(max(0,1-a*a-b*b)),x=2*c*a,y=2*c*b,z=2*c*c-1;
    // The bowl is reflected as a dark floor, a bright crowd and a deep roof.
    const edge=y+.16+.1*x*x;
    let v=.43+.17*Math.tanh(edge*4)-.15*Math.exp(-((edge/.1)**2))+.09*Math.exp(-(((edge-.22)/.1)**2))+.16*max(0,-y-.45);
    let d=.14+.14*b+.1*c;
    for(const [lx,ly,lz,power] of lamps){
      const m=max(0,x*lx+y*ly+z*lz),s=m**5;
      v+=power*(.07*m*m+.1*s+.62*s**8);d+=power*(.17*max(0,a*lx+b*ly+c*lz)+.13*s**4);
    }
    v+=.1*(1-c)**2;
    table[p]=v*warm;dull[p]=d*warm;
  }
}
let plate;
// x is the center, y is the floor and q is pixels per unit.
function cup(g,x,y,q,lamps,warm=1,t=0){
  if(!relic.k){for(const _ of readyRelic(q));}
  const {W,H,cx,base,nx,ny,mat,k}=relic,w=g.canvas.width,h=g.canvas.height,s=k/q;
  if(!plate||plate.w!==w||plate.h!==h){const c=surface(w,h);plate={w,h,g:c,img:c.createImageData(w,h)}}
  shine(lamps,warm,t);
  const px=new Uint32Array(plate.img.data.buffer);
  const x0=max(0,ceil(x-cx/s)),x1=min(w,floor(x+(W-cx)/s)),y0=max(0,ceil(y-base/s)),y1=min(h,floor(y+(H-base)/s));
  if(x1<=x0||y1<=y0)return;
  for(let Y=y0;Y<y1;Y++){
    const row=floor((Y-y)*s+base)*W;
    for(let X=x0,o=Y*w+x0;X<x1;X++,o++){
      const p=row+floor((X-x)*s+cx),m=mat[p];
      if(!m){px[o]=0;continue}
      const e=clamp(floor(ny[p]*31+32),0,63)*64+clamp(floor(nx[p]*31+32),0,63),ink=metals[m];
      px[o]=ink[clamp(floor((m===1?table[e]:dull[e])*ink.length+(grain(X,Y)-.5)*.95),0,ink.length-1)];
    }
  }
  plate.g.putImageData(plate.img,0,0,x0,y0,x1-x0,y1-y0);
  g.drawImage(plate.g.canvas,x0,y0,x1-x0,y1-y0,x0,y0,x1-x0,y1-y0);
}

// A quick sculpt on this device decides how fine a grid it can carry.
let pace;
function speed(){
  if(pace===undefined){
    const opt={resolution:72,span:118,pivot:.885,elevation:.05,yaw:1};
    for(let i=0;i<6;i++){
      const start=performance.now();
      for(const _ of C.sdf.bake(C.sculpt(cast[0],opt),opt));
      pace=min(pace??1e9,performance.now()-start);
    }
  }
  return pace;
}
const fine=()=>speed()<5.5;
C.openingLight={mix,ramp,css,grain,etch,gradient,glow,rays,shaft,flare,sun,cumulus,ridge,fog,vignette,veil,
  dust,feather,roll,seatFans,readyRelic,cup,fine,speed};
})();
