// Mabel's Return is an isolated five-day story. The setup is curated,
// but the bids, lineups, rolls, cash and sale history come from the league.
(()=>{
'use strict';
const C=globalThis.CTL;
const play=(s,type,fields={})=>C.transact(s,{type,...fields});
const stamps=[
  ['Two scarves','Win the reunion against Mabel.'],
  ['Homecoming','See Mabel win for Velvet Spur.'],
  ['Three in a row','Keep Mabel and extend her streak.'],
  ['On the rail','Keep Mabel and start a teammate.'],
  ['A new address','Sell Mabel to another farm.'],
  ['No takers','Set a reserve no farm will pay.']
];
function fixture(s,bird){
  play(s,'lock',{plan:{bird,bank:[]}});
  play(s,'compete',{tactic:-1});
  play(s,'next');
}
function open(){
  const s=C.create('Road-333','Willowbank');
  const pip=C.spawn(s,0,'lotHen','pip');
  pip.status='active';pip.name='Pip';
  C.money(s,s.owners[0],-240,'Winter repairs');
  fixture(s,1);fixture(s,1);
  const [low,high]=C.reserves(s.birds[1]);
  return {s,reserves:[0,low,100,high],rival:C.opponent(C.matchOf(s.schedule[4]))};
}
function list(d,reserve){
  if(d.s.phase!=='sell'||d.s.day!==2||!d.reserves.includes(reserve))throw Error('Choose a listing price.');
  const s=d.s;
  d.start=s.owners[0].coins;d.reserve=reserve;
  d.bank=reserve?C.pots[s.birds[1].run]:0;
  play(s,'list',{list:reserve?{bird:1,reserve}:null});
  play(s,'settle',{bid:null});
  const lot=s.sales.find(t=>t.bird===1);
  d.sale=lot?{winner:lot.winner,price:lot.price,fee:lot.fee,bids:lot.bids.length}:null;
}
function travel(d){
  const s=d.s;
  play(s,'leave');
  fixture(s,2);fixture(s,129);
  d.pick=2;
}
function lock(d,id){
  const s=d.s;
  if(s.day!==5||s.phase!=='yard'||!s.owners[0].roster.includes(id))throw Error('Choose a runner from your yard.');
  play(s,'lock',{plan:{bird:id,bank:[]}});
  d.pick=id;
  d.other=s.lineups[d.rival].bird;
}
function race(d,call){
  const s=d.s;
  if(s.phase!=='lineup'||!C.tactics(s.birds[d.pick]).includes(call))throw Error('Choose an available whistle.');
  const f=C.matchOf(s.fixtures);
  const birds=[f.a,f.b].map(id=>({...s.birds[s.lineups[id].bird],farm:s.owners[id].farm,scarf:s.owners[id].scarf??id%8}));
  play(s,'compete',{tactic:call});
  const m=C.recordFor(s,s.last);
  d.stamp=d.other===1?Number(m.winner!==0):d.sale?(d.sale.winner>=0?4:5):d.pick===1?2:3;
  play(s,'next');
  return {...m,id:'homecoming-'+d.reserve+'-'+d.pick+'-'+call,exhibition:true,storyRace:true,guestBirds:birds};
}
function build(d){
  if(d.s.day!==5||d.s.owners[0].slots!==3)throw Error('The fourth perch is unavailable.');
  play(d.s,'expand');
}
C.homecoming={open,list,travel,lock,race,build,stamps};
})();
