// Shared by the three Olympic event concepts: one real tug of war, one real
// jump, and the game's own type and buttons. The tug is the first pull of a
// practice semifinal in the season "Gate15". The rivals brace, and a steady
// pull beats them by one mark.
(() => {
'use strict';
const {C,A,L,W,H,surface,box,stroke,clamp,mix,grade,finishAll}=RD,{sin,cos,PI,abs,ceil,round,hypot,max,min}=Math;
Object.assign(RD.cast,{
  mabel:{color:0,owner:0,scarf:0,sex:'H',comb:0,tail:0},barnaby:{color:2,owner:0,scarf:0,sex:'R',comb:1,tail:1},
  porridge:{color:2,owner:48,scarf:1,sex:'R',comb:2,tail:2},toffee:{color:3,owner:48,scarf:1,sex:'H',comb:2,tail:1}
});
const tug={
  mine:'Mabel & Barnaby',theirs:'Porridge & Toffee',grip:2,likely:[['Brace',60],['Steady',25],['Heave',15]],
  calls:[{name:'Brace',odds:46,grip:3},{name:'Steady pull',odds:61,grip:2},{name:'Big heave',odds:52,grip:0}]
};
const jump={who:'Mabel',far:16,odds:42,ramp:1.6,wind:1,best:13.1};
// Any bird, from any side, and where its beak and feet end up.
const flock=new Map();
function beast(who,n,pose={},look={}){
  const id=JSON.stringify([who,n,pose,look]);
  if(flock.has(id))return flock.get(id);
  n=ceil(n/2)*2;
  const opt={span:140,pivot:.8,elevation:.12,yaw:1.36,action:'idle',frame:0,frames:8,shadow:false,dither:.6,fluff:n>330?.55:0,...pose,resolution:n,anchors:{}};
  const film=finishAll(C.sdf.bake(C.sculpt(RD.cast[who]||who,opt),opt)),cam=C.sdf.camera(opt.yaw,opt.elevation,opt.roll),[bx,by]=cam(opt.anchors.beak);
  const out={...grade(film,look),n,pivot:opt.pivot,unit:n/opt.span,beak:[bx*n/opt.span,by*n/opt.span]};
  flock.set(id,out);return out;
}
// Stand it with its feet at x, y. Gives back the tip of its beak.
function put(g,b,x,y,flip=false){
  const X=round(x-b.n/2)+b.x,Y=round(y-b.n*b.pivot)+b.y;
  g.imageSmoothingEnabled=false;
  if(flip){g.save();g.translate(round(x)*2,0);g.scale(-1,1);g.drawImage(b.cv,X,Y);g.restore()}
  else g.drawImage(b.cv,X,Y);
  return {x:x+(flip?-1:1)*b.beak[0],y:y+b.beak[1]};
}
// How a bird hauls on a rope: `lean` 0 is standing, 5 is everything it has.
const haul=(lean,frame=0,plant=false,extra={})=>{const f=abs(lean)/5;return {action:lean?'walk':'idle',frame,frames:8,...extra,
  motion:{pitch:-lean*.069,rise:-(plant?10:5)*f,tuck:f*4,spread:.16+f*(plant?.48:1.21),bank:.04,feet:0,dip:lean*.057,look:0,gape:2,...extra.motion}}};
// A twisted rope that hangs a little between two points.
function rope(g,a,b,{sag=5,w=4,inks=['#4a2319','#a74a20','#fda832','#fff09b','#a7551e']}={}){
  const n=ceil(hypot(b.x-a.x,b.y-a.y));
  for(let i=0;i<=n;i++){
    const u=i/n,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u+4*u*(1-u)*sag,t=(i%round(w*1.6))/(w*1.6)*w;
    box(g,inks[0],x,y-w/2-1,1,w+2);box(g,inks[1],x,y-w/2,1,w);box(g,inks[2],x,y-w/2,1,max(1,w-1));box(g,inks[3],x,y-w/2,1,max(1,w*.26));box(g,inks[4],x,y-w/2+t,1,max(1,w*.32));
  }
}
// ---- Words and buttons, from the game's own cloth and type.
const icon=C.hudSymbol;
const css=`
#concept{position:fixed;inset:0;z-index:40;font:400 20px/1.1 var(--display);color:var(--linen);background:#1c0a22}
#concept>canvas{position:absolute;inset:0;width:1440px;height:900px;image-rendering:pixelated}
#concept .at{position:absolute;white-space:nowrap}
#concept .title{left:20px;top:14px;display:flex;gap:16px;align-items:baseline;padding:11px 18px 13px}
#concept .title b{font:400 28px/1 var(--display);color:var(--gold)}
#concept .out{right:20px;top:14px;display:flex;gap:10px}#app #concept .out button{min-height:52px;padding:8px 18px;font-size:20px}
#concept .side{display:flex;align-items:center;gap:12px;padding:9px 14px 11px;border-left:8px solid var(--c)}
#concept .side.r{border-left:0;border-right:8px solid var(--c)}
#concept .side small{font:400 17px/1 var(--display);color:var(--pale)}
#concept .big{font:400 72px/1 var(--display);color:#fff3c4;paint-order:stroke;-webkit-text-stroke:12px #24121f;text-shadow:0 6px #24121f;text-align:center;transform:translateX(-50%)}
#concept .line{font:400 28px/1.2 var(--display);color:#fff6da;paint-order:stroke;-webkit-text-stroke:8px #24121f;text-shadow:0 3px #24121f;text-align:center;transform:translateX(-50%)}
#concept .skip{right:20px;bottom:20px;padding:13px 26px 15px;font-size:24px}`;
const title=(name,where)=>`<div class="title at cap"><b>${name}</b><span>${where}</span></div>`;
const out=()=>`<div class="out at"><button class="gold">${icon('medal',20)} All events</button><button class="outline" aria-label="Close">✕</button></div>`;
const skip='<div class="skip at cap">Skip</div>';
const pips=(n,of=3)=>'<span class="pips">'+Array.from({length:of},(_,i)=>`<i class="${i<n?'lit':''}"></i>`).join('')+'</span>';
function page(g,words,extra=''){
  document.querySelector('#concept')?.remove();
  const s=document.createElement('section');s.id='concept';s.innerHTML=`<style>${css}${extra}</style>`;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.getContext('2d').drawImage(g.canvas,0,0);s.append(cv);
  s.insertAdjacentHTML('beforeend',words);document.querySelector('#app').append(s);
}
Object.assign(RD,{tug,jump,beast,put,haul,rope,page,ui:{icon,title,out,skip,pips}});
})();
