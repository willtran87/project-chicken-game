// Puts the Windows version together: node desktop/build.cjs [--zip <Pages zip>] [--electron <electron zip>] [--out <folder>]
// It uses the packaged game and a copy of Electron already on this computer, and downloads nothing.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),info=require('./package.json');
const arg=(name,other)=>{const i=process.argv.indexOf('--'+name);return i>0?path.resolve(process.argv[i+1]):other};
const cache=path.join(process.env.LOCALAPPDATA||'','electron','Cache');
const number=n=>n.match(/v(\d+)\.(\d+)\.(\d+)/).slice(1).map(Number);
function newest(){
  const found=[];
  const look=dir=>{for(const e of fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}):[]){
    const p=path.join(dir,e.name);
    if(e.isDirectory())look(p);else if(/^electron-v[\d.]+-win32-x64\.zip$/.test(e.name))found.push(p);
  }};
  look(cache);
  return found.sort((a,b)=>{const x=number(a),y=number(b);return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]})[0];
}
const zip=arg('zip',path.join(root,'Chicken-League-Pages.zip')),electron=arg('electron',newest());
const out=arg('out',path.join(__dirname,'dist',info.productName));
if(!electron)throw Error('No Electron package found in '+cache+'. Pass one with --electron.');
for(const f of [zip,electron])if(!fs.existsSync(f))throw Error('Missing '+f);
// Only ever clear a folder this script made.
if(fs.existsSync(out)&&fs.readdirSync(out).length){
  if(!fs.existsSync(path.join(out,'resources','app','package.json')))throw Error(out+' holds something else. Choose an empty folder.');
  fs.rmSync(out,{recursive:true});
}
const app=path.join(out,'resources','app'),game=path.join(app,'game');
fs.mkdirSync(out,{recursive:true});
const tar=path.join(process.env.SystemRoot||'C:/Windows','System32','tar.exe');
const unpack=(file,to)=>{fs.mkdirSync(to,{recursive:true});execFileSync(tar,['-xf',file,'-C',to],{stdio:'inherit'})};
unpack(electron,out);
fs.rmSync(path.join(out,'resources','default_app.asar'),{force:true});
unpack(zip,game);
// The website's offline copy and address file have no job here. The game is already on the disk.
for(const f of ['sw.js','.nojekyll'])fs.rmSync(path.join(game,f),{force:true});
const page=path.join(game,'index.html');
fs.writeFileSync(page,fs.readFileSync(page,'utf8').replace(/<script>if\('serviceWorker' in navigator[^<]*<\/script>\n?/,'').replace(/<link rel="manifest"[^>]*>\n?/,''));
fs.rmSync(path.join(game,'manifest.webmanifest'),{force:true});
for(const f of ['main.js','preload.js','files.js','steam.js','package.json','icon.ico'])fs.copyFileSync(path.join(__dirname,f),path.join(app,f));
const library=path.join(__dirname,'node_modules');
if(info.steamAppId&&fs.existsSync(library))fs.cpSync(library,path.join(app,'node_modules'),{recursive:true});
const exe=path.join(out,info.productName+'.exe');
fs.renameSync(path.join(out,'electron.exe'),exe);
fs.renameSync(path.join(out,'LICENSE'),path.join(out,'LICENSE.electron.txt'));
// Name and picture for the taskbar and Task Manager.
const tools=path.join(process.env.LOCALAPPDATA||'','electron-builder','Cache','winCodeSign');
const rcedit=fs.existsSync(tools)&&fs.readdirSync(tools).map(d=>path.join(tools,d,'rcedit-x64.exe')).find(f=>fs.existsSync(f));
if(rcedit)execFileSync(rcedit,[exe,'--set-icon',path.join(__dirname,'icon.ico'),'--set-version-string','ProductName',info.productName,'--set-version-string','FileDescription',info.productName,
  '--set-version-string','OriginalFilename',info.productName+'.exe','--set-version-string','InternalName',info.productName,'--set-file-version',info.version,'--set-product-version',info.version]);
else console.log('No icon tool found, so the file keeps Electron’s picture.');
let bytes=0,count=0;
(function add(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())add(p);else{count++;bytes+=fs.statSync(p).size}}})(out);
console.log('Built '+exe+'\n'+count+' files, '+Math.round(bytes/2**20)+' MB, Electron '+fs.readFileSync(path.join(out,'version'),'utf8').trim()+', game '+/v=(\w{12})/.exec(fs.readFileSync(page,'utf8'))?.[1]);
