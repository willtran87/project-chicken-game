// The auction tent at night. Lanterns are the only light in it, so the canvas,
// the sawdust and the crowd are drawn once for each set of lanterns still lit.
// Made by the art workers, beside the season finale's pictures.
(() => {
'use strict';
const C=CTL,F=C.finaleArt,A=C.countyArt,{hash,noise,P}=A,{blank,grain,clamp}=C.barnArt,{etch,ink,hex,warm,kinds}=F;
const {sin,cos,PI,abs,floor,ceil,min,max,round,hypot}=Math;
const red=hex('09040c 12060f 200a13 380f18 58161d 7e2322 a93a28 d15f34 ee8f4c'),
  cream=hex('0c0812 170f1b 261925 432b30 684538 966843 c4934f e8bf6c fde59c'),
  dust=hex('07040b 0f0911 1c1018 301b1e 4c2b24 70422c 976037 bf8445 e0ab58 f5cf7a ffebab'),
  flame=hex('8c2f10 bd4b17 e2741f f79a30 ffbf4b ffdc72 fff0a6 fffde4'),
  glass=hex('0b0b18 121324 1b1e36 2a3050 434d74 6f7ca6');
const FAR=9.4,PLEAT=.62,BACK=8.7;

// What each pixel is made of and where it stands. None of that depends on the
// light, so it is worked out once and kept for the next set of lanterns.
let ground=null;
function survey(w,h,cam){
  const key=JSON.stringify([w,h,cam]);
  if(ground?.key===key)return ground;
  const {cx,y0,f,eye,rx,rz,cz}=cam,n=w*h,X=new Float32Array(n),Z=new Float32Array(n),tone=new Float32Array(n),kind=new Uint8Array(n);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){
    const u=(i-cx)/f,v=(j-y0)/f,z=v>0?eye/v:1e9;
    if(z>FAR){
      const x=u*FAR,y=eye-v*FAR,s=x/PLEAT+40,n=floor(s),q=s-n;
      // The canvas hangs in soft folds between its seams, under a dark roof.
      let t=.82+.2*sin(q*PI)+(noise(x*3+50,y*1.4+9,2,5)-.5)*.3;
      if(q<.05)t*=.55;
      if(y>3.05)t*=.55;else if(y>2.98)t*=.35;
      X[p]=x;Z[p]=y;tone[p]=t;kind[p]=n%2?1:2;
      continue;
    }
    const x=u*z,r=hypot(x/rx,(z-cz)/rz);
    let t=.8+(noise(x*9+90,z*7,2,3)-.5)*.34+(noise(x*42+300,z*19,2,8)-.5)*.26;
    t*=r<.86?1.1:r<.9?.5:.74;
    if(hash(floor(x*46),floor(z*17),6)>.985)t*=1.6;
    X[p]=x;Z[p]=z;tone[p]=t;
  }
  return ground={key,X,Z,tone,kind};
}
// The rest of the county came to watch. They are only shapes back there.
const faces=new Map();
function face(who){
  const key=JSON.stringify(who);
  if(!faces.has(key)){
    if(faces.size>60)faces.clear();
    const c=kinds.bird(who.src,{action:'idle',frame:0,yaw:who.yaw,elevation:.12},who.n,{shade:[.25,.15,.21],light:[.62,.43,.39]});
    const fg=c.getContext('2d');
    if(!fg)return new Uint8ClampedArray(who.n*who.n*4);
    faces.set(key,fg.getImageData(0,0,who.n,who.n).data);
  }
  return faces.get(key);
}
// A full ring glows. It never burns out to flat white.
const soft=(e,knee,top)=>e<knee?e:knee+(top-knee)*(1-Math.exp((knee-e)/(top-knee)));
// `lights` are {x,y,z,p}: where each flame is, in bird-heights, and its power.
function tent(w,h,cam,lights,ambient,crowd,shadows){
  const {X,Z,tone,kind}=survey(w,h,cam),c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  const img=g.createImageData(w,h),px=new Uint32Array(img.data.buffer);
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){
    const x=X[p],z=Z[p],k=kind[p];
    let e=ambient,v;
    if(k){
      e*=1.1;
      for(const l of lights){const dx=l.x-x,dy=l.y-z,dz=l.z-FAR;e+=l.p*1.5/(1+(dx*dx+dy*dy*.8+dz*dz)*.62)}
      v=ink(k===1?red:cream,clamp(soft(e,.5,.84)*tone[p]),i,j);
    }else{
      for(const l of lights){const dx=l.x-x,dz=l.z-z;e+=l.p*.44/(.3+(dx*dx+dz*dz+l.y*l.y)*.95)}
      v=ink(dust,clamp(soft(e,.62,1.02)*tone[p]),i,j);
    }
    px[p]=(0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0;
  }
  for(const who of crowd){
    const art=face(who),n=who.n,x0=round(who.x-n/2),y0=round(who.y-n*.84);
    let e=0;
    for(const l of lights)e+=l.p/(1+(l.x-who.at)**2+(l.z-BACK)**2);
    const k=(.1+min(.4,e*.46))*2;
    for(let y=0;y<n;y++){
      const Y=y0+y;
      if(Y<0||Y>=h)continue;
      for(let x=0;x<n;x++){
        const q=(y*n+x)*4,at=x0+x;
        if(at<0||at>=w||!art[q+3])continue;
        px[Y*w+at]=(0xff000000|min(255,art[q+2]*k)<<16|min(255,art[q+1]*k)<<8|min(255,art[q]*k))>>>0;
      }
    }
  }
  // Whoever stands in the ring presses a shadow into the sawdust.
  for(const [x,y,r,a] of shadows){
    if(!(r>0))continue;
    for(let j=-ceil(r*.2);j<=r*.2;j++){
      const d=round(r*Math.sqrt(max(0,1-(j/(r*.2))**2)));
      for(let i=-d;i<=d;i++){
        const X=round(x)+i,Y=round(y)+j;
        if(X<0||X>=w||Y<0||Y>=h)continue;
        const p=Y*w+X,o=px[p],b=1-a;
        px[p]=(0xff000000|round((o>>16&255)*b+10*a)<<16|round((o>>8&255)*b+2*a)<<8|round((o&255)*b+5*a))>>>0;
      }
    }
  }
  g.putImageData(img,0,0);
  return c;
}
// A stable lantern `k` pixels tall, on or out. It stands at (.4k, 1.04k).
function tint(c,[r,q,b]){
  const g=c.getContext('2d');
  if(!g)return c;
  const img=g.getImageData(0,0,c.width,c.height),px=img.data;
  for(let y=0,p=0;y<c.height;y++)for(let x=0;x<c.width;x++,p+=4)if(px[p+3]){const d=.94+grain(x,y)*.12;px[p]*=r*d;px[p+1]*=q*d;px[p+2]*=b*d}
  g.putImageData(img,0,0);
  return c;
}
function lantern(k,on){
  if(!(k>0))return blank(1,1);
  const s=k/150,w=ceil(120*s),h=ceil(170*s),art=A.world(w,h,{elevation:.12}),m=art.at(60*s,156*s,0,4.2*s),M=P.iron;
  m.drum(M,0,1.6,0,3.2,7,7,.8);m.drum(M,0,4,0,1.8,5.6,5.6,.5);
  m.drum(M,0,21.4,0,2.2,5.8,5.8,.6);m.drum(M,0,23.6,0,2.6,4.2,4.2,1);m.drum(M,0,26,0,2.2,2.2,2.2,.6);
  for(let i=0;i<=40;i++){const a=PI*i/40;m.ball(M,cos(a)*6.2,23+sin(a)*10,0,.7,.7,.7,.3)}
  for(const x of [-6.1,6.1])m.box(M,x,12.6,0,.9,18,.9,.2);
  const rx=23*s,ry=36*s,x0=round(60*s-rx),y0=round(101*s-ry);
  const pane=etch(ceil(rx*2)+1,ceil(ry*2)+1,(i,j)=>{
    const u=(i+.5-rx)/rx,v=(j+.5-ry)/ry;
    if(abs(v)>1||abs(u)>1-.16*v**4-.08*abs(v))return -1;
    if(on){
      const f=hypot(u/.42,(v-.25)/(v<.25?.85:.42));
      return ink(flame,clamp(1.05-.34*f-.22*u*u),i,j,.8);
    }
    let t=.24+.13*(1-abs(u))*(1-v);
    if(abs(u+.45)<.09&&v<.4)t+=.42;
    return ink(glass,clamp(t+(noise(i/3,j/3,2,3)-.5)*.14),i,j,.7);
  });
  const c=blank(w,h),g=c.getContext('2d');
  if(!g)return c;
  g.drawImage(pane,x0,y0);
  g.drawImage(tint(copy(art.draw()),on?[.6,.38,.28]:[.26,.27,.5]),0,0);
  return c;
}
function copy(c){const o=blank(c.width,c.height),g=o.getContext('2d');if(g)g.drawImage(c,0,0);return o}
// What the bird stands on, `v` bright.
function stage(n,v){
  const g=A.world(n,round(n*.8),{elevation:.2}),s=g.at(n/2,n*.613,.12,n/28.8);
  s.box(P.hay,0,5.4,0,17.5,10.8,12,1.9);
  for(const x of [-5.3,5.3])s.box(P.oak,x,5.4,0,1.1,11.3,12.4,.45);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++)s.box(P.wheat,(i-1)*5+1-j%3,2+j*1.73,6.04,3.4,.5,.4,.18,0,0,0,(i+j)%3-1);
  return warm(g.draw(),()=>v);
}
Object.assign(kinds,{tent,lantern,saleBale:stage});
C.saleArt={FAR,BACK};
})();
