// Play the whole game with a controller. Directions move a gold frame to the
// nearest button, and every press goes through the same buttons a mouse uses,
// so no rule of the game lives here.
(() => {
'use strict';
const C=globalThis.CTL||(globalThis.CTL={}),U=C.ui;
if(typeof document==='undefined'||!U)return;
const $=id=>document.getElementById(id),html=document.documentElement;
const {max,min,abs,hypot,round}=Math;

/* ---- Button pictures ----------------------------------------------------
   Drawn on the same pixel grid as the birds. Each controller family has its
   own set, and the page only ever shows the one in use. */
const LETTERS={
  A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',
  X:'10001 10001 01010 00100 01010 10001 10001',Y:'10001 10001 01010 00100 00100 00100 00100',
  L:'10000 10000 10000 10000 10000 10000 11111',R:'11110 10001 10001 11110 10100 10010 10001',
  T:'11111 00100 00100 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',
  1:'00100 01100 00100 00100 00100 00100 01110',2:'01110 10001 00001 00110 01000 10000 11111',
  cross:'1000001 0100010 0010100 0001000 0010100 0100010 1000001',
  circle:'0011100 0100010 1000001 1000001 1000001 0100010 0011100',
  square:'1111111 1000001 1000001 1000001 1000001 1000001 1111111',
  triangle:'0001000 0001000 0010100 0010100 0100010 0100010 1111111',
  plus:'0001000 0001000 0001000 1111111 0001000 0001000 0001000',
  minus:'0000000 0000000 0000000 1111111 0000000 0000000 0000000',
  bars:'1111111 0000000 0000000 1111111 0000000 0000000 1111111',
  panes:'1111100 1000100 1011111 1010101 1111101 0010001 0011111',
  lines:'1010101 1010101 0000000 1111111 1111111 1111111 0000000',
  pad:'0011100 0010100 1110111 1000001 1110111 0010100 0011100'
};
const INK='#231c2e',RIM='#fff9ec',WHITE='#fff9ec';
const family={
  xbox:{a:['A','#7ddb6c'],b:['B','#ff8674'],x:['X','#7fbcff'],y:['Y','#ffcf4a'],lb:'LB',rb:'RB',lt:'LT',rt:'RT',menu:'bars',view:'panes'},
  sony:{a:['cross','#8fbcff'],b:['circle','#ff8f86'],x:['square','#f3a5dd'],y:['triangle','#7fe0b4'],lb:'L1',rb:'R1',lt:'L2',rt:'R2',menu:'bars',view:'lines'},
  switch:{a:['A',WHITE],b:['B',WHITE],x:['X',WHITE],y:['Y',WHITE],lb:'L',rb:'R',lt:'ZL',rt:'ZR',menu:'plus',view:'minus'},
  deck:{a:['A',WHITE],b:['B',WHITE],x:['X',WHITE],y:['Y',WHITE],lb:'L1',rb:'R1',lt:'L2',rt:'R2',menu:'bars',view:'panes'}
};
const NAMES={
  xbox:{a:'A',b:'B',x:'X',y:'Y',lb:'LB',rb:'RB',lt:'LT',rt:'RT',menu:'Menu',view:'View'},
  sony:{a:'Cross',b:'Circle',x:'Square',y:'Triangle',lb:'L1',rb:'R1',lt:'L2',rt:'R2',menu:'Options',view:'Create'},
  switch:{a:'A',b:'B',x:'X',y:'Y',lb:'L',rb:'R',lt:'ZL',rt:'ZR',menu:'Plus',view:'Minus'},
  deck:{a:'A',b:'B',x:'X',y:'Y',lb:'L1',rb:'R1',lt:'L2',rt:'R2',menu:'Menu',view:'View'}
};
// A row of pixels becomes one rectangle, so each picture stays a few hundred bytes.
function path(on,w,h){
  let d='';
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y)){
    let n=1;while(x+n<w&&on(x+n,y))n++;
    d+='M'+x+' '+y+'h'+n+'v1h-'+n+'z';x+=n;
  }
  return d;
}
const marks=(word,from,top)=>(x,y)=>{
  let left=from;
  for(const key of word){
    const rows=LETTERS[key].split(' ');
    if(rows[y-top]?.[x-left]==='1')return true;
    left+=rows[0].length+1;
  }
  return false;
};
function picture(word,color,shape){
  const wide=shape==='bar',w=wide?word.length*6+9:17,h=wide?13:17;
  const inside=inset=>wide?
    (x,y)=>{const dx=min(x,w-1-x)-inset,dy=min(y,h-1-y)-inset;return dx>=0&&dy>=0&&dx+dy>=2}:
    (x,y)=>hypot(x-8,y-8)<=8.4-inset;
  const size=LETTERS[word[0]].split(' ')[0].length*word.length+word.length-1;
  const ink=marks(word,round((w-size)/2),round((h-7)/2));
  const ring=shape==='stick'?(x,y)=>{const r=hypot(x-8,y-8);return r>5.7&&r<=6.5}:null;
  return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">'+
    '<path fill="'+RIM+'" d="'+path(inside(0),w,h)+'"/><path fill="'+INK+'" d="'+path(inside(1),w,h)+'"/>'+
    (ring?'<path fill="#8d8199" d="'+path(ring,w,h)+'"/>':'')+'<path fill="'+color+'" d="'+path(ink,w,h)+'"/></svg>')+'")';
}
const drawn={};
function pictures(kind){
  if(drawn[kind])return drawn[kind];
  const set=family[kind],out={};
  for(const k of ['a','b','x','y'])out[k]=picture([set[k][0]],set[k][1],'disc');
  for(const k of ['lb','rb','lt','rt'])out[k]=picture([...set[k]],WHITE,'bar');
  for(const k of ['menu','view'])out[k]=picture([set[k]],WHITE,'disc');
  out.rs=picture(['R'],WHITE,'stick');out.ls=picture(['L'],WHITE,'stick');out.dpad=picture(['pad'],WHITE,'disc');
  return drawn[kind]=out;
}
const glyph=key=>'<i class="pg pg-'+key+'" role="img" aria-label="'+(key==='dpad'?'Direction pad':key==='rs'?'Right stick':key==='ls'?'Left stick':key.toUpperCase())+'"></i>';

/* ---- Reading controllers ------------------------------------------------ */
const ORDER=['a','b','x','y','lb','rb','lt','rt','view','menu','l3','r3','up','down','left','right'];
// Steam can hand a PlayStation controller over as an Xbox one. The Windows version asks it which is real.
let told='';
function identify(){globalThis.chickenDesktop?.controller?.().then(k=>{told=family[k]?k:''},()=>{})}
function kindOf(pad){
  if(told)return told;
  if(globalThis.chickenDesktop?.deck&&!/054c|057e/i.test(pad?.id||''))return 'deck';
  const id=String(pad?.id||'').toLowerCase();
  if(/28de|steam ?deck|neptune/.test(id))return 'deck';
  if(/054c|playstation|dualsense|dualshock|ps[345] /.test(id))return 'sony';
  if(/057e|nintendo|switch|joy-?con/.test(id))return 'switch';
  return 'xbox';
}
function devices(){
  try{return [...navigator.getGamepads?.()||[]].filter(p=>p&&p.connected!==false)}catch{return []}
}
const pushed=b=>!!b&&(b.pressed||b.value>.5);
// Nintendo prints A on the right, where the others print B.
const spot=(pad,name)=>{
  const i=ORDER.indexOf(name);
  return i<4&&kindOf(pad)==='switch'?i^1:i;
};
const holding=(pad,name)=>!!pad&&pushed(pad.buttons[spot(pad,name)]);

let on=false,kind='',raf=0,before=new Set(),since={},steer='',look=[0,0],lastTime=0,held=null;
let target=null,place='',box0=null,board=null,ring=null,above=null,beat=0,backTo=null;

/* ---- What can take the frame ------------------------------------------- */
function scope(){
  if(board)return board.el;
  const carnival=$('carnival'),popup=$('popup'),carried=$('carried');
  if(carried?.open)return carried;
  if(carnival?.open)return carnival;
  if(popup?.open)return popup;
  if(C.opening?.active?.())return $('opening');
  return document.body;
}
const host=el=>el.matches('input[type=radio],input[type=checkbox]')&&el.closest('label')||el;
const rect=el=>host(el).getBoundingClientRect();
function scroller(el){
  for(let n=el?.parentElement;n&&n!==document.body;n=n.parentElement){
    if(n.scrollHeight>n.clientHeight+4&&/auto|scroll/.test(getComputedStyle(n).overflowY))return n;
  }
  const page=document.scrollingElement;
  return page&&page.scrollHeight>page.clientHeight+4&&!document.querySelector('dialog[open]')?page:null;
}
function within(r,area){return r.bottom>area.top+1&&r.top<area.bottom-1&&r.right>area.left+1&&r.left<area.right-1}
const screen=()=>({left:0,top:0,right:innerWidth,bottom:innerHeight});
function covered(el,r){
  const x=r.left+r.width/2,y=r.top+r.height/2;
  if(x<0||y<0||x>=innerWidth||y>=innerHeight)return false;
  const hit=document.elementFromPoint(x,y);
  if(!hit)return false;
  const own=host(el);
  if(own.contains(hit)||hit.contains(own))return false;
  // Small things on top of a big card do not cover it.
  const other=document.elementFromPoint(r.left+min(6,r.width/3),r.top+min(6,r.height/3));
  return !(other&&(own.contains(other)||other.contains(own)));
}
const CONTROL='a[href],button,input,select,textarea,summary';
function usable(el){
  // Panels take the keyboard's focus so they can scroll. The right stick does that here.
  if(!el.matches(CONTROL)||el.type==='file'||el.tagName==='TEXTAREA'&&el.readOnly)return false;
  const r=rect(el);
  if(r.width<2||r.height<2)return false;
  if(within(r,screen())&&!covered(el,r))return true;
  // Out of its panel's window, or scrolled under a sticky header. Moving there brings it out.
  const pane=scroller(el);
  if(!pane)return false;
  const y=r.top+r.height/2,view=pane===document.scrollingElement?screen():pane.getBoundingClientRect();
  return pane.scrollTop>0||y<view.top||y>view.bottom;
}
function targets(root=scope()){
  const list=C.a11y.getFocusable(root);
  // Only the open tab in a row can be reached with the Tab key. Directions reach them all.
  for(const el of root.querySelectorAll('[role=tab][tabindex="-1"]:not(:disabled)'))if(el.getClientRects().length)list.push(el);
  return list.filter(usable);
}
function valid(el){
  return !!el&&el!==document.body&&el.isConnected&&!el.disabled&&scope().contains(el)&&
    !el.closest('[inert]')&&el.getClientRects().length>0&&el.matches(CONTROL);
}
const risky=/replace|reset|rehome|sell|recover|restore|start over/i;
function start(list){
  const pick=(...rules)=>{for(const rule of rules){const el=list.find(e=>e.matches(rule));if(el)return el}};
  if(board)return board.first&&list.includes(board.first)?board.first:list[0];
  // A book opens on its tab, so the shoulders and directions both start from there.
  const row=scope().id==='popup'&&tabs(),tab=row&&row.length>1&&row.find(lit);
  if(tab&&list.includes(tab))return tab;
  const yes=pick('[data-do=confirm]');
  if(yes&&risky.test(yes.textContent))return pick('[data-do=close].outline')||yes;
  return yes||pick('form #name','[data-do=lock]','[data-do=compete]','[data-do=next]','.beginGame','[data-do="skipFilm"]','button.primary','[data-cv].primary')||
    pick('.mown button.green','button.gold','button.green')||
    list.find(e=>e.matches('button:not(.ib,.link,[data-do=close])'))||list.find(e=>e.dataset.do!=='close')||list[0];
}
// Names the screen being shown, so a new one starts on its own main button.
function where(){
  const root=scope(),s=U.s;
  if(root===document.body)return [U.tab,s?.phase,s?.held||0,s?.day,!!document.querySelector('.gatePanel'),document.body.classList.contains('exploring'),
    !!document.querySelector('.raceWorld,.arena-shell'),C.locations?.active?.()?U.station:''].join('/');
  if(root.id==='carnival')return 'carnival/'+root.dataset.screen+'/'+!!root.querySelector('.cvConfirm')+'/'+(root.querySelector('h2,h3')?.textContent||'');
  return (root.id||'board')+'/'+($('dialog-title')?.textContent||'');
}
const gap=(r,to)=>hypot(max(0,r.left-to.right,to.left-r.right),max(0,r.top-to.bottom,to.top-r.bottom));
function nearest(list,to){
  let best=null,score=Infinity;
  for(const el of list){const d=gap(rect(el),to);if(d<score){score=d;best=el}}
  return best;
}
function aim(el,scroll=true){
  if(!el)return;
  target=el;box0=rect(el);
  if(document.activeElement!==el)el.focus({preventScroll:true});
  if(scroll)host(el).scrollIntoView?.({block:'nearest',inline:'nearest',behavior:U.prefs?.calm?'auto':'smooth'});
}
// Screens are redrawn after most presses, which drops the focus. Put it back on
// the same button, or on the new screen's main one, so the frame never gets lost.
function settle(){
  if(U.busy&&!board)return;
  const now=where(),active=document.activeElement,moved=now!==place;
  if(!moved&&active===target&&valid(active))return;
  if(!moved&&valid(active)&&active.dataset.do!=='close'){target=active;box0=rect(active);return}
  const list=targets();
  if(!list.length)return;
  const key=target?.dataset?.do,same=key&&!moved&&list.find(e=>e.dataset.do===key);
  // A box that closed hands the focus back to the button that opened it.
  const returned=moved&&valid(active)&&active.dataset.do!=='close'&&scope()===document.body&&list.includes(active);
  place=now;
  aim(same||(returned?active:moved||!box0?start(list):nearest(list,box0)));
  raise();
}

/* ---- Moving ------------------------------------------------------------- */
function toward(dir,from,list,self=target){
  const flat=dir==='left'||dir==='right',way=dir==='right'||dir==='down'?1:-1;
  const cx=from.left+from.width/2,cy=from.top+from.height/2;
  let best=null,score=Infinity;
  for(const el of list){
    if(el===self)continue;
    const r=rect(el),x=r.left+r.width/2,y=r.top+r.height/2;
    if((flat?x-cx:y-cy)*way<=3)continue;
    const ahead=max(0,flat?(way>0?r.left-from.right:from.left-r.right):(way>0?r.top-from.bottom:from.top-r.bottom));
    const aside=max(0,flat?max(r.top-from.bottom,from.top-r.bottom):max(r.left-from.right,from.left-r.right));
    // Something beside a button is not above or below it, however near it is.
    const over=flat?(way>0?from.right-r.left:r.right-from.left):(way>0?from.bottom-r.top:r.bottom-from.top);
    if(aside>0&&over>10)continue;
    const skew=abs(flat?y-cy:x-cx);
    const nested=r.left>=from.left-1&&r.right<=from.right+1&&r.top>=from.top-1&&r.bottom<=from.bottom+1;
    const d=ahead+aside*3.2+skew*.22+(nested?60:0);
    if(d<score){score=d;best=el}
  }
  return best;
}
function step(dir){
  if(!valid(target))return settle();
  const sign=dir==='right'?1:dir==='left'?-1:0;
  if(sign&&target.matches('input[type=range],input[type=number]'))return nudge(target,sign);
  const from=rect(target),pane=scroller(target),list=targets();
  const next=toward(dir,from,list);
  const view=pane&&pane!==document.scrollingElement?pane.getBoundingClientRect():screen();
  const deep=next&&pane&&!within(rect(next),view)&&gap(rect(next),from)>(view.bottom-view.top)*.45;
  if(next&&!deep)return aim(next);
  // Long pages have words between their buttons. Read on before jumping.
  if(pane&&!sign)pane.scrollBy({top:(dir==='down'?1:-1)*(view.bottom-view.top)*.4,behavior:U.prefs?.calm?'auto':'smooth'});
}
function fire(el,...types){for(const type of types)el.dispatchEvent(new Event(type,{bubbles:true}))}
function nudge(el,sign){
  const was=el.value,span=el.type==='range'?(Number(el.max||100)-Number(el.min||0))/20:0;
  const times=el.type==='range'?max(1,round(span/(Number(el.step)||1))):1;
  try{sign>0?el.stepUp(times):el.stepDown(times)}catch{return}
  if(el.value!==was)fire(el,'input','change');
}

/* ---- Pressing ----------------------------------------------------------- */
function press(){
  const el=target;
  if(!valid(el))return settle();
  if(el.matches('textarea,input:not([type=radio],[type=checkbox],[type=range],[type=file])'))return write(el);
  if(el.tagName==='SELECT')return choose(el);
  if(el.type==='range')return;
  // Buttons that are held, such as looking inside the egg, answer to a held key.
  if(!el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',cancelable:true}))){held=el;return}
  el.click();
}
function release(){
  if(!held)return;
  held.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',code:'Enter',cancelable:true}));held=null;
}
const seen=(root,rule)=>[...root.querySelectorAll(rule)].find(e=>!e.disabled&&e.getClientRects().length&&!e.closest('[inert]')&&getComputedStyle(e).visibility!=='hidden');
const escape=()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}));
function shut(dialog){
  if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
}
// The button that B stands for on this screen. It also carries the picture.
function wayBack(){
  const root=scope();
  if(board)return seen(root,'[data-key=cancel]');
  if(root.id==='carried')return seen(root,'.chSkip,.chMore');
  if(root.id==='carnival')return seen(root,'[data-cv=stay],[data-cv=resume],[data-cv=back],[data-cv=leave],[data-cv=setup]');
  if(root.id==='popup')return seen(root,'.cerSkip')||seen(root,'.dialogHead [data-do=close],[data-do=close]');
  if(root.id==='opening')return seen(root,'[data-do=skipFilm]');
  if(document.body.classList.contains('exploring'))return seen(root,'.overviewKey');
  return seen(root,'[data-do=exitGate],.arena-shell [data-do=skip],[data-do="station:-1"],.olyEvent [data-do=venue],.gameHud [data-do="tab:yard"],[data-do=toTitle]');
}
function back(){
  const root=scope();
  if(board)return board.cancel();
  if(C.bout.ending())return C.bout.enough();
  if(['carried','carnival','popup'].includes(root.id))return shut(root);
  if(document.body.classList.contains('exploring'))return escape();
  const el=wayBack();
  if(el)el.click();
}
function playing(){
  const c=$('carnival');
  return !!(c?.open&&['play','count'].includes(c.dataset.screen)&&!c.querySelector('.cvConfirm')&&seen(c,'.cvPad'));
}
function menu(){
  const root=scope();
  if(board)return board.done();
  if(root.id==='carnival'){if(playing())shut(root);return}
  if(root.id==='popup')return shut(root);
  if(root.id==='opening')return seen(root,'[data-do=skipFilm],[data-do=frontSettings]')?.click();
  (seen(root,'[data-do=racePause]')||seen(root,'.gameHud [data-do=menu]'))?.click();
}
function map(){
  if(scope()!==document.body)return;
  if(document.body.classList.contains('exploring'))return escape();
  seen(document.body,'.overviewKey')?.click();
}
const TABS='.bookNav,.counterTabs,.cup-tabs,.jrnNav,.scoutTabs,[role=tablist]';
function tabs(){
  const row=seen(scope(),TABS);
  return row?[...row.querySelectorAll('button:not(:disabled)')].filter(e=>e.getClientRects().length):[];
}
const lit=e=>e.matches('.current,[aria-current]:not([aria-current=false]),[aria-selected=true],[aria-pressed=true],.chosen,.picked');
function flip(way){
  let row=tabs();
  // With no tabs, the shoulders walk along the flock.
  if(row.length<2)row=[...scope().querySelectorAll('.flockPick[data-do^="choose:"]:not(:disabled)')].filter(e=>e.getClientRects().length);
  if(row.length<2)return;
  const i=row.findIndex(lit),next=row[(max(0,i)+way+row.length)%row.length];
  aim(next);next.click();
}
function pull(way){
  if(document.body.classList.contains('exploring')&&scope()===document.body)return C.county.zoom(way>0?1.32:1/1.32);
  const pane=scroller(target);
  pane?.scrollBy({top:way*pane.clientHeight*.8,behavior:U.prefs?.calm?'auto':'smooth'});
}

/* ---- Typing and choosing ------------------------------------------------ */
const PAGES={
  abc:['1234567890','qwertyuiop',"asdfghjkl'",'zxcvbnm-.!'],
  more:['áàâäãåæçéè','êëíìîïñóòô','öõøœßúùûüý','&?,:/|_+=#'],
  num:['123','456','789','0']
};
function sheet(name,title,parent){
  const el=document.createElement('div');
  el.className='padSheet '+name;el.setAttribute('role','dialog');el.setAttribute('aria-label',title);
  if('popover' in el)el.popover='manual';
  (parent.closest('dialog[open]')||document.body).append(el);
  el.showPopover?.();
  return el;
}
function finish(field){
  const el=board?.el;board=null;
  try{el?.hidePopover?.()}catch{}
  el?.remove();
  place=where();
  if(field?.isConnected)aim(field);else target=null;
  raise();
}
const label=field=>{
  const own=field.closest('label');
  return (field.getAttribute('aria-label')||[...own?.childNodes||[]].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ')||own?.querySelector('span')?.textContent||'Type here').trim();
};
function write(field){
  const digits=field.type==='number',limit=field.maxLength>0?field.maxLength:digits?6:2000,title=label(field);
  let text=field.value,caps=!digits&&!text,page=digits?'num':'abc';
  const el=sheet('padBoard'+(digits?' digits':''),title,field);
  const draw=keep=>{
    const upper=c=>caps?c==='ß'?'ß':c.toUpperCase():c;
    const key=(name,body,cl='',say='')=>'<button type="button" class="'+cl+'" data-key="'+U.esc(name)+'"'+(say?' aria-label="'+say+'"':'')+'>'+body+'</button>';
    el.innerHTML='<p class="padText"><small>'+U.esc(title)+'</small><b>'+U.esc(text)+'<i></i></b>'+(field.maxLength>0?'<small>'+text.length+' / '+limit+'</small>':'')+'</p>'+
      '<div class="padKeys">'+PAGES[page].map(row=>'<div>'+[...row].map(c=>key('+'+upper(c),U.esc(upper(c)))).join('')+'</div>').join('')+
      '<div class="padFoot">'+(digits?'':key('caps','Shift',caps?'lit':'')+key('page',page==='abc'?'é &amp; #':'abc'))+
        (digits?'':key('+ ',glyph('y')+'Space','wide'))+
        (field.tagName==='TEXTAREA'&&navigator.clipboard?.readText?key('paste','Paste'):'')+
        key('erase',glyph('x')+'Erase')+key('cancel','Cancel')+key('done',glyph('menu')+'Done','gold')+'</div></div>';
    const again=keep&&[...el.querySelectorAll('[data-key]')].find(b=>b.dataset.key===keep||b.dataset.key.toLowerCase()===keep.toLowerCase());
    if(again)aim(again,false);
  };
  const type=c=>{
    if(text.length>=limit)return U.sfx('thud');
    text+=c;
    // Names start each word with a capital.
    if(!digits&&field.tagName!=='TEXTAREA'&&field.id!=='seed'&&field.id!=='social-seed')caps=c===' ';
    U.sfx('peck');draw(c===' '?'+ ':'+'+c);
  };
  const erase=()=>{if(!text)return;text=[...text].slice(0,-1).join('');if(!text&&!digits)caps=true;U.sfx('peck');draw(target?.dataset?.key)};
  board={el,kind:'keys',type,erase,space:()=>digits||type(' '),
    cancel(){finish(field)},
    done(){
      const changed=field.value!==text;
      if(changed)field.value=text;
      finish(field);
      if(changed)fire(field,'input','change');
    }};
  el.onclick=e=>{
    const k=e.target.closest('[data-key]')?.dataset.key;
    if(!k)return;
    e.stopPropagation();
    if(k[0]==='+')return type(k.slice(1));
    if(k==='caps'){caps=!caps;return draw('caps')}
    if(k==='page'){page=page==='abc'?'more':'abc';return draw('page')}
    if(k==='paste')return navigator.clipboard.readText().then(t=>{text=(text+t.trim()).slice(0,limit);draw('paste')},()=>U.toast('Nothing to paste.'));
    if(k==='erase')return erase();
    board[k]?.();
  };
  draw();
  board.first=el.querySelector(digits?'[data-key="+5"]':'[data-key="+g" i]');
  place='';settle();
}
function choose(field){
  const el=sheet('padChoice',label(field),field),options=[...field.options];
  el.innerHTML='<h3>'+U.esc(label(field))+'</h3><div>'+options.map((o,i)=>
    (o.parentElement.tagName==='OPTGROUP'&&o.parentElement.firstElementChild===o?'<small>'+U.esc(o.parentElement.label)+'</small>':'')+
    '<button type="button" data-pick="'+i+'"'+(o.disabled?' disabled':'')+(o.selected?' class="lit" aria-current="true"':'')+'>'+U.esc(o.textContent)+'</button>').join('')+'</div>'+
    '<button type="button" class="outline" data-key="cancel">Cancel</button>';
  board={el,kind:'choice',first:el.querySelector('.lit'),cancel(){finish(field)},done(){finish(field)}};
  el.onclick=e=>{
    e.stopPropagation();
    if(e.target.closest('[data-key=cancel]'))return board.cancel();
    const b=e.target.closest('[data-pick]');
    if(!b)return;
    const changed=field.selectedIndex!==+b.dataset.pick;
    field.selectedIndex=+b.dataset.pick;finish(field);
    if(changed)fire(field,'input','change');
  };
  place='';settle();
}

/* ---- The gold frame ------------------------------------------------------ */
function raise(){
  if(!ring)return;
  // The newest thing in the browser's top layer wins, so come back after a box opens.
  try{if(ring.matches(':popover-open'))ring.hidePopover();ring.showPopover()}catch{}
  above=scope();
}
function frame(){
  if(!ring){
    ring=document.createElement('div');ring.id='padRing';ring.setAttribute('aria-hidden','true');ring.innerHTML=glyph('a');
    if('popover' in ring)ring.popover='manual';
    document.body.append(ring);
  }
  const show=on&&valid(target)&&!playing();
  ring.classList.toggle('shown',show);
  if(!show)return;
  if(above!==scope())raise();
  const r=rect(target),pane=scroller(target),view=pane&&pane!==document.scrollingElement?pane.getBoundingClientRect():screen();
  ring.classList.toggle('shown',within(r,view));
  const slide=target.matches('input[type=range],input[type=number]');
  ring.classList.toggle('slide',slide);
  const next=[r.left,r.top,r.width,r.height].map(n=>round(n*2)/2).join(' ');
  if(ring.dataset.at===next)return;
  // Slide to a new button, but stay glued to one that is itself moving.
  const [x=0,y=0]=(ring.dataset.at||'').split(' ').map(Number);
  ring.classList.toggle('glued',ring.dataset.on===String(id(target))&&hypot(r.left-x,r.top-y)<60);
  ring.dataset.at=next;ring.dataset.on=id(target);
  ring.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;border-radius:'+(getComputedStyle(host(target)).borderRadius||0);
}
const ids=new WeakMap();let count=0;
const id=el=>{if(!ids.has(el))ids.set(el,++count);return ids.get(el)};
// Pictures go on the buttons that have a key of their own.
function label2(){
  const root=scope(),want=new Map();
  const put=(el,key)=>{if(el&&!want.has(el))want.set(el,key)};
  put(wayBack(),'b');
  if(root===document.body){put(seen(root,'.gameHud [data-do=menu]'),'menu');put(seen(root,'.overviewKey'),'view');put(seen(root,'[data-do=racePause]'),'menu')}
  if(document.body.classList.contains('exploring')&&root===document.body){put(seen(root,'[data-do="zoom:out"]'),'lt');put(seen(root,'[data-do="zoom:in"]'),'rt')}
  if(root.id==='carnival'&&playing())put(seen(root,'[data-cv=pause]'),'menu');
  for(const el of document.querySelectorAll('[data-pad-key]'))if(want.get(el)!==el.dataset.padKey)delete el.dataset.padKey;
  for(const [el,key] of want)if(el.dataset.padKey!==key)el.dataset.padKey=key;
  const row=tabs().length>1?seen(root,TABS):null;
  for(const el of document.querySelectorAll('[data-pad-tabs]'))if(el!==row)delete el.dataset.padTabs;
  if(row)row.dataset.padTabs='';
}

/* ---- Taking turns with the mouse and keyboard ---------------------------- */
function take(pad){
  const next=kindOf(pad);
  if(next!==kind){
    kind=next;
    for(const [k,art] of Object.entries(pictures(kind)))html.style.setProperty('--pg-'+k,art);
  }
  html.dataset.controller=kind;
  if(on)return false;
  on=true;place='';
  C.score?.unlock?.();
  settle();return true;
}
function leave(){
  if(!on)return;
  on=false;release();
  if(board?.kind==='keys')board.done();else board?.cancel();
  delete html.dataset.controller;ring?.classList.remove('shown');
  for(const el of document.querySelectorAll('[data-pad-key],[data-pad-tabs]')){delete el.dataset.padKey;delete el.dataset.padTabs}
}
let mouse=null;
window.addEventListener('mousemove',e=>{
  if(!on||!e.isTrusted)return;
  if(mouse&&hypot(e.clientX-mouse[0],e.clientY-mouse[1])>6)leave();
  mouse=[e.clientX,e.clientY];
},{passive:true});
for(const type of ['pointerdown','keydown','wheel'])window.addEventListener(type,e=>{if(e.isTrusted)leave()},{capture:true,passive:true});

// A redrawn screen leaves the keyboard's focus nowhere. Enter then goes to the
// main button, which is one press instead of a long walk with Tab.
window.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.repeat||e.defaultPrevented||!e.isTrusted||U.busy||!U.s)return;
  const active=document.activeElement,root=scope();
  if(!U.adrift()&&active!==root&&active.id!=='dialog-title'||root.id==='opening'||playing())return;
  const main=start(targets(root));
  if(main){e.preventDefault();main.focus({preventScroll:true});main.scrollIntoView?.({block:'nearest'})}
});

/* ---- Every frame, while a controller is connected ------------------------ */
const FIRST=360,REST=105;
function act(name,repeat){
  if(playing()&&name!=='menu'){
    // The name being mown can be skipped with A, as with Space.
    if(name==='a'&&!repeat&&C.bout.describe()?.part==='opening')document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));
    return;
  }
  if(['up','down','left','right'].includes(name))return step(name);
  if(board?.kind==='keys'){
    if(name==='x')return board.erase();
    if(name==='y'&&!repeat)return board.space();
  }
  if(repeat)return;
  if(name==='a')press();
  else if(name==='b')back();
  else if(name==='menu')menu();
  else if(name==='view')map();
  else if(name==='lb')flip(-1);
  else if(name==='rb')flip(1);
  else if(name==='lt')pull(-1);
  else if(name==='rt')pull(1);
}
function lean(x=0,y=0){
  const big=max(abs(x),abs(y));
  if(big<(steer?.35:.55))return '';
  return abs(x)>abs(y)?x>0?'right':'left':y>0?'down':'up';
}
function glance(dt){
  const [x,y]=look;
  if(hypot(x,y)<.2)return;
  if(document.body.classList.contains('exploring')&&scope()===document.body)return C.county.pan?.(x*dt*.9,y*dt*.9);
  const model=abs(x)>abs(y)&&seen(scope(),'.modelView canvas');
  if(model){
    beat+=dt;
    if(beat>150){beat=0;model.dispatchEvent(new KeyboardEvent('keydown',{key:x>0?'ArrowRight':'ArrowLeft',cancelable:true}))}
    return;
  }
  const pane=scroller(target)||[...scope().querySelectorAll('*')].find(n=>n.scrollHeight>n.clientHeight+4&&/auto|scroll/.test(getComputedStyle(n).overflowY));
  if(pane)pane.scrollTop+=y*dt*1.1;
}
function read(time){
  const pads=devices(),down=new Set();
  let who=null,way='';look=[0,0];
  if(document.hasFocus&&!document.hasFocus())return {pads,down,who};
  for(const pad of pads){
    const had=down.size;
    for(const name of ORDER)if(holding(pad,name))down.add(name);
    const [lx,ly,rx=0,ry=0]=pad.axes||[];
    const dir=lean(lx,ly);
    if(dir&&!way)way=dir;
    if(hypot(rx,ry)>.2)look=[rx,ry];
    if(!who&&(down.size>had||dir||hypot(rx,ry)>.5))who=pad;
  }
  steer=way;
  if(way)down.add(way);
  return {pads,down,who};
}
function tick(time){
  raf=0;
  const {pads,down,who}=read(time),dt=min(50,max(0,time-lastTime));lastTime=time;
  if(!pads.length)return lost();
  const fresh=[...down].filter(n=>!before.has(n));
  let woke=false;
  if(who&&(fresh.length||hypot(...look)>.5))woke=take(who);
  if(on){
    settle();
    // The press that wakes the controller only brings up the frame.
    for(const name of fresh){since[name]=time+FIRST;if(!woke)act(name,false)}
    if(!woke)for(const name of down)if(before.has(name)&&time>=(since[name]||Infinity)){
      since[name]=time+REST;act(name,true);
    }
    if(woke)for(const name of down)since[name]=time+FIRST;
    if(before.has('a')&&!down.has('a'))release();
    glance(dt);
    frame();
    if((count2=(count2+1)%6)===0)label2();
  }
  before=down;
  raf=requestAnimationFrame(tick);
}
let count2=0;
function wake(){identify();if(!raf&&devices().length){lastTime=performance.now();raf=requestAnimationFrame(tick)}}
function lost(){
  before=new Set();
  if(!on)return;
  leave();
  // A flat battery should not cost a race.
  if(U.playing?.()&&!U.raceStatus?.().paused)seen(document.body,'[data-do=racePause]')?.click();
  const carnival=$('carnival');
  if(carnival?.open&&['play','count'].includes(carnival.dataset.screen))seen(carnival,'[data-cv=pause]')?.click();
  U.toast?.('Controller disconnected.');
}
window.addEventListener('gamepadconnected',wake);
window.addEventListener('gamepaddisconnected',wake);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()});
document.addEventListener('fullscreenchange',()=>{if(on)raise()});
wake();

function legend(){
  const row=(keys,text)=>'<div class="hotkey-row"><span>'+text+'</span><b class="padSet">'+keys.map(glyph).join('')+'</b></div>';
  return '<div class="hotkey-legend" role="region" aria-label="Controller buttons">'+
    '<div class="hotkey-group"><h4>Everywhere</h4>'+row(['dpad','ls'],'Move')+row(['a'],'Choose')+row(['b'],'Back')+row(['lb','rb'],'Change tab or bird')+row(['menu'],'Menu, or pause a race')+row(['rs'],'Scroll or turn a bird')+'</div>'+
    '<div class="hotkey-group"><h4>County map</h4>'+row(['view'],'Open or close the map')+row(['rs'],'Look around')+row(['lt','rt'],'Zoom')+'</div>'+
    '<div class="hotkey-group"><h4>Typing a name</h4>'+row(['x'],'Erase')+row(['y'],'Space')+row(['menu'],'Done')+'</div></div>';
}
C.pad={
  get active(){return on},get kind(){return on?kind:''},glyph,legend,targets,scope,
  // Where a push goes from any button. The tests walk every screen with it.
  beside:(el,dir,list=targets())=>toward(dir,rect(el),list,el),
  // Carnival reads one controller per player.
  seat:i=>holding(devices()[i],'a'),
  name:key=>NAMES[kind||'xbox'][key]||key,
  describe:()=>({active:on,kind,typing:board?.kind==='keys'?board.el.querySelector('.padText b')?.textContent:null,
    choosing:board?.kind==='choice',on:target&&(target.dataset?.do||target.dataset?.cv||target.dataset?.key||target.dataset?.pick||target.id||target.tagName)})
};
})();
