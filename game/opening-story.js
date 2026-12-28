// The rest of the story in the cold open: the work at home, the way to the
// stadium, the fall and the morning after. A chick follows the hero through
// all of it, and learns to crow.
(() => {
'use strict';
const C=CTL,{surface,box,oval,stroke,gleam,paste,clamp,model,motes}=C.openingArt;
const {mix,ramp,grain,etch,gradient,glow,rays,shaft,flare,sun,cumulus,ridge,fog,vignette,veil,feather,roll,seatFans,cup}=C.openingLight;
const {lens,ride,plume}=C.openingLens,{masts,bank,heaven}=C.openingRace;
const {fire,steam,smoke,clay,cold,still,jolt,range,sprint,prep,actor,stand,spot,shade,plate,clod,spray,embers,lines,wake}=C.openingRace.kit;
const {makeRng:rng,noise}=C.countyArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot,sqrt,exp}=Math;
const pack=c=>(0xff000000|(c&255)<<16|c&0xff00|c>>16)>>>0;
const inkOf=(ink,v,x,y)=>ink[clamp(floor(v*ink.length+(grain(x,y)-.5)*.9),0,ink.length-1)];

// --- The chick: all head and eyes, with a scrap of the hero's scarf. ---
const tint=s=>s.split(' ').map(v=>pack(parseInt(v,16)));
const fuzz=tint('8a4033 b8662c dc8c30 f5ac3c ffc650 ffdc78 ffeaa4 fff5cc fffde8'),beak=tint('7d3322 a14616 c96013 e87d18 fc9a1c ffb52a ffcb52 ffe07c fff0b4');
const teal=tint('0f2439 12394a 15516c 127598 0998b7 12bbc7 38d4d1 65f4da bbfff9'),blush=tint('c8604a d87050 e88058 f59064 ff9e6e ffaa7a ffb888 ffc89c ffd8b4');
const dark=Array(9).fill(pack(0x281d2d)),glint=Array(9).fill(pack(0xfffff3)),pupil=tint('1b1228 1f1327 26182c 2c1d30 372033 492639 693039 96483e c37249');
function chick({gape=0,dip=0,rise=0,flap=.1,look=0,tilt=0,blink=false,step=0,squash=0}){
  const items=[],unit=[[1,0,0],[0,1,0],[0,0,1]];
  const shape=(color,center,radii,o={})=>items.push({color,center,radii,axes:o.axes||unit,curve:o.curve||0,taper:o.taper||0,value:o.v||0,shine:o.shine??.4});
  const link=(color,a,b,w,h,o={})=>{
    const d=b.map((x,k)=>x-a[k]),axes=C.sdf.axes(d,o.up),m=a.map((x,k)=>x+d[k]*.5);
    if(o.curve)for(let j=0;j<3;j++)m[j]+=axes[1][j]*h*o.curve*.86;
    shape(color,m,[w,h,hypot(...d)*.5],{...o,axes});
  };
  const y=15.5+rise-squash*2,wide=1+squash*.1;
  for(const e of [-1,1]){
    const z=1+e*step*4,up=max(0,e*step)*3+rise*.55;
    link(beak,[e*4.2,1.6+up,z],[e*4,y-7,0],1.1,1.2,{up:[1,0,0]});
    for(let j=-1;j<=1;j++)link(beak,[e*4.2,1.4+up,z-1],[e*4.2+j*2.4,.9+up,z+5-abs(j)],.95,.9,{taper:.2});
  }
  shape(fuzz,[0,y,-1],[12.4*wide,11.2/wide,13.4*wide],{v:-.2});shape(fuzz,[0,y-1.5,4],[10.6,9.6,9.4],{v:.5});
  for(const j of [-1,0,1])link(fuzz,[j*2,y+2,-11],[j*3.4,y+7-abs(j)*1.5,-17],2.6,2.6,{taper:.3,v:.5});
  for(const e of [-1,1])link(fuzz,[e*10.4,y+4,3],[e*(12+13*sin(flap)),y+4-13*cos(flap),-4],3,5.6,{up:[e,0,0],taper:.3,v:-.5});
  shape(teal,[0,y+8.6,2],[9.8,2.7,9.8],{v:-.2});link(teal,[-7.5,y+8.4,6],[-13,y+4,4],2.2,1.3,{taper:-.2,v:.3});link(teal,[-7.5,y+8.4,6],[-11,y+1.5,7],2.1,1.3,{taper:-.2});
  // Head, carried on a neck that throws right back for the crow.
  const cd=cos(dip),sd=sin(dip),cl=cos(look),sl=sin(look),ct=cos(tilt),st=sin(tilt);
  const orient=([X,Y,Z])=>{[X,Y]=[X*ct-Y*st,Y*ct+X*st];[Y,Z]=[Y*cd-Z*sd,Y*sd+Z*cd];return [X*cl+Z*sl,Y,Z*cl-X*sl]};
  const at=[0,y+18,3-dip*-5],hp=(X,Y,Z)=>orient([X,Y,Z]).map((v,k)=>v+at[k]),axes=unit.map(orient);
  shape(fuzz,at,[12.8,12,12.4],{axes,v:.35});
  for(const e of [-1,1])shape(fuzz,hp(e*5.6,-3.6,4),[7,6.4,7.4],{axes,v:.6});
  for(const [x,z,n] of [[-1.6,0,7],[.4,1.5,8.6],[2.2,-.5,6.4]])link(fuzz,hp(x,10,z),hp(x*2.4,10+n,z-3),1.7,1.5,{taper:.5,v:.8});
  for(const e of [-1,1]){
    const basis=C.sdf.axes(orient([e*.6,.12,.79]),orient([0,1,0])),eye=hp(e*6.9,1.2,9.4);
    const put=(m,x,y,z,size)=>shape(m,eye.map((a,k)=>a+x*basis[0][k]+y*basis[1][k]+z*basis[2][k]),size,{axes:basis,shine:0});
    if(blink)for(let j=-3;j<=3;j++)put(dark,j,(j/3)**2*1.5-1,.9,[.8,.7,.9]);
    else{put(dark,0,0,0,[3.7,4.7,1.7]);put(pupil,0,-1.6,.5,[2.7,2.6,1.5]);put(glint,-1.1,1.8,1.5,[1.35,1.4,.7]);put(glint,1.3,-1.5,1.4,[.6,.6,.5])}
    put(blush,e*2.6,-5,.5,[2.6,1.3,1.1]);
  }
  link(beak,hp(0,-3,8),hp(0,-4.4-gape,15),3.2,1.5,{up:orient([0,1,0]),taper:.45,v:-.6});
  if(gape>1)link(pupil,hp(0,-2.9,9),hp(0,-3.6-gape*.4,14),3,gape*.42,{up:orient([0,1,0]),taper:.4});
  link(beak,hp(0,-2.4,8),hp(0,-3.4+gape*.25,16),3.4,1.8,{up:orient([0,1,0]),taper:.46,v:.4,shine:1.2});
  return items;
}
const little=(name,k,pose,looks,over={})=>actor('chick',name,k,72,i=>({build:chick,pivot:.86,elevation:.1,...over,...pose(i)}),looks);
// How a chick crows: a doze, a breath, and everything it has.
const peep=[{},{dip:.12,squash:.6,flap:.3},{dip:.24,squash:1,flap:.7},{dip:-.62,gape:4,rise:1,flap:1.25},{dip:-.78,gape:5.5,rise:3,flap:1.6},{dip:-.7,gape:5,rise:2,flap:1.35},{dip:-.1,gape:1,flap:.4,blink:true}];

// --- Side on, on the move ---
// Ground that repeats. Rows nearer the lens slide by faster.
const wrap=(x,y,W,fx,fy,s)=>{const a=x/W*8-7,v=noise(x/fx,y/fy,1,s);return a>0?v*(1-a)+noise((x-W)/fx,y/fy,1,s)*a:v};
function* soil(w,deep,inks,tone){
  const ink=inks.map(pack),W=w*2;
  return yield* etch(W,deep,(x,y,A,H)=>inkOf(ink,tone(x,y/H,W),x,y));
}
function slide(g,cv,y,s,near=1.4,far=.5,n=16){
  const W=cv.width,H=cv.height,w=g.canvas.width;
  for(let j=0;j<n;j++){
    const a=floor(j*H/n),b=floor((j+1)*H/n),off=round(((s*mix(far,near,(j/n)**1.2))%W+W)%W);
    g.drawImage(cv,0,a,W,b-a,-off,y+a,W,b-a);if(W-off<w)g.drawImage(cv,0,a,W,b-a,W-off,y+a,W,b-a);
  }
}
// Repeat a strip that is as wide as its own period.
function belt(g,cv,x,y){const W=cv.width,o=((round(x)%W)+W)%W;for(let X=o-W;X<g.canvas.width;X+=W)g.drawImage(cv,X,round(y))}
function silhouette(cv,fill,lit,dx,dy){
  const W=cv.width,H=cv.height,g=surface(W,H);g.drawImage(cv,0,0);
  const img=g.getImageData(0,0,W,H),a=new Uint32Array(img.data.buffer),src=a.slice(),F=pack(fill),L=pack(lit),on=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&src[y*W+x]>>>24>99;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)a[y*W+x]=on(x,y)?on(x+dx,y+dy)?F:L:0;
  g.putImageData(img,0,0);return g.canvas;
}
function rainfall(g,t,w,h,n,seed,color,slant=.34,speed=2.6){
  const r=rng(seed);
  g.fillStyle=color;
  for(let i=0;i<n;i++){
    const z=.5+r(),l=h*.07*z,y=((r()*1.3+t*speed*z)%1.3)*h-h*.15,x=((r()*w*1.5-y*slant)%(w*1.3)+w*1.3)%(w*1.3)-w*.1;
    for(let j=0;j<l;j+=3)g.fillRect(round(x-j*slant),round(y+j),1,3);
  }
}

// 3. Rain or shine, before anybody else is up. The chick does what he does.
function rain(w,h){
  const tall=h>w,Y=round(h*(tall?.68:.735)),k=min(h*.47,w*.72),q=min(h/400,w/300),deep=h-Y;
  const look={shade:[.2,.2,.42],light:[.78,.82,1.02],rim:[{from:[-.7,-.8],color:0xc2d4ff,width:max(2,round(h/170))},{from:[.95,-.2],color:0xffb668,width:max(1,round(h/220)),power:.7}]};
  const hero=actor(0,'drill',k,138,i=>({...sprint(0,i,8,{open:0,lean:.2,wing:.16,beat:.2,lift:13,air:7}),profile:true,yaw:1.22,elevation:.1,wind:{phase:i/8*4*PI,power:1.2}}),look);
  const kid=little('drill',k,i=>({step:[1,.2,-1,-.2,0,0][i],rise:[1,4,1,4,9,0][i],flap:[.5,.9,.5,.9,1.7,1.2][i],dip:[.05,-.05,.05,-.05,-.2,.1][i],squash:i===5?1:0,gape:i===4?3:0,blink:i===5,yaw:1.1}),look);
  const back=prep(function*(){
    const W=round(w*1.5),g=surface(W,h);
    paste(g,gradient(W,h,[[0,0x0b1026],[.3,0x1b2748],[.58,0x40527a],[Y/h,0x7d86a0],[1,0x7d86a0]]),0,0);
    for(let i=0;i<7;i++){cumulus(g,(i+.4)/7*W,h*(.16+.09*(i%3)),q*(1.3+.4*(i%2)),['#5d6c94','#3a4870','#243054','#18203e'],30+i);yield}
    ridge(g,W,x=>Y-h*(.09+.05*sin(x*.011)+.02*sin(x*.031)),'#2b3a5e','#6f82ac',.1,3);yield;
    const line=x=>Y-h*(.035+.02*sin(x*.013+2));
    for(const [name,x,s] of [['silo',.2,.9],['barn',.32,1],['mill',.78,.82],['2',.52,.55],['3',.6,.48],['1',.95,.6]]){const cv=silhouette(model(name),0x141a34,0x55678f,-1,-1);paste(g,cv,W*x-76*s*q,line(W*x)+4-125*s*q,152*s*q,150*s*q);yield}
    ridge(g,W,line,'#141a34','#40527c',.3,6);
    // Someone has left a lamp on in the barn.
    const X=W*.32,B=line(X)-26*q;box(g,'#ffb84e',X-4*q,B,8*q,9*q);box(g,'#fff0b8',X-2*q,B+2*q,4*q,5*q);glow(g,X,B+4*q,46*q,0xffa23c,.8);
    return g.canvas;
  });
  const rails=prep(function*(){
    const P=round(110*q),g=surface(P*4,round(h*.2)),H=g.canvas.height;
    for(let i=0;i<4;i++)for(const y of [.24,.56])for(let x=0;x<P;x++){const u=x/P,Y=H*y+sin(u*PI)*3*q+(i%2)*2*q;box(g,'#10142a',i*P+x,Y,1,max(3,5*q));if((x*5+i)%13<9)box(g,'#7186b4',i*P+x,Y)}
    for(let i=0;i<4;i++){box(g,'#10142a',i*P+P*.5-4*q,H*.06,8*q,H);box(g,'#8ea2d0',i*P+P*.5-4*q,H*.06,8*q,1);box(g,'#4a5c88',i*P+P*.5-4*q,H*.06,1,H)}
    return g.canvas;
  });
  const mud=prep(()=>soil(w,deep,[0x0e1022,0x1b1a30,0x2d2740,0x443650,0x614a5e,0x86687a,0xb7a4b8,0xe4ecff],(x,p,W)=>{
    const y=p*deep,wet=wrap(x,y,W,150*q,9*q,5),rut=wrap(x,y,W,70*q,2.6*q,8);
    return wet>.62?.62+.34*(wrap(x,y,W,60*q,1.6*q,2)-.2)*(1.1-p*.7):.46-p*.22+(rut-.5)*.36+(wrap(x,y,W,7*q,2*q,9)-.5)*.2;
  }));
  const weeds=prep(function*(){const W=round(w*1.4),g=surface(W,round(h*.3)),H=g.canvas.height,r=rng(31);for(let i=0;i<46;i++){const c=floor(i/9),x=(c+.5)/5*W+(r()-.5)*w*.12,l=H*(.35+.6*r()),b=(r()-.7)*30*q;stroke(g,'#070816',x,H,x+b*.4,H-l*.6,max(2,round(4*q)));stroke(g,'#070816',x+b*.4,H-l*.6,x+b,H-l,max(1,round(2.4*q)));box(g,'#5a6c9c',x+b,H-l,max(1,q),max(2,3*q))}return g.canvas});
  const go=.92,land=1.4;
  function draw(g,t){
    const s=t*h*1.35,flash=max(0,1-abs(t-1.03)/.09)+.5*max(0,1-abs(t-1.2)/.06),[dx,dy]=jolt(t,3);
    g.save();g.translate(dx,dy);
    paste(g,back.get(),-s*.07,0);if(flash)veil(g,'#c8d8ff',.4*flash,w,Y+4);
    fog(g,w,Y-h*.03,h*.06,0x9fb0d8,.5);
    rainfall(g,t,w,Y+6,60,3,'#6f82b0',.34,1.7);
    belt(g,rails.get(),-s*.5,Y-h*.165);
    slide(g,mud.get(),Y,s,1.5,.55);
    // The puddle he clears and the chick does not.
    const pud=w*(tall?.62:.56)+(1.17-t)*h*1.35*1.02,py=Y+deep*.36;
    oval(g,'#1b2446',pud,py,h*.17,h*.02);oval(g,'#7f96cc',pud-h*.01,py+1,h*.15,h*.013);oval(g,'#dfe9ff',pud+h*.03,py,h*.06,h*.004);
    const jump=clamp((t-go)/(land-go)),up=t>go&&t<land?sin(jump*PI)*.34:0,H={x:w*(tall?.6:.58),y:py+h*.006,k};
    const kt=t-.36,ku=clamp((kt-go)/(land-go)),kup=kt>go&&ku<1?sin(ku*PI)*.17:abs(sin(t*22))*.03,K={x:w*(tall?.2:.27)-max(0,t-1.66)*h*.2,y:py+h*.012,k};
    for(const [p,a,u] of [[K,.13,kup],[H,.3,up]]){g.globalAlpha=.5;oval(g,'#080a1a',p.x,p.y,a*k*(1-u*.6),max(1,a*.13*k));g.globalAlpha=1}
    const kf=kt>go&&ku<1?4:t>1.76&&t<1.95?5:floor(t*22)%4;
    stand(g,kid,kf,K,0,kup);
    stand(g,hero,up?[1,2,2,3][floor(jump*3.99)]:floor(t*18)%8,H,0,up);
    for(let j=0;j<4;j++){const v=t*2.4+j/4;if(!up)spray(g,(v%1)*.5,H.x-.1*k,H.y,k*.8,20+j+floor(v)*5,7,-.7,.8)}
    if(t>land)spray(g,(t-land)*1.4,H.x+.05*k,H.y,k,61,24,-.4,1);
    // It lands squarely in the middle.
    if(t>1.76){const u=t-1.76,r=rng(5);for(let i=0;i<26;i++){const a=PI*(.08+.84*r()),v=(.4+r()*.9)*k*.9,X=K.x+cos(a)*v*u,V=K.y-sin(a)*v*u*2+k*3.4*u*u;if(V<K.y+3)box(g,i%3?'#a9c0f0':'#f2f7ff',X,V,max(1,2*q),max(1,3*q))}}
    // Drops break on everything that is wet.
    const r=rng(9+floor(t*15));g.fillStyle='#c4d4ff';for(let i=0;i<46;i++){const x=r()*w,y=Y+r()*deep;g.fillRect(round(x),round(y),2,1);g.fillRect(round(x+1),round(y-2),1,1)}
    belt(g,weeds.get(),-s*2.1,h*(tall?.68:.66));
    rainfall(g,t+3,w,h,70,8,'#cfdcff',.34,3.4);
    g.restore();
    vignette(g,w,h,.6);veil(g,'#dfe8ff',.7*max(0,1-t/.08),w,h);
  }
  return {draw,jobs:[back,rails,mud,weeds,...hero.jobs([0,2,4]),...kid.jobs([0,1,4]),...hero.jobs([6,1,3,5,7],true),...kid.jobs([5,2,3],true)]};
}

// 4. The hen does not run beside the fence. She runs on top of it.
function harvest(w,h){
  const tall=h>w,k=min(h*.45,w*.7),q=min(h/400,w/300),top=round(h*(tall?.64:.71)),R=round(min(h*.23,w*.36)),sx=w*(tall?.34:.3),sy=h*(tall?.42:.45),P=round(h*.62);
  const look={shade:[.4,.16,.22],light:[1.02,.72,.5],rim:[{from:[-.95,-.25],color:0xfff0b0,width:max(3,round(h/120))},{from:[.3,-1],color:0xffb45a,width:max(2,round(h/190)),power:.8}]};
  const hop=[[-7,.22,.12,0,-.3,.4],[-1,.05,-.05,2,.2,.7],[5,-.05,-.1,9,.52,.95],[7,.02,-.02,12,.1,1],[4,.12,.08,9,.62,.9],[-3,.24,.14,2,0,.6]];
  const hen=actor(1,'rail',k,140,i=>{const [rise,pitch,dip,feet,soar,reach]=hop[i];return {yaw:-1.12,elevation:.04,expression:'focused',wind:{phase:i*1.3,power:1.1},motion:{...still,rise,pitch,dip,feet,soar,reach}}},look);
  const back=prep(function*(){
    const W=round(w*1.3),g=surface(W,h),hz=round(h*(tall?.6:.64));
    paste(g,gradient(W,h,[[0,0x5a2a6a],[.2,0xb0446a],[.38,0xf0705a],[.52,0xffa850],[hz/h,0xffe08c],[1,0xffe08c]]),0,0);
    for(let i=0;i<6;i++){cumulus(g,(i+.3)/6*W,h*(.13+.07*(i%3)),q*(.7+.4*(i%2)),['#ffd884','#ff9a5a','#d8586a','#94407a'],60+i);yield}
    return g.canvas;
  });
  const land=prep(function*(){
    const W=round(w*1.6),g=surface(W,h),hz=h*(tall?.6:.64);
    ridge(g,W,x=>hz-h*(.06+.03*sin(x*.012)),'#c86a52','#ffd27c',.05,3);yield;
    ridge(g,W,x=>hz-h*(.015+.018*sin(x*.017+1)),'#8f4148','#ffb45e',.25,7);
    const cv=silhouette(model('mill'),0x6a2c40,0xffb060,-1,-1);paste(g,cv,W*.7,hz-96*q,122*q,120*q);for(let j=0;j<4;j++){const a=.5+j*PI/2;stroke(g,'#6a2c40',W*.7+61*q,hz-66*q,W*.7+61*q+cos(a)*34*q,hz-66*q+sin(a)*34*q,max(2,round(4*q)))}yield;
    return g.canvas;
  });
  // A field of ripe wheat, in three depths.
  const wheat=(n,tone,lit,low,seed,mass)=>prep(function*(){
    const W=round(w*1.25),g=surface(W,ceil(h*.5)),H=g.canvas.height,r=rng(seed);
    if(mass)for(let x=0;x<W;x++){const y=H*(1-low+.03)+noise(x%W,3,9,seed)*8*q;box(g,mass,x,y,1,H);for(let j=0;j<5;j++)if(r()<.5)box(g,j%2?lit:tone,x,y+r()*H*.5,1,1+floor(r()*3))}
    for(let i=0;i<n;i++){
      const x=r()*W,l=H*(low+r()*.2),b=(r()-.6)*14*q,wide=max(1,round(1.6*q));
      for(const o of [0,-W,W]){
        stroke(g,tone,x+o,H,x+o+b,H-l,wide);
        for(let j=0;j<8;j++){const y=H-l+j*3*q,e=j%2?1:-1;stroke(g,tone,x+o+b,y+2*q,x+o+b+e*3.6*q,y-2*q,max(1,round(2*q)));if(e<0)box(g,lit,x+o+b-3.6*q,y-2*q,max(1,q),max(1,q))}
      }
      if(i%24===23)yield;
    }
    return g.canvas;
  });
  const far=wheat(tall?110:190,'#a85630','#ffe08a',.46,2,'#cf7c3a'),mid=wheat(tall?56:96,'#74302f','#ffc060',.5,4,'#93432f'),near=wheat(tall?14:22,'#2e1226','#d8713c',.72,6);
  function draw(g,t){
    const s=t*P*2,beat=(t*2+.18)%1,arc=sin(PI*clamp((beat-.12)/.8))*.23,[dx,dy]=jolt((t+.09)%.5,2,.12);
    paste(g,back.get(),-w*.15+t*8,0);glow(g,sx,sy,R*3,0xffd070,.8);rays(g,sx,sy,w*.8,t,0xfff0b0,.35,14,.08);sun(g,sx,sy,R,t,.7);
    paste(g,land.get(),-w*.5+s*.05,0);
    belt(g,far.get(),s*.3,h*(tall?.41:.43)+sin(t*3)*2);belt(g,mid.get(),s*.62,h*(tall?.52:.55)+sin(t*3+1)*2);
    // Post, rail, post. One stride to each.
    const x0=w*(tall?.5:.56),y=top;
    for(let i=-2;i<5;i++){
      const X=x0+(i*P+((t*2+.18)%1)*P-P*.0)-P*1+0,wide=round(13*q);
      for(const o of [.13,.3])for(let x=0;x<P;x+=2){const u=x/P,Y=y+h*o*.5+sin(u*PI)*5*q;box(g,'#3a1628',X+x,Y,2,7*q);box(g,'#ffbe62',X+x,Y,2,max(1,q))}
      box(g,'#3a1628',X-wide/2,y,wide,h);box(g,'#ffe098',X-wide/2,y,wide,max(1,round(2*q)));box(g,'#d8713c',X-wide/2,y,max(1,round(2*q)),h);
    }
    const p={x:x0+dx,y:y+2,k},i=beat<.12?0:beat<.24?1:beat<.44?2:beat<.62?3:beat<.86?4:5;
    stand(g,hen,i,p,0,arc);
    const r=rng(3+floor(t*2+.18));if(beat<.5)for(let j=0;j<9;j++){const a=PI*r(),v=(.2+r()*.5)*k*beat*1.6;box(g,j%2?'#ffd98a':'#b5653a',p.x+cos(a)*v+beat*P*.6,p.y-sin(a)*v*.7+beat*beat*k,max(1,2*q),max(1,2*q))}
    for(let i=0;i<5;i++){const v=(t*.8+i*.21)%1;feather(g,p.x+k*(.2+v*.9),p.y-k*(.6-.1*i)+v*k*.3,max(2,round(5*q)),t*5+i,'#ffe6a0','#c86a3a')}
    belt(g,near.get(),s*1.7,h*(tall?.62:.66));
    motes(g,w,h,t+9,70);flare(g,sx,sy,w*.7,.9);
    vignette(g,w,h,.5);veil(g,'#fff2c0',.7*max(0,1-t/.08),w,h);
  }
  return {draw,jobs:[back,land,far,mid,near,...hen.jobs([0,2,4]),...hen.jobs([3,1,5],true)]};
}

// 5. The dragon practises too. There is not much left of the straw.
function kiln(w,h){
  const tall=h>w,k=min(h*.62,w*.68),q=min(h/400,w/300),x=w*(tall?.27:.27),y=round(h*(tall?.66:.72)),mx=w*(tall?.36:.3),my=h*(tall?.34:.36),R=round(min(h*.27,w*.42));
  const looks=[{shade:[.1,.14,.32],light:[.42,.56,.78],rim:[{from:[-.6,-.8],color:0xcfd8ff,width:max(3,round(h/130))}]},
    {shade:[.36,.2,.2],light:[1.2,.95,.6],rim:[{from:[.95,-.1],color:0xffd070,width:max(3,round(h/110))},{from:[-.7,-.7],color:0x9fb0ff,width:max(2,round(h/190)),power:.7}]}];
  const beast=actor(2,'kiln',k,140,i=>({yaw:[1.05,1.05,1.05,1.05,1.05,.5][i],elevation:.02,expression:'focused',wind:{phase:i,power:.6},
    motion:{...still,rise:[0,3,-1,-1.5,-1,0][i],pitch:[0,-.16,.2,.24,.22,.02][i],dip:[.05,-.3,.12,.16,.13,.06][i],spread:[.1,.7,1.1,1.2,1.05,.35][i],gape:[0,2,9,10,9,1][i],look:[0,0,0,.05,-.05,-.42][i]}}),looks);
  const back=prep(function*(){
    const g=surface(w,h);
    paste(g,gradient(w,h,[[0,0x07081e],[.36,0x1c1748],[.62,0x4b2a6c],[.8,0x8a4070],[1,0x8a4070]]),0,0);
    const r=rng(17);for(let i=0;i<110;i++)gleam(g,r()*w,r()*h*.6,r()<.85?.8:1.7);
    glow(g,mx,my,R*2.6,0x9fa8ff,.6);yield;
    // The moon, close enough to have weather.
    paste(g,yield* etch(2*R+1,2*R+1,(X,Y)=>{const d=hypot(X-R,Y-R)/R;if(d>1)return 0;const v=.86-.3*d**3+(noise(X,Y,R*.42,4)-.5)*.5+(noise(X,Y,R*.16,9)-.5)*.2;return inkOf([0x8a82c0,0xa8a2d8,0xc6c4ea,0xdfe0f8,0xf2f3ff,0xffffff].map(pack),v,X,Y)}),mx-R,my-R);
    for(let i=0;i<4;i++){cumulus(g,w*(.1+.3*i),h*(.5+.05*(i%2)),q*(.9+.3*(i%2)),['#8d76b8','#5a4590','#382a68','#241b4a'],80+i);yield}
    ridge(g,w,X=>h*(.68+.05*sin(X*.012+2)+.03*sin(X*.034)),'#1d1440','#6a58a8',.1,5);
    return g.canvas;
  });
  const crag=prep(function*(){
    const g=surface(w,h),line=X=>y+3*sin(X*.09)+noise(X,3,14,2)*7*q-3*q+ramp(X,x+k*.36,x+k*.36+34*q)*h*.1+noise(X,9,5,3)*3*q;
    for(let X=0;X<w;X++){const Y=round(line(X));for(let j=Y;j<h;j++){const v=noise(X,j,13*q,4)*.6+noise(X,j*2,5*q,6)*.4-(j-Y)/h*.9;box(g,v>.56?'#3a2a58':v>.4?'#241a40':'#140e2a',X,j)}box(g,'#8f82cc',X,Y,1,max(1,round(q)));if(X%40===39)yield}
    return g.canvas;
  });
  const posts=(tall?[.62,.8,.96]:[.55,.72,.88]).map((u,i)=>({x:w*u,y:y+h*(.095+.005*i),s:k*(.62-.05*i),at:.66+i*.17}));
  // A straw bird on a pole, with a painted eye.
  const dummy=prep(function*(){
    const n=round(k*.62),g=surface(n,n*1.3),c=n/2,b=n*.52;
    box(g,'#2a1a30',c-n*.03,b,n*.06,n);box(g,'#5a3a50',c-n*.03,b,1,n);
    // Bound in twine, comb of red rag, beak of bent tin. It looks worried.
    const tuft=(X,Y,R,D,m,seed)=>{
      const r=rng(seed);
      for(let i=0;i<m;i++){
        const a=r()*2*PI,v=sqrt(r()),x=X+cos(a)*R*v,y=Y+sin(a)*D*v,l=n*(.05+.07*r()),e=a+(r()-.5)*.9,up=clamp(.62-(y-Y)/D*.42-(x-X)/R*.2+(r()-.5)*.35);
        stroke(g,['#4a2830','#7a4a2c','#ad7030','#d99a40','#f6cc6c','#fff0b0'][floor(up*5.99)],x,y,x+cos(e)*l,y+sin(e)*l*.8+l*.35,max(1,round(n*.016)));
      }
    };
    for(let j=0;j<4;j++)stroke(g,j%2?'#d99a40':'#8a5630',c+n*.2,b-n*.04,c+n*(.42+.02*j),b-n*(.26-.1*j),max(2,round(n*.03)));
    oval(g,'#4a2830',c,b,n*.27,n*.24);oval(g,'#4a2830',c-n*.13,b-n*.28,n*.165,n*.155);
    tuft(c,b,n*.25,n*.22,150,6);tuft(c-n*.13,b-n*.28,n*.145,n*.135,80,7);
    for(const [X,Y,d] of [[-.2,-.44,.05],[-.12,-.47,.06],[-.04,-.44,.05]]){oval(g,'#6a1428',c+n*X,b+n*Y,n*d);oval(g,'#c8323e',c+n*X-1,b+n*Y-1,n*d*.72)}
    for(let j=0;j<5;j++)box(g,j%2?'#e8903a':'#ffc65a',c-n*(.29+j*.016),b-n*(.29-j*.009),n*.035,max(1,n*(.075-j*.017)));
    for(const Y of [-.1,.06]){box(g,'#5a1830',c-n*.265,b+n*Y,n*.53,n*.03);box(g,'#a03048',c-n*.265,b+n*Y,n*.53,1)}
    oval(g,'#f8f0dc',c-n*.17,b-n*.3,n*.05,n*.06);oval(g,'#1b1228',c-n*.185,b-n*.295,n*.027,n*.034);stroke(g,'#1b1228',c-n*.23,b-n*.36,c-n*.13,b-n*.385,max(1,round(n*.014)));
    return g.canvas;
  });
  function draw(g,t){
    const go=.5,off=1.36,heat=clamp((t-go)/.07)*(1-ramp(t,off,off+.14))*(.88+.12*sin(t*66)),[dx,dy]=jolt(t-go,7,.45),burn=posts.map(p=>max(0,t-p.at));
    g.save();g.translate(dx,dy);
    paste(g,back.get(),0,0);if(heat)glow(g,w*.6,y-h*.1,h*.9,0xff6a24,.6*heat);
    paste(g,crag.get(),0,0);
    const flames=[],soot=[];
    posts.forEach((p,i)=>{
      const cv=dummy.get(),b=burn[i],s=p.s*1.1/cv.width*(1),W=cv.width*s,H=cv.height*s,lean=b?sin(b*30)*3*max(0,1-b*2):0;
      if(b<.5){paste(g,cv,p.x-W/2+lean,p.y-H,W,H)}
      else{box(g,'#0d0818',p.x-W*.03,p.y-H*.62,max(2,W*.06),H*.62)}
      if(b)for(let j=0;j<13;j++){const v=(j/13+t*1.9)%1,a=min(1,b*7)*(1-ramp(t,1.9,2.1)*.3);flames.push([p.x+(((j*.618)%1)-.5)*W*.55*(1-v*.6),p.y-H*.58-v*H*.72,W*(.23-.12*v),(1.15-v*.7)*a]);if(j%3===0)soot.push([p.x+v*20*q,p.y-H*(1.2+v*.7),W*(.2+v*.25),.4*a*(1-v*.6)])}
    });
    const X=x+(heat?sin(t*70):0),p={x:X,y:y+4*q,k},i=t<.2?0:t<go?1:t<off+.08?2+floor(t*14)%3:5;
    if(heat||t>go){
      const m=[x+.37*k,y-.45*k],front=clamp((t-go)/.36),last=posts[2],blaze=[];
      for(let j=0;j<48;j++){const v=(j/48+t*2.7)%1;if(v>front)continue;const e=v*1.12;blaze.push([mix(m[0],last.x,e),mix(m[1],last.y-last.s*.62,e)+sin(j*2.1+t*15)*v*.1*k-v*v*.1*k*(j%3),(.05+v*.24)*k,(1-v*.55)*heat])}
      plume(g,soot,smoke,{t,flow:[60,-170],lit:[-6,10,.9],rough:.95,size:54,stretch:1.2});
      plume(g,blaze.concat(flames),fire,{t,flow:[max(200,(last.x-m[0])*2.6),-60],rough:.95,size:40,stretch:2.4,gain:1.05});
      if(heat)glow(g,...m,.5*k,0xffd080,.8*heat);
    }
    beast.draw(g,i,p.x,p.y,0);const lit=max(heat,burn[0]?.32+.1*sin(t*23):0);if(lit){g.globalAlpha=min(1,lit);beast.draw(g,i,p.x,p.y,1);g.globalAlpha=1}
    // A last curl of smoke, and a look to see who noticed.
    if(t>off){const list=range(9).map(j=>{const v=clamp((t-off)*1.6-j*.05);return [x+(.1+v*.16)*k+sin(j+t*4)*4,y-(.5+v*.55+j*.02)*k,(.04+v*.1)*k,.5*(1-v)]});plume(g,list,smoke,{t,flow:[20,-90],lit:[8,4,.8],size:36,melt:.5})}
    embers(g,t,w,h,round(12+44*clamp((t-go)*2)),60,3);
    g.restore();
    veil(g,'#ffcf80',.4*max(0,1-abs(t-go-.03)/.07),w,h);vignette(g,w,h,.6);veil(g,'#e8ecff',.6*max(0,1-t/.08),w,h);
  }
  return {draw,jobs:[back,crag,dummy,...beast.jobs([0,1,2,5]),...beast.jobs([3,4],true)]};
}
// The Golden Egg by night, as a balloon: laid in gold leaf, netted, tethered.
const leaf=[0x521a16,0x833414,0xb65812,0xdc7e12,0xf6a522,0xffc940,0xffe170,0xfff2ab,0xfffce2].map(pack);
let foil;
function gild(g,x,y,r,net=0,heat=0){
  if(!(r>0))return;
  const R=r*1.31,w=ceil(r)*2+1,H=ceil(R)*2+1;
  if(!foil||foil.canvas.width<w||foil.canvas.height<H)foil=surface(max(w,foil?.canvas.width||0),max(H,foil?.canvas.height||0));
  const img=foil.createImageData(w,H),px=new Uint32Array(img.data.buffer),mx=(w-1)/2,my=(H-1)/2;
  for(let j=0,o=0;j<H;j++){
    const v=(my-j)/R,half=r*sqrt(max(0,1-v*v))*(1-.13*v),lat=net&&abs(((v*1.6+4)*2.5)%1-.5)>.5-2.6/r;
    for(let i=0;i<w;i++,o++){
      const a=(i-mx)/(half||1);
      if(abs(a)>=1)continue;
      const nx=a*sqrt(1-v*v),nz=sqrt(max(0,1-nx*nx-v*v)),up=max(0,-.4*nx+.62*v+.67*nz),low=max(0,.25*nx-.85*v+.3*nz);
      let b=.16+.5*up+.55*up**9+.34*low**2+heat;
      if(net&&(lat||abs((Math.asin(clamp(a,-1,1))/PI*7+.5+7)%1-.5)>.44))b-=.24*net;
      px[o]=inkOf(leaf,b,i,j);
    }
  }
  foil.putImageData(img,0,0);g.drawImage(foil.canvas,0,0,w,H,round(x-mx),round(y-my),w,H);
}

// 6. Over the last hill, and there it is. The whole valley has come.
function arrival(w,h,sun){
  const tall=h>w,cx=w*.5,q=min(h/400,w/300),A=w*(tall?.5:.32),rimY=h*(tall?.5:.5),c=A*.2,F=h*(tall?.075:.125),k=min(h*.36,w*.44),hx=w*(tall?.3:.2),hy=h*(tall?.83:.845);
  const sky=prep(function*(){
    const g=surface(w,h),r=rng(12);
    paste(g,gradient(w,h,[[0,0x0a0b2a],[.22,0x231c58],[.4,0x53307c],[.54,0xa84c80],[.64,0xf08468],[1,0xf08468]]),0,0);
    for(let i=0;i<120;i++)gleam(g,r()*w,r()**1.6*h*.44,r()<.86?.8:1.8);
    for(let i=0;i<7;i++){cumulus(g,(i+.2)/7*w,h*(.4+.035*(i%3)),q*(.8+.5*(i%2)),['#ff9a7c','#b8548a','#6a3a86','#3f2868'],90+i);yield}
    return g.canvas;
  });
  const valley=prep(function*(){
    const g=surface(w,ceil(h*1.1)),H=g.canvas.height;
    ridge(g,w,x=>h*(.6-.06*sin(x/w*5+1)-.02*sin(x/w*17)),'#4a2a6c','#c46a8c',.05,3);yield;
    ridge(g,w,x=>h*(.635-.025*sin(x/w*7+3)),'#2c1c50','#7a4a8c',.35,8);yield;
    // The bowl from outside: three tiers of arches, and the light in it.
    const inks=[0x120a2a,0x22143f,0x37205a,0x51317a,0x74488f,0xa0668f,0xdf9a7c,0xffd49a].map(pack),lamp=[0x9a3c24,0xe07a26,0xffb23e,0xffdf86,0xfff6cc].map(pack),seat=[0x4a3280,0x7a5aa8,0xc08ab0,0xffd0a0,0xfff4d8].map(pack);
    const W=ceil(A*2)+2,Y0=floor(rimY-c)-2,deep=ceil(c*2+F*1.25)+4;
    paste(g,yield* etch(W,deep,(X,Y)=>{
      const u=(X-A)/A,y=Y+Y0;
      if(abs(u)>=1)return 0;
      const s=sqrt(1-u*u),back=rimY-c*s,front=rimY+c*s;
      if(y<back)return 0;
      if(y<front){
        const v=(y-back)/(2*c*s),row=sin(v*c*1.9),e=hypot(u/.7,(y-rimY-c*.12)/(c*.52));
        if(e<1)return e<.58?pack(noise(X,Y,3,5)>.5?0x5fae62:0x4a9658):e<.64||e>.94?inks[7]:pack(noise(X,Y,3,2)>.5?0xe0a468:0xc88850);
        if(y-back<2)return inks[7];
        return inkOf(seat,.34+.62*v+.16*row+(noise(X,Y,3.2,3)-.5)*.75-abs(u)*.2,X,Y);
      }
      const p=(y-front)/(F*(.86+.2*s));
      if(p>1)return 0;
      const a=Math.asin(u)/PI+.5,wall=.2+.36*cos((a-.62)*PI)+.1*(1-p),tier=p*3%1,arch=a*(tall?34:46)%1,open=abs(arch-.5)<.31&&tier>.3&&hypot((arch-.5)*1.5,max(0,.62-tier)*1.5)<.47;
      if(p<.035)return inks[7];
      if(open)return inkOf(lamp,.5+.4*tier+(grain(floor(a*(tall?34:46)),floor(p*3))-.5)*.5-.3*(1-s),X,Y);
      return inkOf(inks,wall+(tier<.1?.24:tier>.94?-.16:0)+(noise(X,Y,5,6)-.5)*.1,X,Y);
    }),round(cx-A),Y0);yield;
    // Fields falling away from the hill, with the road down through them.
    ridge(g,w,x=>rimY+c+F*.8+h*.02*sin(x/w*6+.6)-abs(x/w-.5)*h*.1,'#1f1546','#7a4c94',.3,5);yield;
    for(let i=0;i<5;i++)ridge(g,w,x=>rimY+c+F*.8+h*(.05+.045*i*(1+i*.16))+h*.014*sin(x/w*(7+i*2)+i*2),['#1a123e','#161038','#120d32','#0f0b2b','#0c0924'][i],'#4a3272',.12,9+i);
    box(g,'#1b1240',0,h*.98,w,H);
    return g.canvas;
  });
  const road=u=>{const e=u**1.25;return [cx+sin(u*5.4+.3)*w*(.03+.17*u),mix(rimY+c+F*.92,h*(tall?.8:.94),e),mix(1.1,7,u*u)*q]};
  const hill=prep(function*(){
    const g=surface(w,h),line=x=>{const u=(x-hx)/w;return hy+h*.004+h*(tall?.32:.5)*max(0,u-.06)**1.45+h*.1*max(0,-u-.12)},r=rng(4);
    ridge(g,w,line,'#0c0820','#8a5a9c',0,1);yield;
    for(let i=0;i<w*.9;i++){const x=r()*w,l=(3+r()*9)*q,b=(r()-.4)*7*q;stroke(g,'#0c0820',x,line(x)+1,x+b,line(x)-l,1);if(r()<.3)box(g,'#c47a9c',x+b,line(x)-l)}
    return g.canvas;
  });
  const look={shade:[.13,.1,.26],light:[.56,.44,.64],rim:[{from:[.75,-.66],color:0xffd8a0,width:max(2,round(h/150))},{from:[-.7,-.6],color:0x9a86e0,width:max(1,round(h/240)),power:.7}]};
  const hero=actor(0,'crest',k,138,i=>({yaw:PI-.42,elevation:.1,wind:{phase:i*1.6,power:.9},motion:{...still,rise:[0,.8,.4,1.2][i],look:[0,.05,-.95,0][i],pitch:[0,0,0,-.05][i],dip:[0,0,.12,-.16][i],spread:[.05,.08,.06,.2][i]}}),look);
  const kid=little('crest',k,i=>({yaw:PI-.5,...[{},{dip:-.22},{dip:-.3,look:.8},{rise:7,flap:1.6,dip:-.25},{squash:1,flap:.8}][i]}),look);
  function draw(g,t){
    const e=1-(1-clamp(t/2.7))**2.2,crane=(1-e)*h*.11,zoom=ramp(t,3.1,4),z=1+zoom**1.6*1.9,by=mix(h*(tall?.2:.225),sun.y,zoom**1.4),br=mix(min(h*.06,w*.1),sun.r*.887,zoom**2.2),bx=cx+sin(t*.9)*w*.012*(1-zoom);
    g.save();
    if(zoom){g.translate(bx,by);g.scale(z,z);g.translate(-bx,-h*(tall?.2:.225))}
    paste(g,sky.get(),0,-round(crane*.12));
    glow(g,cx,rimY-c*.4-crane*.3,A*1.15,0xffb070,.75);
    const far=round(crane*.38);
    paste(g,valley.get(),0,far);
    // Light stands up out of the bowl and walks about the sky.
    for(let i=0;i<5;i++){const a=(i-2)*.34+.26*sin(t*1.1+i*1.9),X=cx+(i-2)*A*.34;shaft(g,X,rimY+far-c*.2,X+sin(a)*h*.9,rimY+far-cos(a)*h*.8,w*.075,i%2?0xffe2b0:0xc9c4ff,.3)}
    for(let i=0;i<7;i++){const u=(i-3)/3.25,s=sqrt(1-u*u),X=cx+u*A,Y=rimY-c*s*(i%2?-.9:1)+far,up=h*(i%2?.075:.06);stroke(g,'#1a1038',X,Y,X,Y-up,max(1,round(2*q)));bank(g,X,Y-up,h*.042,u*.5,.55)}
    // On every beat, something goes up.
    for(const [at,X,Y,tone,n] of [[.42,.27,.2,0xffd070,34],[1.42,.76,.16,0x7ff0e0,40],[1.92,.16,.3,0xff8a9c,28],[2.92,.86,.3,0xffe6a0,34]]){
      const u=t-at;
      if(u<-.4||u>1.1)continue;
      if(u<0){box(g,'#fff0c0',w*X,mix(rimY,h*Y,1+u/.4),1,3);continue}
      const r=rng(floor(at*100)),R=h*.15*(1-(1-min(1,u*1.5))**3);
      glow(g,w*X,h*Y,R*2.2,tone,.7*max(0,1-u*1.4));
      for(let i=0;i<n;i++){const a=i/n*2*PI+r(),v=.45+.55*r(),X1=w*X+cos(a)*R*v,Y1=h*Y+sin(a)*R*v+u*u*h*.06;if(grain(i,floor(t*22))>u*.9)box(g,i%3?'#'+tone.toString(16).padStart(6,'0'):'#ffffff',X1,Y1,u<.3?2:1,u<.3?2:1)}
    }
    // Lanterns, all the way down.
    for(let i=0;i<64;i++){const u=1-((i/64+t*.022)%1),[X,Y,s]=road(u),j=(grain(i,3)-.5)*s*3.2;box(g,'#0c0820',X+j-s*.4,Y+far*1.3-s*.6,max(1,s),max(1,s*1.2));box(g,i%4?'#ffcf70':'#fff2c0',X+j,Y+far*1.3-s*1.4,max(1,s*.5),max(1,s*.5));if(s>2*q)glow(g,X+j,Y+far*1.3-s,s*4,0xffa040,.5)}
    fog(g,w,rimY+c+F+far,h*.07,0xb070a0,.35);
    g.restore();
    if(!zoom||zoom<.75){
      // Up close: the grass, the wind, and two of them on the way to it.
      const o=round(crane*1.35+zoom**1.5*h*.8);
      paste(g,hill.get(),0,o);
      const jump=t>2.1&&t<2.62?sin((t-2.1)/.52*PI)*.16:0,P={x:hx+w*(tall?.27:.115),y:hy+o+h*(tall?.012:.018),k};
      stand(g,kid,jump?3:t>2.62&&t<2.78?4:t>1.35&&t<2.1?2:1,P,0,jump);
      stand(g,hero,t>1.5&&t<2.5?2:t>2.7?3:floor(t*2)%2,{x:hx,y:hy+o+2,k});
      for(let i=0;i<5;i++){const v=(t*.32+i*.23)%1;feather(g,w*(v*1.2-.1),h*(.7-.16*sin(v*4+i))+o*.4,max(2,round(5*q)),t*3+i,'#e6c0dc','#6a4488')}
    }
    // The biggest egg anyone has ever laid.
    glow(g,bx,by,br*(3.2-zoom*.8),0xffa437,.8);
    if(zoom<.8)for(const s of [-1,1])stroke(g,'#ffdf98',bx+s*br*.5,by+br*.9,bx+s*br*.16,by+br*1.75,1);
    if(zoom<.8){box(g,'#4a1f24',bx-br*.2,by+br*1.75,br*.4,br*.3);box(g,'#ffcf6a',bx-br*.2,by+br*1.75,br*.4,max(1,br*.06))}
    gild(g,bx,by,br,clamp(1.6-zoom*2.2),.1*zoom);
    if(zoom)rays(g,bx,by,w*.8,t*2,0xffe6a4,.5*zoom,16,.07);
    motes(g,w,h,t+4,50);
    vignette(g,w,h,.55*(1-zoom*.5));veil(g,'#fff4d8',.55*zoom**3,w,h);
  }
  return {draw,jobs:[sky,valley,hill,...hero.jobs([0,1,2]),...kid.jobs([1,2,3]),...hero.jobs([3],true),...kid.jobs([4],true)]};
}

// A concrete tunnel. Every pixel knows how far down the wall it is; the light
// and the joints are worked out once per depth and looked up.
const walls=[[0x05040f,0x0b091c,0x14112e,0x211b44,0x342a5e,0x54467e,0x8a7eac,0xd6d2ee],[0x05040f,0x0d0a20,0x181434,0x28204c,0x40346a,0x645690,0x9a92c4,0xe2e4ff],
  [0x07040d,0x1a0a18,0x341022,0x5a182c,0x861f36,0xb63a46,0xe07a6c,0xffd8c0],[0x05040f,0x0a081a,0x100d26,0x1b1638,0x2b234e,0x443a6c,0x6c6496,0xb8b6e0]].map(l=>l.map(pack));
function bore(w,h,{hx=.5,hy=.46,half=1.5,floorY=.62,roof=1.25,f=h>w?h*.62:h*.95}={}){
  const vx=w*hx,vy=h*hy,D=256,N=4*D*16,lut=new Uint32Array(N),zed=Float32Array.from({length:D},(_,i)=>.4*2**(i/40));
  const at=(x,y,z)=>({x:vx+x*f/z,y:vy+(floorY-y)*f/z,k:f/z});
  const map=prep(function*(){
    const m=new Uint16Array(w*h);
    for(let j=0,o=0;j<h;j++){
      for(let i=0;i<w;i++,o++){
        const dx=(i+.5-vx)/f,dy=(j+.5-vy)/f,zf=dy>0?floorY/dy:1e9,zr=dy<0?roof/-dy:1e9,zw=half/max(1e-6,abs(dx)),z=min(zf,zr,zw,33);
        let kind,tone,n;
        if(z===zf){const X=dx*z;kind=0;n=noise(X*26,z*15,9,4);tone=n>.66?3:abs(abs(X)-1.1)<.04?2:n>.42?1:0}
        else if(z===zr){kind=3;tone=abs(dx*z)<.2?3:abs(dx*z)<.24?2:0}
        else{const Y=floorY-dy*z,row=Y*7;kind=Y<.34?2:1;tone=kind===2?Y>.31||Y<.03?2:abs(Y-.17)<.05?3:0:row%1<.11?2:floor(row)%2}
        m[o]=(kind*D+clamp(round(Math.log2(z/.4)*40),0,D-1))*16+tone*4+clamp(floor(grain(i,j)*4),0,3);
      }
      if(j%24===23)yield;
    }
    return m;
  });
  let img,back;
  // `light(z)` is what reaches a point z ahead of the lens; s is how far we have walked.
  function draw(g,s,light){
    if(!back){back=surface(w,h);img=back.createImageData(w,h)}
    for(let i=0;i<D;i++){
      const z=zed[i],u=z+s,a=light(z),rib=((u%3)+3)%3<.24;
      for(let kind=0;kind<4;kind++)for(let tone=0;tone<4;tone++){
        let v=a*[.92,1,1.05,.62][kind];
        if(kind===1){v*=rib?1.3:tone===2||((u*1.7+(tone===1?.5:0))%1+1)%1<.07?.66:1;if(rib&&((u%3)+3)%3>.19)v*=.45}
        else if(kind===2){v*=tone===2?1.5:tone===3?((u*1.4)%1+1)%1<.5?1.7:.8:.9}
        else if(kind===3){v*=rib?1.5:tone===3?.6:tone===2?1.6:1}
        else v*=tone===3?1.42:tone===2?1.5:tone===1?.94:.78;
        for(let d=0;d<4;d++)lut[(kind*D+i)*16+tone*4+d]=walls[kind][clamp(floor(v*8+(d/4-.375)*.95),0,7)];
      }
    }
    const m=map.get(),px=new Uint32Array(img.data.buffer);
    for(let o=0,n=px.length;o<n;o++)px[o]=lut[m[o]];
    back.putImageData(img,0,0);g.drawImage(back.canvas,0,0);
  }
  // Caged lamps along the roof.
  function lampsAt(g,s,far,tone=0xdfe6ff,power=1){
    for(let j=9;j>=0;j--){
      const z=((j*3+1.5-s)%30+30)%30;
      if(z<.75||z>far)continue;
      const p=at(0,roof+floorY-.02,z),r=.17*p.k;
      box(g,'#0a0818',p.x-r*1.15,p.y-r*.1,r*2.3,r*.42);box(g,'#ffffff',p.x-r,p.y,r*2,max(1,r*.22));glow(g,p.x,p.y+r*.2,r*3.4,tone,.75*power);
    }
  }
  return {at,draw,lamps:lampsAt,jobs:[map]};
}

// 8. Down the tunnel. The other two are ahead, and so is the noise.
function tunnel(w,h){
  const tall=h>w,b=bore(w,h,{hx:tall?.56:.55,hy:.46}),q=min(h/400,w/300),z0=tall?1.75:1.62,x0=tall?-.28:-.62,k=b.at(0,0,z0).k*.82;
  const dark={shade:[.1,.09,.24],light:[.4,.36,.56],rim:[{from:[.35,-.94],color:0xf4f6ff,width:max(3,round(h/110))},{from:[-.95,-.1],color:0x9fb0ff,width:max(2,round(h/200)),power:.8}]};
  const hero=actor(0,'tunnel',k,138,i=>({action:'walk',frames:8,frame:i,yaw:PI-.12,elevation:.08,wind:{phase:i/8*2*PI,power:.6}}),dark);
  const gone=[1,2].map(id=>actor(id,'tunnel',b.at(0,0,4.2).k*.8,138,i=>({action:'walk',frames:4,frame:i,yaw:PI+(id===1?-.1:.1),elevation:.05}),{shade:[.03,.03,.09],light:[.1,.09,.2],rim:[{from:[0,-1],color:0xffffff,width:max(1,round(h/260))},{from:[id===1?.9:-.9,-.2],color:0xdfe6ff,width:max(1,round(h/260))}]}));
  function draw(g,t){
    const s=t*1.5,D=11.5-s*1.25,pulse=.92+.08*sin(t*12.6),light=z=>{const out=D-z,lamp=exp(-((((z+s+1.5)%3)-1.5)**2)*2.6);return out<0?1:.1+.24*lamp*exp(-z*.05)+.95*pulse*exp(-out*.42)+.04};
    const bob=round(abs(sin(t*2*PI))*3*q);
    g.save();g.translate(0,bob);
    b.draw(g,s,light);b.lamps(g,s,D-.5,0xb9c4ff,.55);
    // The way out: lamps, noise, and a great many people.
    const a=b.at(-1.5,0,D),c=b.at(1.5,1.87,D),W=c.x-a.x,H=a.y-c.y,mx=(a.x+c.x)/2,my=(a.y+c.y)/2;
    g.save();g.beginPath();g.rect(round(a.x),round(c.y),round(W),round(H));g.clip();
    box(g,'#e9eeff',a.x,c.y,W+1,H+1);
    const r=rng(8);for(let i=0;i<90;i++){const v=r();box(g,['#b9c4ff','#ffffff','#ffd9b0','#d0a8d8','#8f9ae0'][i%5],a.x+r()*W,c.y+H*(.2+.5*v)+sin(t*9+i)*H*.012,max(1,W*.022),max(1,W*.02))}
    box(g,'#f0c090',a.x,a.y-H*.24,W+1,H*.26);
    g.restore();
    for(let i=0;i<3;i++)flare(g,mx+(i-1)*W*.3,c.y+H*.2,W*(.7+.2*sin(t*8+i*2)),.8,0xeaf0ff);
    glow(g,mx,my,W*1.9+h*.2,0xdfe6ff,.95*pulse);rays(g,mx,my,w*.85,t*1.4,0xe6ebff,.42,16,.07);
    // Spill along the wet floor.
    for(let i=0;i<26;i++){const z=mix(D,1.1,(i/26)**.5),p=b.at(sin(i*7.3+floor(t*12)*.7)*.3,0,z);box(g,'#eef2ff',p.x-.1*p.k,p.y,.2*p.k,1)}
    for(const id of [2,1]){
      const z=min(D-.5,4.7-t*.3+(id===2?.4:0)),p=b.at(id===1?(tall?.12:-.12):.86,0,z);p.k*=.8;
      g.globalAlpha=.6;oval(g,'#04030c',p.x,p.y+p.k*.2,p.k*.26,p.k*.24);g.globalAlpha=1;
      stand(g,gone[id-1],floor(t*4+id)%4,p);
      if(id===2)for(let j=0;j<4;j++){const v=(t*1.1+j/4)%1;glow(g,p.x+(j%2?1:-1)*p.k*(.1+v*.3),p.y-p.k*(.7+v*.25),p.k*(.06+v*.22),0xff9a50,.45*(1-v))}
    }
    const P=b.at(x0,0,z0);P.k*=.82;
    // His shadow comes back towards us.
    g.globalAlpha=.62;g.fillStyle='#04030c';g.beginPath();g.moveTo(P.x-.24*P.k,P.y);g.lineTo(P.x+.24*P.k,P.y);g.lineTo(P.x+.2*P.k-w*.03,h+20);g.lineTo(P.x-.62*P.k-w*.03,h+20);g.fill();g.globalAlpha=1;
    stand(g,hero,floor(t*8)%8,P);
    for(let i=0;i<40;i++){const v=(i*.618+t*.05)%1,X=mx+(v-.5)*w*1.1,Y=h*((i*.7549+t*(.03+.02*(i%3)))%1);if(grain(i,floor(t*7))>.3)box(g,'#e6ebff',X,Y,1,1)}
    g.restore();
    vignette(g,w,h,.7);veil(g,'#04030c',1-ramp(t,0,.22),w,h);veil(g,'#f4f6ff',.5*ramp(t,1.82,2),w,h);
  }
  return {draw,jobs:[...b.jobs,...hero.jobs([0,2,4,6]),...gone.flatMap(x=>x.jobs([0,2])),...hero.jobs([1,3,5,7],true),...gone.flatMap(x=>x.jobs([1,3],true))]};
}

// 9. Three abreast, out of the dark, one step to a beat.
function parade(w,h){
  const tall=h>w,b=bore(w,h,{hy:tall?.4:.36,floorY:tall?.42:.5,half:1.9,roof:1.5}),q=min(h/400,w/300),W=max(2,round(h/130));
  const place=tall?[[0,1.42],[-.46,2.1],[.5,2.25]]:[[0,1.32],[-.84,1.6],[.88,1.66]];
  const rim=(a,b)=>[{from:[-.85,-.5],color:a,width:W},{from:[.85,-.5],color:b,width:W}];
  const looks=[{shade:[.26,.22,.42],light:[1.02,.96,.98],rim:rim(0xf4f6ff,0xf4f6ff)},{shade:[.8,.78,.9],light:[1.35,1.32,1.3],rim:rim(0xffffff,0xffffff)}];
  const field=[0,1,2].map(id=>actor(id,'parade',b.at(0,0,place[id][1]).k*.84,140,i=>({action:'walk',frames:12,frame:i,expression:'focused',yaw:[0,.24,-.24][id],elevation:-.04,roll:.055*sin(i/12*2*PI),wind:{phase:i/12*4*PI,power:.7}}),looks));
  const pops=[.12,.5,.62,.98,1.2,1.5,1.62,1.86].map((at,i)=>({at,x:i%2?1.02-.1*(i%3):-.02+.1*(i%3),y:.3+.13*(i%4)}));
  function draw(g,t){
    const flash=max(0,...pops.map(p=>1-abs(t-p.at)/.05)),beat=(t*2)%1,[dx,dy]=jolt(beat*.5,3,.16);
    g.save();g.translate(dx,dy);
    b.draw(g,-t*.9,z=>.08+.42*exp(-(z-1)*.4)+.4*exp(-((((z-t*.9)%3+3)%3-1.5)**2)*2.6)*exp(-z*.09)+flash*.4*exp(-z*.2));
    b.lamps(g,-t*.9,26,0xb9c4ff,.8);
    const m=b.at(0,.6,14);glow(g,m.x,m.y,h*.34,0x7f8ce0,.6);
    const mist=range(18).map(j=>[w*((j*.137+t*.07)%1.2-.1),h*(.72+.09*sin(j*2.1)),h*(.09+.06*(j%3)),.3]);
    plume(g,mist,steam,{t:t+2,flow:[40,-20],lit:[0,-10,.7],rough:.8,size:80,stretch:2.2,melt:.6});
    for(const id of [2,1,0]){
      const [x,z]=place[id],p=b.at(x*(1-.02*t),0,z-.1*t),i=floor((t+id*.04)*12)%12;p.k*=.84;
      g.globalAlpha=.55;oval(g,'#04030c',p.x,p.y,p.k*.28,p.k*.05);g.globalAlpha=1;
      stand(g,field[id],i,p,0);
      if(flash){g.globalAlpha=min(.8,flash);stand(g,field[id],i,p,1);g.globalAlpha=1}
      if(id===2)for(let j=0;j<8;j++){const v=(t*.9+j/8)%1,e=j%2?1:-1;glow(g,p.x-.12*p.k+e*p.k*(.06+v*.3),p.y-p.k*(.52-v*.12),p.k*(.03+v*.16),0xff8a3a,.6*(1-v))}
      if(beat<.3)for(let j=0;j<6;j++)box(g,'#8f86b8',p.x+(j-2.5)*p.k*(.08+beat*.3),p.y-sin(beat/.3*PI)*p.k*.05*(j%3),2,1);
    }
    for(const p of pops){const v=1-abs(t-p.at)/.07;if(v>0){glow(g,w*p.x,h*p.y,h*.5*v,0xffffff,.9);flare(g,w*p.x,h*p.y,w*.5*v,1,0xffffff)}}
    for(let i=0;i<6;i++){const v=(t*.24+i*.19)%1;feather(g,w*(.08+i*.17)+sin(v*7+i)*14*q,h*(v*1.1-.05),max(2,round(5.5*q)),v*9+i,['#fff6e0','#f2b45a','#4fae7c'][i%3],['#a89ac0','#8a4a30','#1d4a4a'][i%3])}
    g.restore();
    veil(g,'#ffffff',.14*flash,w,h);vignette(g,w,h,.68);veil(g,'#f4f6ff',.7*max(0,1-t/.1),w,h);
  }
  return {draw,jobs:[...b.jobs,...[0,1,2].flatMap(id=>field[id].jobs([0,3,6,9])),...[0,1,2].flatMap(id=>field[id].jobs([1,2,4,5,7,8,10,11],true))]};
}
const rimmed=(h,a,b,k=1)=>[{from:[-.8,-.6],color:a,width:max(2,round(h/150*k))},{from:[.85,-.4],color:b,width:max(2,round(h/170*k)),power:.85}];
const mud=[0x2a1730,0x4b2a36,0x74443c,0x9c6648,0xbd8a60,0xd8b084],night={shade:[.36,.3,.56],light:[1.1,1.02,.95]};
// Water that has just been hit: a sheet going up, and what comes off it.
function splash(g,t,x,y,k,seed,n=40,power=1){
  if(t<=0||t>1)return;
  const r=rng(seed),R=(.12+.5*(1-(1-min(1,t*2.6))**2))*k*power,H=max(0,3.4*t-7.6*t*t)*k*.55*power;
  if(H>1)for(let i=-R;i<=R;i+=2){
    const u=i/R,n=abs(sin(u*9.1+seed)*sin(u*21+seed*2)),up=H*(.2+.8*n**1.4)*(.4+.6*sqrt(1-u*u)),lean=u*up*.5;
    stroke(g,'#5a7ad0',x+i,y,x+i+lean*.5,y-up*.5,2);stroke(g,'#b9ccff',x+i+lean*.3,y-up*.4,x+i+lean*.9,y-up*.9,1);if(n>.5)box(g,'#ffffff',x+i+lean,y-up,2,2);
  }
  for(let i=0;i<n;i++){
    const a=PI*(.1+.8*r()),v=(.5+r()*1.5)*power,X=x+cos(a)*v*k*t,Y=y-sin(a)*v*k*1.3*t+2*k*t*t,s=max(1,round((1+r()*3)*k/170));
    if(Y<y+k*.1){oval(g,'#6f8ee0',X,Y,s,s*1.2);box(g,'#f4f8ff',X-s*.3,Y-s*.5,max(1,s*.7),max(1,s*.7))}
  }
  glow(g,x,y,k*.5*power,0xcfdcff,.6*max(0,1-t*2.4));
}

// 13. Shoulder to shoulder. There is room for two.
function jostle(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{x:.05,y:.42,yaw:.04,pitch:-.13,roll:-.06,zoom:.84}:{x:.35,y:.4,yaw:-.14,pitch:-.05,roll:-.075,zoom:.98});
  const u=cam.f,z={0:tall?1.9:1.72,1:tall?2.05:1.8,2:tall?2.1:1.86},plain={...night,rim:rimmed(h,cold,0xffc890)};
  const pose=(id,i)=>({...sprint(id,i%6,6,{look:id===1?[0,.7][+(i>5)]:id===2?[0,-.7][+(i>5)]:0,wing:i>5?.95:gaitWing[id],open:id===2?0:i>5?.5:.62}),yaw:[0,.18,-.2][id]+(tall?0:.12),elevation:.04,roll:-cam.roll+(i>5?(id===1?-.2:.2):0)});
  const field=[0,1,2].map(id=>actor(id,'jostle',u/z[id],140,i=>pose(id,i),plain));
  // Squeezed, then through.
  const pinch=actor(0,'pinch',u/1.5,140,i=>({...sprint(0,[1,4,2,5][i],6,{open:0,wing:[.02,.02,.2,.2][i],beat:0,lean:[.05,.05,.5,.5][i],duck:[-2,-2,6,6][i]}),expression:i<2?'surprised':'focused',yaw:.06,elevation:.02,roll:-cam.roll+[.1,-.1,0,0][i]}),plain);
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{blur:.14,trim,lamps:[[w*.3,w*.07],[w*.7,w*.07]],pool:(a,b,far)=>.6*max(0,1-abs(far-2)/3)}));
  const hits=[.75,1.25];
  function draw(g,t){
    const s=12*t,[jx,jy]=jolt(t-hits[0],9),[kx,ky]=jolt(t-hits[1],11),dx=jx+kx+round(sin(t*61)*1.4),dy=jy+ky+round(sin(t*47)*1.4);
    plate(g,sky,world,-s,dx,dy);
    g.save();g.translate(dx,dy);
    masts(g,cam,{s,power:.34,q:4.4});world.get().draw(g,-s);
    const e=ramp(t,.35,.74),f=ramp(t,.9,1.24),free=ramp(t,1.62,1.95),shove=(a,b)=>max(0,1-abs(t-a)/b);
    const H=-mix(1.02,.56,e)+.06*sin(t*9)-free*.25+.12*shove(1.02,.2),D=mix(1.08,.56,f)+.05*sin(t*8+1)+free*.3;
    const x=.1*ramp(t,.73,.85)-.16*ramp(t,1.24,1.36)+.05*free,Z=z[0]-free**1.5*(tall?.9:.78);
    const list=[{id:1,q:H,u:z[1]+free*.25},{id:2,q:D,u:z[2]+free*.3},{id:0,q:x,u:Z}].map(b=>({...b,p:cam.at(b.q,0,b.u)})).filter(b=>b.p).sort((a,b)=>b.u-a.u);
    const dirt=[];for(const b of list)wake(dirt,b.p,t,b.id,[.05,-.03],8);
    plume(g,dirt,mud,{t,flow:[20,-80],lit:[-6,-10,.75],rough:.8,size:44,stretch:1.5});
    for(const {id,p} of list){
      shade(g,p,cam);
      const run=floor(t*17+id*2.3)%6,push=id===1?t>.55&&t<1.05:t>1.05&&t<1.6;
      if(id)stand(g,field[id],run+(push?6:0),p);
      else if(t>hits[0]&&t<1.62)stand(g,pinch,t>hits[1]?floor(t*14)%2:floor(t*11)%2,p,0,.03);
      else if(t>=1.62)stand(g,pinch,2+floor(t*17)%2,p);
      else stand(g,field[0],run,p);
      for(let j=0;j<4;j++){const v=t*2.5+j/4+id*.2;spray(g,(v%1)*.55,p.x+(j-1.5)*.26*p.k,p.y,p.k,50+id*9+j+floor(v)*5,8,(j-1.5)*.4,.8)}
    }
    // Every knock costs somebody feathers.
    hits.forEach((at,i)=>{
      const a=t-at,p=cam.at(i?.28:-.26,.48,1.6);
      if(a<0||a>.9)return;
      flare(g,p.x,p.y,w*.4*max(0,1-a/.16),1,0xfff0d0);glow(g,p.x,p.y,p.k*.6,0xffe0b0,.9*max(0,1-a/.2));
      const r=rng(70+i);
      for(let j=0;j<18;j++){const c=r()*2*PI,v=(.3+r())*(1-(1-min(1,a*2.2))**2);feather(g,p.x+cos(c)*v*p.k*.8,p.y+sin(c)*v*p.k*.6+a*a*h*.3,max(2,round((.5+r())*h/120)),c+a*9,['#fff1d8',i?'#4fc08a':'#ffb45a'][j%2],['#b08a9a',i?'#1d5a4a':'#8a4a20'][j%2])}
      for(let j=0;j<16;j++){const c=r()*2*PI,v=(.5+r()*1.4)*a*p.k*2;box(g,j%2?'#fff4c0':'#ffa040',p.x+cos(c)*v,p.y+sin(c)*v,2,1)}
    });
    lines(g,cam,t,34,.5+.3*free);
    g.restore();
    vignette(g,w,h,.58);
  }
  return {draw,jobs:[sky,world,...[1,2,0].flatMap(id=>field[id].jobs([0,3])),...pinch.jobs([0,2]),...[1,2].flatMap(id=>field[id].jobs([7,10])),...[1,2,0].flatMap(id=>field[id].jobs([1,2,4,5],true)),...pinch.jobs([1,3],true),...[1,2].flatMap(id=>field[id].jobs([6,8,9,11],true))]};
}
const gaitWing=[.42,.5,.5];

// 14. Timber, then water. Seen by something that lives in the water.
function leap(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{y:.16,pitch:-.2,zoom:1.05}:{x:-.1,y:.14,yaw:.02,pitch:-.13,roll:.05,zoom:.94}),zH=3.1,edge=cam.at(0,0,zH-.3),level=round(edge.y);
  const look={shade:[.32,.3,.6],light:[1.08,1.02,1],rim:rimmed(h,0xeaf0ff,0xb9c8ff,1.2)},hot={...look,rim:rimmed(h,cold,0xffa040,1.2)};
  const near={0:1.44,1:1.7,2:1.72};
  const fly=[0,1,2].map(id=>actor(id,'leap',cam.f/near[id],150,i=>{
    const n=i/4,o=C.openingRace.kit.throwSelf(id,n*.8);
    return {...o,yaw:[.05,.3,-.32][id],elevation:-.2,roll:-cam.roll+[[0,.03,-.05,-.1,-.16],[-.05,-.03,0,.03,.05],[.05,.03,0,0,-.04]][id][i],motion:{...o.motion,trail:[2,3,8,10,6][i],feet:[10,16,18,15,10][i],pitch:[-.1,-.06,.05,.14,.22][i],dip:[-.1,-.08,-.02,.06,.1][i],...(id===2?{spread:[.6,1.1,1.25,1,1.15][i]}:{soar:[.9,1.02,.35,-.1,.5][i],reach:.95})}};
  },id===2?hot:look));
  const sky=heaven(w,h,cam,0x5660a8),world=prep(()=>ride(w,h,cam,{haze:0x5660a8,reach:30,trim,lamps:[[w*.4,w*.1],[w*.62,w*.06]]}));
  const water=prep(function*(){
    const W=w+40,deep=h-level+20,ink=[0x0a0c26,0x121840,0x1d2860,0x2d3f88,0x4a62b4,0x7d97de,0xc4d4ff,0xffffff].map(pack);
    return yield* etch(W,deep,(x,y,A,H)=>{const p=y/H,a=noise(x,y,46+p*60,3)*.5,b=noise(x+a*30,y*(5-3*p),22+p*50,7),v=.2+.34*(b-.3)+max(0,.4-abs(x/A-.55))*(1-p)*.9+(b>.7?.34:0);return inkOf(ink,v,x,y)});
  });
  // Brush hedge between white posts, and a rail you do not want to touch.
  const fence=prep(function*(){
    const k=cam.at(0,0,zH).k,W=w+60,H=ceil(k*.45),g=surface(W,H+6),r=rng(14);
    for(let i=0;i<W*2.2;i++){const x=r()*W,l=H*(.3+.42*r()),b=H-r()*H*.35;stroke(g,['#0e1c1c','#16302a','#204a38','#2f6a48','#5a9a60'][floor(min(4.9,(1-(b-l)/H)*2+r()*2.6))],x,b,x+(r()-.5)*9,b-l,1);if(i%200===199)yield}
    box(g,'#5a2c2c',0,H*.8,W,H*.2);box(g,'#c07a4a',0,H*.8,W,2);
    for(const y of [.12,.46]){box(g,'#8d97cc',0,H*y,W,k*.075);box(g,'#f4f6ff',0,H*y,W,k*.045)}
    for(let i=0;i<9;i++){const x=(i+.5)/9*W;box(g,'#7a84bc',x-k*.05,0,k*.1,H);box(g,'#f6f8ff',x-k*.05,0,k*.065,H);oval(g,'#e0394a',x,k*.045,k*.065)}
    return g.canvas;
  });
  const path=(id,t)=>{
    // Each leaves the ground a little after the one before.
    const a=t-[.42,.3,.36][id],n=clamp(a/1.24),slow=n<.35?n*1.15:n<.75?.4025+(n-.35)*.7:.6825+(n-.75)*1.27,v=clamp(slow);
    return {n:v,q:[mix(.02,.0,v),mix(-.9,tall?-.44:-.8,v),mix(.95,tall?.46:.84,v)][id],u:mix(4.4,near[id]-.05,v),y:(v<.42?1-(1-v/.42)**2:1-((v-.42)/.58)**1.7)*[.49,.58,.5][id]};
  };
  function draw(g,t){
    const [dx,dy]=jolt(t-1.58,12,.4),clip=t-.92;
    plate(g,sky,world,0,dx,dy);
    g.save();g.translate(dx,dy);
    masts(g,cam,{s:t*.4,power:.42,q:4});world.get().draw(g,0);
    const cv=fence.get(),k=cam.at(0,0,zH).k,top=level-cv.height+4,shake=clip>0&&clip<.4?round(sin(clip*70)*3*(1-clip/.4)):0;
    const birds=[1,2,0].map(id=>{const m=path(id,t),p=cam.at(m.q,0,m.u);return {id,m,p,up:m.y}}).sort((a,b)=>b.m.u-a.m.u);
    const show=(b,flip)=>{
      if(!b.p||t<.1)return;
      const i=min(4,floor(b.m.n*4.99)),x=b.p.x,y=b.p.y-b.up*b.p.k;
      if(!flip){fly[b.id].draw(g,i,x,y,0,abs(b.p.k/fly[b.id].unit-1)<.035?1:b.p.k/fly[b.id].unit);return}
      g.save();g.globalAlpha=.3;g.translate(0,level*2+b.p.k*.1);g.scale(1,-1);fly[b.id].draw(g,i,x,y+b.up*b.p.k*.1,0,b.p.k/fly[b.id].unit);g.restore();
    };
    for(const b of birds)if(b.m.u>zH)show(b);
    paste(g,cv,-30+shake,top);
    paste(g,water.get(),-20+sin(t*1.7)*6,level);
    g.save();g.beginPath();g.rect(0,level,w,h);g.clip();
    g.globalAlpha=.34;g.save();g.translate(0,level*2);g.scale(1,-1);g.drawImage(cv,-30,top);g.restore();g.globalAlpha=1;
    for(const b of birds)show(b,true);
    // Broken light, sliding.
    const r=rng(41);for(let i=0;i<46;i++){const p=r(),y=level+p**1.6*(h-level),l=(6+r()*26)*(.3+p*1.6)*h/400,x=(r()*w*1.2+sin(t*2+i)*8*p+t*14*(i%2?1:-1))%(w*1.2);box(g,p>.4?'#dfe8ff':'#8fa6ea',x-l/2,y,l*(.6+.4*sin(t*7+i*2)),1)}
    g.restore();
    box(g,'#eaf0ff',0,level,w,1);
    // He is the last over, and he does not quite clear it.
    if(clip>0){const p=cam.at(.02,.48,zH-.1),r=rng(3);glow(g,p.x,p.y,p.k*.5,0xfff0d0,.8*max(0,1-clip/.15));for(let i=0;i<16;i++){const a=PI*r(),v=(.4+r())*p.k*1.5*clip;box(g,i%3?'#2f6a48':'#f6f8ff',p.x+cos(a)*v,p.y-sin(a)*v+clip*clip*p.k*2.4,3,2)}}
    for(const b of birds)if(b.m.u<=zH){
      show(b);
      if(b.id===2){const X=b.p.x+.1*b.p.k,Y=b.p.y-(b.up+.42)*b.p.k,list=range(16).map(j=>{const v=(j/16+t*2.4)%1;return [X+v*.5*b.p.k*(j%2?1:.6),Y-v*.34*b.p.k,(.03+v*.12)*b.p.k,.7*(1-v)]});plume(g,list,fire,{t,flow:[200,-260],size:26,stretch:2,rough:1})}
      const drip=rng(b.id+5);for(let j=0;j<14;j++){const v=(t*1.9+drip())%1;box(g,'#dfe8ff',b.p.x+(drip()-.5)*.6*b.p.k,b.p.y-(b.up+.02)*b.p.k+v*v*b.p.k*.9,1,3)}
    }
    [[1,1.54,21,1],[2,1.6,33,1.1],[0,1.66,8,1.45]].forEach(([id,at,seed,n])=>{const m=path(id,at),p=cam.at(m.q,0,near[id]);splash(g,(t-at)*1.7,p.x,p.y,p.k*.8,seed,44,n)});
    g.restore();
    // And the lens gets the rest.
    const wet=t-1.7;
    if(wet>0){veil(g,'#a9c0f4',.5*ramp(wet,0,.22),w,h);const r=rng(90);for(let i=0;i<34;i++){const x=r()*w,y=r()*h,s=(4+r()*r()*30)*h/400*min(1,wet*9),run=wet*wet*h*r()*1.4;oval(g,'#35509a',x,y+run,s,s*1.15);oval(g,'#b4c8fa',x-s*.08,y+run-s*.06,s*.84,s*.96);oval(g,'#ffffff',x-s*.34,y+run-s*.4,s*.24,s*.2)}}
    vignette(g,w,h,.6);veil(g,'#e8eeff',.4*max(0,1-t/.08),w,h);
  }
  return {draw,jobs:[sky,world,water,fence,...[0,1,2].flatMap(id=>fly[id].jobs([1,3])),...[0,1,2].flatMap(id=>fly[id].jobs([2,4,0],true))]};
}

// 16. Down. It is very quiet from here.
function down(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{x:.1,y:.2,pitch:-.17,roll:.05,zoom:1.1}:{x:.1,y:.17,pitch:-.075,roll:.055,zoom:1}),u=tall?1.62:1.24,P=cam.at(tall?.1:.36,0,u);
  const look={shade:[.17,.16,.36],light:[.62,.62,.92],rim:[{from:[-.6,-.8],color:0xb4c4ff,width:max(2,round(h/130))},{from:[.95,-.1],color:0xff8a40,width:max(2,round(h/190)),power:.6}]};
  const hero=actor(0,'down',P.k,160,i=>({yaw:-.6,elevation:.13,pivot:.8,expression:'asleep',fluff:.5,dither:.8,wind:{phase:i,power:.05},motion:{...still,rise:[-20,-18.8][i],feet:2,trail:26,pitch:.5,dip:[.12,.08][i],tilt:.45,soar:-.35,reach:.8}}),look);
  const far=[1,2].map(id=>actor(id,'away',cam.f/7,140,i=>({...sprint(id,i,4),yaw:PI-.15,elevation:.02}),{shade:[.1,.1,.26],light:[.24,.24,.46],rim:[{from:[0,-1],color:0x9fb0ff,width:1,power:.9}]}));
  const sky=heaven(w,h,cam,0x252a64),world=prep(()=>ride(w,h,cam,{haze:0x252a64,reach:20,dim:.44,trim,lamps:[[w*.3,w*.06],[P.x-w*.1,w*.09]]}));
  function draw(g,t){
    const thump=max(0,1-abs((t%1)-.25)/.09)+.7*max(0,1-abs((t%1)-.47)/.09),breath=+((t%1)>.4&&(t%1)<.9),push=t*h*.012;
    plate(g,sky,world,0,0,0);masts(g,cam,{power:.16,n:3,gap:8});world.get().draw(g,0);
    for(const id of [2,1]){const p=cam.at(id===1?-.75:-.25,0,6.4+t*3.4+id*.5);if(p){shade(g,p,cam,.3,.4);stand(g,far[id-1],floor(t*11+id)%4,p)}}
    // He came down in standing water. It has gone still again.
    const X=P.x,Y=P.y+push,R=.8*P.k;
    oval(g,'#0b0d2a',X-.05*P.k,Y+.02*P.k,R*1.04,R*.2);oval(g,'#27336e',X-.05*P.k,Y+.022*P.k,R,R*.18);
    g.save();g.beginPath();g.ellipse(X-.05*P.k,Y+.022*P.k,R,R*.18,0,0,2*PI);g.clip();
    for(let i=0;i<5;i++){const y=Y-.1*P.k+i*.06*P.k;box(g,i%2?'#8ea2e4':'#4a5cae',X-R*.8+i*R*.2+sin(t*2+i)*3,y,R*(.5+.2*(i%3)),1)}
    g.restore();
    for(let j=0;j<3;j++){const v=(t*.8+j/3)%1;g.globalAlpha=.6*(1-v);g.strokeStyle='#b9c8ff';g.lineWidth=1;g.beginPath();g.ellipse(round(X-.44*P.k),round(Y+.06*P.k),v*.3*P.k,v*.05*P.k,0,0,2*PI);g.stroke();g.globalAlpha=1}
    shade(g,{...P,x:X,y:Y},cam,.46,.7);
    stand(g,hero,breath,{...P,x:X,y:Y});
    const soot=range(7).map(j=>{const v=(t*.35+j/7)%1;return [X+.1*P.k+sin(j*3+t)*.06*P.k+v*.12*P.k,Y-(.36+v*.75)*P.k,(.03+v*.1)*P.k,.4*(1-v)]});
    plume(g,soot,smoke,{t,flow:[12,-60],lit:[-6,-6,.8],size:40,melt:.55});
    // One feather takes its time.
    const v=min(1,t/1.72),fx=X-.74*P.k+sin(v*9)*.13*P.k*(1-v*.6),fy=mix(-h*.1,Y+.05*P.k,v);
    feather(g,fx,fy,max(3,round(.026*P.k)),v<1?.6+sin(v*9)*.9:.1,'#fdf4e6','#8c86c0');
    if(t>1.72){const a=t-1.72;g.globalAlpha=max(0,1-a/.4);g.strokeStyle='#e4eaff';g.beginPath();g.ellipse(round(fx),round(fy),a*.5*P.k,a*.09*P.k,0,0,2*PI);g.stroke();g.globalAlpha=1}
    embers(g,t*.4,w,h,16,-14,9);
    veil(g,'#05050f',.3+.3*(1-ramp(t,0,.5)),w,h);if(thump)veil(g,'#5a1030',.14*thump,w,h);
    vignette(g,w,h,.85+.1*thump);
  }
  return {draw,jobs:[sky,world,...hero.jobs([0]),...far.flatMap(f=>f.jobs([0,2])),...hero.jobs([1],true),...far.flatMap(f=>f.jobs([1,3],true))]};
}

// 17. Forty thousand chickens hold their breath. One, on the rail, does not.
function rail(w,h){
  const tall=h>w,q=min(h/400,w/300),cx=w*(tall?.52:.57),y=round(h*(tall?.64:.71)),k=min(h*.92,w*1.35);
  const looks=[{shade:[.2,.18,.42],light:[.78,.74,.98],rim:rimmed(h,0x9fb0ff,0x7f8cd8)},{shade:[.46,.36,.5],light:[1.12,1.05,.98],rim:[{from:[0,-1],color:0xffffff,width:max(3,round(h/110))},{from:[-.8,-.5],color:0xeaf0ff,width:max(2,round(h/170))}]}];
  const kid=little('rail',k,i=>({yaw:-.32,elevation:-.1,...peep[i]}),looks);
  const px=[round(min(h*.3,w*.42)),round(min(h*.23,w*.32))];
  const fans=prep(function*(){return [yield* seatFans(px[0],[{shade:[.1,.09,.24],light:[.32,.28,.5],rim:[{from:[.2,-1],color:0x8f9ce0,width:max(1,round(h/260)),power:.8}]},{shade:[.3,.22,.42],light:[.95,.8,.82],rim:[{from:[0,-1],color:0xffe8c8,width:max(1,round(h/220))}]}])]});
  const seats=prep(function*(){
    const g=surface(w+40,h),W=w+40;
    paste(g,gradient(W,h,[[0,0x05061a],[.5,0x10123a],[1,0x1c1a4c]]),0,0);
    for(let j=0;j<5;j++){const Y=y-h*(.5-.115*j);box(g,'#0a0a24',0,Y,W,h*.115);box(g,'#343a78',0,Y,W,1);box(g,'#151640',0,Y+2,W,h*.02)}
    yield;
    return g.canvas;
  });
  const wall=prep(function*(){
    const W=w+40,g=surface(W,h-y+30),H=g.canvas.height,n=tall?5:9,tile=W/n;
    for(let i=0;i<n;i++){box(g,i%2?'#d8c4b8':'#8c2440',i*tile,14*q,tile+1,H);box(g,i%2?'#a08a9c':'#5a1434',i*tile,14*q,2,H);oval(g,i%2?'#8c2440':'#d8c4b8',(i+.5)*tile,H*.62,tile*.2,tile*.22)}
    yield;
    paste(g,yield* etch(W,H,(x,Y)=>noise(x,Y,20,3)>.6&&grain(x,Y)>.5?0x552a1430:0),0,0);
    g.globalAlpha=.5;box(g,'#0c0a28',0,0,W,H);g.globalAlpha=1;
    box(g,'#6a74b4',0,0,W,13*q);box(g,'#f0f3ff',0,0,W,5*q);box(g,'#2a2c5c',0,12*q,W,3*q);
    return g.canvas;
  });
  function draw(g,t){
    const call=t<.7?0:t<1.2?1:t<1.32?0:2,since=call===2?t-1.32:t-.7,wake=ramp(t,1.25,1.9),[dx,dy]=jolt(since,call?3:0,.2),up=round((1-ramp(t,0,.7))*h*.035);
    g.save();g.translate(dx,dy+up);
    paste(g,seats.get(),-20,0);
    // Heads down, row on row. Then, from the middle out, they are not.
    const [set]=fans.get(),r=rng(24);
    for(let j=0;j<4;j++){
      const size=mix(.62,1,j/3),step=px[0]*.74*size,Y=y-h*(.4-.125*j)+h*.02;
      for(let x=-step+(j%2)*step*.5;x<w+step;x+=step){
        const a=r(),d=abs(x-cx)/w,on=t>1.36+d*.75+a*.12,i=floor(a*7)%7,p=on?1+(floor(t*7+a*9)%2):0,f=set[on?1:0][i][p],K=size,near=d<.12&&j>2;
        if(near)continue;
        g.drawImage(f.cv,round(x+(f.x-f.n/2)*K),round(Y+(f.y-f.n*.86)*K+(on?0:h*.012)),round(f.cv.width*K),round(f.cv.height*K));
      }
      veil(g,'#0a0a28',mix(.34,.05,j/3)*(1-wake*.8),w,h);
    }
    // One lamp, straight down.
    shaft(g,cx-w*.08,-h*.2,cx,y+4,k*.36,0xf0f3ff,.75+.2*wake);glow(g,cx,y-k*.24,k*.62,0xcfd8ff,.55);
    paste(g,wall.get(),-20,y);
    oval(g,'#0c0a28',cx,y+4*q,k*.14,3*q);
    const u=since,i=t<.42?floor(t*2.4)%2?1:0:t<.7?2:call===0?6:u<.06?3:u<.44?4+(floor(u*16)%2):5;
    const hop=t<.42?0:call===2?abs(sin(u*9))*.035:0;
    stand(g,kid,i,{x:cx,y:y+2,k},1,hop);
    // The smallest crow in the league. It carries.
    if(call){
      const mx=cx-k*.09,my=y-k*.46;
      for(let j=0;j<4;j++){const v=u*1.5-j*.13;if(v<0||v>1)continue;g.globalAlpha=(1-v)*.8;g.strokeStyle=j%2?'#fff0b8':'#bfeee6';g.lineWidth=max(1,round((3-v*2)*q));for(const e of [-1,1]){g.beginPath();const R=k*(.12+v*(call===2?1.15:.7));g.arc(round(mx),round(my),R,e<0?PI*.86:-PI*.34,e<0?PI*1.34:PI*.14);g.stroke()}g.globalAlpha=1}
      for(let j=0;j<7;j++){const v=clamp(u*1.3-j*.03),a=-PI*(.15+.7*j/6);if(v<1)feather(g,cx+cos(a)*k*.5*v,y-k*.3+sin(a)*k*.35*v+v*v*k*.3,max(2,round(5*q)),v*8+j,'#ffe9a0','#c98a30')}
    }
    motes(g,w,h,t+2,60);
    g.restore();
    veil(g,'#ffdca0',.12*wake,w,h);vignette(g,w,h,.82-.25*wake);veil(g,'#05050f',.6*(1-ramp(t,0,.2)),w,h);
  }
  return {draw,jobs:[seats,wall,fans,...kid.jobs([0,2,4]),...kid.jobs([1,3,5,6],true)]};
}

// 19. A long way back. Then not so far.
function gain(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{x:-.05,y:.46,yaw:.05,pitch:-.11,roll:.07,zoom:1}:{x:-.62,y:.36,yaw:.24,pitch:-.055,roll:.09,zoom:.96}),zh=tall?2.05:1.62,qh=tall?-.42:-.62,z1=tall?1.6:1.5,q1=tall?.4:.42;
  const plain={...night,rim:rimmed(h,cold,0xffc890)};
  const hen=actor(1,'chased',cam.f/zh,142,i=>({...sprint(1,i%6,6,i<6?{}:{look:.95,awe:1,gape:4,wing:.85,open:0}),yaw:(tall?0:.2)+(i<6?0:.1),elevation:.03,roll:-cam.roll}),plain);
  const hero=actor(0,'chasing',cam.f/z1,142,i=>({...sprint(0,i,8,{lean:.4,duck:4,thrust:6,open:.7}),yaw:tall?-.05:.22,elevation:.03,roll:-cam.roll}),plain);
  const dragon=actor(2,'leading',cam.f/1.1,142,i=>({...sprint(2,i,4),yaw:.3,elevation:.04,roll:-cam.roll}),{shade:[.16,.13,.32],light:[.6,.52,.7],rim:rimmed(h,cold,0xffa040,1.4)});
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{blur:.17,trim,lamps:[[w*.34,w*.07],[w*.7,w*.08]],pool:(a,b,far)=>.6*max(0,1-abs(far-2.4)/3.4)}));
  function draw(g,t){
    // A kick on every beat. Each one is worth a length.
    const n=min(3,floor(t*2)),part=ramp((t*2)%1,0,.7),gap=[8.2,5.4,3.3,2.05,z1],Z=mix(gap[n],gap[n+1],part),lane=[1.15,.1,.95,.3,q1],Q=mix(lane[n],lane[n+1],part);
    const s=15*t,kick=(t*2)%1/2,[dx,dy]=jolt(kick,4,.2);
    plate(g,sky,world,-s,dx,dy);
    g.save();g.translate(dx,dy);
    masts(g,cam,{s,power:.38,q:4.3});world.get().draw(g,-s);
    const H={id:0,u:Z,p:cam.at(Q,0,Z)},N={id:1,u:zh,p:cam.at(qh+.05*sin(t*8)-.1*ramp(t,1.35,1.7),0,zh)},dirt=[];
    wake(dirt,N.p,t,1,[.1,-.03],8);wake(dirt,H.p,t*1.3,0,[.15,-.03],10,1.2);
    plume(g,dirt,mud,{t,flow:[40,-80],lit:[-6,-10,.75],rough:.8,size:44,stretch:1.5});
    if(H.p){const p=H.p;glow(g,p.x,p.y-.4*p.k,p.k*1.1,0xeaf0ff,.35);if(kick<.2)for(let j=0;j<3;j++){g.globalAlpha=.7*(1-kick/.2);g.strokeStyle='#f0c890';g.lineWidth=max(1,.02*p.k);g.beginPath();g.ellipse(round(p.x),round(p.y),(.2+kick*3+j*.1)*p.k,(.05+kick*.6)*p.k,0,0,2*PI);g.stroke();g.globalAlpha=1}}
    for(const b of [H,N].sort((a,b)=>b.u-a.u)){
      if(!b.p)continue;
      const {id,p}=b;
      shade(g,p,cam);
      if(id)stand(g,hen,floor(t*16)%6+(t>1.18&&t<1.86?6:0),p);
      else{
        // He leaves himself behind.
        for(let j=2;j;j--){const o=cam.at(Q+(lane[n]-lane[n+1])*.07*j*(1-part),0,Z+j*.28*(1-part)+.02);if(o&&part<.9){g.globalAlpha=.22*(3-j);stand(g,hero,(floor(t*19)+8-j)%8,o);g.globalAlpha=1}}
        stand(g,hero,floor(t*19)%8,p);
      }
      for(let j=0;j<4;j++){const v=t*2.6+j/4+id*.2;spray(g,(v%1)*.55,p.x+(j-1.5)*.24*p.k,p.y,p.k,30+id*9+j+floor(v)*5,id?7:11,(j-1.5)*.4,id?.7:1)}
    }
    // The green one crosses the lens, not looking back yet.
    const near=cam.at(mix(tall?.95:1.35,tall?.4:.75,ramp(t,0,.5)),0,1.12-t*.9);
    if(near&&t<.8&&near.k<h*2.4){shade(g,near,cam);stand(g,dragon,floor(t*15)%4,near)}
    lines(g,cam,t,40,.55+.3*(1-min(1,kick*5)));
    g.restore();
    veil(g,'#f4f6ff',.16*max(0,1-kick/.07),w,h);vignette(g,w,h,.56);
  }
  return {draw,jobs:[sky,world,...hero.jobs([0,4]),...hen.jobs([0,3,7,10]),...dragon.jobs([0,2]),...hero.jobs([2,6,1,3,5,7],true),...hen.jobs([1,2,4,5,6,8,9,11],true),...dragon.jobs([1,3],true)]};
}

// 20. The dragon looks round, and shuts the door.
function inferno(w,h,trim){
  const tall=h>w,cam=lens(w,h,tall?{x:-.05,y:.95,pitch:.03,zoom:1}:{x:.1,y:.82,yaw:.03,pitch:.04,roll:-.04,zoom:1}),zd=tall?3.5:3.2,zu=tall?1.75:1.5,qd=tall?.4:.62,qu=tall?-.28:-.5,go=.75;
  const back={shade:[.24,.2,.44],light:[.86,.8,.96],rim:rimmed(h,cold,0xffb060)},lit={shade:[.4,.16,.2],light:[1,.62,.42],rim:[{from:[0,-1],color:0xffe08a,width:max(3,round(h/120))},{from:[.9,-.2],color:0xff9a3a,width:max(3,round(h/120))},{from:[-.9,-.2],color:0xff7a2a,width:max(2,round(h/170))}]};
  const hero=actor(0,'chased',cam.f/zu,142,i=>({...sprint(0,i%8,8,i<8?{open:.7}:{open:0,lean:.5,wing:.05,beat:.06,duck:7,thrust:6}),yaw:PI-.16,elevation:.2,roll:-cam.roll}),[back,lit]);
  const dragon=actor(2,'turns',cam.f/zd*1.25,150,i=>({...sprint(2,[0,1,2,3,4,5,1,3][i],6,i<4?{}:{look:[0,0,0,0,1.05,1.15,1.1,1.15][i],gape:[0,0,0,0,2,9,9,8][i],wing:[0,0,0,0,.8,1.2,1.1,1.2][i],lean:0}),yaw:i<4?PI-.1:PI+.95,elevation:.16,roll:-cam.roll}),[{...night,rim:rimmed(h,cold,0xffc890)},{shade:[.42,.22,.24],light:[1.2,.92,.6],rim:rimmed(h,0xffd070,0xff9a3a)}]);
  const sky=heaven(w,h,cam),world=prep(()=>ride(w,h,cam,{blur:.14,trim,lamps:[[w*.36,w*.06],[w*.64,w*.06]],pool:(a,b,far)=>.5*max(0,1-abs(far-3)/4)}));
  function draw(g,t){
    const s=-13*t,f=t-go,hot=f>0?ramp(f,0,.12):0,[dx,dy]=jolt(f,9,.5),sx=dx+round(sin(t*53)*1.3),flick=.88+.12*sin(t*61),near=ramp(t,1.45,2);
    plate(g,sky,world,-s,sx,dy);
    g.save();g.translate(sx,dy);
    masts(g,cam,{s,power:.34*(1-hot*.4),q:4.4});world.get().draw(g,-s);
    const D=cam.at(qd+.08*sin(t*5),0,zd+.3*ramp(t,0,.5)),U=cam.at(qu+.05*sin(t*7)+near*.2,0,zu+near*.35),dirt=[];
    if(hot)glow(g,w*.5,h*.42,h*1.1,0xff6a1e,.75*hot*flick);
    wake(dirt,D,t,2,[0,-.02]);wake(dirt,U,t*1.3,0,[0,.02],8);
    plume(g,dirt,mud,{t,flow:[0,80],lit:[4,-10,.75],rough:.8,size:44,stretch:1.4});
    shade(g,D,cam);
    const i=t<.4?floor(t*15)%4:t<go?4:5+floor(t*13)%3;
    stand(g,dragon,i,D,0);if(hot||t>.45){g.globalAlpha=max(hot,ramp(t,.45,go)*.5);stand(g,dragon,i,D,1);g.globalAlpha=1}
    const mouth=[D.x-.34*D.k,D.y-.56*D.k];
    if(t>.45&&f<.1)glow(g,...mouth,.7*D.k*ramp(t,.45,go),0xffb040,.95);
    if(hot){
      // It sweeps from rail to rail and stands there.
      const sweep=ramp(f,.02,.5),z=mix(zd-.45,zd-1.1,near),left=-1.95,wall=[],soot=[],jet=[];
      for(let j=0;j<96;j++){
        const a=(j*.618)%1,x=mix(qd-.1,left,a),on=clamp((sweep*1.15-a)*7);
        if(!on)continue;
        const v=j%3?(j*.7549+t*1.9)%1:.05+.16*((j*.7549+t*3)%1),p=cam.at(x+sin(j+t*5)*.05,v*(.95+.3*sin(j*1.7+t*3)),z+.2*(j%3));
        if(!p)continue;
        wall.push([p.x,p.y,(.34-.16*v)*p.k*(.9+near*.4),(1.1-v*.62)*on]);
        if(j%4===0)soot.push([p.x,p.y-.5*p.k,.36*p.k,.32*on]);
      }
      for(let j=0;j<26;j++){const v=(j/26+t*2.7)%1,x=mix(qd-.3,mix(qd-.5,left,sweep),v),p=cam.at(x,mix(.52,.16,v),mix(zd,z,v));if(p)jet.push([p.x,p.y,(.05+.2*v)*p.k,(1-v*.4)*(1-ramp(f,.7,.95))])}
      plume(g,soot,smoke,{t,flow:[0,-240],lit:[0,10,.8],rough:1,size:70,stretch:1.3});
      plume(g,wall.concat(jet),fire,{t,flow:[-60,-420],rough:.95,size:44,stretch:2.6,gain:1.05});
      const o=cam.at(-.5,0,z);if(o){g.save();g.globalCompositeOperation='screen';g.globalAlpha=.5*hot*flick;for(let j=0;j<9;j++){const y=o.y+j*j*h*.0042;box(g,'#7a2c10',w*.5-w*(.4+j*.03)+sin(t*20+j)*6,y,w*(.8+j*.06),max(1,j*.6))}g.restore()}
    }
    // He puts his head down.
    shade(g,U,cam,.36);
    const j=t<1.25?floor(t*18)%8:8+floor(t*20)%8;
    stand(g,hero,j,U,0);if(hot){g.globalAlpha=min(1,hot*flick);stand(g,hero,j,U,1);g.globalAlpha=1}
    for(let e=0;e<4;e++){const v=t*2.6+e/4;spray(g,(v%1)*.55,U.x+(e-1.5)*.26*U.k,U.y,U.k,50+e+floor(v)*5,9,(e-1.5)*.4,.9)}
    embers(g,t*1.4,w,h,round(8+54*hot),-50,12);lines(g,cam,t,26,.4,['#dfe6ff','#ffd9a0'],.4);
    g.restore();
    veil(g,'#ffb04a',.4*max(0,1-abs(f-.03)/.08)+.7*near**2.4,w,h);vignette(g,w,h,.6);
  }
  return {draw,jobs:[sky,world,...hero.jobs([0,4,8,12]),...dragon.jobs([0,2,4,5]),...hero.jobs([2,6,10,14,1,3,5,7,9,11,13,15],true),...dragon.jobs([1,3,6,7],true)]};
}

// 23. Morning. Two of them call it up this time.
function win(w,h,confetti){
  const tall=h>w,q=min(h/400,w/300),k=min(h*.46,w*.48),cx=w*(tall?.37:.4),top=round(h*(tall?.62:.7)),X=w*(tall?.72:.61),qc=k*(tall?.0036:.0041),sx=w*(tall?.72:.75),sy=h*(tall?.36:.41),R=round(min(h*.25,w*.3));
  const gold=[{shade:[.46,.26,.36],light:[1.14,1,.84],rim:[{from:[.95,-.3],color:0xfff2b8,width:max(3,round(h/110))},{from:[.1,-1],color:0xffcf80,width:max(2,round(h/180)),power:.8}]}];
  // Chest out, breath in, and let it go.
  const pose=[[0,-.04,0,0,.06],[1,-.08,-.06,0,.2],[-2.5,.1,.22,0,.08],[2,-.16,-.14,4,.5],[3.6,-.25,-.26,7,.95],[3.2,-.23,-.23,6,.8],[1,-.1,-.05,1,.3]];
  const hero=actor(0,'victor',k,150,i=>{const [rise,pitch,dip,gape,spread]=pose[i];return {yaw:.86,elevation:.03,expression:i===3||i===4||i===5?'happy':undefined,wind:{phase:i*1.4,power:.8},motion:{...still,rise,pitch,dip,gape,...(i>2&&i<6?{soar:[0,0,0,.5,.98,.8][i],reach:.95}:{spread})}}},gold);
  const kid=little('victor',k,i=>({yaw:.7,elevation:.04,...peep[i]}),gold);
  const mates=[1,2].map(id=>actor(id,'mates',k*.86,146,i=>({yaw:id===1?1.02:-.95,elevation:.06,wind:{phase:i,power:.6},expression:i===2?'happy':undefined,motion:{...still,rise:[0,-3.5,3][i],pitch:[0,.34,-.12][i],dip:[-.12,.5,-.16][i],gape:[0,0,4][i],spread:[.06,.32,1.05][i]}}),gold));
  const cast=prep(()=>C.openingLight.readyRelic(qc));
  const sky=prep(function*(){
    const W=round(w*1.15),g=surface(W,round(h*1.2));
    paste(g,gradient(W,g.canvas.height,[[0,0x3a3f8c],[.2,0x8a5aa8],[.36,0xe8788a],[.5,0xffb06a],[.64,0xffe49a],[1,0xffe49a]]),0,0);
    for(let i=0;i<9;i++){cumulus(g,(i+.3)/9*W,h*(.12+.075*(i%4)),q*(.8+.6*(i%3)/2),['#fff0b8','#ffb878','#f0788a','#a85a9c'],120+i);yield}
    return g.canvas;
  });
  // The bowl with the roof off, full to the top, flags out.
  const stands=[0,1].map(beat=>prep(function*(){
    const W=round(w*1.1),g=surface(W,h),line=x=>{const u=x/W-.62;return h*(.6-.62*u*u-.05*abs(u))},tones=['#ffcf80','#fff0d0','#e8604a','#3aa89a','#f59ab0','#fff6e4','#c98a3c'],r=rng(55);
    for(let x=0;x<W;x++)box(g,'#7a3560',x,line(x),1,h);yield;
    for(let j=0;j<18;j++){
      const o=j*h*.0165,step=(3.1+j*.16)*q;
      for(let x=(j%2)*step*.5;x<W;x+=step){
        const y=line(x)+3*q+o,a=r(),up=beat===+(a<.5)?2*q:0;
        if(y>h*.74)continue;
        box(g,j%2?'#5a2450':'#6a2c58',x-step/2,y+1.6*q,step+1,max(1,h*.0165));box(g,tones[floor(a*7)],x-1.2*q,y-up,max(2,2.4*q),max(2,3*q));box(g,'#e0393a',x-.4*q,y-up-q,max(1,q),max(1,q));
      }
      if(j%3===2)yield;
    }
    for(let i=0;i<13;i++){const x=(i+.5)/13*W,y=line(x),l=h*.075,c=['#1aa5a8','#ffbf1f','#e8453c'][i%3];stroke(g,'#4a1f48',x,y+2,x,y-l,max(1,round(1.4*q)));for(let j=0;j<16*q;j++)box(g,c,x+1+j,y-l+sin(j*.35/q+beat*2+i)*2*q+j*.16,1,max(1,(8-j*.36/q)*q))}
    for(let x=0;x<W;x++)box(g,'#ffd48a',x,line(x));
    return g.canvas;
  }));
  // Three steps of a painted podium.
  const block=prep(function*(){
    const g=surface(w,h),step=(x0,x1,y,n)=>{
      box(g,'#8c2440',x0,y,x1-x0,h);for(let x=x0;x<x1;x+=2)if(noise(x,y,14,3)>.55)box(g,'#7a1c3a',x,y,2,h);
      box(g,'#ffe6b0',x0-3*q,y,x1-x0+6*q,5*q);box(g,'#d89048',x0-3*q,y+5*q,x1-x0+6*q,3*q);box(g,'#5a1434',x0,y+8*q,x1-x0,3*q);box(g,'#ffd98a',x1-2*q,y+8*q,2*q,h);
      // An egg for each place, painted on.
      const m=(x0+x1)/2;for(let i=0;i<n;i++)oval(g,'#ffd98a',m+(i-(n-1)/2)*24*q,y+h*.1,8*q,10.5*q);
    };
    const a=cx-k*.42,b=X+k*.4;
    if(tall){step(a,b,top,1);step(-9,w*.45,top+h*.17,2);step(w*.55,w+9,top+h*.19,3)}
    else{step(a-k*.98,a,top+h*.1,2);step(b,b+k*.98,top+h*.13,3);step(a,b,top,1)}
    return g.canvas;
  });
  const cry=1.5;
  function draw(g,t){
    const e=1-(1-clamp(t/1.7))**2,o=round((1-e)*h*.13),u=t-cry,on=u>0&&u<1.7,[dx,dy]=jolt(u,5,.5),rise=ramp(t,0,2.6),SY=sy+h*.16*(1-rise)-o*.4,end=ramp(t,2.75,4),beam=.5+.5*rise;
    g.save();g.translate(dx,dy);
    paste(g,sky.get(),-w*.07-t*3,-h*.06-o*.3);
    glow(g,sx,SY,R*3.4,0xffd070,.95);rays(g,sx,SY,w*1.05,t*1.3,0xfff4c4,.35+.3*rise,18,.075);sun(g,sx,SY,R*(1+.05*(on?1:0)),t,1);
    const cv=stands[floor(t*4)%2].get();paste(g,cv,-w*.05,round(h*.03-o*.6));
    fog(g,w,h*.62-o*.5,h*.09,0xffe0a0,.5);
    for(const [i,X0,Y0,at] of [[0,.14,.2,1.5],[1,.5,.13,2],[2,.3,.28,2.5],[3,.88,.16,2.25]]){const a=t-at;if(a>0&&a<1){const r=rng(i+3),L=h*.17*(1-(1-min(1,a*1.5))**3);for(let j=0;j<34;j++){const c=j/34*2*PI,v=.5+.5*r();if(grain(j,floor(t*20))>a)box(g,['#ffffff','#fff0a0','#ff8a7a','#7ff0e0'][(j+i)%4],w*X0+cos(c)*L*v,h*Y0+sin(c)*L*v+a*a*h*.05,2,2)}}}
    const up=-round(o*1.15);
    paste(g,block.get(),0,-up*1);
    const Y=top-up,place=tall?[{x:w*.23,y:Y+h*.17,k:k*.86},{x:w*.78,y:Y+h*.19,k:k*.86}]:[{x:cx-k*.86,y:Y+h*.1,k:k*.86},{x:X+k*.86,y:Y+h*.13,k:k*.86}];
    // They bow first, and then they join in.
    const court=()=>{for(const id of [2,1]){const p=place[id-1],i=t>.5&&t<1.4?1:on&&t>1.85?2:0;oval(g,'#5a1434',p.x,p.y+2*q,k*.26,4*q);stand(g,mates[id-1],i,p,0,i===2?abs(sin(t*9+id))*.05:0)}};
    if(!tall)court();
    oval(g,'#a85a3a',cx,Y+2*q,k*.3,4*q);
    cup(g,X,Y+3*q,qc,[[sx>X?.7:-.7,.35,.5,1.2],[-.6,.5,.6,.6]],1.05,t);
    const H=on?u<.09?3:4+(floor(u*13)%2):t<.95?floor(t*2)%2:t<cry?2:6;
    stand(g,hero,H,{x:cx,y:Y+2,k});
    // The best seat in the house.
    const egg=Y+3*q-161*qc,hop=clamp((t-.45)/.5),from={x:cx+k*.52,y:Y+2},kx=mix(from.x,X,hop),ky=mix(from.y,egg,hop)-sin(hop*PI)*k*.32;
    stand(g,kid,hop>0&&hop<1?5:t<.45?0:on?u<.07?3:4+(floor(u*14)%2):t<cry-.3?0:t<cry?2:6,{x:kx,y:ky,k});
    if(tall)court();
    if(on)for(let j=0;j<5;j++){const v=u*1.1-j*.16;if(v<0||v>1)continue;g.globalAlpha=(1-v)*.55;g.strokeStyle='#fff6c8';g.lineWidth=max(1,round((4-v*3)*q));g.beginPath();g.arc(round(cx+k*.3),round(Y-k*.8),k*(.2+v*1.9),-PI*.62,PI*.1);g.stroke();g.globalAlpha=1}
    confetti(g,w,h,t+3,tall?70:120);
    for(let i=0;i<9;i++){const v=(t*.22+i*.137)%1;feather(g,w*((i*.618)%1)+sin(v*6+i)*20*q,h*(v*1.15-.08),max(2,round((4+i%3*2)*q)),v*8+i,['#ffffff','#ffcf70','#7fd8b0'][i%3],['#d0a0b0','#b8682c','#2a7a6a'][i%3])}
    g.restore();
    flare(g,sx+dx,SY+dy,w*(.5+.4*rise),.8+.3*(on?1:0));
    veil(g,'#fff6d2',.95*max(0,1-t/.45)**1.4,w,h);
    // The light takes the picture, and leaves the title.
    if(end){glow(g,sx,SY,w*1.5*end,0xfff0b8,end);veil(g,'#fff6d2',end**1.7,w,h)}else vignette(g,w,h,.35);
  }
  return {draw,jobs:[cast,sky,...stands,block,...hero.jobs([0,2,4]),...kid.jobs([0,2,4]),...mates.flatMap(m=>m.jobs([0,1])),...hero.jobs([1,3,5,6],true),...kid.jobs([3,5,1,6],true),...mates.flatMap(m=>m.jobs([2],true))]};
}
C.openingStory={rain,harvest,kiln,arrival,tunnel,parade,jostle,leap,down,rail,gain,inferno,win,chick,peep,little};
})();
