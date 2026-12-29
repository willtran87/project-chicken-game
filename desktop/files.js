// Farms on disk. Steam's cloud copies the saves folder, so each farm is a plain
// file and a write either finishes or leaves the last good file alone.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const KEY=/^slot:([123]):(current|backup:([01]))$/,MOST=16*1024*1024;
const pause=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
const BUSY=new Set(['EPERM','EBUSY','EACCES']);

// A virus scanner or Steam can hold a file for a moment. Wait briefly, then give up.
function patiently(run){
  for(let i=0;;i++){
    try{return run()}catch(e){if(i>=8||!BUSY.has(e.code))throw e;pause(15*(i+1))}
  }
}
function replaceFile(file,text){
  const fresh=file+'.new',fd=fs.openSync(fresh,'w');
  try{fs.writeSync(fd,text);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
  patiently(()=>fs.renameSync(fresh,file));
}
function open(folder){
  fs.mkdirSync(folder,{recursive:true});
  const place=key=>{
    const m=KEY.exec(key);
    if(!m)throw Error('Unknown save '+String(key).slice(0,40));
    return path.join(folder,'farm-'+m[1]+(m[3]?'-backup-'+(+m[3]+1):'')+'.json');
  };
  const read=file=>{try{return patiently(()=>fs.readFileSync(file,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}};
  return {
    folder,
    get:key=>read(place(key)),
    set(key,text){
      if(typeof text!=='string'||text.length>MOST)throw Error('That save is too large.');
      replaceFile(place(key),text);
    },
    del(key){try{patiently(()=>fs.unlinkSync(place(key)))}catch(e){if(e.code!=='ENOENT')throw e}},
    // Daily Cup results and postcards are kept beside the farms, so they follow the player too.
    extras(){try{const v=JSON.parse(read(path.join(folder,'extras.json'))||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}},
    keepExtras(value){replaceFile(path.join(folder,'extras.json'),JSON.stringify(value))}
  };
}
// Farms exported from the browser version. Only files with the game's own name are opened.
const EXPORT=/^chicken-league-[1-3]-s\d+-d\d+( ?\(\d+\))?\.json$/i;
function exported(folder,most=12){
  let names;
  try{names=fs.readdirSync(folder)}catch{return []}
  return names.filter(n=>EXPORT.test(n)).map(name=>{
    try{const s=fs.statSync(path.join(folder,name));return s.isFile()&&s.size<=8*1024*1024?{name,when:s.mtimeMs}:null}catch{return null}
  }).filter(Boolean).sort((a,b)=>b.when-a.when).slice(0,most).map(f=>{
    try{return {...f,text:fs.readFileSync(path.join(folder,f.name),'utf8')}}catch{return null}
  }).filter(Boolean);
}
module.exports={open,exported};
