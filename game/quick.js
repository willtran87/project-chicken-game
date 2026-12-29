// Quick races use the league renderer but never enter the save transaction.
(()=>{
'use strict';
const C=CTL,U=C.ui,{btn,icon,ib}=U;
function menu(){
  function tile(key,title,tag,text,left,right,course,night){
    const image=(bird,flip)=>C.chicken(bird,{resolution:128,flip});
    return btn(key,'<span class="qpScene">'+U.courseView(course,night?0:3,night?8:2)+image(left,false)+
      '<span><small>'+tag+'</small><strong>'+title+'</strong></span>'+image(right,true)+'</span>'+
      '<span class="qpLine">'+text+icon('chevron-right',21)+'</span>','qpCard');
  }
  const arc=C.circuit.stable;
  return '<div class="qpMenu">'+
    tile('carnival','Coop Carnival','1–4 players · Play or watch','Pick your birds for a board race or a minigame.',{...arc[10],scarf:3},{...arc[4],scarf:2},4,false)+
    tile('homecoming','Mabel’s Return','Solo story · '+U.homecoming.count()+'/6','Sell your star hen or keep her streak.',U.quickGuest?U.s.birds[1]:{...arc[0],breed:0,color:0,sex:'H'},arc[3],2,false)+
    tile('playDuel','Pass & Play','2 players · 1 device','Pick in secret. First to two wins takes the cup.',{...arc[1],scarf:1},{...arc[2],scarf:5},1,true)+
    (U.quickGuest?'<small>Play without a farm. Only story postcards stay on this device.</small>':
    '<div class="qpMore">'+(U.isOpen('grounds')?btn('daily','Daily Cup','outline')+btn('circuit','Legends Circuit','outline'):'')+btn('alumni','Flock alumni','outline')+'</div>')+'</div>';
}
function frame(){
  const home=!U.watch;
  return '<header class="qpHead">'+btn('toTitle',icon('chevron-left',17)+' Title','timber')+
    (home?'<h1>Quick play</h1>':btn('quick','Quick play','timber'))+
    ib('sound',U.prefs.mute?'volume-x':'volume-2','Toggle sound','timber')+'</header>'+
    '<main class="frame match">'+(home?menu():U.match())+'</main>';
}
function describe(){
  const region=document.querySelector('#popup[open]')||document.getElementById('app');
  return {screen:'quick',replay:!!U.playing(),story:U.homecoming.summary(),
    duel:region.querySelector('.duBox,.duRes')?U.duel.summary():null,
    text:region.innerText,actions:[...region.querySelectorAll('[data-do]:enabled')].map(el=>el.dataset.do)};
}
U.quick={menu,frame,describe};
})();
