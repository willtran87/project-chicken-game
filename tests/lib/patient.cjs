// tests/run.cjs loads this ahead of the browser tests.
// On a busy computer a page can stall for seconds, so every wait gets three times as long.
// These tests check what the game does. startup.cjs measures its speed, without this file.
// With TEST_CARD=1 Chromium also draws on the graphics card, not on every processor core.
const pw=require('playwright'),CARD=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist'];
function patient(page){
  const kind=page._timeoutSettings&&Object.getPrototypeOf(page._timeoutSettings);
  if(!kind||kind.patient)return;
  kind.patient=true;
  for(const name of ['timeout','navigationTimeout']){
    const wait=kind[name],was=wait.call(page._timeoutSettings,{timeout:1000});
    if(was.timeout!==1000)throw Error('Playwright changed how it stores waits. Update tests/lib/patient.cjs.');
    kind[name]=function(options){const w=wait.call(this,options);return {...w,timeout:w.timeout*3}};
  }
}
for(const engine of ['chromium','firefox','webkit']){
  const launch=pw[engine].launch.bind(pw[engine]);
  pw[engine].launch=async(o={})=>{
    const browser=await launch(engine==='chromium'&&process.env.TEST_CARD?{...o,args:[...(o.args||[]),...CARD]}:o);
    patient(browser);
    for(const make of ['newPage','newContext']){const open=browser[make].bind(browser);browser[make]=async(...a)=>{const made=await open(...a);patient(made);return made}}
    return browser;
  };
}
