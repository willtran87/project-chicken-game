// The Windows version. It opens the packaged game full screen from the disk,
// keeps farms as files for Steam's cloud and never touches the network.
'use strict';
const {app,BrowserWindow,ipcMain,protocol,session,screen,Menu}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const Files=require('./files.js'),{connect}=require('./steam.js'),info=require('./package.json');
const GAME=path.join(__dirname,'game'),HOME='coop://game/';
const dev=process.argv.includes('--dev');

app.setName(info.productName);
// Tests and portable copies can keep their farms somewhere else.
const home=process.env.CHICKEN_LEAGUE_HOME;
app.setPath('userData',home?path.resolve(home):path.join(app.getPath('appData'),info.productName));
if(home){fs.mkdirSync(path.join(home,'Downloads'),{recursive:true});app.setPath('downloads',path.resolve(home,'Downloads'))}
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
protocol.registerSchemesAsPrivileged([{scheme:'coop',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true,codeCache:true}}]);

const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',webmanifest:'application/manifest+json',
  png:'image/png',webp:'image/webp',svg:'image/svg+xml',mp3:'audio/mpeg',woff2:'font/woff2'};
const RULES="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
async function serve(request){
  const url=new URL(request.url);
  let name;
  try{name=decodeURIComponent(url.pathname)}catch{return new Response('',{status:400})}
  const file=path.normalize(path.join(GAME,name==='/'?'index.html':name));
  if(url.host!=='game'||!file.startsWith(GAME+path.sep))return new Response('',{status:403});
  let data;
  try{data=await fs.promises.readFile(file)}catch{return new Response('',{status:404})}
  const headers={'content-type':TYPES[path.extname(file).slice(1)]||'application/octet-stream','accept-ranges':'bytes','content-security-policy':RULES,'cache-control':'no-cache'};
  // Music asks for a part of the file when it loops or resumes.
  const part=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range')||'');
  if(part&&(part[1]||part[2])){
    const size=data.length,from=part[1]?+part[1]:Math.max(0,size-+part[2]),to=part[1]&&part[2]?Math.min(+part[2],size-1):size-1;
    if(from>to)return new Response('',{status:416,headers:{'content-range':'bytes */'+size}});
    return new Response(data.subarray(from,to+1),{status:206,headers:{...headers,'content-range':'bytes '+from+'-'+to+'/'+size,'content-length':String(to-from+1)}});
  }
  return new Response(data,{headers:{...headers,'content-length':String(data.length)}});
}

const prefs=()=>path.join(app.getPath('userData'),'window.json');
const recall=()=>{try{return JSON.parse(fs.readFileSync(prefs(),'utf8'))}catch{return {}}};
const remember=value=>{try{fs.writeFileSync(prefs(),JSON.stringify(value))}catch{}};
const log=line=>{try{fs.appendFileSync(path.join(app.getPath('userData'),'problems.log'),new Date().toISOString()+' '+line+'\n')}catch{}};
let win=null,farms=null,steam=null;

function toggle(){
  if(!win)return false;
  const on=!win.isFullScreen();
  win.setFullScreen(on);remember({...recall(),fullscreen:on});return on;
}
function create(){
  const area=screen.getPrimaryDisplay().workAreaSize,full=!process.argv.includes('--windowed')&&recall().fullscreen!==false;
  win=new BrowserWindow({
    title:info.productName,width:Math.min(1600,area.width),height:Math.min(900,area.height),minWidth:960,minHeight:600,
    fullscreen:full,show:false,backgroundColor:'#181023',autoHideMenuBar:true,icon:path.join(__dirname,'icon.ico'),
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false,devTools:dev,backgroundThrottling:true}
  });
  win.once('ready-to-show',()=>{if(process.argv.includes('--inactive'))win.showInactive();else{win.show();win.focus()}});
  // On a 4K screen at 100% the page would be tiny. Size it as if the screen were 1080p.
  const fit=()=>{const h=win.getContentSize()[1];win.webContents.setZoomFactor(h>=1600?h/1080:1)};
  win.webContents.on('did-finish-load',fit);win.on('resize',fit);
  win.webContents.on('before-input-event',(e,key)=>{
    if(key.type!=='keyDown'||key.isAutoRepeat)return;
    if(key.key==='F11'||key.key==='Enter'&&key.alt){e.preventDefault();toggle()}
  });
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(e,to)=>{if(!to.startsWith(HOME))e.preventDefault()});
  let falls=0;
  win.webContents.on('render-process-gone',(e,why)=>{
    log('The page stopped: '+why.reason+' '+why.exitCode);
    // Every step is already on disk, so opening again carries on from it.
    if(why.reason!=='clean-exit'&&falls++<3)win.reload();
  });
  win.on('closed',()=>{win=null});
  win.loadURL(HOME);
}
// Only the game's own page may ask for anything.
const ours=e=>(e.senderFrame?.url||'').startsWith(HOME);
const answer=(channel,run)=>ipcMain.on(channel,(e,...args)=>{
  if(!ours(e)){e.returnValue={error:'Not allowed'};return}
  try{e.returnValue={value:run(...args)}}catch(err){log(channel+' '+err.message);e.returnValue={error:err.message}}
});
const offer=(channel,run)=>ipcMain.handle(channel,(e,...args)=>{if(!ours(e))throw Error('Not allowed');return run(...args)});

if(!app.requestSingleInstanceLock())app.quit();
else{
  // The overlay changes how the window is drawn, so it is asked for before there is one.
  steam=connect(info.steamAppId);
  steam.overlay?.();
  app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
  app.whenReady().then(()=>{
    Menu.setApplicationMenu(null);
    farms=Files.open(path.join(app.getPath('userData'),'saves'));
    protocol.handle('coop',serve);
    const s=session.defaultSession;
    s.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(d,done)=>{log('Blocked '+new URL(d.url).host);done({cancel:true})});
    s.setPermissionRequestHandler((w,name,done)=>done(name==='clipboard-read'||name==='clipboard-sanitized-write'||name==='fullscreen'));
    s.on('will-download',(e,item)=>{
      // Exported farms go to Downloads, without a file window a controller can't use.
      const {name,ext}=path.parse(item.getFilename());let file=path.join(app.getPath('downloads'),name+ext);
      for(let i=1;fs.existsSync(file);i++)file=path.join(app.getPath('downloads'),name+' ('+i+')'+ext);
      item.setSavePath(file);
    });
    answer('about',()=>({steam:steam.on,deck:steam.deck(),version:info.version}));
    answer('saves:get',farms.get);answer('saves:set',farms.set);answer('saves:del',farms.del);
    answer('extras:get',farms.extras);answer('extras:set',farms.keepExtras);
    offer('controller',()=>steam.controller());
    offer('farms',()=>Files.exported(app.getPath('downloads')));
    offer('fullscreen',toggle);
    ipcMain.on('achieve',(e,ids)=>{if(ours(e)&&Array.isArray(ids))steam.achieve(ids.filter(id=>/^[a-z-]{3,30}$/.test(id)))});
    ipcMain.on('quit',e=>{if(ours(e))app.quit()});
    create();
  });
  app.on('window-all-closed',()=>app.quit());
}
