// Relight the game's own scenery. The models keep their depth, colours and
// outlines, and only the light on them moves: sun, lamps, windows and water.
(() => {
'use strict';
const C=CTL,A=C.countyArt,{P,hash,noise,iso}=A,B=C.barnArt,L=C.openingLight;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,hypot}=Math;
const clamp=(n,a=0,b=1)=>max(a,min(b,n)),mix=(a,b,n)=>a+(b-a)*n;
const smooth=(a,b,v)=>{const n=clamp((v-a)/(b-a));return n*n*(3-2*n)};
const grain=(x,y)=>{const v=(x*.06711056+y*.00583715)%1*52.9829189;return v-floor(v)};
const surface=(w,h)=>{const c=document.createElement('canvas');c.width=round(w);c.height=round(h);return c.getContext('2d',{willReadFrequently:true})};
const E=PI/6;
// A direction towards the sun: how far round (0 is behind the scene, + to the
// right) and how high, in the axes of the picture: right, down, to the viewer.
function sunAt(turn,high,elevation=E){
  const x=sin(turn)*cos(high),up=sin(high),z=-cos(turn)*cos(high),c=cos(elevation),s=sin(elevation);
  return [x,-up*c+z*s,up*s+z*c];
}
// The light always comes from the upper left. The hour changes how low it is.
const hours={
  dawn:{sun:sunAt(-1.22,.36),base:4.25,key:2.9,cast:1.45,lit:[1.16,.94,.9],shade:[.6,.62,1],ground:.36,sky:[0xffd9c0,0xf6b9b4,0xb9a6d6],windows:.35,mist:.62,mistInk:[255,222,212]},
  noon:{sun:[-.65,-.71,.29],base:4.35,key:3.1,cast:1.5,lit:[1.05,1.03,.96],shade:[.7,.78,.96],ground:.3,sky:[0xd6f6fb,0x9fe0f0,0x6fc4e4],windows:0},
  gold:{sun:sunAt(-1.3,.5),base:4.2,key:3.1,cast:1.5,lit:[1.18,.99,.68],shade:[.66,.6,.84],ground:.36,sky:[0xfff0b8,0xffcf86,0xf0a878],windows:.2},
  dusk:{sun:sunAt(-1.18,.34),base:3.75,key:3.2,cast:1.5,lit:[1.18,.8,.55],shade:[.48,.4,.78],ground:.42,sky:[0xffc478,0xf47f5e,0x8a4a86],windows:1},
  night:{sun:sunAt(-.95,.75),base:3.5,key:2.3,cast:1.1,lit:[.36,.46,.86],shade:[.2,.24,.56],ground:.36,sky:[0x3c5a9a,0x24386e,0x141f48],windows:1,dark:1},
  rain:{sun:sunAt(-.8,.95),base:3.7,key:2.1,cast:.75,lit:[.78,.86,.95],shade:[.56,.63,.82],ground:.18,sky:[0xdfe9ee,0xa9bccd,0x74889f],windows:.7,wet:1},
  rainNight:{sun:sunAt(-.95,.75),base:3.3,key:1.9,cast:.8,lit:[.3,.4,.74],shade:[.17,.21,.48],ground:.24,sky:[0x34508a,0x223464,0x131c40],windows:1,dark:1,wet:1}
};
// Draw a model once and keep everything needed to light it again.
function capture(model,view){
  let d;
  model.draw({...view,depth:v=>d=v});
  return {...d,list:model.list,elevation:view.elevation??E};
}
const channel=(c,i)=>c>>>i&255;
const number=h=>[h>>16&255,h>>8&255,h&255];
function relight(G,name,{lamps=[],extra={},wetness,cloud,paint}={}){
  const m={...hours[name],...extra},{W,H,z,part,nx,ny,nz,tone,colors,list,scale,px,py,cam}=G;
  const [lx,ly,lz]=m.sun,s=sin(G.elevation),c=cos(G.elevation),n=list.length+1;
  const lit=new Float32Array(W*H*3),out=new Uint32Array(W*H),wetAt=new Uint8Array(W*H);
  const leafy=new Uint8Array(n),glint=new Uint8Array(n),pane=new Uint8Array(n);
  const lights=[...lamps],paints=new Set(Object.values(P));
  for(let i=1;i<n;i++){
    const o=list[i-1],k=o.color;
    leafy[i]=k===P.leaf||k===P.moss||k===P.pine||k===P.hay?1:0;
    glint[i]=k===P.iron||k===P.amber||k===P.lake?1:0;
    // Window glass, and the lamps that are already in the scene.
    if(k===P.teal&&o.value===.35)pane[i]=1;
    if((pane[i]&&m.windows>.5)||(o.value>3&&m.windows>.5&&paints.has(k)&&!(k===P.cream&&o.value>5))){
      const [x,y,Z]=cam(o.center);
      const small=clamp(max(...o.radii)/5,.35,1.5),tint=k===P.cream?[255,226,170]:k===P.tile?[255,140,80]:k===P.teal?[110,235,215]:k===P.violet?[205,160,255]:k===P.pink?[255,140,160]:[255,190,96];
      lights.push({x,y,z:Z+(pane[i]?6:0),r:pane[i]?46:26+48*small,power:pane[i]?.75:.35+.8*small,color:pane[i]?[255,176,84]:tint});
    }
  }
  for(const l of lights)if(l.at)[l.x,l.y,l.z]=cam(l.at);
  const near=lights.filter(l=>{l.X=l.x*scale+px;l.Y=l.y*scale+py;l.R=l.r*scale;return l.X>-l.R&&l.X<W+l.R&&l.Y>-l.R&&l.Y<H+l.R});
  // Lamps that crowd together share their bloom, so a full tree still shows its lanterns.
  for(const l of near)l.crowd=near.reduce((n,o)=>n+(hypot(o.X-l.X,o.Y-l.Y)<l.R*.62?1:0),0);
  // Bin the lamps so a pixel only meets the ones that can reach it.
  const cell=32,cols=ceil(W/cell),bins=Array.from({length:cols*ceil(H/cell)},()=>[]);
  for(const l of near)for(let j=max(0,floor((l.Y-l.R)/cell));j<=min(ceil(H/cell)-1,floor((l.Y+l.R)/cell));j++)
    for(let i=max(0,floor((l.X-l.R)/cell));i<=min(cols-1,floor((l.X+l.R)/cell));i++)bins[j*cols+i].push(l);
  // Shadow taps run back towards the sun at every step.
  const flat=hypot(lx,ly),taps=[];
  for(let d=1.1;d<230/flat*.62;d+=d<40?.55:1.1)taps.push([round(lx*d*scale),round(ly*d*scale),lz*d+.5]);
  const up=[0,-c,s],trail=new Set(iso.path);
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
    const Z=z[p];
    if(Z<=-1000)continue;
    const o=part[p];
    let shadow=0;
    for(let j=0;j<taps.length;j++){
      const [a,b,h]=taps[j],Y=y+b,X=x+a;
      if(Y<0||Y>=H||X<0||X>=W)break;
      if(z[Y*W+X]>Z+h&&!(o&&part[Y*W+X]===o&&j<6)){shadow=j<12?1:.86;break}
    }
    // A shadow from a cloud, drifting over everything alike.
    const v=(y+.5-py)/scale/s,wx=(x+.5-px)/scale;
    if(cloud&&!shadow)shadow=cloud(wx,o?v-0:v,x,y);
    let ao=0,rim=0;
    for(const e of [-1,1,-W,W]){const d=(z[p+e]??Z)-Z;if(d>1.8)ao++;if(d<-3.5)rim++}
    let color,N=up,sheen=0,water=0;
    if(o){
      N=[nx[p],ny[p],nz[p]];
      const dot=N[0]*lx+N[1]*ly+N[2]*lz,ramp=list[o-1].color;
      let value=m.base+m.key*max(-.75,dot)-.45*N[1]+tone[p]-shadow*(dot<0?.5:m.cast)-ao*.48-min(2.4,rim*1.3);
      if(glint[o])value+=max(0,-.39*N[0]-.45*N[1]+.79*N[2])**10*1.7*(m.dark?.5:1);
      if(leafy[o])value+=hash(x>>1,y>>1,4)*1.2-.55;
      if(m.wet){let q=max(0,-.3*N[0]-.75*N[1]+.58*N[2]);q*=q;q*=q;q*=q;value+=q*q*2.6}
      const k=clamp((dot+.12)*1.5)*(1-shadow);
      sheen=k;
      const glow=tone[p]>3&&(m.windows>.5||tone[p]>5)&&paints.has(ramp)||pane[o]&&m.windows>.3;
      color=ramp[clamp(floor(value),0,8)];
      if(glow){
        const w=pane[o]?[[255,150,60],[255,196,96],[255,232,160]][min(2,floor(grain(x,y)*1.2+(1-abs(N[0]))*1.6))]:ramp===P.cream?[255,240,190]:number(0).map((_,i)=>min(255,channel(ramp[5],i*8)*1.12+18));
        const t=pane[o]?m.windows:1;
        lit[p*3]=mix(channel(color,0),w[0],t);lit[p*3+1]=mix(channel(color,8),w[1],t);lit[p*3+2]=mix(channel(color,16),w[2],t);continue;
      }
    }else{
      color=colors[p];
      if(!color)continue;
      const drop=s*(v*c-Z);
      water=drop>6.6?1:0;
      sheen=1-shadow;
      const path=trail.has(color);
      if(paint&&!water)color=paint(wx,v,color)??color;
      if(m.wet&&!water){
        const pool=noise(wx,v*.6,26,71)*.7+noise(wx,v*.6,9,72)*.3;
        if(path&&pool>(wetness??.6))water=2;
        else if(path&&pool>(wetness??.6)-.05)color=A.tint(color,.55,.52,.6);
        else if(path)color=A.tint(color,.8,.76,.78);
      }
      const q=1-m.ground*shadow-ao*.05;
      color=A.tint(color,q,q,q);
    }
    wetAt[p]=water;
    // Two tints with a dithered edge between them, so the light stays in steps.
    const t=clamp(floor(sheen*4+grain(x,y)*.9)/4);
    let r=mix(m.shade[0],m.lit[0],t),g=mix(m.shade[1],m.lit[1],t),b=mix(m.shade[2],m.lit[2],t);
    let R1=0,G1=0,B1=0;
    for(const l of bins[floor(y/cell)*cols+floor(x/cell)]){
      const dx=l.X-x,dy=(l.Y-y),dz=(l.z-Z)*scale,d=hypot(dx,dy,dz)||1;
      if(d>l.R)continue;
      const f=(1-(d/l.R)**2)**2,face=max(.12,(N[0]*dx+N[1]*dy+N[2]*dz)/d),e=f*face*l.power;
      R1+=e*l.color[0]/255;G1+=e*l.color[1]/255;B1+=e*l.color[2]/255;
    }
    const sum=max(R1,G1,B1);
    if(sum>.02){const e=floor((1-Math.exp(-sum*1.25))*7+grain(x,y)*.95)/7,k=e/sum*(m.dark?1.05:.42);r+=k*R1;g+=k*G1;b+=k*B1}
    lit[p*3]=channel(color,0)*min(1.5,r);lit[p*3+1]=channel(color,8)*min(1.42,g);lit[p*3+2]=channel(color,16)*min(1.35,b);
  }
  // Still water shows what stands behind it, then the sky.
  const sky=m.sky.map(number);
  for(let y=0,p=0;y<H;y++)for(let x=0;x<W;x++,p++){
    if(z[p]<=-1000)continue;
    let r=lit[p*3],g=lit[p*3+1],b=lit[p*3+2];
    if(wetAt[p]){
      const pool=wetAt[p]===2,Z=z[p],ripple=round((noise(x,y*3,9,5)-.5)*(pool?2:7));
      let hit=0;
      for(let d=1;d<110;d+=.6){
        const Y=y-round(2*s*c*d*scale),X=clamp(x+ripple,0,W-1);
        if(Y<0)break;
        const e=Y*W+X;
        if(part[e]&&z[e]>Z-(1-2*s*s)*d+.6){hit=e;break}
      }
      const q=clamp(floor((1-y/H)*1.6+noise(x*.6,y*3,14,8)*1.7+grain(x,y)*.8),0,2),src=hit?[lit[hit*3],lit[hit*3+1],lit[hit*3+2]]:sky[q];
      const a=pool?(hit?.8:.86):hit?.42:m.dark?.3:name==='noon'?.16:.46;
      r=mix(r,src[0],a);g=mix(g,src[1],a);b=mix(b,src[2],a);
    }
    if(m.mist){
      // Mist lies low, thick over water, and never covers a roof.
      const v=(y+.5-py)/scale/s,h=part[p]?max(0,(z[p]-v*c)*s):0,cloudy=noise(x*.5,y*1.7,46,3)*.65+noise(x,y*2.4,17,4)*.35;
      const a=floor(clamp((cloudy-.4)*2.4+(wetAt[p]?.25:0))*m.mist*clamp(1-h/26)*5+grain(x,y))/5;
      r=mix(r,m.mistInk[0],a*.8);g=mix(g,m.mistInk[1],a*.8);b=mix(b,m.mistInk[2],a*.8);
    }
    out[p]=0xff000000|min(255,b)<<16|min(255,g)<<8|min(255,r);
  }
  const ctx=surface(W,H),img=ctx.createImageData(W,H);
  new Uint32Array(img.data.buffer).set(out);ctx.putImageData(img,0,0);
  // A dithered bloom round each lamp, laid on last.
  if(m.windows>.5)for(const l of near)if(!l.quiet)L.glow(ctx,l.X,l.Y,l.R*(l.bloom??.62),l.color[0]<<16|l.color[1]<<8|l.color[2],(m.dark?.42:.2)*l.power/l.crowd**.85);
  return {ctx,lights:near,mood:m};
}
// Rain in front of everything, with rings where it lands.
function rain(ctx,{power=1,seed=5,ink='#dcecf6',dim=.55}={}){
  const {width:W,height:H}=ctx.canvas,r=A.makeRng(seed);
  ctx.save();ctx.globalAlpha=dim;ctx.fillStyle=ink;
  for(let i=0;i<W*H/2600*power;i++){
    const x=r()*W,y=r()*H,l=8+r()*16;
    for(let j=0;j<l;j++)ctx.fillRect(round(x-j*.28),round(y+j),1,1);
  }
  ctx.restore();
}
window.RW={C,A,B,P,L,iso,hours,sunAt,capture,relight,rain,surface,clamp,mix,smooth,grain,hash,noise,number,shots:{},E};
})();
