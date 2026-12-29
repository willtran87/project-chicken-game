// Runs the tests in a light or a full version, and leaves most of the computer free.
//
//   node tests/run.cjs                  light: the rules, saves, the first season and every screen
//   node tests/run.cjs light tug relay  the same, and every test with "tug" or "relay" in its name
//   node tests/run.cjs only tug relay   just those (tug-coach.cjs means that one test)
//   node tests/run.cjs full             everything, on a copy of the project and a package built from it
//
// Use light after a change, naming what you changed. Use full before a release.
// Without a graphics card, test browsers take every core to draw. So on Windows most of them
// use the card (--software turns that off). A run also stays within a few cores' worth of time
// (--cores=12 and --lanes=3 change that). --engine=firefox or webkit uses another browser.
'use strict';
const {spawn,execFileSync}=require('node:child_process'),fs=require('node:fs'),http=require('node:http'),os=require('node:os'),path=require('node:path'),zlib=require('node:zlib');
const ROOT=path.resolve(__dirname,'..'),WIN=process.platform==='win32';
const args=process.argv.slice(2),flag=n=>Number(args.find(a=>a.startsWith('--'+n+'='))?.split('=')[1])||0;
const [mode='light',...wanted]=args.filter(a=>!a.startsWith('--'));

const card=WIN&&!args.includes('--software'),patient='--require "'+path.join(__dirname,'lib','patient.cjs').replace(/\\/g,'/')+'"';

// Three browser tests that between them play a season, save and restore it and visit every screen.
const LIGHT_BROWSER=['controller-tour','persistence','pull-browser'];
// Rules checks without a browser. Each takes a second or two.
const LIGHT_RULES=['map-roads','record-keeping','review-regressions','save-recovery','transactions','coaching','championship','traits','story','scouting','scorecard','rival-tactics',
  'planner-ui','market-star','investments','homestead','homecoming','journey','juice','ceremony','circuit','duel','carnival','medals','modes-guide',
  'alumni-history','commentary-chronicle','lessons','social-hotkeys','social-replay-a11y','olympic-mix','flight','obstacles','relay-race','tug-of-war','worms'];
// The slowest first, so a full run does not end on one of them.
const SLOW=['art','browser','carnival-realtime','dynasty','olympic-playback','locations','sale','start-line','medals-realtime','repro','front-door','county'];
const HEAVY=['opening','balance','farm-strategies','balance-crown'];     // these start a worker on every core, so they run last, one at a time
const PACKAGE=['offline-browser','pwa-offline','startup']; // these test the package, so they need one built
const TIMED=['turn-performance','startup'];                // these measure speed, so they run alone on every core
const APART=['desktop'];                                   // needs the Windows version built first

const all=fs.readdirSync(__dirname).filter(f=>f.endsWith('.cjs')&&f!=='run.cjs').map(f=>f.slice(0,-4));
const named=wanted.flatMap(w=>{const hit=all.filter(t=>w.endsWith('.cjs')?t+'.cjs'===w:t.includes(w));if(!hit.length)stop('No test is called "'+w+'".');return hit});
const light=[...LIGHT_BROWSER,...LIGHT_RULES],lost=[...light,...SLOW,...HEAVY,...PACKAGE,...TIMED,...APART].filter(t=>!all.includes(t));
if(lost.length)stop('Missing from tests/: '+lost.join(', '));
const picked={light:()=>[...named,...light],only:()=>named,full:()=>[...SLOW,...all]}[mode];
if(!picked)stop('Choose light, only or full.');
const names=[...new Set(picked())].filter(t=>!APART.includes(t)),apart=(mode==='full'?all:named).filter(t=>APART.includes(t));
if(!names.length)stop(apart.length?'Build the Windows version, then run node tests/desktop.cjs.':'Name the tests to run.');

const cpus=os.availableParallelism(),half=Math.max(1,cpus>>1);
const cores=Math.min(cpus,flag('cores')||Math.min(half,mode==='full'?16:8)),lanes=flag('lanes')||Math.max(1,Math.min(4,cores));
const logs=path.join(os.tmpdir(),'chicken-league-tests',String(process.pid)),running=new Set();
let copy='';

function stop(why){console.error(why);process.exit(2)}
function killTree(pid){try{WIN?execFileSync('taskkill',['/pid',pid,'/t','/f'],{stdio:'ignore'}):process.kill(-pid,'SIGKILL')}catch{}}
function clean(){for(const p of running)killTree(p);if(copy)fs.rmSync(copy,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>{clean();process.exit(130)});

// Chromium's drawing process ignores an ordinary limit on cores and raises its own priority.
// A Windows job holds for every program started from here: a share of the whole computer, at
// normal priority. (Below normal, a busy computer stalled pages for up to 45 seconds.) The job
// ends by itself with the last of them.
const JOB=`$ErrorActionPreference='Stop'
Add-Type -Namespace Test -Name Job -MemberDefinition @'
[DllImport("kernel32.dll")] public static extern IntPtr CreateJobObject(IntPtr a,string n);
[DllImport("kernel32.dll")] public static extern bool SetInformationJobObject(IntPtr j,int c,byte[] b,int n);
[DllImport("kernel32.dll")] public static extern bool AssignProcessToJobObject(IntPtr j,IntPtr p);
[DllImport("kernel32.dll")] public static extern int GetActiveProcessorCount(ushort g);
'@
$all=[Test.Job]::GetActiveProcessorCount(0xffff);$job=[Test.Job]::CreateJobObject([IntPtr]::Zero,$null)
$rate=New-Object byte[] 8;$rate[0]=5;[BitConverter]::GetBytes([int][Math]::Min(10000,[Math]::Ceiling(10000*CORES/$all))).CopyTo($rate,4)
$rank=New-Object byte[] 64;$rank[16]=0x20;$rank[56]=0x20
if(![Test.Job]::SetInformationJobObject($job,15,$rate,8)-or![Test.Job]::SetInformationJobObject($job,2,$rank,64)-or![Test.Job]::AssignProcessToJobObject($job,(Get-Process -Id PID).Handle)){exit 1}
$all`;
function hold(n){
  try{
    if(WIN)return Number(execFileSync('powershell',['-NoProfile','-NonInteractive','-Command',JOB.replace('CORES',n).replace('PID',process.pid)],{stdio:['ignore','pipe','ignore']}));
    if(process.platform==='linux'){execFileSync('taskset',['-cp','0-'+(n-1),String(process.pid)],{stdio:'ignore'});return cpus}
  }catch{}
  return 0;
}

const TYPE={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',png:'image/png',svg:'image/svg+xml',mp3:'audio/mpeg',woff2:'font/woff2',webp:'image/webp',json:'application/json',webmanifest:'application/manifest+json'};
function serve(dir,prefix,packed){
  return new Promise(ready=>{
    const server=http.createServer((q,r)=>{
      const no=code=>r.writeHead(code).end();
      let u;try{u=decodeURIComponent(q.url.split('?')[0])}catch{return no(400)}
      const file=path.join(dir,u.slice(prefix.length)||'index.html');
      if(!u.startsWith(prefix)||!file.startsWith(dir+path.sep))return no(404);
      fs.readFile(file,(e,d)=>{
        if(e)return no(404);
        const kind=file.split('.').pop(),head={'content-type':TYPE[kind]||'application/octet-stream','cache-control':packed?'max-age=60':'no-store'};
        if(packed&&/^(html|js|css|svg)$/.test(kind)&&/gzip/.test(q.headers['accept-encoding']||'')){d=zlib.gzipSync(d);head['content-encoding']='gzip'}
        head['content-length']=d.length;r.writeHead(200,head).end(d);
      });
    }).listen(0,'127.0.0.1',()=>{server.unref();ready('http://127.0.0.1:'+server.address().port+prefix)});
  });
}

// Other sessions may be editing the project. A copy keeps a long run on one version of it.
function freeze(){
  // A run that was ended by force leaves its copy behind.
  for(const d of fs.readdirSync(os.tmpdir())){const old=path.join(os.tmpdir(),d);if(d.startsWith('chicken-league-copy-')&&Date.now()-fs.statSync(old).mtimeMs>6*36e5)fs.rmSync(old,{recursive:true,force:true})}
  copy=fs.mkdtempSync(path.join(os.tmpdir(),'chicken-league-copy-'));
  const project=path.join(copy,'project'),pkg=path.join(copy,'package');
  const files=execFileSync('git',['ls-files','-co','--exclude-standard','-z'],{cwd:ROOT,maxBuffer:1e8}).toString().split('\0').filter(Boolean);
  for(const f of files){const from=path.join(ROOT,f),to=path.join(project,f);if(fs.existsSync(from)){fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to)}}
  const py=a=>execFileSync('python',a,{cwd:project,env:{...process.env,PYTHONUTF8:'1',PYTHONIOENCODING:'utf-8'},stdio:['ignore','ignore','inherit']});
  py(['design/build-pages.py']);py(['-m','zipfile','-e','Chicken-League-Pages.zip',pkg]);
  return {project,pkg};
}

function run(name,cwd,argv,limit=420){
  return new Promise(done=>{
    // Speed tests get no help. A card rounds colors its own way, so tests that compare pixels draw without it.
    const source=fs.readFileSync(path.join(cwd,'tests',name+'.cjs'),'utf8'),opens=source.includes('playwright')&&!TIMED.includes(name),exact=/getImageData|toDataURL/.test(source);
    const log=path.join(logs,name+'.log'),out=fs.openSync(log,'w'),t=Date.now();
    const p=spawn(process.execPath,[path.join('tests',name+'.cjs'),...argv],{cwd,detached:!WIN,windowsHide:true,stdio:['ignore',out,out],
      env:{...process.env,NODE_PATH:[path.join(ROOT,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(path.delimiter),TEST_CARD:opens&&card&&!exact?'1':'',NODE_OPTIONS:[process.env.NODE_OPTIONS,opens&&patient].filter(Boolean).join(' ')}});
    let late=false;running.add(p.pid);
    const clock=setTimeout(()=>{late=true;killTree(p.pid)},limit*1000);
    p.on('close',code=>{clearTimeout(clock);running.delete(p.pid);fs.closeSync(out);done({name,ok:code===0,late,s:Math.round((Date.now()-t)/1000),log})});
  });
}
function reason(r){
  if(r.late)return '    stopped after '+r.s+' s';
  const lines=fs.readFileSync(r.log,'utf8').split(/\r?\n/).map(l=>l.trim()).filter(Boolean),told=lines.filter(l=>/error|expected|fail|timeout/i.test(l)&&!/^(at |throw |code:)/.test(l));
  return (told.length?told:lines.slice(-3)).slice(0,3).map(l=>'    '+l.slice(0,200)).join('\n');
}

(async()=>{
  const start=Date.now(),timed=names.filter(t=>TIMED.includes(t)),heavy=names.filter(t=>HEAVY.includes(t)),rest=names.filter(t=>!TIMED.includes(t)&&!HEAVY.includes(t));
  fs.mkdirSync(logs,{recursive:true});
  const {project,pkg}=mode==='full'||names.some(t=>PACKAGE.includes(t))?freeze():{project:ROOT};
  const url=await serve(project,'/project-chicken-game/'),packed=pkg&&await serve(pkg,'/',true);
  const own={'offline-browser':[pkg],'pwa-offline':[],startup:[packed,'3','--budget'],'turn-performance':[url,'--budget']};
  // Simulations read their first argument as a number of seasons or farms, not an address.
  for(const t of ['loop','compaction','balance','balance-crown','farm-strategies','opening'])own[t]=[];
  const engine=args.find(a=>a.startsWith('--engine='))?.split('=')[1],test=name=>run(name,project,own[name]||[url,...engine?[engine]:[]]);

  const failed=[],broken=[],queue=[...rest],took=[];let passed=0;
  // Speed is measured first, before the limit is set.
  for(const t of timed){const r=await test(t);if(r.ok){passed++;console.log('  '+t+': '+fs.readFileSync(r.log,'utf8').trim().split(/\r?\n/).pop().slice(0,160))}else broken.push(r)}
  const held=hold(cores);
  console.log(mode[0].toUpperCase()+mode.slice(1)+': '+names.length+' tests, '+lanes+' at a time'+(held?', on at most '+cores+' of '+held+' processors':''));
  const next=async()=>{const r=await test(queue.shift());took.push(r);if(r.ok)passed++;else{failed.push(r);console.log('  '+r.name+' failed after '+r.s+' s')}};
  await Promise.all(Array.from({length:lanes},async()=>{while(queue.length)await next()}));
  queue.push(...heavy);while(queue.length)await next();
  // A crowded computer can fail a sound test. Each failure gets one more try by itself, and both results are shown.
  for(const f of failed){const r=await test(f.name);if(r.ok){passed++;console.log('  '+r.name+' passed alone')}else broken.push(r)}
  for(const r of broken)console.log('\nFAILED '+r.name+'  ('+r.log+')\n'+reason(r));
  if(apart.length)console.log('Not run: '+apart.join(', ')+'. Build the Windows version first (desktop/README.md).');
  console.log((broken.length?'\n':'')+passed+' passed, '+broken.length+' failed, '+Math.round((Date.now()-start)/1000)+' s. Slowest: '+took.sort((a,b)=>b.s-a.s).slice(0,4).map(r=>r.name+' '+r.s+' s').join(', '));
  if(!failed.length&&!broken.length)fs.rmSync(logs,{recursive:true,force:true});
  clean();process.exit(broken.length?1:0);
})().catch(e=>{clean();console.error(e.message);process.exit(1)});
