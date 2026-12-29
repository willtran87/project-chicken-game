// The farm shows today's decision and little else. Before a test presses a
// button that lives one step away, take the step a player would: open the
// Menu, the calendar or the map, or the desk tab that holds it.
const inMenu=new Set(['settings','help','sound','news','daily','olympics','quick','circuit','book:0','desk:0','grain','rename:0']);
const inCalendar=new Set(['scout','journey','league:schedule']);
const events=new Set(['wormWars','flight','obstacles','relayRace','tug']);
const inDesk={'desk:3':'desk:1','desk:5':'desk:4','desk:6':'desk:0'};
require('./all-open.cjs');
module.exports=async(page,key)=>{
  const shows=k=>page.locator('[data-do="'+k+'"]:visible').count();
  const open=async(opener,inside)=>{
    await page.locator('[data-do="'+opener+'"]:visible').first().click();
    await page.locator('[data-do="'+inside+'"]:visible').first().waitFor();
  };
  if(await shows(key))return key;
  if(await page.locator('dialog[open]').count()){
    if(events.has(key)&&await shows('olympicBoard'))await open('olympicBoard',key);
    if(inDesk[key]&&await shows(inDesk[key]))await open(inDesk[key],key);
    return key;
  }
  if(inMenu.has(key))await open('menu',key);
  else if(inCalendar.has(key))await open('dates',key);
  else if(/^train:/.test(key))await open(key.replace('train','bird'),key);
  else if(/^tab:/.test(key)&&await shows('more')){
    key=key.replace('tab:','fly:');
    // Arriving somewhere closes the map, so a journey ends before the map opens.
    const settled=()=>page.waitForFunction(()=>!CTL.ui.busy&&!CTL.county.describe().travelling);
    await settled();
    if(!await shows(key))await open('more',key);
    await settled();
  }
  return key;
};
