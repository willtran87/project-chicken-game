// Shared by the three Golden Egg concepts: three moments from one career, and
// the game's own caps and buttons. The first two are read from the sample
// career "Podium4". The third is an example, because no sample has won yet.
(() => {
'use strict';
const {C,W,H,surface,etch,clamp,floor}=RD,{icon}=RD.ui;
Object.assign(RD.cast,{
  honey:{color:0,owner:0,scarf:0,sex:'H',comb:2,tail:2},
  queen:{color:3,owner:1,scarf:1,sex:'H',comb:2,tail:2},
  chicklet:{color:1,owner:0,scarf:0,sex:'H',comb:0,tail:0}
});
const steps=['Market','Hatch','County','Crown'];
const career={
  new:{when:'Season 1, day 1',done:0,now:'Market',goal:'Finish top 2 in Backyard B',place:'You’re 1st. The top 2 move up after day 7.',go:'Go to Yard',badges:0,beyond:1},
  mid:{when:'Season 3, day 5',done:2,now:'County',goal:'Finish top 2 in Market B',place:'You’re 1st. The top 2 move up after day 7.',go:'Go to Yard',badges:5,beyond:1},
  won:{when:'Season 9, day 8',done:5,now:'',goal:'The Golden Egg is yours',place:'Honey won the Crown Final, and you raised her.',go:'See what’s next',badges:9,beyond:3}
};
const state=(c,i)=>i<c.done?'done':i===c.done?'now':'later';
const css=`
#concept .top{right:20px;top:14px;display:flex;gap:10px}
#app #concept .top button{min-height:52px;padding:8px 18px;font-size:20px;display:flex;gap:10px;align-items:center}
#concept .goal{display:flex;align-items:center;gap:28px;padding:16px 18px 18px 26px;white-space:nowrap}
#concept .goal b{display:block;font:400 34px/1.1 var(--display);color:var(--gold)}
#concept .goal span{display:block;font:400 22px/1.3 var(--display);color:var(--linen);margin-top:5px}
#app #concept .goal button{min-height:62px;padding:10px 26px;font-size:26px}
#concept .tag{transform:translateX(-50%);text-align:center;font:400 26px/1 var(--display);padding:9px 15px 11px}
#concept .tag small{display:block;font:400 18px/1 var(--display);margin-top:5px;color:var(--pale)}
#concept .tag.now{background:var(--gold);color:#33140f}#concept .tag.now small{color:#5c2616}
#concept .tag.later{opacity:.86}`;
const title=c=>`<div class="title at cap"><b>Road to the Golden Egg</b><span>${c.when}</span></div>`;
const top=(c,both=true)=>`<div class="top at">${both?`<button class="outline">Badges ${c.badges}/12</button><button class="outline">Beyond ${c.beyond}/6</button>`:''}<button class="outline" aria-label="Close">✕</button></div>`;
const goal=(c,style)=>`<div class="goal at cap" style="${style}"><div><b>${c.goal}</b><span>${c.place}</span></div><button class="gold">${c.go}</button></div>`;
const tag=(name,st,x,y,note={done:'Done',now:'You’re here',later:''}[st])=>`<div class="tag at cap ${st}" style="left:${x}px;top:${y}px">${name}${note?`<small>${note}</small>`:''}</div>`;
Object.assign(RD,{road:{steps,career,state,css,title,top,goal,tag}});
})();
