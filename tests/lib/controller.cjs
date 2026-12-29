// A pretend controller for the browser, and a way to steer it to any button with real presses only.
const NAMES=['a','b','x','y','lb','rb','lt','rt','view','menu','l3','r3','up','down','left','right'];
exports.install=(pg,id='Xbox 360 Controller (XInput STANDARD GAMEPAD)')=>pg.addInitScript(([id,n])=>{
  const pad=id=>({id,index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
  window.__pads=[pad(id)];navigator.getGamepads=()=>window.__pads;
  window.__set=(name,on,i=0)=>{const b=window.__pads[i].buttons[n.indexOf(name)];b.pressed=on;b.value=on?1:0};
  window.__frames=k=>new Promise(r=>{const f=()=>k--?requestAnimationFrame(f):r();f()});
  window.__tap=async(name,i=0)=>{window.__set(name,true,i);await window.__frames(2);window.__set(name,false,i);await window.__frames(2)};
  window.__connect=()=>window.dispatchEvent(new Event('gamepadconnected'));
},[id,NAMES]);
exports.tap=(pg,...names)=>pg.evaluate(async names=>{for(const n of names)await window.__tap(n)},names);
// Shortest list of pushes from the framed button to one that matches.
exports.route=(pg,rule)=>pg.evaluate(rule=>{
  const P=CTL.pad,list=P.targets(),goal=list.find(e=>e.matches(rule)),from=document.activeElement;
  if(!goal)return {missing:true,have:list.map(e=>e.dataset.do||e.dataset.cv||e.id||e.tagName)};
  const seen=new Map([[from,[]]]),queue=[from];
  while(queue.length){const e=queue.shift();if(e===goal)return {path:seen.get(e)};
    for(const d of ['up','down','left','right']){const t=P.beside(e,d,list);if(t&&!seen.has(t)){seen.set(t,[...seen.get(e),d]);queue.push(t)}}}
  return {lost:true,from:from.dataset.do||from.tagName};
},rule);
exports.go=async(pg,rule,press=true)=>{
  let pushes=0;
  for(let i=0;i<40;i++){
    if(await pg.evaluate(rule=>!!document.activeElement?.matches(rule),rule))break;
    const r=await exports.route(pg,rule);
    if(!r.path)throw Error('Cannot steer to '+rule+' '+JSON.stringify(r));
    const n=r.path[0];if(!n)break;await exports.tap(pg,n);pushes++;
  }
  if(!await pg.evaluate(rule=>!!document.activeElement?.matches(rule),rule))throw Error('Never reached '+rule);
  if(press)await exports.tap(pg,'a');
  return pushes;
};
// Every button on the screen must be reachable from every start.
exports.stranded=pg=>pg.evaluate(()=>{
  const P=CTL.pad,list=P.targets(),from=document.activeElement,seen=new Set([from]),queue=[from];
  while(queue.length){const e=queue.shift();for(const d of ['up','down','left','right']){const t=P.beside(e,d,list);if(t&&!seen.has(t)){seen.add(t);queue.push(t)}}}
  const skipped=CTL.a11y.getFocusable(P.scope()).filter(e=>!list.includes(e)&&e.matches('a[href],button,input,select,textarea,summary')&&e.type!=='file'&&!e.readOnly).map(e=>e.dataset.do||e.dataset.cv||e.id||e.className||e.tagName);
  return {skipped,count:list.length,start:from.dataset.do||from.dataset.cv||from.id||from.tagName,on:list.includes(from),left:list.filter(e=>!seen.has(e)).map(e=>e.dataset.do||e.dataset.cv||e.id||e.tagName)};
});
