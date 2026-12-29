// The wheat field on screen. An event says what is mown, who is out there and
// where they have got to. The birds are small, seen from the air, and the low
// sun makes their shadows enormous, so it is the shadows you watch.
(() => {
'use strict';
const C=CTL,A=C.mownArt,S=C.studio,L=C.openingLight,{clamp,mix,smooth}=C.barnArt;
const {sin,cos,PI,abs,floor,ceil,min,max,round,sqrt,hypot}=Math;
const {ABOVE,LOW,LONG,looks,facing,inks,css}=A,SPAN=140,PIVOT=.8;
const even=v=>max(2,round(v/2)*2);

// ---- What a window of this size needs. Whole screen pixels to each drawn one,
// and the field units that fit: 720 by 450, or 400 by 820 on an upright phone.
const views=new WeakMap(),cards=new WeakMap();
function view(el){
  if(cards.has(el))return cards.get(el);
  const room=el.parentElement,width=room?.clientWidth||innerWidth,height=room?.clientHeight||innerHeight,ratio=window.devicePixelRatio||1,key=[width,height,ratio].join();
  const known=views.get(el);
  if(known?.key===key)return known;
  const pw=max(1,round(width*ratio)),ph=max(1,round(height*ratio)),k=max(1,round(sqrt(pw*ph/4e5)));
  const w=ceil(pw/k),h=ceil(ph/k),tall=h>w,W=tall?400:720,H=tall?820:450,u=round(min(w/W,h/H)*500)/500;
  const ox=round((w-W*u)/2),oy=round((h-H*u)/2);
  // On a little phone the words and caps can't shrink with the field.
  const v={key,w,h,u,ox,oy,tall,W,H,q:k/ratio,small:tall?ph/ratio<700:u*k/ratio<1.05,size:[w,h,u,ox,oy],X:x=>round(ox+x*u),Y:y=>round(oy+y*u)};
  if(el.width!==w)el.width=w;
  if(el.height!==h)el.height=h;
  el.style.width=w*v.q+'px';el.style.height=h*v.q+'px';
  views.set(el,v);
  // The words over the field are measured in the same units.
  el.closest('.mown')?.style.setProperty('--u',(u*v.q).toFixed(4)+'px');
  return v;
}
// A small picture of the field that is not a screen, like a card on the board.
function card(el,again){
  const w=el.width,h=el.height;
  cards.set(el,{w,h,u:1,ox:0,oy:0,tall:false,W:w,H:h,q:1,size:[w,h,1,0,0],X:round,Y:round,card:true,again:()=>{if(el.isConnected)again()}});
}
const blank=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

// ---- Fields come from the art workers. Until one arrives, the last one stays.
const lands=new Map(),asked=new Set();
let before=null;
const again=()=>{C.ui?.olympics?.refresh?.();C.ui?.carnival?.refresh?.()};
function keep(id,image){
  lands.set(id,image);
  if(lands.size>12){const [old,im]=lands.entries().next().value;lands.delete(old);if(before!==im)im.close?.()}
}
const named=new WeakMap();
const idOf=(v,scene)=>{
  if(!named.has(scene))named.set(scene,JSON.stringify(scene));
  return v.size.join()+named.get(scene);
};
function land(v,scene,early,rank='urgent'){
  const id=idOf(v,scene),known=lands.get(id);
  if(known){lands.delete(id);lands.set(id,known);return known}
  if(asked.has(id)&&!S.strict())return null;
  const args=['land',...v.size,scene];
  if(!S.strict()){
    asked.add(id);
    if(S.order('mown:'+id,'mown',()=>args,image=>{
      asked.delete(id);
      if(image)keep(id,image);else if(image===null&&!early)keep(id,A.draw(args));
      (v.again||again)();
    },early?'ahead':rank))return null;
    asked.delete(id);
  }
  if(early)return null;
  const image=A.draw(args);
  keep(id,image);
  return image;
}
// Where the stubble is, as a mask. Shadows fall lower there than on the crop.
const masks=new Map();
function mask(v,scene){
  const id=v.size.join()+JSON.stringify(scene.cut);
  if(masks.has(id))return masks.get(id);
  if(masks.size>5)masks.delete(masks.keys().next().value);
  const c=blank(v.w,v.h),g=c.getContext('2d');
  g.setTransform(v.u,0,0,v.u,v.ox,v.oy);g.lineCap='round';
  for(const [kind,...a] of scene.cut){
    if(kind==='glyphs')continue;
    g.beginPath();
    if(kind==='spot'){g.ellipse(a[0],a[1],a[2],a[2]*.9,0,0,2*PI);g.fill()}
    else if(kind==='strip'){g.moveTo(a[0],a[1]);g.lineTo(a[2]+.01,a[3]);g.lineWidth=2*a[4];g.stroke()}
    else if(kind==='wave'){const [x0,x1,y,amp,len,ph,r]=a;for(let x=x0;x<=x1;x+=4)g.lineTo(x,y+amp*sin(x*len+ph));g.lineWidth=2*r;g.stroke()}
    else if(kind==='bar'){g.lineCap='butt';g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.lineWidth=2*a[4];g.stroke();g.lineCap='round'}
    else{
      const [x,y,bend,r,side,q,gap]=a,trim=Math.asin(min(1,gap/bend)),from=side>0?-PI/2+trim:PI/2+trim;
      g.save();g.lineCap='butt';g.translate(x,y);g.scale(1,q);g.arc(0,0,bend,from,from+PI-2*trim);g.lineWidth=2*r;g.stroke();g.restore();
    }
  }
  masks.set(id,c);
  return c;
}

// ---- Birds, from above and as the sun sees them.
const tops=S.shelf('mown',460,(...args)=>A.draw(args)),falls=S.shelf('mown',460,(...args)=>A.draw(args)),rigs=new Map();
const light=u=>({shade:[.74,.62,.82],light:[1.14,1.04,.86],rim:[{from:[0,.95],color:0xffe6a0,width:max(1,round(2*u)),power:.8,inner:.3}]});
const coat=(b,scarf)=>{const l=S.likeness(b);return scarf==null?l:{...l,scarf}};
const likeOf=src=>[src.id,src.owner,src.sex,src.breed,src.plume,src.mist,src.color,src.comb,src.tail,src.stripe,src.scarf].join('/');
function rig(src,pose,id){
  if(!rigs.has(id)){
    if(rigs.size>900)rigs.clear();
    const opt={span:SPAN,pivot:PIVOT,elevation:ABOVE,...pose,anchors:{}};
    C.sculpt(src,opt);
    const at=e=>C.sdf.camera(opt.yaw,e,opt.roll)(opt.anchors.beak).map(n=>n/SPAN);
    rigs.set(id,{top:at(ABOVE),side:at(LOW)});
  }
  return rigs.get(id);
}
// Poses that will be wanted in a moment: [bird, size, side, poses, shades].
function warm(canvas,list){
  if(S.strict())return;
  const {u}=view(canvas);
  for(const [b,size,side,poses] of list){
    const src=coat(b),n=even(size*u);
    for(const pose of poses){
      const p={action:'idle',frame:0,frames:8,yaw:1.36,pivot:PIVOT,...pose},id=likeOf(src)+JSON.stringify(p);
      tops.soon('top'+n+id,()=>['bird',src,{...p,elevation:ABOVE},n,light(u)]);
      falls.soon('low'+side+n+id,()=>['cast',src,p,n,side]);
    }
  }
}
const sheets=new Map();
function sheet(name,v){
  let c=sheets.get(name);
  if(!c)sheets.set(name,c=blank(v.w,v.h));
  if(c.width!==v.w||c.height!==v.h){c.width=v.w;c.height=v.h}
  const g=c.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,v.w,v.h);
  return g;
}

// How far the sun has gone down, from 0 to 1. An event runs from a bright
// afternoon to its last light, so the shadows are how you tell the time.
let sun=0,lower=false;
const dusk=v=>{sun=clamp(v)};
// The color of the hour, darkest up the field. It is painted once for each step
// the sun takes, because blending it afresh on every frame is slow without a
// graphics card.
const hour=document.createElement('canvas');
function evening(g,v,late){
  const step=round(late*40)/40,key=[v.w,v.h,step].join(),tint=(r,gr,b)=>'rgb('+[r,gr,b].map(n=>round(255-n*step)).join()+')';
  if(hour.key!==key){
    hour.key=key;hour.width=v.w;hour.height=v.h;
    const h=hour.getContext('2d'),from=h.createLinearGradient(0,v.h,v.w*.25,0);
    from.addColorStop(0,tint(0,22,82));from.addColorStop(.6,tint(0,42,104));from.addColorStop(1,tint(26,84,112));
    h.fillStyle=from;h.fillRect(0,0,v.w,v.h);
  }
  g.globalCompositeOperation='multiply';g.drawImage(hour,0,0);g.globalCompositeOperation='source-over';
}
// Run a scene that something else is about to be painted over.
// `hidden`: nothing of it will show, so it is not what the next field grows out of.
function under(run,hidden=false){const was=before;lower=true;try{return run()}finally{lower=false;if(hidden)before=was}}

// ---- One picture. Tell it who and what, then `show` puts it all down.
function begin(canvas,scene,time=0){
  const v=view(canvas),g=canvas.getContext('2d'),{u,X,Y}=v,flock=[],above=[],words=[],late=v.card?0:sun,far=1+.5*late;
  let missing=false,shade=null;
  if(!g)return null;
  // All the shadows go on one sheet, so two that cross are no darker than one.
  const ground=()=>shade||=sheet('shade',v);
  const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(round(x),round(y),max(1,round(w)),max(1,round(h)))};
  // Feet at x, y. `up` lifts a bird off the ground, and its shadow falls
  // `away` up the field. `shade` is what differs in the pose the sun sees.
  function bird(b,x,y,{size=128,pose={},flip=false,side='mine',slant=0,slot,scarf,up=0,away=0,long=1,drift=0,shade:lit,ghost=false}={}){
    long*=far;
    const src=coat(b,scarf),p={action:'idle',frame:0,frames:8,yaw:1.36,pivot:PIVOT,...pose},n=even(size*u);
    const who=likeOf(src);
    const id=who+JSON.stringify(p),q=lit?{...p,...lit}:p,laid=lit?who+JSON.stringify(q):id;
    const f=flip?-1:1,r=rig(src,p,id),s=lit?rig(src,q,laid):r,place=slot==null?undefined:slot+n;
    const top=tops.get('top'+n+id,()=>['bird',src,{...p,elevation:ABOVE},n,light(u)],place,true);
    const low=falls.get('low'+side+n+laid,()=>['cast',src,q,n,side],place,true),deep=n*LONG*long,sx=x+drift*f;
    if(!low||!top&&!ghost)missing=true;
    if(low){
      const t=ground();
      t.setTransform(f,0,f*slant/LONG,1,X(sx),Y(y-away));t.imageSmoothingEnabled=true;
      t.drawImage(low,-n/2,-deep*PIVOT,n,deep);t.setTransform(1,0,0,1,0,0);
    }
    if(!ghost)flock.push({y,draw(){
      if(!top)return;
      g.save();g.translate(X(x),Y(y-up));if(flip)g.scale(-1,1);g.drawImage(top,-n/2,-round(n*PIVOT),n,n);g.restore();
    }});
    return {x:x+f*r.top[0]*size,y:y-up+r.top[1]*size,sx:sx+f*(s.side[0]+slant*s.side[1])*size,sy:y-away+s.side[1]*size*LONG*long};
  }
  // A shadow of anything else. `draw` works in whole pixels.
  const fall=(side,draw)=>{const t=ground();t.fillStyle=t.strokeStyle=css(inks[side]);draw(t,v)};
  // The feathered wings a good flap throws, spread by `beat` from 0 to 1.
  function wings(side,x,y,size,beat){
    const n=even(size*1.74*u),im=falls.get('wings'+side+n,()=>['quills',n,side],undefined,true),h=round(n*.67*(.34+.66*beat));
    if(!im){missing=true;return}
    const t=ground();
    t.imageSmoothingEnabled=true;t.drawImage(im,X(x-1.03*size),Y(y-.1*size)-h,n,h);
  }
  // Marks on the ground, under everybody: a ring, or a small square.
  const ring=(c,x,y,r,w=3)=>put(-1e4,()=>{
    const m=ceil(2*PI*r*u);
    for(let i=0;i<m;i++){const a=i/m*2*PI;box(c,X(x+r*cos(a))-w*u/2,Y(y+r*.9*sin(a))-w*u/2,w*u,w*u)}
  });
  // One of the things that stand in the field, in with the birds.
  const stand=(kind,x,y,k,yaw=0,arg,order=y)=>{
    const m=k*u,n=A.reach(kind,m),im=tops.get('stand'+[kind,m.toFixed(3),yaw,arg],()=>['prop',kind,m,yaw,arg],undefined,true);
    if(!im)missing=true;else put(order,()=>g.drawImage(im,X(x)-n,Y(y)-round(n*1.36)));
    return m;
  };
  // The same, rolling or being carried, so its shadow has to go with it.
  const roll=(kind,x,y,k,yaw=0,arg,order=y)=>{
    const m=stand(kind,x,y,k,yaw,arg,order),n=A.reach(kind,m),low=falls.get('pall'+[kind,m.toFixed(3),yaw,arg],()=>['pall',kind,m,yaw,arg,'plain'],undefined,true);
    if(!low){missing=true;return}
    const t=ground();t.imageSmoothingEnabled=true;t.drawImage(low,X(x)-n,Y(y)-round(n*1.36*LONG),2*n,2*n*LONG);
  };
  // Something at ground level drawn in with the birds, nearest last.
  function put(y,draw){flock.push({y,draw:()=>draw(g,v)})}
  const over=draw=>above.push(draw);
  // Words follow what they are about: `kind` styles them.
  const say=(id,text,x,y,kind='')=>words.push([id,String(text),x,y,kind]);
  // `layers` is for a field that is being cut: [scene, where, how strongly], one
  // over another. Without `where` it is all of it.
  function show({cheer=0,calm=false,layers}={}){
    const now=layers?null:land(v,scene),still=calm||S.strict();
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.imageSmoothingEnabled=false;
    // What was there before shows through until the first of them has come up.
    const past=layers?.[0]?.[2]<1&&before?.width===v.w&&before.height===v.h;
    if(layers?.length&&!layers[0][1]){g.fillStyle='#c98a2c';g.fillRect(0,0,v.w,v.h);if(past)g.drawImage(before,0,0)}
    for(const [what,where,strength=1] of layers||[]){
      const im=land(v,what);
      if(!im||where&&!where.length)continue;
      g.save();g.globalAlpha=past?strength:1;
      if(where){g.beginPath();for(const [x,y,w,h] of where)g.rect(X(x),Y(y),round(w*u),ceil(h*u)+1);g.clip()}
      g.drawImage(im,0,0);g.restore();
    }
    const old=!v.card&&before&&before!==now&&before.width===v.w&&before.height===v.h?before:null;
    if(now&&now!==v.seen){v.seen=now;v.since=performance.now()}
    const part=!now?0:still||!old||v.card?1:clamp((performance.now()-v.since)/260);
    // The words in the circles come up with the circles they stand in.
    const calls=canvas.parentElement?.querySelector('.mwWords')&&canvas.parentElement.style;
    if(calls&&v.shown!==part)calls.setProperty('--cut',v.shown=part);
    if(layers);
    else if(part<1){
      if(old)g.drawImage(old,0,0);else{g.fillStyle='#c98a2c';g.fillRect(0,0,v.w,v.h)}
      if(now){g.globalAlpha=part;g.drawImage(now,0,0);g.globalAlpha=1;requestAnimationFrame(again)}
    }else{g.drawImage(now,0,0);if(!v.card)before=now}
    if(shade){
      // They fall a step lower on the stubble than on the standing crop.
      const cut=mask(v,scene),t=sheet('step',v),step=round(7*u),on=shade.canvas;
      t.drawImage(on,0,step);t.drawImage(on,0,0,v.w,1,0,0,v.w,step);
      t.globalCompositeOperation='destination-out';t.drawImage(cut,0,0);
      shade.globalCompositeOperation='destination-in';shade.drawImage(cut,0,0);
      t.globalCompositeOperation='source-over';t.drawImage(on,0,0);
      g.globalCompositeOperation='multiply';g.drawImage(t.canvas,0,0);g.globalCompositeOperation='source-over';
    }
    for(const [x,y,i,size=50] of scene.crowd||[]){
      const n=even(size*u),b=looks[i%5],glad=cheer&&(i*.37+time*1.3)%1<.55;
      const pose={action:glad?'emote':'idle',frame:calm?i%4*2:glad?1+floor(time*5+i)%4:floor(time*1.7+i*1.3)%4*2,yaw:facing(i),pivot:PIVOT,elevation:ABOVE};
      const im=tops.get('fan'+n+i%5+JSON.stringify(pose),()=>['bird',{...b,id:-90-i%5},pose,n,light(u)],'fan'+i+n+x,true),hop=glad&&!calm?abs(sin(time*6+i))*4:0;
      if(im)flock.push({y,draw:()=>g.drawImage(im,X(x)-n/2,Y(y-hop)-round(n*PIVOT),n,n)});
    }
    flock.sort((a,b)=>a.y-b.y).forEach(f=>f.draw());
    above.forEach(draw=>draw(g,v));
    if(!lower){
      if(late)evening(g,v,late);
      L.vignette(g,v.w,v.h,.34);
      write(canvas,v,words);
    }
    // Somebody is still being painted, and a paused scene would not ask again.
    if(missing&&now&&!lower)requestAnimationFrame(v.again||again);
    return !!(now||layers)&&!missing;
  }
  return {v,g,box,bird,wings,ring,stand,roll,fall,put,over,say,show,X,Y,u};
}

// ---- The words that move. Real text, so it stays sharp and can be enlarged.
function write(canvas,v,words){
  const sheet=canvas.parentElement?.querySelector('.mwWords');
  if(!sheet)return;
  const left=new Set(sheet.children);
  for(const [id,text,x,y,kind] of words){
    let el=sheet.querySelector('[data-word="'+id+'"]');
    if(!el){el=document.createElement('span');el.dataset.word=id;sheet.append(el)}
    left.delete(el);
    const name='mwWord '+kind,at='translate('+((v.ox+x*v.u)*v.q).toFixed(1)+'px,'+((v.oy+y*v.u)*v.q).toFixed(1)+'px)';
    if(el.className!==name)el.className=name;
    if(el.textContent!==text)el.textContent=text;
    if(el.style.transform!==at)el.style.transform=at;
  }
  for(const el of left)el.remove();
}
// Buttons that stand in a mown circle: [selector, x, y, radius].
function pin(canvas,list){
  const v=view(canvas),root=canvas.parentElement;
  for(const [name,x,y,r] of list){
    const el=root.querySelector(name);
    if(!el)continue;
    const css=['left:'+((v.ox+x*v.u)*v.q).toFixed(1)+'px','top:'+((v.oy+y*v.u)*v.q).toFixed(1)+'px','--r:'+(r*v.u*v.q).toFixed(1)+'px'].join(';');
    if(el.dataset.at!==css){el.dataset.at=css;el.style.cssText=css}
  }
}
// A twisted rope that hangs a little between two points, in whole pixels.
function rope(g,a,b,sag=3,w=4){
  const n=max(1,ceil(hypot(b.x-a.x,b.y-a.y))),lay=round(w*1.6);
  for(let i=0;i<=n;i++){
    const f=i/n,x=round(a.x+(b.x-a.x)*f),y=round(a.y+(b.y-a.y)*f+4*f*(1-f)*sag-w/2),t=round((i%lay)/lay*w);
    g.fillStyle='#4a2319';g.fillRect(x,y-1,1,w+2);g.fillStyle='#a74a20';g.fillRect(x,y,1,w);
    g.fillStyle='#fda832';g.fillRect(x,y,1,max(1,w-1));g.fillStyle='#fff09b';g.fillRect(x,y,1,max(1,round(w*.26)));
    g.fillStyle='#a7551e';g.fillRect(x,y+min(w-1,t),1,max(1,round(w*.32)));
  }
}
// The same rope laid on the ground as a shadow.
function strand(t,v,a,b,sag=8,w=5){
  t.beginPath();t.moveTo(v.X(a.x),v.Y(a.y));
  t.quadraticCurveTo(v.X((a.x+b.x)/2),v.Y((a.y+b.y)/2+2*sag),v.X(b.x),v.Y(b.y));
  t.lineWidth=max(2,w*v.u);t.lineCap='round';t.stroke();
}
// Straw kicked up behind somebody's feet.
function chaff(box,v,x,y,{time=0,n=8,dir=-1,wide=26,high=12,seed=0,mud=false}={}){
  for(let j=0;j<n;j++){
    const f=(time*2.6+j*.37+seed*.21)%1,d=C.barnArt.hash(j,seed,5);
    box((mud?['#5a3420','#83502f','#bd8a5e']:['#fff0c4','#f0cf90','#d9ae6c'])[j%3],v.X(x+(dir||(j%2?1:-1))*f*wide*(.5+d)),v.Y(y-sin(f*PI)*high*(.4+d)+(d-.5)*7),(1.4+d*1.6)*v.u,(1.2+d)*v.u);
  }
}
// ---- Two scenes every event shares. A sheet of linen covers the other half of
// the field, so these stay to the left, or at the top of an upright phone.
const own=id=>C.ui.s.birds[id];
const steps=[null,{wide:[206,196,80],tall:[200,150,64]},{wide:[88,322,60],tall:[72,232,47]},{wide:[322,328,53],tall:[330,238,43]},{wide:[206,398,38],tall:[200,286,33]}];
const stages=new Map();
function kept(key,make){if(!stages.has(key))stages.set(key,make());return stages.get(key)}
// The better they finished, the bigger the circle they stand in.
function podium(canvas,{time,places,teams}){
  const v=view(canvas),up=v.tall,room=up?0:round(min(70,v.ox/v.u*.75)),at=n=>{const [x,y,r]=steps[n][up?'tall':'wide'];return [x-room,y,r]},seen=[0,0,0,0,0],still=!!C.ui.prefs.calm;
  const spots=places.map(place=>{const slot=place+seen[place]++;return {place,at:at(min(4,slot))}});
  const scene=kept('podium'+up+spots.map(s=>s.at),()=>({cut:spots.map(s=>['spot',...s.at]),chalk:[],
    props:up?[['oak',392,96,2]]:[['bales',34,120,1.5,0,2],['oak',398,60,2.4],['oak',10,430,1.8]],crowd:[]}));
  const f=begin(canvas,scene,time),actors=[];
  if(!f)return actors;
  spots.forEach(({place,at:[x,y,r]},i)=>{
    const two=teams[i].length>1,size=r*(two?1.32:1.72),win=place===1;
    teams[i].forEach((id,j)=>{
      const X=x+(two?(j?1:-1)*r*.4:0),Y=y+r*.14,beat=win&&!still?abs(sin(time*4+j*1.6)):0;
      f.bird(own(id),X,Y,{size,side:i?'theirs':'mine',slot:'podium'+i+j,up:beat*5,long:win?1.1:.72,
        pose:{action:win?'emote':'idle',frame:still?2:win?1+floor(time*6+j*2)%4:floor(time*1.6+i+j)%4*2,yaw:two?(j?-.7:.7):.35,...(win?{expression:'happy'}:{})}});
      actors.push({id,place,x:round(X),y:round(Y),action:win?'emote':'idle'});
    });
    f.say('place'+i,place,x,y+r*.52,'mwPlace p'+place);
    if(!i)f.say('you','You',x,y+r*.95,'mwTag');
  });
  f.show({calm:still});
  return actors;
}
// Whoever you are thinking of sending out, waiting where they will start.
function waiting(canvas,{time,ids,scene,rope:tied}){
  const up=view(canvas).tall,spot=up?[200,196,88]:[200,286,122],two=ids.length>1,size=up?two?118:138:two?158:196;
  const f=begin(canvas,scene?.(up)||kept('waiting'+up,()=>({cut:[['spot',...spot]],chalk:[],
    props:up?[['bales',356,118,1.3,0,1],['oak',20,96,1.9]]:[['bales',44,150,1.6,0,2],['oak',392,96,2.5]],crowd:[]})),time);
  if(!f)return [];
  const [x,y]=spot,held=ids.map((id,j)=>({id,...f.bird(own(id),x+(two?(j?1:-1)*size*.4:0),y+size*.12,{size,slot:'waiting'+j,flip:two&&tied&&!!j,
    pose:{action:'idle',frame:floor(time*1.6+j*1.7)%4*2,yaw:tied?1.36:two?(j?-.5:.5):.42}})}));
  if(two&&tied){
    f.fall('mine',(g,v)=>strand(g,v,{x:held[0].sx,y:held[0].sy},{x:held[1].sx,y:held[1].sy},10));
    f.over((g,{X,Y,u})=>rope(g,{x:X(held[0].x),y:Y(held[0].y)},{x:X(held[1].x),y:Y(held[1].y)},9*u,max(3,round(5*u))));
  }
  f.show({calm:!!C.ui.prefs.calm});
  return held.map(({id,x,y})=>({id,x:round(x),y:round(y),action:'idle'}));
}
// Rows of the county along the near edge, each a little further back.
function flock(y,x0,x1,n,{rows=1,size=50,step=46}={}){
  const all=[];
  for(let r=0;r<rows;r++){
    const m=r%2?n-1:n,gap=(x1-x0)/(n-1);
    for(let i=0;i<m;i++){const x=x0+(i+r%2/2)*gap,mid=(x-x0)/(x1-x0);all.push([round(x),round(y+r*step+11*sin(mid*PI)),(i*3+r*2+floor(i/4))%5,size])}
  }
  return all;
}
C.mown={dusk,under,
  // Whether these fields have been painted, asking for any that have not. They go
  // ahead of the birds, whose poses come by the hundred.
  have:(canvas,...scenes)=>{const v=view(canvas);return scenes.map(s=>!!land(v,s,false,'next')).every(Boolean)},
  flock,view,card,warm,begin,podium,waiting,kept,pin,rope,strand,chaff,clamp,mix,smooth,LONG,
  // Ask for a field that will be wanted soon.
  soon(canvas,scene){if(!C.ui.prefs.calm)land(view(canvas),scene,true)}};
let late=0;
window.addEventListener('resize',()=>{cancelAnimationFrame(late);late=requestAnimationFrame(again)});
})();
