// Shared by the three Race start concepts: one real race, the game's own
// first frame of it, and the controls the planning screen already has.
// Day 1 of the season "Gate15": Mabel meets Kipper in the Cider Cup at dawn.
(() => {
'use strict';
const {C,A,W,H,frame}=RD,B=C.barnArt,U=C.ui,{round}=Math;
Object.assign(RD.cast,{mabel:{color:0,owner:1,scarf:0,sex:'H',comb:0,tail:0},kipper:{color:2,owner:1,scarf:1,sex:'R',comb:0,tail:1},barnaby:{color:2,owner:1,scarf:0,sex:'R',comb:1,tail:1}});
// What the planning screen says today, before and after a whistle in heat 2.
const race={
  heats:[{skill:0,name:'Dash',prop:'crate'},{skill:2,name:'Flair',prop:'apple'},{skill:0,name:'Dash',prop:'barrel'}],
  coast:{score:[[7,4],[3,7],[7,4]],odds:[58,25,58],word:['Edge','Long shot','Edge'],all:'Even race',pep:'Pep 2 left',pips:2},
  whistle:{score:[[7,4],[9,7],[7,4]],odds:[58,53,58],word:['Edge','Even','Edge'],all:'Good shot',pep:'Pep 0 or 1 left',pips:0}
};
// Run the race on a copy of the season, so the birds and their record are real.
const copy=structuredClone(U.s);
C.transact(copy,{type:'compete',tactic:1});
const named=id=>copy.birds[id]?.name,m=copy.matches.find(q=>q.day===1&&named(q.x)==='Mabel'&&named(q.y)==='Kipper')||copy.matches.find(q=>named(q.x)==='Mabel'&&named(q.y)==='Kipper');
if(!m||m.course!==3)throw Error('The Cider Cup race is missing');
const birds=[m.x,m.y].map(id=>copy.birds[id]);
// Under a name of its own, this morning never meets scenery the game has kept.
for(const k of ['lights','scenes','skies'])B[k]['dawn-plan']=B[k].dawn;
B.lightFor=()=>'dawn-plan';
// The game's own picture of the race, on a 720x450 canvas.
function real({stage='intro',pct=0,time=1200,heat=0,leader=0}={}){
  const el=document.createElement('div');el.style.cssText='position:fixed;left:0;top:0;width:1440px;height:900px;visibility:hidden';
  el.innerHTML=C.racing.markup();const w=el.firstElementChild;w.style.cssText='width:1440px;height:900px';document.body.append(el);
  C.studio.exact(()=>C.racing.paint(w,m,birds,3,1,heat,leader,pct,1,time,stage));
  const from=w.querySelector('canvas'),g=frame();g.drawImage(from,0,0);el.remove();return g;
}
// ---- Words and buttons, made from the game's own cloth and type.
const icon=C.hudSymbol,skill=(i,n)=>icon(['wind','wheat','sparkles'][i],n,'skill'+i);
const pips=n=>'<span class="pips">'+[0,1,2,3].map(i=>`<i class="${i<n?'lit':''}"></i>`).join('')+'</span>';
const css=`
#concept{position:fixed;inset:0;z-index:4;font:400 20px/1.1 var(--display)}
#concept canvas{position:absolute;inset:0;width:1440px;height:900px;image-rendering:pixelated}
#concept .at{position:absolute}
#app .gameHud{z-index:9}
#concept .bar{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:flex;align-items:center;gap:16px;padding:9px 14px 12px;white-space:nowrap}
#app #concept .bar button{min-height:50px;padding:8px 18px;flex:none}
#app #concept .bar .on{background:var(--mint)}
#app #concept .bar .go{font-size:26px;padding-inline:24px}
#concept .hint{color:var(--pale)}#concept .hint .ico{vertical-align:-5px;margin-right:4px}
#concept .odds{display:grid;gap:6px;color:var(--leaf);min-width:150px}#concept .odds span{display:flex;gap:8px;align-items:center;color:var(--linen);font-size:16px}
#concept .top{left:50%;top:11px;transform:translateX(-50%);display:flex;gap:18px;align-items:center;padding:9px 18px 11px;white-space:nowrap}
#concept .top b{font:400 26px/1 var(--display);color:var(--gold)}
#concept .who{display:flex;align-items:center;gap:10px;padding:8px 12px 9px;white-space:nowrap;border-left:8px solid var(--c)}
#concept .who small{font-size:16px;color:var(--pale)}
#concept .tag{height:52px;display:flex;align-items:center;gap:8px;padding:8px 14px 9px;white-space:nowrap;box-sizing:border-box}
#concept .tag em{margin-left:auto;font-style:normal;color:var(--pale)}#concept .tag .good{color:var(--leaf)}#concept .tag .bad{color:#ff9d8c}
#concept .tag.lit{background:var(--gold);color:var(--ink)}#concept .tag.lit em{color:var(--ink)}
#concept .pair{display:flex;margin:0 0 0 4px;padding:0}#concept .pair b{min-width:16px;margin:0;padding:3px 7px 4px;background:#1c7f96;color:#fff;font:400 24px/1 var(--display);text-align:center}#concept .pair b+b{background:#c23a30}#concept .pair~em{font-size:20px}
#concept .n{position:absolute;transform:translate(-50%,-50%);font:400 48px/1 var(--display);color:var(--linen);text-shadow:0 3px var(--ink)}
#concept .plaque{left:450px;top:23px;width:540px;height:58px;box-sizing:border-box;background:#321a3a;border-bottom:3px solid #ffdf9a;border-left:8px solid #0f9db8;border-right:8px solid #e0344a;display:flex;justify-content:space-between;align-items:center;padding:0 18px;color:#fff6da;font-size:32px}
#concept .plaque b{font:400 42px/1 var(--display);color:#ffd75e}
#concept .skip{right:32px;bottom:28px;background:#321a3a;color:#fff6da;font-size:28px;padding:13px 28px}`;
const top=()=>`<div class="top at cap"><b>Cider Cup</b><span>${icon('sun',20)} Dry</span><span>Win 54 · Lose 30</span></div>`;
const bar=(plan,what)=>{const p=race[plan],on=plan==='coast';return `<div class="bar cap"><button class="outline ${on?'on':''}">${on?icon('check',18):''}Coast</button>
  <span class="hint">${icon('megaphone',22)}${on?'Tap a '+what+' to whistle +6':'Whistling in heat 2'}</span>
  <div class="odds"><b style="font-weight:400">${p.all}</b><span>${pips(p.pips)}${p.pep}</span></div>
  <button class="outline">Details</button><button class="green">Coach live</button><button class="gold go">Start race${icon('arrow-right',20)}</button></div>`};
const mark=w=>w==='Edge'?['good','▲ ']:w==='Long shot'?['bad','▼ ']:['',''];
const tag=(plan,i,style='',full=false)=>{const h=race.heats[i],w=race[plan].word[i],lit=plan==='whistle'&&i===1,[c,a]=mark(w);
  return `<div class="tag at cap ${lit?'lit':''}" style="${style}">Heat ${i+1} ${skill(h.skill,24)} ${h.name}${full?`<span class="pair"><b>${race[plan].score[i][0]}</b><b>${race[plan].score[i][1]}</b></span>`:''}<em class="${c}">${lit?icon('megaphone',20)+' ':''}${a}${w}</em></div>`};
const who=(name,x,y,mine)=>`<div class="who at cap" style="--c:${mine?'#1c9db8':'#e0453c'};left:${x}px;top:${y}px">${name} ${pips(4)}${mine?'':'<small>Can whistle</small>'}</div>`;
const plaque=()=>'<div class="plaque at"><span>Mabel</span><b>0 – 0</b><span>Kipper</span></div><div class="skip at">Skip</div>';
// Put a finished picture and its words on the page.
function page(g,words,hud=true){
  document.querySelector('#concept')?.remove();
  const s=document.createElement('section');s.id='concept';
  s.innerHTML=`<style>${css}${hud?'':'#app .gameHud{display:none}'}</style>`;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.getContext('2d').drawImage(g.canvas,0,0);s.append(cv);
  s.insertAdjacentHTML('beforeend',words);
  document.querySelector('.racePlan')?.remove();document.querySelector('#app').append(s);
}
Object.assign(RD,{B,race,real,page,ui:{icon,skill,pips,top,bar,tag,who,plaque}});
})();
