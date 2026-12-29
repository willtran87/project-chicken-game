// Steam is optional. Without its library or an app number the game plays the same,
// and nothing here runs. Badges are sent in full each time, so one earned while
// offline reaches Steam on the next visit.
'use strict';
const TYPES={PS3Controller:'sony',PS4Controller:'sony',PS5Controller:'sony',SwitchProController:'switch',SwitchJoyConPair:'switch',SwitchJoyConSingle:'switch',
  SteamDeckController:'deck',SteamController:'deck',XBox360Controller:'xbox',XBoxOneController:'xbox',GenericGamepad:'xbox'};
const none={on:false,achieve(){},controller:()=>'',deck:()=>process.env.SteamDeck==='1'};
function connect(appId,load=()=>require('steamworks.js')){
  if(!Number.isInteger(appId)||appId<=0)return none;
  let lib,client;
  try{lib=load();client=lib.init(appId)}catch(e){return {...none,why:e.message}}
  const sent=new Set();
  try{client.input?.init?.()}catch{}
  return {
    on:true,
    overlay(){try{lib.electronEnableSteamOverlay?.()}catch{}},
    achieve(ids){
      for(const id of ids){
        if(sent.has(id))continue;
        try{if(client.achievement.isActivated(id)||client.achievement.activate(id))sent.add(id)}catch{}
      }
    },
    // Steam can pass a PlayStation controller to games as an Xbox one, so ask it what is really there.
    controller(){try{return TYPES[client.input.getControllers()[0]?.getType()]||''}catch{return ''}},
    deck(){try{return !!client.utils.isSteamRunningOnSteamDeck()}catch{return none.deck()}}
  };
}
module.exports={connect};
