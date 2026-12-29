// Birds, boats and racecourses are modelled here, away from the game's own
// thread. Two workers run the same art modules as the page, so a picture is
// the same pixels wherever it was made. A page that cannot start one, such as
// a copy opened straight from disk, models everything itself as it used to.
(() => {
'use strict';
const C=CTL;
// Everything a model needs, in the order the page loads it.
const parts=['engine','art','birds','league-motion','sdf','world','daylight','models','landscape','obstacles','pixels','pasture','effect-art','race-effects','race',
  'barn-art','venues','finale-art','sale-art','mown-art','rise-art','supper-art','carried-art','cabinet-art','photo-art','nest-art','roost-art','lamplit-art','seaside','grounds-art','county-model','county-life'];

// The whole of a worker's program. It is started from its own source text and
// cannot see anything outside this function.
function program(){
  const G=self,plain={willReadFrequently:true};
  // The modules only ask a page for blank canvases. Keep them in ordinary
  // memory, since every pixel is written by hand and then handed over.
  G.window=G;
  G.Image=class{};
  G.document={getElementById:()=>null,createElement(){
    const canvas=new OffscreenCanvas(1,1),open=canvas.getContext.bind(canvas);
    canvas.getContext=(kind,options)=>open(kind,{...plain,...options});
    return canvas;
  }};
  const draw={
    bird:args=>CTL.farmArt.birdView(...args),
    life:([name,...args])=>CTL.countyLife.model(name,args),
    surf:args=>CTL.countyLife.swash(...args),
    decor:args=>CTL.countyModel.dress(...args),
    sails:args=>CTL.farmArt.sweep(...args),
    course:args=>CTL.racing.course(...args),
    barn:args=>CTL.barnArt.draw(args),
    finale:args=>CTL.finaleArt.draw(args),
    mown:args=>CTL.mownArt.draw(args),
    rise:args=>CTL.riseArt.draw(args),
    supper:args=>CTL.supperArt.draw(args),
    carried:args=>CTL.carriedArt.draw(args),
    cabinet:args=>CTL.cabinetArt.draw(args),
    photo:args=>CTL.photoArt.draw(args),
    nest:args=>CTL.nestArt.draw(args),
    roost:args=>CTL.roostArt.draw(args),
    lamplit:args=>CTL.lamplitArt.draw(args),
    portrait([bird,options,fast]){
      CTL.ui={prefs:{fastGfx:fast}};
      return CTL.sprite(bird,options);
    }
  };
  async function load({parts,files}){
    // The published game is one script with a heading above each module, so
    // take just the art out of the copy the page has already downloaded.
    const read=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.text()});
    let code;
    if(files.sdf)code=await Promise.all(parts.map(name=>read(files[name])));
    else{
      const modules=new Map((await read(files.league)).split('\n;\n').map(text=>
        [/^\/\* game\/([\w-]+)\.js \*\//.exec(text)?.[1],text]));
      code=parts.map(name=>{
        if(!modules.has(name))throw Error('No '+name);
        return modules.get(name);
      });
    }
    // There is nobody to ask for pictures in here.
    code.splice(1,0,'CTL.studio={shelf(){},feed(){},birds(){}}');
    const url=URL.createObjectURL(new Blob([code.join('\n;\n')],{type:'text/javascript'}));
    importScripts(url);
    URL.revokeObjectURL(url);
  }
  G.onmessage=async({data})=>{
    if(data.parts){
      try{await load(data);G.postMessage({ready:true})}
      catch(e){G.postMessage({failed:String(e)})}
      return;
    }
    try{
      const canvas=CTL.daylight.within(data.light,()=>draw[data.kind](data.args));
      if(data.kind==='portrait'){
        const blob=await canvas.convertToBlob();
        G.postMessage({id:data.id,image:new FileReaderSync().readAsDataURL(blob)});
      }else{
        // A course is kept for its next race, so send a copy of that one.
        const image=data.kind==='course'?await createImageBitmap(canvas):canvas.transferToImageBitmap();
        G.postMessage({id:data.id,image},[image]);
      }
    }catch(e){G.postMessage({id:data.id,error:String(e)})}
  };
}

const crew=[],jobs=new Map(),pending=new Map();
// What the screen is waiting for, newest first, then guesses at what it will
// want next. Racecourses take seconds, so only the last worker models those.
const urgent=[],ahead=[],large=[];
let serial=0,strict=0;
function dispatch(){
  for(const [i,hand] of crew.entries()){
    if(!hand.ready)continue;
    const last=i===crew.length-1;
    while(hand.jobs.size<2&&!hand.large){
      let job;
      if(last&&large.length){
        if(hand.jobs.size)break;
        job=large.shift();hand.large=true;
      }else job=urgent.pop()||ahead.shift();
      if(!job)break;
      hand.jobs.add(job);
      try{hand.worker.postMessage({id:job.id,kind:job.kind,args:job.args,light:job.light})}
      catch(e){finish(hand,job,null)}
    }
  }
}
function finish(hand,job,image){
  hand.jobs.delete(job);hand.large=false;
  jobs.delete(job.id);pending.delete(job.key);
  for(const done of job.done)done(image&&image.width===0&&image.height===0?null:image);
}
// Someone is now looking at a picture that was only going to be made early.
function hurry(job){
  const at=ahead.indexOf(job),big=large.indexOf(job);
  if(at>=0){ahead.splice(at,1);urgent.push(job);dispatch()}
  else if(big>0){large.splice(big,1);large.unshift(job)}
}
function dismiss(hand){
  const at=crew.indexOf(hand);
  if(at<0)return;
  clearTimeout(hand.late);
  crew.splice(at,1);hand.worker.terminate();
  for(const job of [...hand.jobs])finish(hand,job,null);
  if(crew.length)return dispatch();
  for(const job of [...urgent,...ahead,...large])finish(hand,job,null);
  urgent.length=ahead.length=large.length=0;
}
function hire(){
  const files={};
  for(const tag of document.querySelectorAll('script[src]')){
    const name=/\/game\/([\w-]+)\.js(?:\?|$)/.exec(tag.src)?.[1];
    if(name)files[name]=tag.src;
  }
  if(!window.Worker||!window.OffscreenCanvas||!/^http/.test(location.protocol)||!(files.sdf||files.league))return;
  const url=URL.createObjectURL(new Blob(['('+program+')()'],{type:'text/javascript'}));
  try{
    for(let i=0;i<2;i++){
      let worker;
      try{worker=new Worker(url)}catch(e){return}
      const hand={worker,ready:false,large:false,jobs:new Set()};
      worker.onmessage=({data})=>{
        if(data.ready){hand.ready=true;clearTimeout(hand.late)}
        else if(data.failed)return dismiss(hand);
        else{
          const job=jobs.get(data.id);
          if(job)finish(hand,job,data.image||null);
        }
        dispatch();
      };
      worker.onerror=e=>{e.preventDefault?.();dismiss(hand)};
      hand.late=setTimeout(()=>{if(!hand.ready)dismiss(hand)},12000);
      crew.push(hand);
      worker.postMessage({parts,files});
    }
  }finally{URL.revokeObjectURL(url)}
}
// Ask for a picture. `args` is only called for a new one. `done` receives the
// picture, or nothing if it could not be made. `light` is an hour of the day.
function order(key,kind,args,done,rank='ahead',light=null){
  if(!crew.length)return false;
  const known=pending.get(key);
  if(known){known.done.push(done);if(rank==='urgent'||rank==='next')hurry(known);return true}
  // `next` is for one big picture that somebody is already waiting for.
  const queue={urgent,ahead,large,next:large}[rank];
  if(rank==='ahead'&&queue.length>=160)return false;
  const job={id:++serial,key,kind,light,args:args(),done:[done]};
  jobs.set(job.id,job);pending.set(key,job);
  if(rank==='next')queue.unshift(job);else queue.push(job);
  // A long queue forgets its oldest picture, which is asked for again if it is
  // still needed. Scenery stays, because a scene is waiting to open on it.
  const last=urgent.length>64?urgent.findIndex(job=>job.kind!=='barn'&&job.args[0]!=='land'):-1;
  if(last>=0){
    const [old]=urgent.splice(last,1);
    jobs.delete(old.id);pending.delete(old.key);
    for(const done of old.done)done();
  }
  dispatch();
  return true;
}
// Only the features that change how a bird looks. The rest of its career can
// be long, and copying it for every picture would cost more than it saves.
function likeness(b){
  const {id,owner,sex,breed,plume,mist,color,comb,tail,stripe}=b;
  return {id,owner,sex,breed,plume,mist,color,comb,tail,stripe,
    scarf:b.scarf??(owner!=null?C.ui?.s?.owners?.[owner]?.scarf:undefined)};
}
// While a stopped or stepped clock is drawn, every picture must be exact.
function exact(run){
  strict++;
  try{return run()}finally{strict--}
}
const moving=()=>!strict&&!C.ui?.prefs?.calm;
// Without a worker the page has to model for itself, so spread that out: a
// few milliseconds a frame, and always at least one picture.
let since=0,spent=0;
function afford(){
  const now=performance.now();
  if(now-since>30){since=now;spent=0}
  return spent<6;
}
// Pictures of one kind, dropping the least recently used. Whoever has a `slot`
// keeps their last picture until the next is ready. A first picture is made
// here and now, unless the caller can `wait` for it with nothing to show. What
// lives on the farm is `lit` by the hour that is on show there.
const hour=()=>C.county?.hour||null;
function shelf(kind,limit,make,lit=false){
  const store=new Map(),worn=new Map(),refs=new Map(),refused=new Set(),name=kind+(++serial)+':';
  const grab=im=>{if(typeof im?.close==='function')refs.set(im,(refs.get(im)||0)+1)};
  const drop=im=>{
    if(typeof im?.close!=='function')return;
    const n=(refs.get(im)||0)-1;
    if(n>0)refs.set(im,n);
    else{refs.delete(im);im.close()}
  };
  function put(key,image){
    const prev=store.get(key);
    if(prev===image){store.delete(key);store.set(key,image);return image}
    if(prev!==undefined){store.delete(key);drop(prev)}
    else if(store.size>=limit){
      const oldest=store.keys().next().value,gone=store.get(oldest);
      store.delete(oldest);drop(gone);
    }
    grab(image);
    store.set(key,image);
    return image;
  }
  const dated=lit?key=>(hour()||'')+'|'+key:key=>key;
  function ask(key,args,rank){
    const known=pending.get(name+key);
    if(known){hurry(known);return true}
    return order(name+key,kind,args,image=>{
      if(image)put(key,image);
      else if(image===null&&crew.length){
        if(refused.size>=400)refused.clear();
        refused.add(key);
      }
    },rank,lit?hour():null);
  }
  return {
    get(key,args,slot,wait=false,rank='urgent'){
      key=dated(key);
      let image=store.get(key);
      if(!image){
        if(moving()&&slot!==undefined&&(wait||worn.has(slot))&&
          (!refused.has(key)&&ask(key,args,rank)||!afford()))return worn.get(slot);
        const from=performance.now();
        image=lit?C.daylight.within(hour(),()=>make(...args())):make(...args());
        spent+=performance.now()-from;
      }
      put(key,image);
      if(slot!==undefined){
        if(worn.size>400){
          for(const old of worn.values())drop(old);
          worn.clear();
        }
        const prev=worn.get(slot);
        if(prev!==image){
          grab(image);
          worn.set(slot,image);
          if(prev!==undefined)drop(prev);
        }
      }
      return image;
    },
    held:slot=>worn.has(slot),
    soon(key,args,rank='ahead'){
      key=dated(key);
      if(moving()&&!store.has(key)&&!refused.has(key)&&!pending.has(name+key))ask(key,args,rank);
    }
  };
}
// Something that never stops changing, like the tide. Show the last picture to
// arrive while the next is made, along with the values it was made from.
function feed(kind,make){
  let latest=null,busy=false;
  const keep=(image,args)=>{
    const prev=latest?.image;
    latest={image,args};
    if(prev&&prev!==image)prev.close?.();
    return latest;
  };
  return {next(args){
    if(!moving()||!crew.length)return keep(make(...args),args);
    if(!busy)busy=order(kind,kind,()=>args,image=>{
      busy=false;
      if(image)keep(image,args);
    },'urgent');
    return latest;
  }};
}
const birds=(limit,lit)=>shelf('bird',limit,(...args)=>C.farmArt.birdView(...args),lit);
// The painted sheets are too large to decode and hand to the graphics card in
// one frame. Decode in the background, then pass over a strip a frame, or all
// at once if the player is already `waiting` to see it. `ready` gets nothing
// if the picture is missing. One the page has `preloaded` is already an image,
// and fetching it would download it again.
function sheet(url,waiting,ready,preloaded=false){
  const plain=()=>{
    const image=new Image();
    image.onload=()=>ready(image);image.onerror=()=>ready(null);
    image.src=url;
  };
  if(!/^http/.test(location.protocol)||!window.createImageBitmap)return plain();
  const pause=()=>new Promise(done=>{
    let raf=0;
    const late=setTimeout(()=>{cancelAnimationFrame(raf);done()},120);
    raf=requestAnimationFrame(()=>{clearTimeout(late);done()});
  });
  const blank=(width,height)=>{
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    // Lay it out again if the graphics card is reset, as after a sleep.
    canvas.oncontextrestored=()=>sheet(url,()=>true,ready,preloaded);
    return canvas;
  };
  const whole=picture=>{
    const canvas=blank(picture.width,picture.height),ctx=canvas.getContext('2d');
    if(!ctx)throw Error('no-2d');
    ctx.drawImage(picture,0,0);
    return canvas;
  };
  (async()=>{
    let source;
    if(preloaded){
      source=new Image();source.src=url;
      await source.decode();
      // Nothing is moving behind a yard that has yet to appear.
      if(waiting())return whole(source);
    }else{
      const reply=await fetch(url);
      if(!reply.ok)throw Error(url);
      source=await reply.blob();
    }
    const picture=await createImageBitmap(source);
    try{
      const {width,height}=picture;
      if(!width||!height)throw Error('empty');
      if(waiting())return whole(picture);
      const canvas=blank(width,height),ctx=canvas.getContext('2d');
      if(!ctx)throw Error('no-2d');
      const rows=Math.max(64,Math.ceil(3e5/width));
      for(let y=0;y<height;y+=rows){
        if(waiting()){ctx.drawImage(picture,0,y,width,height-y,0,y,width,height-y);break}
        const strip=await createImageBitmap(picture,0,y,width,Math.min(rows,height-y));
        ctx.drawImage(strip,0,y);strip.close();
        await pause();
      }
      return canvas;
    }finally{picture.close()}
  })().then(ready,plain);
}
const idle=run=>window.requestIdleCallback?requestIdleCallback(run,{timeout:1500}):setTimeout(run,200);
hire();
// Tests and seeks move the clock by hand and expect the exact frame.
document.addEventListener('DOMContentLoaded',()=>{
  const advance=window.advanceTime;
  if(advance)window.advanceTime=ms=>exact(()=>advance(ms));
});
C.studio={shelf,feed,birds,sheet,idle,order,likeness,exact,strict:()=>strict>0,waiting:key=>pending.has(key),
  staffed:()=>crew.length>0,
  describe:()=>({workers:crew.filter(h=>h.ready).length,waiting:urgent.length+ahead.length+large.length,made:serial})};
})();
