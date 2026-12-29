// The only bridge between the game and the computer. The page never sees Node.
'use strict';
const {contextBridge,ipcRenderer}=require('electron');
const ask=(channel,...args)=>{
  const answer=ipcRenderer.sendSync(channel,...args);
  if(answer?.error)throw new Error(answer.error);
  return answer?.value;
};
const about=ask('about');
const EXTRAS=['ctl-daily-cup-v1','ctl-mabel-postcards-v1'];
// Cloud copies arrive before the game starts, so what is on disk wins.
let kept='';
try{
  const saved=ask('extras:get');
  for(const key of EXTRAS)if(typeof saved[key]==='string')localStorage.setItem(key,saved[key]);
}catch{}
function keep(){
  try{
    const now={};
    for(const key of EXTRAS){const v=localStorage.getItem(key);if(v!==null)now[key]=v}
    const text=JSON.stringify(now);
    if(text===kept||text==='{}')return;
    ask('extras:set',now);kept=text;
  }catch{}
}
window.addEventListener('pagehide',keep);
setInterval(keep,20000);
contextBridge.exposeInMainWorld('chickenDesktop',{
  saves:{
    get:key=>ask('saves:get',String(key)),
    set:(key,text)=>{ask('saves:set',String(key),String(text));keep()},
    del:key=>ask('saves:del',String(key))
  },
  steam:about.steam,deck:about.deck,version:about.version,
  controller:()=>ipcRenderer.invoke('controller'),
  farms:()=>ipcRenderer.invoke('farms'),
  achieve:ids=>ipcRenderer.send('achieve',[...ids].map(String)),
  fullscreen:()=>ipcRenderer.invoke('fullscreen'),
  quit:()=>{keep();ipcRenderer.send('quit')}
});
