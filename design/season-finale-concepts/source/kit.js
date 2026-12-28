// Shared by the three Season finale concepts. Adds a chick, props and firelight
// to the Race day drawing kit, on the same 720x450 grid shown at twice the size.
(() => {
'use strict';
const {C,A,L,O,W,H,noise,rng,surface,box,oval,stroke,clamp,mix,grain,etch,grade,finishAll,text}=RD;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,hypot}=Math;
Object.assign(RD.cast,{
  barnaby:{color:2,owner:0,sex:'R',comb:1,tail:1},
  snow:{color:3,owner:3,sex:'H',comb:0,tail:0},
  rust:{color:1,owner:2,sex:'H',comb:1,tail:0},
  king:{color:3,owner:1,sex:'R',comb:2,tail:1},
  buff:{color:0,owner:4,sex:'R',comb:2,tail:0}
});
// The opening film's chick, sculpted at the size it is shown.
const brood=new Map();
function kid(pose,size,look={}){
  const id=JSON.stringify([pose,size,look]);
  if(brood.has(id))return brood.get(id);
  const n=ceil(size/2)*2,opt={span:72,pivot:.86,elevation:.08,shadow:false,dither:.6,...pose,resolution:n};
  const film=finishAll(C.sdf.bake(C.openingStory.chick(pose),opt)),out={...grade(film,look),n,pivot:opt.pivot,unit:n/opt.span};
  brood.set(id,out);return out;
}
// Props share the county's materials. `make` gets the world to build in.
const shed=new Map();
function prop(key,w,h,make,opt={}){
  if(!shed.has(key)){const g=A.world(w,h,{elevation:.16,...opt});make(g);shed.set(key,g.draw())}
  return shed.get(key);
}
// Multiply what is already drawn by a colour that depends on where it is.
function relight(g,light,x0=0,y0=0,w=g.canvas.width,h=g.canvas.height){
  const img=g.getImageData(x0,y0,w,h),px=img.data;
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p+=4){
    if(!px[p+3])continue;
    const [r,q,b]=light(x+x0,y+y0),d=.94+grain(x+x0,y+y0)*.12;
    px[p]=min(255,px[p]*r*d);px[p+1]=min(255,px[p+1]*q*d);px[p+2]=min(255,px[p+2]*b*d);
  }
  g.putImageData(img,x0,y0);
}
// Tint a finished prop for its scene without changing the original.
function lit(cv,light){const g=surface(cv.width,cv.height);g.drawImage(cv,0,0);relight(g,light);return g.canvas}
// The outline of anything drawn, softened, as numbers from 0 to 1.
function shape(cv,scale=1,blur=0,extra){
  const pad=blur*2+2,w=ceil(cv.width*scale)+pad*2,h=ceil(cv.height*scale)+pad*2,g=surface(w,h);
  g.imageSmoothingEnabled=true;g.drawImage(cv,pad,pad,cv.width*scale,cv.height*scale);extra?.(g,pad,scale);
  const px=g.getImageData(0,0,w,h).data;let a=new Float32Array(w*h);
  for(let i=0;i<a.length;i++)a[i]=px[i*4+3]>110?1:0;
  for(let pass=0;pass<(blur?2:0);pass++){
    const n=2*blur+1,o=new Float32Array(w*h),z=new Float32Array(w*h);
    for(let y=0;y<h;y++){let v=0;for(let x=-blur;x<w;x++){v+=(x+blur<w?a[y*w+x+blur]:0)-(x-blur-1>=0?a[y*w+x-blur-1]:0);if(x>=0)o[y*w+x]=v/n}}
    for(let x=0;x<w;x++){let v=0;for(let y=-blur;y<h;y++){v+=(y+blur<h?o[(y+blur)*w+x]:0)-(y-blur-1>=0?o[(y-blur-1)*w+x]:0);if(y>=0)z[y*w+x]=v/n}}
    a=z;
  }
  return {a,w,h,pad,at:(x,y)=>x<0||y<0||x>=w||y>=h?0:a[floor(y)*w+floor(x)]};
}
// Bird canvases know where their feet are. Give the same for their outline.
function outline(b,scale,blur,extra){const s=shape(b.cv,scale,blur,extra);return {...s,dx:(b.x-b.n/2)*scale-s.pad,dy:(b.y-b.n*b.pivot)*scale-s.pad}}
const under=(s,x,y,X,Y,flip)=>s.at(flip?(X-x)-s.dx:(x-X)-s.dx,(y-Y)-s.dy);
// An egg, narrow end up. Returns how far out a point lies: under 1 is inside.
const ovum=(u,v)=>hypot(u/(1+.17*v),v);
// Loose straw in a heap. `tone(x,y)` picks how brightly each stalk is lit.
const stalks=['#2a1014','#4a1f18','#74371c','#a15a22','#cb842d','#eab043','#ffd66b','#fff0ac'];
function straw(g,cx,cy,wide,tall,n,seed,tone=()=>.6,long=22){
  const r=rng(seed);
  for(let i=0;i<n;i++){
    const u=r()*2-1,x=cx+u*wide,y=cy+(r()-.5)*tall*(1-abs(u)*.45)+abs(u)**2.2*tall*.42,a=(r()-.5)*1.5+(r()<.5?PI:0),l=long*(.4+r()*.8),k=clamp(tone(x,y)+(r()-.5)*.34);
    const X=x+cos(a)*l,Y=y+sin(a)*l*.42-r()*3,c=stalks[clamp(floor(k*8),0,7)];
    if(k>.3)stroke(g,stalks[0],x,y+1,X,Y+1,1);
    stroke(g,c,x,y,X,Y,1);
  }
}
// Fine dust and sparks that hang in a beam.
function sparks(g,x,y,sx,sy,n,seed,cols=['#fff3b0','#ffc84a','#ff8f2e']){
  const r=rng(seed);
  for(let i=0;i<n;i++){const a=r()*2*PI,d=sqrt(r()),X=x+cos(a)*d*sx,Y=y+sin(a)*d*sy;box(g,cols[i%cols.length],X,Y,r()<.16?2:1,r()<.16?2:1)}
}
function crown(g,x,y,k,color){
  g.fillStyle=color;g.beginPath();
  for(const [u,v] of [[-9,0],[-11,-12],[-5.4,-6],[0,-15],[5.4,-6],[11,-12],[9,0]])g.lineTo(x+u*k,y+v*k);
  g.fill();for(const [u,v] of [[-11,-13],[0,-16],[11,-13]])oval(g,color,x+u*k,y+v*k,2*k);
}
const button=(q,s,x,y,{w=330,color='#ffc83c',lip='#7a3a10',shine='#ffe590',word='#3a1826'}={})=>{
  q.fillStyle=lip;q.fillRect(x,y+8,w,82);q.fillStyle=color;q.fillRect(x,y,w,82);q.fillStyle=shine;q.fillRect(x,y,w,5);
  text(q,s,x+w/2,y+54,{size:40,color:word,align:'center',drop:0});
};
// Honey's three skills, set the way the game sets them.
function skills(q,x,y,{color='#fff6da',quiet='#ffdf9a',edge='#24121f',gap=170}={}){
  [['2','Dash'],['6','Forage'],['7','Flair']].forEach(([n,s],i)=>{const X=x+(i-1)*gap;text(q,n,X,y,{size:56,align:'center',color,edge,drop:4});text(q,s,X,y+38,{size:28,align:'center',color:quiet,edge,drop:3})});
}
// The county's hay bale.
function bale(s){
  const M=A.P;s.box(M.hay,0,5.4,0,17.5,10.8,12,1.9);
  for(const x of [-5.3,5.3])s.box(M.oak,x,5.4,0,1.1,11.3,12.4,.45);
  for(let j=0;j<5;j++)for(let i=0;i<3;i++)s.box(M.wheat,(i-1)*5+1-j%3,2+j*1.73,6.04,3.4,.5,.4,.18,0,0,0,(i+j)%3-1);
}
// A pleated show rosette with two tails.
function rosette(g,x,y,r,inks,{tails=1,disc='#fff6d8',ring='#ffca4a'}={}){
  const [dark,mid,pale]=inks;
  if(tails)for(const e of [-1,1])for(let j=0;j<r*2.3;j++){const X=x+e*(r*.18+j*.26),w=r*.5,cut=j>r*1.95?(j-r*1.95)*1.1:0;
    box(g,dark,X-w/2-1,y+j,w+2,1);box(g,e<0?mid:pale,X-w/2,y+j,w,1);if(cut)box(g,dark,X-cut,y+j,cut*2,1)}
  g.drawImage(etch(ceil(r*2)+4,ceil(r*2)+4,(i,j)=>{
    const u=i-r-1.5,v=j-r-1.5,d=hypot(u,v),a=Math.atan2(v,u),k=a/PI*11,p=k-floor(k),edge=r*(.93+.07*cos(a*22));
    if(d>edge)return -1;if(d>edge-1.3)return parseInt(dark.slice(1),16);
    if(d>r*.55)return parseInt((p<.34?dark:p<.72?mid:pale).slice(1),16);
    if(d>r*.46)return parseInt(ring.slice(1),16);return parseInt((u+v<-r*.3?'#ffffff':disc).slice(1),16);
  }),round(x-r-2),round(y-r-2));
}
Object.assign(RD,{bale,rosette,kid,prop,relight,lit,shape,outline,under,ovum,straw,sparks,crown,button,skills});
})();
