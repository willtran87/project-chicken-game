// node tests/olympic-mix.cjs
'use strict';
const assert=require('node:assert/strict');
globalThis.CTL={countyArt:{},obstacleField:{},olympicPairs:{},venues:{field:{daylit:f=>f}}};
for(const module of ['relay-race','relay-field','olympic-foley','olympic-audio'])require('../game/'+module+'.js');
const {mix,rate,sheet}=CTL.olympicAudio;
const peak=a=>a.reduce((n,x)=>Math.max(n,Math.abs(x)),0);
const silent={birds:0,volume:0,crowd:0};
const cues=['birds','volume','crowd'].map((channel,i)=>({
  at:[.03,.35,.66][i],channel,name:['cluck','whistle','cheer'][i],level:.55,pan:i*.5-.5,pitch:1
}));
for(const speed of [.5,1,2]){
  const duration=3/speed;
  assert.equal(peak(mix(cues,duration,{mute:true},speed)[0]),0);
  for(const cue of cues){
    const settings={...silent,[cue.channel]:100};
    const channels=mix(cues,duration,settings,speed);
    assert.deepEqual(channels,mix([cue],duration,settings,speed));
    for(const pcm of channels){
      assert.equal(pcm.length,rate*duration);
      assert.ok(peak(pcm)>.01&&peak(pcm)<1);
      const first=pcm.findIndex(x=>Math.abs(x)>.0001);
      assert.ok(Math.abs(first/pcm.length-cue.at)<.04,cue.name);
      assert.equal(Math.abs(pcm.at(-1)),0);
    }
    assert.equal(Math.sign(peak(channels[1])-peak(channels[0])),Math.sign(cue.pan));
  }
}
const bank=blocked=>sheet('worms',{state:{history:[{plays:[{action:'bank',deposit:2},{target:0,blocked}]}]}});
assert.equal(bank(false).some(c=>c.name==='knock'),false);
assert.equal(bank(true).some(c=>c.name==='knock'),true);

// The incoming runner can be behind the leader even before a late exchange.
const race=(gap,fault)=>sheet('relayRace',{n:2,first:0,span:100,
  turn:{before:[gap],splits:[{k:1,duration:60+(fault?CTL.relayRace.penalty:0),whistle:true,fault}]}});
const clean=race(12,false),drop=race(12,true);
const signal=list=>list.find(c=>c.name==='whistle').at;
assert.ok(signal(clean)>signal(race(0,false)));
assert.equal(signal(clean),signal(drop));
assert.equal(clean.filter(c=>c.name==='stick').length,1);
assert.equal(drop.filter(c=>c.name==='stick').length,2);
assert.ok(drop.findLast(c=>c.name==='stick').at>clean.find(c=>c.name==='stick').at);
assert.deepEqual(mix(drop,4),mix(race(12,true),4));
console.log('PASS Olympic mix, isolated channels, mute, speed, stereo, blocked theft and dropped baton');
