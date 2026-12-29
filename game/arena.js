(() => {
'use strict';
const C = CTL, U = C.ui;
const {
  btn, ib, esc, icon, skillIcon, me, oname, coin, fixture,
  title, versus, pip, named, birdPic, nicePct, backToDay, sex, qname, farmLink, crest
} = U;

// Replay timeline (10.5s total at 1x, 5.25s at 2x):
// 0..900ms matchup gate | 3x2600ms heats (1870ms run + 730ms reaction) | 1800ms final stamp.
const {intro:INTRO_MS,heat:HEAT_MS,final:FINAL_MS}=C.leagueMotion;
const TOTAL_MS = INTRO_MS + HEAT_MS * 3 + FINAL_MS;

const COURSE_FLAVOR = [
  'Dry lane · Market produce stalls & kraft bags',
  'Mud lane · Rubber worms & narrow planks',
  'Mud lane · Mirror puddles & picky judges',
  'Dry lane · Apple crates & rolling barrels',
  'Dry lane · Thimbles, scarecrows & puzzle latches',
  'Mud lane · Velvet drapes, spotlights & hay bales',
  'Neutral fairground · Grandstand, gold kernel & flashbulb'
];


const STYLE_NOTES = [
  'Saves course specialists for tomorrow and guards narrow leads.',
  'Pushes winning streaks and accepts tired legs.',
  'Protects breeding pairs and keeps a perch open.',
  'Trades trained stock and hunts for discounts.',
  'Chases rare plumage and storied birds.',
  'Rotates lean and banks streaks early.'
];

let anim = null, frameId = 0, audio = null, noiseBuf = null;

// --- Nonmusical Web Audio SFX (cluck families, footsteps, seed rattle, gavel, crowd gasp/cheer, whistle, bell) ---
function getNoise(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.7), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuf = buf;
  return buf;
}

function sfx(kind) {
  if (U.prefs.mute || (typeof document !== 'undefined' && document.hidden)) return;
  try {
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return;
    // Share the scenery's sound system. Opening a second one stops the page.
    if (!audio || audio.state === 'closed') audio = C.soundscape?.context?.() || new Ctx();
    if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(() => {});
    const t0 = audio.currentTime;
    const isBird = ['peck', 'cluck', 'cluck-high', 'cluck-low', 'step', 'rattle', 'splash'].includes(kind);
    const isCrowd = ['crowd', 'gasp', 'cheer'].includes(kind);
    const rawLevel = U.prefs[isBird ? 'birds' : isCrowd ? 'crowd' : 'volume'];
    const level = Math.max(0, Math.min(1, (rawLevel ?? 80) / 100));
    if (!level) return;

    const tone = (f0, f1, len, delay = 0, type = 'sine', vol = 0.04) => {
      const v = vol * level;
      if (v <= 0.0001) return;
      const g = audio.createGain(), osc = audio.createOscillator(), t = t0 + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, f0), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.009, len * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      osc.connect(g); g.connect(audio.destination);
      osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch {} };
      osc.start(t); osc.stop(t + len + 0.015);
    };

    const noise = (len, delay, filterType, freq0, freq1, q, vol) => {
      const v = vol * level;
      if (v <= 0.0001) return;
      const src = audio.createBufferSource();
      src.buffer = getNoise(audio);
      const flt = audio.createBiquadFilter(), g = audio.createGain(), t = t0 + delay;
      flt.type = filterType;
      flt.Q.value = q;
      flt.frequency.setValueAtTime(freq0, t);
      if (freq1 !== freq0) flt.frequency.exponentialRampToValueAtTime(Math.max(60, freq1), t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, len * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(flt); flt.connect(g); g.connect(audio.destination);
      src.onended = () => { try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch {} };
      src.start(t, (Math.random() * 0.15) % 0.15, len + 0.02);
    };

    if (kind === 'crowd' || kind === 'cheer') {
      const dur = kind === 'cheer' ? 0.64 : 0.52;
      noise(dur, 0, 'bandpass', 840, 1080, 1.3, 0.075);
      noise(dur * 0.85, 0.05, 'bandpass', 1520, 1280, 1.6, 0.042);
    } else if (kind === 'gasp') {
      noise(0.18, 0, 'bandpass', 540, 1480, 2.2, 0.09);
      noise(0.22, 0.14, 'bandpass', 1380, 740, 1.8, 0.06);
    } else if (kind === 'peck' || kind === 'cluck') {
      tone(790, 320, 0.085, 0, 'triangle', 0.095);
      tone(660, 248, 0.12, 0.08, 'triangle', 0.075);
    } else if (kind === 'cluck-high') {
      tone(1040, 510, 0.065, 0, 'triangle', 0.08);
      tone(950, 460, 0.075, 0.065, 'triangle', 0.07);
      tone(860, 390, 0.08, 0.135, 'triangle', 0.055);
    } else if (kind === 'cluck-low') {
      tone(420, 185, 0.11, 0, 'sawtooth', 0.045);
      tone(350, 155, 0.14, 0.1, 'triangle', 0.075);
    } else if (kind === 'step') {
      for (let i = 0; i < 3; i++) {
        const d = i * 0.075;
        noise(0.045, d, 'lowpass', 520, 280, 0.9, 0.07);
        tone(145 - i * 8, 68, 0.045, d, 'triangle', 0.055);
      }
    } else if (kind === 'rattle') {
      for (let i = 0; i < 5; i++) {
        noise(0.024, i * 0.032, 'highpass', 2400 + (i % 2) * 500, 2600, 1.2, 0.055);
      }
    } else if (kind === 'splash') {
      noise(0.16, 0, 'bandpass', 1450, 480, 1.1, 0.085);
      tone(220, 95, 0.09, 0.01, 'sine', 0.04);
    } else if (kind === 'whistle') {
      // Nonmusical referee pea-whistle with slight trill + breath air.
      const g = audio.createGain(), osc = audio.createOscillator(), lfo = audio.createOscillator(), lg = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2280, t0);
      osc.frequency.exponentialRampToValueAtTime(2580, t0 + 0.06);
      osc.frequency.setValueAtTime(2540, t0 + 0.22);
      lfo.frequency.value = 31;
      lg.gain.value = 78;
      lfo.connect(lg); lg.connect(osc.frequency);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045 * level, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.27);
      osc.connect(g); g.connect(audio.destination);
      osc.onended = () => { try { lfo.disconnect(); lg.disconnect(); osc.disconnect(); g.disconnect(); } catch {} };
      osc.start(t0); lfo.start(t0); osc.stop(t0 + 0.29); lfo.stop(t0 + 0.29);
      noise(0.24, 0, 'bandpass', 2600, 2400, 4.5, 0.025);
    } else if (kind === 'bell') {
      tone(880, 874, 0.58, 0, 'sine', 0.042);
      tone(1776, 1752, 0.34, 0, 'sine', 0.018);
      tone(2645, 2610, 0.16, 0, 'sine', 0.01);
    } else if (kind === 'thud' || kind === 'gavel') {
      // Crisp wooden gavel double-tap.
      tone(310, 108, 0.08, 0, 'triangle', 0.11);
      noise(0.03, 0, 'bandpass', 1200, 650, 1.4, 0.08);
      tone(285, 102, 0.07, 0.1, 'triangle', 0.075);
      noise(0.025, 0.1, 'bandpass', 1100, 600, 1.4, 0.05);
    } else if (kind === 'stamp') {
      tone(210, 72, 0.11, 0, 'triangle', 0.12);
      noise(0.05, 0, 'lowpass', 720, 320, 1, 0.08);
      tone(920, 912, 0.42, 0.06, 'sine', 0.028);
    } else if (kind === 'flash') {
      noise(0.035, 0, 'highpass', 3200, 1800, 1.2, 0.075);
      tone(1420, 420, 0.045, 0.015, 'sine', 0.03);
    } else {
      tone(480, 230, 0.048, 0, 'sine', 0.032);
    }
  } catch {}
}

// --- Historical Snapshot & Domain Helpers (safe for both new & older schema 1 saves) ---
function fallbackBird(id, ownerId, name) {
  return {
    id: id ?? 0,
    name: name || ('Bird B' + String(id ?? 0).padStart(3, '0')),
    owner: ownerId ?? 0,
    sex: 'H', age: 1, base: [5, 5, 5], drill: [0, 0, 0],
    quirk: 0, pep: 4, run: 0, best: 0, wins: 0, starts: 0, titles: 0,
    color: 0, mist: 0, stripe: 0, comb: 0, tail: 0, loan: false, transfers: []
  };
}

function matchBird(m, side) {
  const id = side ? m.y : m.x;
  const ownerId = side ? m.b : m.a;
  const guest = Array.isArray(m.guestBirds) ? m.guestBirds[side] : null;
  if (guest) {
    const gName = String(guest.name || m.names?.[side] || 'Guest');
    return {
      id: guest.id ?? id,
      ownerId: guest.owner ?? ownerId,
      live: null,
      name: gName,
      renamed: false,
      bird: { ...guest, owner: guest.owner ?? ownerId, name: gName, plume: m.plumes?.[side] ?? guest.plume ?? 0, pep: m.energy?.[side] ?? guest.pep ?? 4 }
    };
  }
  const live = U.s.birds[id];
  const snapName = Array.isArray(m.names) && m.names[side] ? String(m.names[side]) : null;
  const name = snapName || live?.name || ('Bird B' + String(id ?? 0).padStart(3, '0'));
  const base = live || fallbackBird(id, ownerId, name);
  return {
    id,
    ownerId,
    live,
    name,
    renamed: !!(live && snapName && live.name !== snapName),
    // Shallow clone preserving match-time team scarf & display name without mutating state.
    bird: { ...base, owner: ownerId, name, plume:m.plumes?.[side]??0, pep:m.energy?.[side]??base.pep }
  };
}

function matchFarm(m, side) {
  if (m.exhibition) {
    const g = Array.isArray(m.guestBirds) ? m.guestBirds[side] : null;
    const name = String(g?.farm || m.farms?.[side] || (side ? 'Guest Farm' : 'Your Farm'));
    return { id: side ? m.b : m.a, live: null, name, renamed: false };
  }
  const id = side ? m.b : m.a;
  const live = U.s.owners[id];
  const snapFarm = Array.isArray(m.farms) && m.farms[side] ? String(m.farms[side]) : null;
  const name = snapFarm || live?.farm || ('Farm ' + id);
  return { id, live, name, renamed: !!(live && snapFarm && live.farm !== snapFarm) };
}

function matchTier(m) {
  if (Number.isInteger(m.tier) && m.tier >= 0 && m.tier <= 3) return m.tier;
  const div = U.s.owners[m.a]?.div ?? U.s.owners[m.b]?.div ?? 6;
  return Math.max(0, Math.min(3, Math.floor(div / 2)));
}

function isCloseHeat(m, k) {
  return Math.abs((m.rolls?.[k] ?? 50) - (m.p?.[k] ?? 50)) <= 2;
}

function quirkInfo(b, ground) {
  const sk = Math.floor((b.quirk || 0) / 2);
  if (ground === 'Neutral') return { skill: sk, delta: 0 };
  const likesMud = (b.quirk || 0) % 2 === 0;
  return { skill: sk, delta: (likesMud === (ground === 'Mud')) ? 1 : -1 };
}

function groundClass(ground) {
  return ground === 'Dry' ? 'ground-dry' : ground === 'Mud' ? 'ground-mud' : 'ground-neutral';
}

function groundIcon(ground, size = 15) {
  return icon(ground === 'Dry' ? 'sun' : ground === 'Mud' ? 'cloud-rain' : 'star', size);
}

function tomorrowInfo(s, ownerId = 0) {
  if (s.day < 7 && Array.isArray(s.schedule?.[s.day])) {
    const f = C.matchOf(s.schedule[s.day], ownerId);
    if (f) return { day: s.day + 1, course: f.course, oppId: C.opponent(f, ownerId), fair: false };
  }
  if (s.day === 7) return { day: 8, course: 6, oppId: null, fair: true };
  return null;
}

// Compare the two plans over the same set of possible rival moves. No
// hidden choice or future roll is read to prepare the forecast.
function pepLeft(a,tactic,care,won){
  return Math.min(4,Math.max(0,a.pep-C.pepCost(a,tactic,won))+care);
}
function racePlan(){
  const s=U.s,m=fixture(),line=s.lineups[0],a=s.birds[line.bird];
  const b=s.birds[s.lineups[C.opponent(m)].bird],tactic=a.pep<3?-1:U.tactic;
  const care=C.shift(s,a.id,line.drill)?.care||0;
  const after=win=>pepLeft(a,tactic,care,win);
  const div=s.owners[C.opponent(m)].div,coast=C.forecast(a,b,m.course,-1,div);
  return {tactic,coast,chance:tactic<0?coast:C.forecast(a,b,m.course,tactic,div),
    pep:a.pep,pepWin:after(true),pepMiss:after(false)};
}
U.racePlan=racePlan;
// Words for a chance, so a heat can be read without doing the sums.
const heatWord=n=>n>=72?'Big edge':n>=56?'Edge':n>=45?'Even':n>=30?'Behind':'Long shot';
const raceWord=n=>n>=65?'Strong shot':n>=53?'Good shot':n>=45?'Even race':n>=33?'Tough race':'Long shot';
const middle=([lo,hi])=>(lo+hi)/2;
const oddsText=([lo,hi])=>lo===hi?nicePct(lo):nicePct(lo).slice(0,-1)+'–'+nicePct(hi);
// Both birds, all three heats and the best and worst reply the rival can make.
function planHeats(tactic){
  const s=U.s,m=fixture(),c=C.courses[m.course],r=C.opponent(m);
  const a=s.birds[s.lineups[0].bird],b=s.birds[s.lineups[r].bird],moves=C.possibleCalls(b,s.owners[r].div);
  return c.heats.map((k,i)=>{
    const odds=moves.map(([om,sig])=>C.chances(a,b,m.course,tactic,om,0,sig)[i]);
    return {skill:k,beat:c.beats[i],whistled:tactic===i,odds:[Math.min(...odds),Math.max(...odds)],
      // The rival whistles one heat at most, so weigh every reply instead of the worst one.
      likely:odds.reduce((sum,n)=>sum+n,0)/odds.length,
      mine:C.skill(a,k,c.ground,i,tactic,-1,b)+(tactic===i?C.callRules[C.RULES].whistle:0),theirs:C.skill(b,k,c.ground,i,-1,tactic,a)};
  });
}
// --- Race planning (after the lineup is locked) ---
function lineup() {
  const s = U.s, m = fixture(), r = C.opponent(m), them = s.owners[r];
  const c = C.courses[m.course];
  const a = s.birds[s.lineups[0].bird], b = s.birds[s.lineups[r].bird];
  const plan=racePlan(),{tactic,chance,pepWin,pepMiss}=plan,ready=a.pep>=3,stakes=U.stakes();
  U.tactic=tactic;
  if(!U.prefs.instant)C.racing.warm(m,m.a===0?[a,b]:[b,a],matchTier(m),s.day);
  const boost=C.callRules[C.RULES].whistle+Number(a.breed===7);
  const racer=(bird,mine)=>{
    const tired=bird.pep<2&&!C.resistsFatigue(bird);
    const note=tired?icon('triangle-alert',16)+'<i>Tired </i>−1':mine?bird.run?icon('flame',16)+bird.run+'<i>'+(bird.run===1?' win':' wins')+'</i>':'':
      bird.pep>=3?icon('megaphone',16)+'<i>Can whistle</i>':'<i>Can’t whistle</i>';
    return btn('bird:'+bird.id,'<b>'+esc(bird.name)+'</b>'+pip(bird.pep)+(note?'<small>'+note+'</small>':''),'racer cap '+(mine?'mine':'rival'),false,
      'Inspect '+bird.name+', '+(mine?'your '+sex(bird).toLowerCase():'the rival')+'. '+bird.pep+' of 4 Pep'+(note?'. '+note.replace(/<[^>]+>/g,''):''));
  };
  // The cap at the top of a sheet names the heat. Its shadows and hem are drawn
  // by the race, and stay plain linen until that is ready.
  const heat=(h,i)=>{
    const word=heatWord(h.likely),tag=ready?'button':'div';
    const label='Heat '+(i+1)+', '+C.skills[h.skill]+'. '+a.name+' '+h.mine+', '+b.name+' '+h.theirs+'. '+word+', '+oddsText(h.odds)+'. '+(h.whistled?'Remove whistle':'Whistle here');
    return `<${tag} class="heatCard ${h.whistled?'whistled':''}" ${ready?'type="button" data-do="planHeat:'+i+'" aria-pressed="'+h.whistled+'" aria-label="'+esc(label)+'"':''}>
      <span class="heatCap cap"><span>Heat ${i+1}</span><span class="heatSkill">${skillIcon(h.skill,24)}<i>${C.skills[h.skill]}</i></span>
        <span class="heatWord ${h.likely>=56?'good':h.likely<45?'bad':''}">${h.whistled?icon('megaphone',18):''}${word}</span></span>
      <span class="heatScore" style="--odds:${Math.round(h.likely)}%"><b>${h.mine}</b><b>${h.theirs}</b></span>
    </${tag}>`;
  };
  const left=pepWin===pepMiss?pepWin+' left':pepMiss+' or '+pepWin+' left';
  const hint=!ready?'3 Pep needed to whistle':tactic<0?'Pick a heat to whistle +'+boost:'Whistling in heat\u00a0'+(tactic+1);
  return `<section class="racePlan" aria-label="Plan your race">
      <div class="planScene">${C.racing.markup()}</div>
      <header class="planTitle cap"><h1>${esc(c.name)}</h1><span class="ground">${icon(U.groundIcon(c.ground),20)}${c.ground}</span>
        ${stakes?'<span class="stakes">'+icon('flame',16)+stakes+'</span>':''}<span class="prize">Win 54 · Lose 30</span></header>
      <div class="heatCards" role="group" aria-label="Pick one heat to whistle, or coast">${planHeats(tactic).map(heat).join('')}</div>
      <div class="planFoot">
        <div class="planNames">${racer(a,true)}${racer(b,false)}</div>
        <div class="planBar cap">
          ${btn('tactic:-1',(tactic<0?icon('check',18):'')+'Coast','outline coastKey'+(tactic<0?' chosen':''),false,'Coast through all three heats and save Pep').replace('<button','<button aria-pressed="'+(tactic<0)+'"')}
          <span class="planHint">${icon('megaphone',20)}${hint}</span>
          <div class="planForecast" role="status" aria-atomic="true"><b>${raceWord(middle(chance))}</b><span class="visuallyHidden"> ${oddsText(chance)} to win. ${tactic<0?'Coasting':'Whistle in heat '+(tactic+1)}.</span>
            <span class="planPep">${pip(pepMiss)} Pep ${left}</span></div>
          ${btn('planDetails','Details','outline')}
          <div class="raceChoices">${ready?btn('coach','Coach live','green'):''}${btn('compete','Start race'+icon('arrow-right',20),'gold')}</div>
        </div>
      </div>
    </section>`;
}
// Put the plan on its start line. The words are placed on the sheets first, so
// they can be read and pressed while the scenery is still being made.
let planning=null,turning=0;
function paintPlan(){
  const plan=document.querySelector('main .racePlan'),world=plan?.querySelector('.raceWorld');
  if(!world||!C.racing.hang)return;
  const s=U.s,m=fixture(),r=C.opponent(m),a=s.birds[s.lineups[0].bird],b=s.birds[s.lineups[r].bird],tier=matchTier(m);
  const id=[U.slot,s.season,s.day].join('/'),now=performance.now();
  if(planning?.id!==id)planning={id,from:now};
  const run=planning,rect=el=>el.getBoundingClientRect(),px=n=>Math.round(n)+'px',all=name=>[...plan.querySelectorAll(name)];
  const [title,bar]=['.planTitle','.planBar'].map(name=>plan.querySelector(name)),cards=all('.heatCard'),caps=all('.heatCap'),racers=all('.racer');
  // Wherever the words do not fit, say less, one step at a time.
  const steps={'.heatCap':['tight','tighter'],'.racer,.racer b':['brief'],'.planBar':['snug','bare','lean']};
  plan.classList.remove(...Object.values(steps).flat());
  plan.classList.toggle('upright',C.racing.upright(innerWidth,innerHeight));
  title.classList.remove('short','curt');title.style.maxWidth='';
  // Looking at the page after a change makes the browser lay it all out again.
  // So look at everything first, and only then move things.
  const called=title.querySelector('h1');
  if(called.scrollWidth>called.clientWidth)title.classList.add('curt');
  const place=document.querySelector('.placeCap'),keys=document.querySelector('.hudKeys'),hud=document.querySelector('.gameHud');
  let wide=title.offsetWidth,tall=title.offsetHeight,left=(innerWidth-wide)/2,top=0,roof=tall;
  if(place&&keys&&hud){
    // The race's name goes on the top bar if there is room beside the buttons.
    const p=rect(place),from=p.right,to=rect(keys).left,under=rect(hud).bottom;
    top=under+6;
    if(to-from-32>=wide){top=p.top+(p.height-tall)/2;left=Math.min(to-16-wide,Math.max(from+16,left))}
    else if(innerHeight<=540){
      // A low screen has no second row to spare, so the name shortens to fit.
      title.classList.add('short');title.style.maxWidth=to-from-16+'px';
      wide=title.offsetWidth;tall=title.offsetHeight;
      top=p.top+(p.height-tall)/2;left=(from+to-wide)/2;
    }
    roof=Math.max(top+tall,under);
  }
  const card={lit:U.tactic,heats:planHeats(U.tactic).map(h=>({skill:h.skill,mine:h.mine,theirs:h.theirs,odds:Math.round(h.likely)}))};
  const capped=()=>Math.max(...caps.map(el=>el.offsetHeight));
  let cap;
  const hang=()=>{
    cap=capped();
    const size=racers.map(el=>[el.offsetWidth,el.offsetHeight]),floor=rect(bar).top;
    const at=C.racing.hang(world,m,card,{roof,cap},performance.now()-run.from);
    title.style.top=top+'px';title.style.left=left+'px';
    cards.forEach((el,i)=>{
      el.style.cssText='left:'+px(at.xs[i])+';top:'+px(at.top)+';width:'+px(at.wide)+';height:'+px(at.tall)+';--cap:'+px(at.cap)+';--hem:'+px(at.hem)+';--deep:'+px(at.deep);
    });
    // Each name stands on the open ground in front of its bird. On a low screen
    // there is only one row for both, so the rival's goes further along it.
    const spots=racers.map((el,j)=>{
      const {x,y}=at.runners[j],k=at.unit,[w,h]=size[j];
      return {w,h,x:Math.min(x+60*k,innerWidth-w-8),y:Math.min(floor-h/2-8,y-(j?48:20)*k)};
    }),[mine,theirs]=spots;
    if(theirs.y+theirs.h/2+6>mine.y-mine.h/2){
      theirs.x=Math.min(Math.max(theirs.x,mine.x+mine.w+10),innerWidth-theirs.w-8);
      mine.x=Math.min(mine.x,theirs.x-mine.w-10);
    }
    racers.forEach((el,j)=>{el.style.cssText=at.upright?'':'top:'+px(spots[j].y)+';left:'+px(spots[j].x)});
  };
  hang();
  // A name can be cut by less than the whole pixel those two sizes are rounded to.
  const words=document.createRange(),cut=el=>el.matches('.racer b')&&(words.selectNodeContents(el),words.getBoundingClientRect().width>rect(el).width+.05);
  const over=el=>{const r=rect(el);return el.scrollWidth>el.clientWidth||cut(el)||r.right>innerWidth-4||r.left<4};
  let less=false;
  for(const [part,names] of Object.entries(steps))for(const name of names)if(all(part).some(over)){plan.classList.add(name);less=true}
  // A cap can fold on to a second line once it knows how wide it is.
  if(less||capped()!==cap)hang();
  const birds=m.a===0?[a,b]:[b,a];
  // Scenery ordered for a size the window has since left opens nothing.
  const turn=run.turn=(run.turn||0)+1;
  const open=()=>{
    if(!world.isConnected||run.turn!==turn)return;
    let last=-100;
    plan.classList.add('hung');
    C.racing.live(world,()=>{
      const time=performance.now()-run.from;
      if(turning||!U.prefs.calm&&time-last<30)return;
      last=time;
      C.racing.paint(world,m,birds,tier,s.day,0,0,0,0,U.prefs.calm?0:time,'intro');
    });
  };
  // The scene fades in when it first arrives. After that every whistle builds
  // the page again, and the scene has to stay up through it.
  const ready=C.racing.prepare(m.course,tier,s.day,false,open,true);
  plan.classList.toggle('steady',ready);
  if(ready)open();else plan.classList.remove('hung');
  // The rest of the race is made while the player makes up their mind.
  if(!U.prefs.instant)C.racing.prepare(m.course,tier,s.day);
}
// Every size needs scenery of its own, so wait until the window stops moving.
window.addEventListener('resize',()=>{
  if(!U.s||!document.querySelector('main .racePlan'))return;
  clearTimeout(turning);
  turning=setTimeout(()=>{turning=0;paintPlan()},140);
});
// Everything else about the match: exact odds, money, traits and tomorrow.
U.planDetails=()=>{
  const s=U.s,m=fixture(),r=C.opponent(m),them=s.owners[r],o=me(),c=C.courses[m.course];
  const a=s.birds[s.lineups[0].bird],b=s.birds[s.lineups[r].bird],plan=racePlan(),{tactic,chance,coast,pepWin,pepMiss}=plan;
  const line=(name,value,note='')=>'<div class="row item"><span>'+name+(note?'<small>'+note+'</small>':'')+'</span><b>'+value+'</b></div>';
  const shift=C.shift(s,a.id,s.lineups[0]?.drill),bill=C.bill(o.roster.length,o);
  const award=s.day===8?C.awards[C.standings(s,o.div).indexOf(0)]:0;
  const benched=s.day===8?o.roster.filter(id=>id!==a.id).reduce((sum,id)=>sum+(C.pots[s.birds[id]?.run]||0),0):0;
  const least=Math.max(0,o.coins+30-bill)+(shift?.coins||0)+award+benched;
  const traits=bird=>{
    const q=quirkInfo(bird,c.ground);
    return line(named(bird)+' · '+(bird===a?'You':farmLink(r)),q.delta?C.skills[q.skill]+(q.delta>0?' +1':' −1'):'No change',qname(bird)+(U.traits(bird)?' · '+U.traits(bird):'')+(bird.run===1?' · 1 win, +1% each heat':bird.run>1?' · '+bird.run+' wins in a row':''));
  };
  const drillId=s.lineups[0]?.drill,resting=o.roster.filter(id=>id!==a.id&&id!==drillId).map(id=>s.birds[id]?.name+' +'+C.resting(s.birds[id])+' Pep');
  const bench=[resting.length?'Resting: '+resting.join(', '):'',drillId!=null?s.birds[drillId]?.name+' is training':'',
    shift?C.jobs[shift.job]+': '+s.birds[shift.worker].name+(shift.coins?' earns '+shift.coins+' coins':' restores '+shift.care+' Pep'):''].filter(Boolean).join(' · ');
  const tom=tomorrowInfo(s,0),next=tom?C.courses[tom.course]:null,last=C.series(s,r).last,riv=them.rivalry?.[0]||0;
  const reunion=a.transfers.some(t=>t.from===r)||b.transfers.some(t=>t.from===0);
  const banter=(riv>=30||reunion)&&C.ceremony?.banter?'<p class="notice">'+C.ceremony.banter(them,{favorite:them.favorite})+'</p>':'';
  return `<div class="planNotes">${C.story?.marquee?.(m,a,b)||''}${banter}
    <h3>Win chance</h3>
    ${line(tactic<0?'Coasting':'Whistle in heat '+(tactic+1),oddsText(chance),tactic<0?'':'Coasting: '+oddsText(coast))}
    ${planHeats(tactic).map((h,i)=>line('Heat '+(i+1)+' · '+C.skills[h.skill],oddsText(h.odds),esc(h.beat)+' · '+h.mine+' against '+h.theirs)).join('')}
    <p>${b.pep>=3?esc(b.name)+' can whistle too, so each chance is a range. ':esc(b.name)+' can’t whistle, so these are exact. '}A heat never goes above ${C.callRules[C.RULES].high}%.</p>
    <h3>After the race</h3>
    ${line(esc(a.name)+'’s Pep',pepWin===pepMiss?pepWin+' of 4':pepWin+' if the whistle wins, '+pepMiss+' if not')}
    ${line('Prize','Win 54 · Lose 30')}
    ${line('Coins','At least '+least.toLocaleString('en-US'),'Feed '+bill+(award?' · Place prize '+award:'')+(benched?' · Bench streaks '+benched:'')+(o.coins+30<bill?' · Relief covers the gap':''))}
    ${a.run>=2?line('Streak at risk',coin(C.pots[a.run]),C.pots[a.run+1]?'Win and it grows to '+C.pots[a.run+1]:''):''}
    <h3>Birds and bench</h3>
    ${traits(a)}${traits(b)}${bench?'<p>'+esc(bench)+'</p>':''}
    ${last?line('Last meeting',(last.won?'Won ':'Lost ')+last.score+'–'+(3-last.score)):''}
    <h3>Tomorrow</h3>
    ${next?line(esc(next.name),next.ground,next.heats.map(k=>C.skills[k]).join(' · ')+(tom.oppId!=null?' · vs '+oname(tom.oppId):'')):'<p>Fair night. Streaks bank, then the market and Nest open.</p>'}
    <div class="row foot">${btn('help','How racing works','outline')}${btn('close','Back to the plan','gold')}</div></div>`;
};

// The other three races on the track, and how they stand after `done` heats.
const standing=(m,done)=>{const n=m.heats.slice(0,done).filter(id=>id===m.a).length;return [n,done-n]};
function fieldScores(m){
  const races=C.alongside(U.s,m);
  if(!races.length)return '';
  return '<div class="fieldScores" role="group" aria-label="Other races on the track">'+races.map(o=>{const [x,y]=standing(o,anim?0:o.heats.length);return '<span><i>'+esc(o.names[0])+'</i> <b>'+x+'</b><em> – </em><b>'+y+'</b> <i>'+esc(o.names[1])+'</i></span>'}).join('')+'</div>';
}

// --- Live Playback View & Animation Step ---
function playback(m,gate=false) {
  const c = C.courses[m.course];
  const sideA = matchBird(m, 0), sideB = matchBird(m, 1);
  const farmA = matchFarm(m, 0), farmB = matchFarm(m, 1);
  const tierIdx = matchTier(m);
  const isFair = m.day === 8, scarves=C.racing.scarves(m,[sideA.bird,sideB.bird]);
  const tags=[sideA,sideB].map((side,j)=>({name:side.name,hex:C.modes.scarfColors[scarves[j]].hex}));

  return `<section class="panel arena-shell ${m.duel?'dualTeams':''} ${gate?'coached atGate':anim.coached?'coached':''}" aria-label="${gate?'Live coaching':'Race'}">
    <div class="livebar">
      ${[sideA,sideB].map((side,j)=>`<div class="livebar-side${j?' right':''}" style="--team:${C.modes.scarfColors[scarves[j]].hex}">
        <div class="livebar-text"><b>${esc(side.name)}</b><small class="visuallyHidden">${esc([farmA,farmB][j].name)}${m.duel?' · P'+(j+1):(j?m.b:m.a)?'':' · You'}</small></div>
        <span class="runner-cue" id="cue${j}"></span>
      </div>`).join(`<div class="livebar-center">
        <div id="score" aria-label="Current heat score">0 – 0</div>
        <div class="heat-pips" aria-hidden="true">${[0,1,2].map(i=>'<span class="heat-pip" id="heatpip'+i+'"></span>').join('')}</div>
      </div>`)}
      ${fieldScores(m)}
    </div>
    <div class="arena ${groundClass(c.ground)} tier-${tierIdx} ${isFair ? 'is-fair' : ''}">

      ${C.racing.markup(false,tags)}
      <span class="${gate?'heatlabel':'visuallyHidden'}" id="heatlabel">${esc(c.name)} · ${c.ground}</span>
      ${gate?btn('exitGate',icon('chevron-left',16)+(U.s.held?'Farm':'Tactics'),'leaveGate timber'):''}
    </div>
    ${gate?U.gatePanel(m):`<div class="arena-controls raceFilm">
      <div class="comment-box" aria-live="polite" aria-atomic="true">
        <h3 id="comment"></h3>
        <div class="beat-meta"><small id="beat-sub"></small></div>
      </div>
      <div class="raceButtons">
        ${btn('racePause','Pause','outline')}
        ${btn('raceSlow','½×','outline',false,'Half speed')}
        ${btn('speed',U.prefs.speed+'×','outline',false,'Toggle replay speed between 1x and 2x')}
      </div>
      <div class="raceRail"><input type="range" min="0" step="1" value="0" aria-label="Race position"></div>
    </div>
    ${btn('skip','Skip','raceSkip',false,anim.partial?'Skip to next gate':'Skip to the result')}`}
  </section>`;
}

const speed=()=>anim.half?.5:U.prefs.speed;
function silence(){
  anim?.sound?.stop();
  C.signatureAudio.stop('race');
}
function stopLoop(){
  if(frameId){cancelAnimationFrame(frameId);frameId=0}
}
function tick(now){
  frameId=0;
  if(!anim||!anim.world?.isConnected){freeze();return}
  if(document.hidden||anim.paused||anim.waiting)return;
  step(Math.min(100,Math.max(0,now-anim.last))*anim.clock.rate(anim.t));
  if(anim&&!anim.paused&&!anim.waiting&&!document.hidden){
    anim.last=now;
    frameId=requestAnimationFrame(tick);
  }
}
function scheduleTick(){
  if(!anim||anim.paused||anim.waiting||document.hidden||frameId)return;
  if(!anim.world?.isConnected){freeze();return}
  anim.last=performance.now();
  frameId=requestAnimationFrame(tick);
}
function freeze() {
  stopLoop();
  if(anim?.idle)clearTimeout(anim.idle);
  if(anim)silence();
  anim=null;
}
const hear=()=>anim.sound.sync(anim.clock.shown(anim.t),speed());
// The rail and its buttons come up when somebody reaches for them.
function reach(){
  const shell=anim?.world.closest('.arena-shell');
  if(!shell)return;
  shell.classList.add('reaching');
  clearTimeout(anim.idle);
  anim.idle=setTimeout(()=>shell.classList.remove('reaching'),2200);
}
function hold(paused){
  if(!anim)return;
  anim.paused=paused;
  anim.pause.textContent=paused?'Play':'Pause';
  anim.world.closest('.arena-shell').classList.toggle('held',paused);
  if(paused){
    stopLoop();
    silence();
  }else{
    anim.last=performance.now();
    if(!anim.waiting)hear();
    scheduleTick();
  }
}
function raceControl(act){
  if(!anim)return;
  if(act==='racePause')return hold(!anim.paused);
  anim.half=act==='raceSlow'&&!anim.half;
  anim.slow.setAttribute('aria-pressed',String(anim.half));
  anim.fast.setAttribute('aria-pressed',String(!anim.half));
  if(!anim.paused&&!anim.waiting)hear();
}
function raceStatus(){
  if(!anim)return null;
  const {t,start,end,paused,poses,stage,orders}=anim;
  return {paused,rate:speed(),elapsed:t-start,duration:end-start,
    calls:orders[stage]||[],lanes:poses.map(({action,frame,gait,lift,progress})=>({action,frame,gait,lift,progress}))};
}
function heading(order,name,k,m){
  const r=C.rulesOf(m),lines={
    whistle:'kicks on the whistle',sprint:k===2?'sprints for the line':'sprints · −'+-r.tired+' next heat',
    pace:'holds a steady pace · 2 Pep',focus:'locks in · +'+r.carry+' next heat',
    counter:'counters · no rival call',parry:'matches the rival call · +'+r.counter[0],
    signature:'unleashes a signature',tired:'feels the last sprint',
    steady:'carries Focus into this heat'
  };
  return name+' '+lines[order.style];
}
// Where the recorded race stands at one instant of the replay.
function moment(at){
  const {m}=anim,{launch,run,finish}=C.leagueMotion;
  const stage=Math.floor((at-INTRO_MS)/HEAT_MS);
  const intro=stage<0,final=stage===3,heat=!intro&&!final;
  const k=Math.min(2,Math.max(0,stage)),base=INTRO_MS+k*HEAT_MS;
  const t=intro?at/INTRO_MS:final?1-(TOTAL_MS-at)/FINAL_MS:(at-base)/HEAT_MS;
  const pct=intro?0:final?1:Math.min(1,Math.max(0,(t-launch)/run));
  const leader=Number((final?m.winner:m.heats[k])!==m.a);
  return {stage,intro,final,heat,k,base,t,pct,leader,finished:heat&&t>=finish,
    reaction:heat?Math.max(0,(t-finish)/(1-finish)):t};
}
// Look most of a second ahead of the playhead and have those poses made.
function lookAhead(){
  const {m,birds,end}=anim,until=Math.min(end-1,anim.t+800*speed());
  if(!(anim.seen>=anim.t))anim.seen=anim.t;
  for(let i=0;i<10&&anim.seen<until;i++){
    anim.seen=Math.min(until,anim.seen+16);
    const {stage,intro,final,heat,k,pct,leader,reaction}=moment(anim.seen);
    C.racing.foresee(m,birds,matchTier(m),m.day,k,leader,pct,reaction,anim.seen,intro?'intro':final?'final':'heat',heat?anim.orders[k]:null);
  }
}
function step(ms,seek=false){
  if(!anim||!Number.isFinite(ms)||anim.paused&&!seek)return;
  const {m,world,birds,names,impact}=anim;
  anim.waiting=false;
  if(world.style.visibility)world.style.visibility='';
  const prev=anim.t;
  anim.t+=Math.min(Math.max(0,ms),12000)*speed();
  if(anim.t>=anim.end){freeze();U.render();return}
  if(!world.isConnected){freeze();return}
  const $=id=>document.getElementById(id);
  const c=C.courses[m.course],{launch,run}=C.leagueMotion;
  const {stage,intro,final,heat,k,base,pct,finished,leader,reaction}=moment(anim.t),winner=names[leader];
  const orders=anim.orders[k],powers=anim.powers[k];
  const showing=heat&&C.raceFX.inWindow(pct);
  const beat=stage*4+(finished?3:showing?1:0);
  anim.stage=stage;
  if(anim.beat!==beat){
    anim.beat=beat;
    const done=intro?0:final?3:k+Number(finished);
    const sc=m.heats.slice(0,done).filter(id=>id===m.a).length;
    $('score').textContent=sc+' – '+(done-sc);
    document.querySelectorAll('main .fieldScores b').forEach((el,i)=>{el.textContent=standing(anim.field[i>>1],done)[i&1]});
    for(let i=0;i<3;i++){
      const cls=i<done?(m.heats[i]===m.a?'win-a':'win-b'):heat&&i===k?'active':'';
      $('heatpip'+i).className='heat-pip '+cls;
    }
    const skill=c.heats[k],close=isCloseHeat(m,k);
    $('heatlabel').textContent=intro?c.name+' · '+c.ground:final?'Final · '+c.name:'Heat '+(k+1)+'/3 · '+C.skills[skill];
    const powerNotes=[];
    for(const j of [0,1]){
      const order=heat&&orders[j],power=showing&&powers[j],cue=$('cue'+j);
      const trait=power?C.signatures[power]:'';
      cue.textContent=order?order.label:power?trait+' +1':'';
      cue.className='runner-cue'+(cue.textContent?' show':'')+(order?.value<0?' oops':'');
      if(power)powerNotes.push(trait+(order?.style==='signature'&&order.value>C.rulesOf(m).signature?' included':' +1'));
    }
    const home=m.a===0?0:m.b===0?1:-1,side=home<0?0:home;
    const odds=side?100-m.p[k]:m.p[k],roll=side?101-m.rolls[k]:m.rolls[k];
    const change=impact?.heat===k?impact:anim.carry?.heat===k?anim.carry:null;
    let line,detail,stamp='';
    if(intro){
      line=names.join(' vs ')+' · To the line!';
      detail=m.tournament?'Harvest Cup · '+C.stages[m.stage]:m===U.s.runback?'Rematch · Race for a pennant':
        (m.rank===1?'Tier final · ':'')+'First to two heats wins';
    }else if(final){
      const hi=Math.max(sc,3-sc);
      stamp=winner+' wins '+hi+'–'+(3-hi)+'!';
      const reason=anim.carry?.flipped?'Focus carried into Heat '+(anim.carry.heat+1):
        anim.carry?.lost?'Sprint fatigue cost you Heat '+(anim.carry.heat+1):
        impact?.flipped?'Your call flipped Heat '+(impact.heat+1):'';
      line=impact?.decisive?'Your '+(C.signals[m.signal||0]?.[0]||'Whistle')+' turned the race!':stamp;
      detail=reason||(m.streak>=2?winner+' reaches '+m.streak+' straight wins · '+C.pots[m.streak]+' coins':'Opening scorecard…');
    }else if(finished){
      stamp=(close?'Photo finish · ':'')+winner+' takes Heat '+(k+1);
      line=change?.lost?'Sprint fatigue cost you Heat '+(k+1):
        change?.flipped?'Your '+orders[side].name+' turned Heat '+(k+1)+'!':stamp;
      detail=(change?change.coast+'% → '+odds+'%':names[side]+' '+odds+'%')+' · Roll '+roll+
        (change&&!change.flipped&&!change.lost?(side===leader?' · Won even without the call':' · Still short'):' · '+c.beats[k]);
    }else{
      const parry=orders.findIndex(o=>o?.matched);
      const active=parry>=0?parry:orders[side]?side:1-side;
      const call=orders[active];
      line=call?heading(call,names[active],k,m):anim.partial?'You hold the whistle · '+c.beats[k]:c.beats[k]+' · Both coast';
      if(parry<0&&orders.every(o=>o&&!o.carry))line=orders.map(o=>o.label).join(' vs ');
      const chance=(home<0?names[side]:'Your odds')+' '+(change?change.coast+'% → ':'')+odds+'%';
      detail=(powerNotes.length?powerNotes.join(' · '):call?c.beats[k]:c.ground)+' · '+chance;
    }
    if(m.duel){
      if(intro)detail='Pass & Play · First to two heats';
      else if(final){line=stamp;detail=m.farms[m.winner]+' takes this race'}
      else{
        if(finished)line=stamp;
        detail=m.farms[0]+' '+m.p[k]+'% · '+m.farms[1]+' '+(100-m.p[k])+'%';
      }
    }
    if(m.circuit){
      if(intro)detail='Legends Circuit · Match two targets';
      else if(final)detail=m.winner?'Try a different plan':m.score===3?'Clean sweep!':'Two targets cleared';
      else detail=c.beats[k]+' · Pace '+odds+' / '+roll+(finished?(odds>=roll?' · Clear':' · Short'):'');
    }
    if($('comment').textContent!==line)$('comment').textContent=line;
    if($('beat-sub').textContent!==detail)$('beat-sub').textContent=detail;
  }
  // Only crossings of a real, forward playhead can trigger signature voices.
  if(heat&&!seek&&!document.hidden){
    const crossed=where=>prev<base+HEAT_MS*(launch+where*run)&&pct>=where;
    if(showing&&crossed(.16))C.signatureAudio.race(powers,speed());
    for(const j of [0,1]){
      if(birds[j].breed&&pct<.96&&crossed(.66+j*.135))C.signatureAudio.trackStep(birds[j].breed,j,k);
    }
    if(orders.some(o=>o?.matched)&&crossed(.31)||powers.every(Boolean)&&crossed(.16))C.score?.duck?.(700,.45);
  }
  const draw=()=>C.racing.paint(world,m,birds,matchTier(m),m.day,k,leader,pct,reaction,anim.t,
    intro?'intro':final?'final':'heat',heat?orders:null);
  anim.poses=seek?C.studio.exact(draw):draw();
  if(!seek)lookAhead();
  const elapsed=anim.t-anim.start,duration=anim.end-anim.start;
  anim.seek.value=Math.round(elapsed);
  anim.seek.style.setProperty('--played',elapsed/duration*100+'%');
  anim.seek.setAttribute('aria-valuetext',$('heatlabel').textContent+' · '+(elapsed/1000).toFixed(1)+' of '+(duration/1000).toFixed(1)+' seconds');
  if(!anim.paused&&!anim.fresh)hear();
}

function play(m,force=false,from=null,partial=false){
  freeze();
  U.watch=partial?null:m;
  if(!m){U.render();return}
  U.tab='match';
  if(U.prefs.calm||U.prefs.instant&&!force){U.render();return}
  const sides=[matchBird(m,0),matchBird(m,1)],birds=sides.map(s=>s.bird);
  const start=from===null?0:INTRO_MS+HEAT_MS*from;
  const end=partial?INTRO_MS+HEAT_MS*m.heats.length:TOTAL_MS;
  const orders=m.heats.map((_,k)=>birds.map((b,j)=>C.leagueMotion.call(m,j,k,birds)));
  const powers=m.heats.map((_,k)=>birds.map((b,j)=>C.raceFX.active(m,b,j,k)?b.breed:0));
  const impact=partial?null:C.callImpact(m);
  const clock=C.leagueMotion.clock(m,orders,start,end);
  anim={m,birds,clock,field:C.alongside(U.s,m),names:sides.map(s=>s.name),orders,powers,impact,carry:C.leagueMotion.carryImpact(m,orders,impact),
    start,end,t:start,partial,coached:from!==null,paused:false,half:false};
  U.render();
  const world=document.querySelector('main .raceWorld');
  const controls=world?.closest('.arena-shell')?.querySelector('.arena-controls');
  if(!world||!controls){freeze();return}
  const button=key=>controls.querySelector('[data-do="'+key+'"]');
  const seek=controls.querySelector('input');
  const sound=C.olympicAudio.timeline(clock.cues(C.leagueAudio.sheet(m,birds,orders,start,end)),world,clock.length);
  Object.assign(anim,{world,sound,seek,pause:button('racePause'),slow:button('raceSlow'),fast:button('speed')});
  anim.slow.setAttribute('aria-pressed','false');
  anim.fast.setAttribute('aria-pressed','true');
  const shell=world.closest('.arena-shell');
  shell.onpointermove=shell.onpointerdown=reach;
  seek.max=end-start-1;
  seek.onpointerdown=()=>hold(true);
  seek.oninput=()=>{
    hold(true);
    anim.t=start+seek.valueAsNumber;
    step(0,true);
  };
  for(let i=0;i<=3;i++){
    const at=INTRO_MS+i*HEAT_MS;
    if(at<=start||at>=end)continue;
    const mark=document.createElement('i');
    mark.style.left=(at-start)/(end-start)*100+'%';
    seek.parentElement.append(mark);
  }
  // The barn is normally painted while the lineup is on screen. If the race is
  // called first, hold it at the line for the moment that takes.
  const run=anim;
  // Mixing the race's sounds takes a moment, so put the picture up first.
  const open=seek=>{run.fresh=true;step(0,seek);run.fresh=false};
  anim.waiting=!C.racing.prepare(m.course,matchTier(m),m.day,false,()=>{
    if(anim!==run||!run.waiting)return;
    run.waiting=false;run.last=performance.now();
    world.style.visibility='';open(true);
    scheduleTick();
  });
  if(anim.waiting){
    document.getElementById('comment').textContent='Opening the gates…';
    anim.poses=[];world.style.visibility='hidden';
  }else{
    open();
    scheduleTick();
  }
}
document.addEventListener('visibilitychange',()=>{
  if(!anim)return;
  if(document.hidden){stopLoop();silence()}
  else scheduleTick();
});
window.addEventListener('pagehide',()=>{if(anim)silence()});
window.addEventListener('resize',()=>{if(anim?.paused&&!anim.waiting)step(0,true)});

// --- Reduced Motion: Three Illustrated Stills with Clear Stamps (GDD §11) ---
function reducedMotionStills(m, sideA, sideB) {
  const c = C.courses[m.course];
  const isFair = m.day === 8;

  const cards = c.heats.map((sk, i) => {
    const aWon = m.heats[i] === m.a;
    const winName = aWon ? sideA.name : sideB.name;
    const close = isCloseHeat(m, i);
    const wTag=[sideA,sideB].map((side,j)=>{
      const order=C.leagueMotion.call(m,j,i,[sideA.bird,sideB.bird]);
      return order?side.name+' · '+order.label:'';
    }).filter(Boolean).join(' · ');

    return `<figure class="still-card ${close ? 'is-close' : ''}">
      <div class="still-stage ${groundClass(c.ground)} ${isFair ? 'is-fair' : ''}" aria-hidden="true">
        
        ${C.racing.still(m,[sideA.bird,sideB.bird],matchTier(m),m.day,i,aWon?0:1)}
        <span class="still-stamp">Heat ${i + 1} · ${esc(winName)}</span>
        ${close ? '<span class="still-photo-seal">Photo finish</span>' : ''}
      </div>
      <figcaption class="still-caption">
        <div class="still-caption-head">
          <span>${skillIcon(sk, 15)} ${esc(c.beats[i])}</span>
          <span class="stills-roll">${icon('check', 14)} ${esc(winName)}</span>
        </div>
        <div class="still-meta-row">
          <span>${C.skills[sk]}</span>
          <span>·</span>
          <span class="stills-roll">${m.b===0?esc(sideB.name)+' '+(100-m.p[i])+'% · Roll '+(101-m.rolls[i]):esc(sideA.name)+' '+m.p[i]+'% · Roll '+m.rolls[i]}</span>
          ${wTag ? `<span>· ${esc(wTag)}</span>` : ''}
        </div>
      </figcaption>
    </figure>`;
  }).join('');

  return `<section class="stills-section" aria-label="Three illustrated heat stills">
    <div class="stills-header">
      <h3>Match stills</h3>
      <small>Reduced motion · Three illustrated heats with recorded outcomes</small>
    </div>
    <div class="stills-grid">${cards}</div>
  </section>`;
}

// --- The Win First ---
// The bird, the score, the coins, what is close and what to press next. The
// odds and rolls wait behind "How it happened".
let opened;
const winKey=id=>[U.slot,U.s.seed,U.s.season,id].join('/');
const freshWin=m=>!!m&&U.s.phase==='results'&&m.id===U.s.last&&!m.exhibition&&(m.a===0||m.b===0)&&opened!==winKey(m.id);
const resetWin=()=>{opened=null};
// What happened, for the button that opens the rest of it.
function howLine(m){
  const s=U.s,mine=m.a===0?0:1,b=s.birds[mine?m.y:m.x],name=C.ui.esc(b?.name||matchBird(m,mine).name),c=C.courses[m.course];
  const odds=k=>mine?100-m.p[k]:m.p[k],roll=k=>mine?101-m.rolls[k]:m.rolls[k];
  const call=C.callImpact(m);
  if(m.winner!==0){
    if(m.stopped>=2)return name+'’s '+C.pots[m.stopped]+'-coin run is over';
    const lost=[0,1,2].filter(k=>m.heats[k]!==0).sort((x,y)=>roll(x)-odds(x)-(roll(y)-odds(y)))[0],by=roll(lost)-odds(lost);
    return by<=10?name+' lost Heat '+(lost+1)+' by '+by+(by===1?' point':' points'):'How it happened';
  }
  if(call?.flipped)return 'Your call turned Heat '+(call.heat+1);
  const near=[0,1,2].filter(k=>m.heats[k]===0).sort((x,y)=>odds(x)-roll(x)-(odds(y)-roll(y)))[0],by=odds(near)-roll(near);
  return by<=5?'Won Heat '+(near+1)+(by?' by '+by+(by===1?' point':' points'):' by a beak'):'How it happened';
}
// Without the moving race, three pictures tell it: who won each heat, and
// wings on whoever was whistled for. This says the same aloud.
function heatStory(m){
  const names=[0,1].map(j=>matchBird(m,j).name);
  return m.heats.map((w,k)=>names[w===m.a?0:1]+' won Heat '+(k+1)+[m.wa,m.wb].map((at,j)=>at===k?', '+names[j]+' whistled':'').join('')).join('. ')+'.';
}
// The one thing nearly earned, unless something was just earned.
function nearLine(m){
  const s=U.s,b=s.birds[m.a===0?m.x:m.y],earned=b?.rosettes?.some(r=>r.season===s.season&&r.day===s.day);
  if(m.winner===0&&earned)return {key:'rosette',text:esc(b.name)+' earned the <span class="whole">All-Rounder</span> rosette!',have:3,need:3};
  if(m.winner===0&&m.streak===5)return {key:'streak',text:'Five straight wins. Gold medal!',have:5,need:5};
  const near=C.pull.nearly(s,m);
  return {...near,text:esc(near.text).replace('All-Rounder','<span class="whole">All-Rounder</span>')};
}
function winFirst(m){
  const side=matchBird(m,m.winner===m.a?0:1),hi=Math.max(m.score,3-m.score),won=m.winner===0,s=U.s,near=nearLine(m);
  return `<section class="panel arena-shell winFirst ${won?'won':'lost'}" aria-label="Race result">
    <div class="arena ${groundClass(C.courses[m.course].ground)}">${C.racing.markup()}</div>
    <div class="winWords">
      <h1 role="status"><b>${esc(side.name)}</b> <span>wins ${hi} – ${3-hi}</span></h1>
      <div class="winCoins" aria-label="${won?54:30} coins"><span class="coin" aria-hidden="true">¢</span><b>+${won?54:30}</b></div>
      <p class="winNear">${near.need>1?'<span class="nearFlags" aria-hidden="true">'+Array.from({length:near.need},(_,i)=>'<i class="'+(i<near.have?'won':'')+'"></i>').join('')+'</span>':''}${near.text}</p>
      ${btn('next',[2,5,8].includes(s.day)?'Open market':'Next day','primary gold')}
      ${btn('howItHappened',howLine(m),'winMore',false,'See how it happened')}
      ${U.prefs.calm?'<div class="winStills" role="img" aria-label="'+esc(heatStory(m))+'">'+m.heats.map((w,k)=>C.racing.still(m,[matchBird(m,0).bird,matchBird(m,1).bird],matchTier(m),m.day,k,w===m.a?0:1)).join('')+'</div>':''}
    </div>
  </section>`;
}
// The race runs on into its result: the same birds, still celebrating.
function paintWin(){
  const m=U.s.matches.find(x=>x.id===U.s.last),world=document.querySelector('main .winFirst .raceWorld');
  if(!m||!world)return;
  const birds=[matchBird(m,0).bird,matchBird(m,1).bird],tier=matchTier(m),lead=m.winner===m.a?0:1;
  const open=()=>C.racing.live(world,ms=>C.racing.paint(world,m,birds,tier,m.day,2,lead,1,1,TOTAL_MS+(U.prefs.calm?2600:ms),'final',null,TOTAL_MS));
  if(C.racing.prepare(m.course,tier,m.day,false,open))open();
}
function howItHappened(){
  opened=winKey(U.s.last);
  U.render();
  document.querySelector('main .heatSummary')?.closest('main').scrollTo?.(0,0);
}

// --- Scorecard & Payout Communication ---
function scorecard(m) {
  if (!m) { U.watch = null; return match(); }
  const s = U.s, c = C.courses[m.course];
  const sideA = matchBird(m, 0), sideB = matchBird(m, 1);
  const farmA = matchFarm(m, 0), farmB = matchFarm(m, 1);
  const birds=[sideA.bird,sideB.bird];
  const orders=c.heats.map((_,k)=>birds.map((b,j)=>C.leagueMotion.call(m,j,k,birds)));
  const bonus=(j,k)=>orders[k][j]?.value||0;
  const aWonMatch = m.a === m.winner;
  const winSide = aWonMatch ? sideA : sideB;
  const hi = Math.max(m.score, 3 - m.score), lo = 3 - hi;
  const current = m.id === s.last && s.phase === 'results';
  const isHumanMatch = !m.exhibition && (m.a === 0 || m.b === 0);
  const humanSideIdx = m.a === 0 ? 0 : 1;
  const humanWon = isHumanMatch && m.winner === 0;
  const humanLost = isHumanMatch && m.winner !== 0;
  const humanBird = humanSideIdx ? sideB : sideA;
  const sheet=isHumanMatch?U.coachSheet(m,birds):'';
  const view=isHumanMatch?humanSideIdx:0,other=1-view;
  const perspective=view?sideB:sideA;
  const odds=m.p.map(p=>view?100-p:p);
  const roll=m.rolls.map(r=>view?101-r:r);
  const oppFarm = humanSideIdx ? farmA : farmB;
  const gameNext = [2, 5, 8].includes(s.day) ? 'Open market' : 'Next matchday';

  const orderText = w => w < 0 ? 'Coast' : `Whistle · Heat ${w + 1}`;
  const pepDelta = (idx) => {
    const before = m.energy?.[idx], after = m.after?.[idx];
    const w = idx ? m.wb : m.wa;
    const ownerId = idx ? m.b : m.a;
    const missed = w >= 0 && m.heats[w] !== ownerId;
    if (typeof before === 'number' && typeof after === 'number') {
      return `Pep ${before} → ${after}/4${missed && (ownerId||![1,2,5].includes(m.signal)) ? ' (miss)' : ''}`;
    }
    return typeof after === 'number' ? `Pep after: ${after}/4` : '';
  };

  // GDD §10 headline wording for human winning streak vs normal win.
  let headline = `${esc(winSide.name)} wins ${hi}–${lo}`;
  if (humanWon && m.streak >= 2) {
    if (m.streak === 5) headline = `${esc(winSide.name)} won ${hi}–${lo}. Five-win gold medal earned!`;
    else if (m.day === 8) headline = `${esc(winSide.name)} won ${hi}–${lo}. Your ${C.pots[m.streak]}-coin run is banked.`;
    else headline = `${esc(winSide.name)} won ${hi}–${lo}. ${C.pots[m.streak]} coins to bank!`;
  }

  // Streak callout copy (including exact GDD §10 losing-streak copy).
  let streakCallout = '';
  if (humanLost && m.stopped >= 2) {
    const pron = humanBird.bird.sex === 'H' ? 'She’s' : 'He’s';
    const afterPep = m.after?.[humanSideIdx] ?? humanBird.live?.pep ?? 0;
    streakCallout = `<div class="streak-callout lost" role="status">${icon('flame', 18)}<span>${esc(humanBird.name)} dropped a ${C.pots[m.stopped]}-coin run. ${pron} home with ${afterPep} Pep. Your banked awards are safe.</span></div>`;
  } else if (humanWon && m.stopped >= 2) {
    streakCallout = `<div class="streak-callout upset" role="status">${icon('sparkles', 18)}<span>Upset! ${esc(humanBird.name)} broke ${esc(oppFarm.name)}’s ${m.stopped}-win run (${C.pots[m.stopped]} coins lost).</span></div>`;
  }
  if (m.streak >= 2) {
    const pot = C.pots[m.streak];
    const nextPot = C.pots[m.streak + 1];
    const msg = m.streak === 5
      ? `${esc(winSide.name)} hit 5 straight wins! ${coin(pot)} auto-banked and a gold medal earned.`
      : m.day === 8
        ? `${esc(winSide.name)} banked ${coin(pot)} after ${m.streak} straight wins at the fair.`
        : `${esc(winSide.name)} holds ${coin(pot)} unclaimed after ${m.streak} straight wins${nextPot ? ` · Next win pays ${coin(nextPot)}` : ''}.`;
    streakCallout += `<div class="streak-callout safe">${icon('award', 18)}<span>${msg}</span></div>`;
  }

  // Payout & ledger breakdown for human matches (handles new m.banked/m.cost/m.net AND older saves).
  let payoutHtml = '';
  if (isHumanMatch && (current || typeof m.cost === 'number' || typeof m.net === 'number' || typeof m.banked === 'number')) {
    const purse = humanWon ? 54 : 30;
    const dayRows = Array.isArray(s.ledger)
      ? s.ledger.filter(t => t.season === m.season && t.day === m.day)
      : [];
    const feedRow = dayRows.find(t => /coop & feed/i.test(t.reason));
    const feedCost = typeof m.cost === 'number'
      ? m.cost
      : (current ? C.bill(me().roster.length,me()) : (feedRow ? Math.abs(feedRow.delta) : null));
    const hasSnapBanked = typeof m.banked === 'number';
    const bankedMorning = hasSnapBanked ? m.banked : 0;
    const dayNet = typeof m.net === 'number'
      ? m.net
      : (current && typeof s.openCoins === 'number' ? me().coins - s.openCoins : null);

    // Pull same-day matchday extras from ledger (drill/relief/placement only ever happen on morning/results).
    const drillSum = dayRows.filter(t => /drill/i.test(t.reason)).reduce((sum, t) => sum + t.delta, 0);
    const reliefSum = dayRows.filter(t => /relief/i.test(t.reason)).reduce((sum, t) => sum + t.delta, 0);
    const placeRow = dayRows.find(t => /season finish/i.test(t.reason));
    const bankSumAll = current
      ? dayRows.filter(t => /banked/i.test(t.reason)).reduce((sum, t) => sum + t.delta, 0)
      : 0;
    const autoBanked = current
      ? (hasSnapBanked ? Math.max(0, bankSumAll - bankedMorning) : 0)
      : (humanWon && (m.streak === 5 || (m.day === 8 && m.streak >= 2)) ? C.pots[m.streak] : 0);

    const chips = [
      `<span class="payout-chip pos">${humanWon ? 'Victory' : 'Appearance'} +${purse}</span>`,
      feedCost != null ? `<span class="payout-chip neg">Feed −${feedCost}</span>` : '',
      hasSnapBanked && bankedMorning > 0 ? `<span class="payout-chip pos">Banked +${bankedMorning}</span>` : '',
      !hasSnapBanked && bankSumAll > 0 ? `<span class="payout-chip pos">Streaks banked +${bankSumAll}</span>` : '',
      autoBanked > 0 ? `<span class="payout-chip pos">Auto-banked +${autoBanked}</span>` : '',
      drillSum < 0 ? `<span class="payout-chip neg">Drill ${drillSum}</span>` : '',
      placeRow ? `<span class="payout-chip pos">${esc(placeRow.reason)} +${placeRow.delta}</span>` : '',
      reliefSum > 0 ? `<span class="payout-chip pos">County relief +${reliefSum}</span>` : ''
    ].filter(Boolean).join('');

    const netText = dayNet != null
      ? 'Day net ' + (dayNet > 0 ? '+' : dayNet < 0 ? '−' : '') + Math.abs(dayNet)
      : 'Farm ledger';
    payoutHtml = `<div class="summary payout-panel" aria-label="Match payout summary">
      <div class="payout-chips">${chips}</div>
      ${btn('wallet', netText + ' ' + icon('chevron-right'), 'link')}
    </div>`;
  }

  const sideCard = (side, farm, idx, flip) => {
    const birdBtn = side.live
      ? btn('bird:' + side.id, esc(side.name), 'link', false, side.renamed ? `${side.name} (now ${side.live.name})` : side.name)
      : `<b>${esc(side.name)}</b>`;
    const farmBtn = farm.live
      ? btn('owner:' + farm.id, esc(farm.name) + ' ' + (farm.id ? '' : '<span class="you-badge">YOU</span>'), 'link')
      : esc(farm.name);
    const w = idx ? m.wb : m.wa;
    return `<div class="result-card-side ${m.winner===(idx?m.b:m.a)?'winner':''}">
      ${birdPic(side.bird, flip)}
      ${birdBtn}
      ${side.renamed ? `<small>(now ${esc(side.live.name)})</small>` : ''}
      <small>${farmBtn}</small><small>${!farm.id&&m.signal&&w>=0?(C.signals[m.signal]?.[0]||'Whistle')+' · Heat '+(w+1):farm.id&&m.rivalSignal&&w>=0?(C.signals[m.rivalSignal]?.[0]||'Whistle')+' · Heat '+(w+1):orderText(w)}</small>
      <div class="result-pep-line num">${pepDelta(idx)}</div>
    </div>`;
  };

  const replayBtn = U.prefs.calm
    ? ''
    : btn('watch:' + m.id, icon('repeat-2') + 'Replay', 'outline', false, 'Watch animated replay');

  return `<section class="panel pad report${sheet?' coachedReport':''}" aria-label="Match scorecard">
    <div class="center podium">
      <div class="resultBanner">${U.courseView(m.course,matchTier(m),m.day)}
      <div class="label rust">${m.rank === 1 ? 'Tier final · ' : ''}${esc(c.name)} · ${c.ground} · Season ${m.season}, Day ${m.day}</div>
      <h1 role="status">${headline}</h1></div>
      <div class="resultbirds">
        ${sideCard(sideA, farmA, 0, false)}
        <div class="result-score-wrap">
          <div class="bigscore" aria-label="Score ${m.score} to ${3 - m.score}">${m.score} : ${3 - m.score}</div>
          <div class="heatMedals">${m.heats.map((winner,i)=>`<span title="Heat ${i+1} · ${esc(winner===m.a?sideA.name:sideB.name)}" class="${winner===m.a?'firstLane':'secondLane'}">${skillIcon(c.heats[i],16)}</span>`).join('')}</div>
        </div>
        ${sideCard(sideB, farmB, 1, true)}
      </div>
    </div>

    ${m.homecoming ? '<p class="notice">Homecoming! A former bird returned to race its old farm.</p>' : ''}
    ${streakCallout}
    <div class="scoreActions">
      ${payoutHtml}
      <div class="row foot">
        <div class="row compact">
          ${m.exhibition?'':replayBtn}
          ${m.exhibition?'':btn('keep:' + m.id, icon('pin') + (s.replays.some(t => t.id === m.id) ? 'Unpin' : 'Pin'), 'outline')}
        </div>
        ${m.exhibition?btn('tab:club','Back to Clubhouse','gold'):current ? btn('next', gameNext + ' ' + icon('arrow-right'), 'primary gold') : backToDay()}
      </div>
    </div>

    ${current?U.review(m,sheet):sheet}

    <details class="heatSummary">
      <summary>Heat results · ${esc(perspective.name)} ${nicePct(C.majority(odds))}</summary>
      ${U.prefs.calm ? reducedMotionStills(m, sideA, sideB) : ''}
      <div class="scroller">
        <table>
          <thead>
            <tr>
              <th scope="col">Heat</th>
              ${m.ratings ? '<th scope="col">Skills</th>' : ''}
              <th scope="col">${esc(perspective.name)} odds</th>
              <th scope="col">Roll</th>
              <th scope="col">Winner</th>
            </tr>
          </thead>
          <tbody>
            ${c.heats.map((k, i) => {
              const wBadge = [sideA,sideB].map((side,j)=>{
                const call=orders[i][j];
                return call?'<span class="heat-badge whistle">'+esc(side.name)+' · '+esc(call.label)+'</span>':'';
              }).join('');
              const abilities=[sideA,sideB].map((side,j)=>{
                const call=orders[i][j];
                const effect=call?.style==='signature'&&call.value>C.rulesOf(m).signature?C.signatures[side.bird.breed]+' included':
                  C.raceFX.label(m,side.bird,j,i);
                return effect?'<small class="effectNote">'+esc(side.name)+' · '+effect+'</small>':'';
              }).join('');
              const closeBadge = isCloseHeat(m, i) ? '<span class="heat-badge close">Close</span>' : '';
              const skCell = m.ratings
                ? `<td>${m.ratings[view][i] + bonus(view,i)} vs ${m.ratings[other][i] + bonus(other,i)}</td>`
                : '';
              const heatWin = m.heats[i] === m.a ? sideA.name : sideB.name;
              return `<tr>
                <td>${skillIcon(k)} ${esc(c.beats[i])}${wBadge}${abilities}</td>
                ${skCell}
                <td>${odds[i]}%</td>
                <td>${roll[i]}${closeBadge}</td>
                <td>${icon('check', 14)} ${esc(heatWin)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <p>Skills list ${esc(perspective.name)} first. Rolls at or below ${esc(perspective.name)}’s listed odds win the heat for ${esc(perspective.name)}. ${pepDelta(0) ? esc(sideA.name) + ': ' + pepDelta(0) + ' · ' + esc(sideB.name) + ': ' + pepDelta(1) + '.' : ''}</p>
    </details>

    ${m.ratings ? `<details>
      <summary>How odds work</summary>
      <p>For ${esc(perspective.name)}, each heat begins at 50%. Every point of effective skill (base + drills + type, build and personality bonuses + ground quirk − tired penalty) adds 5 percentage points. The standard whistle adds ${C.rulesOf(m).whistle} skill (+${5*C.rulesOf(m).whistle}%). ${m.rules===C.RULES&&m.signal&&C.signals[m.signal]?C.signals[m.signal].join(" · "):""} Each active streak win before the match adds 1 percentage point, capped at +3%. Heat odds stay between ${C.rulesOf(m).low}% and ${C.rulesOf(m).high}%. Match odds follow ab + ac + bc − 2abc = <b>${nicePct(C.majority(odds))}</b>.</p>
      ${c.heats.map((k, i) => {
        const skDiff = m.ratings[view][i] - m.ratings[other][i];
        const wDiff = bonus(view,i) - bonus(other,i);
        const rDiff = m.runs ? Math.min(m.runs[view], 3) - Math.min(m.runs[other], 3) : 0;
        const raw = 50 + skDiff * 5 + wDiff * 5 + rDiff;
        const sign = n => n >= 0 ? '+' + n : '−' + Math.abs(n);
        const clampNote = raw !== odds[i] ? ` · Clamped from ${raw}%` : '';
        return `<div class="row item">
          <div>
            ${skillIcon(k)} ${esc(c.beats[i])}
            <small>50% · Skill ${sign(skDiff * 5)}% (${m.ratings[view][i]} vs ${m.ratings[other][i]}) · Calls ${sign(wDiff * 5)}% · Run ${sign(rDiff)}%${clampNote}</small>
          </div>
          <b class="num">${odds[i]}%</b>
        </div>`;
      }).join('')}
    </details>` : ''}
  </section>`;
}

// --- Pre-Reveal Match Scouting & Post-Results Latest Replay ---
function scoutingView() {
  const s = U.s, o = me(), f = fixture();
  const inYard = s.phase === 'yard';
  const latest = !inYard && s.last ? s.matches.find(m => m.id === s.last) : null;
  const tom = tomorrowInfo(s, 0);

  // Latest replay summary banner when visiting Match tab after results (e.g. during market/fair).
  let latestHtml = '';
  if (latest) {
    const lA = matchBird(latest, 0), lB = matchBird(latest, 1);
    const lWin = latest.winner === latest.a ? lA : lB;
    const hi = Math.max(latest.score, 3 - latest.score), lo = 3 - hi;
    latestHtml = `<section class="panel pad" aria-label="Latest match replay">
      <div class="latest-replay-banner">
        <div>
          <div class="label rust">Latest match · Season ${latest.season}, Day ${latest.day}</div>
          <h3>${esc(lWin.name)} won ${hi}–${lo} in ${esc(C.courses[latest.course].name)}</h3>
          <small>${esc(lA.name)} ${latest.score} – ${3 - latest.score} ${esc(lB.name)}</small>
        </div>
        <div class="row compact">
          ${btn('watch:' + latest.id, icon('repeat-2') + (U.prefs.calm ? 'View stills & scorecard' : 'Watch replay'), 'outline')}
          ${backToDay()}
        </div>
      </div>
    </section>`;
  }

  // After results (during market/fair/recap), show the latest replay + tomorrow's preview instead of today's already-played card.
  if (!inYard) {
    const tomCourse = tom ? C.courses[tom.course] : null;
    const previewHtml = tomCourse
      ? `<section class="panel pad" aria-label="Next matchday preview">
          <div class="match-pills">
            <span class="match-pill ${groundClass(tomCourse.ground)}">${groundIcon(tomCourse.ground)} ${tomCourse.ground} ground</span>
            <span class="match-pill">${esc(COURSE_FLAVOR[tom.course])}</span>
            ${tom.fair ? `<span class="match-pill pill-fair">${icon('star', 14)} County fair</span>` : ''}
          </div>
          <h3>Up next · Day ${tom.day} · ${esc(tomCourse.name)}</h3>
          ${tom.oppId != null ? versus(0, tom.oppId) : '<p>Fair pairings lock after Day 7 standings (A1 vs B1 through A8 vs B8).</p>'}
          <div class="scout-beats" aria-label="Upcoming course heats">
            ${tomCourse.heats.map((sk, i) => `<div class="scout-beat">${skillIcon(sk, 22)}<div><b>${i + 1}. ${esc(tomCourse.beats[i])}</b><small>${C.skills[sk]}</small></div></div>`).join('')}
          </div>
          <p class="center">Finish the current phase to enter Day ${tom.day}.</p>
        </section>`
      : `<section class="panel pad center"><p>Season ${s.season} fixtures are complete. ${s.phase === 'recap' ? `Open the season recap to start Season ${s.season + 1}.` : `Finish fair night to open Season ${s.season + 1}.`}</p>${backToDay()}</section>`;
    return title(C.division(o.div) + ' · Day ' + s.day + ' of 8', latest ? 'Matchday ' + latest.day + ' replay' : 'Matchday', backToDay()) +
      latestHtml + previewHtml + U.schedule();
  }

  if (!f) {
    return title(C.division(o.div) + ' · Day ' + s.day + ' of 8', 'Match scouting', backToDay()) +
      '<section class="panel pad center"><p>No fixture scheduled yet.</p></section>' + U.schedule();
  }

  const oppId = C.opponent(f), them = s.owners[oppId], c = C.courses[f.course];
  const myRoster = o.roster.map(id => s.birds[id]).filter(Boolean);
  const myBird = (s.birds[U.plan?.bird]) || myRoster[0];
  const bankingStarter = !!(myBird && U.plan?.bank?.includes(myBird.id));
  const effMyBird = myBird && bankingStarter ? { ...myBird, run: 0 } : myBird;
  const oppRoster = them.roster.map(id => s.birds[id]).filter(Boolean);
  const riv = them.rivalry?.[0] || 0;
  const tomCourse = tom ? C.courses[tom.course] : null;

  // Let the player preview scouting against any of their flock birds.
  const myPicker = myRoster.length > 1
    ? `<div class="scout-selector" role="group" aria-label="Compare with your entrant">
        <small>Scouting with:</small>
        ${myRoster.map(b => {
          const picked = b.id === myBird?.id;
          return `<button type="button" data-do="choose:${b.id}" class="scout-pick ${picked ? 'active' : ''}" aria-pressed="${picked ? 'true' : 'false'}">${esc(b.name)} · ${b.pep}/4 Pep</button>`;
        }).join('')}
      </div>`
    : '';

  const myQuirk = myBird ? quirkInfo(myBird, c.ground) : { skill: 0, delta: 0 };
  const oppCards = effMyBird ? oppRoster.map(ob => {
    const oq = quirkInfo(ob, c.ground);
    const coastPct = C.majority(C.chances(effMyBird, ob, f.course, -1, -1));
    const [lowC] = C.forecast(effMyBird, ob, f.course, -1,them.div);
    const myMoves = C.tactics(effMyBird);
    const bestHigh = Math.max(...myMoves.map(mv => C.forecast(effMyBird, ob, f.course, mv,them.div)[1]));
    const cells = c.heats.map((sk, idx) => {
      const mine = C.skill(effMyBird, sk, c.ground, idx, -1, -1, ob);
      const theirs = C.skill(ob, sk, c.ground, idx, -1, -1, effMyBird);
      const cls = mine > theirs ? 'edge-up' : mine < theirs ? 'edge-down' : '';
      return `<div class="scout-heat-cell ${cls}">${skillIcon(sk, 13)} ${mine} vs ${theirs}<small>Heat ${idx + 1} ${C.skills[sk]}</small></div>`;
    }).join('');
    return `<article class="scout-card">
      <div class="scout-card-top">
        ${birdPic(ob, true)}
        <div class="scout-card-info">
          <h3>${named(ob)}</h3>
          <small>${sex(ob)} · Age ${ob.age}</small>
          <div class="contender-meta">
            <span class="pep-readout">${pip(ob.pep)} <span class="num">${ob.pep}/4</span></span>
            ${ob.pep < 2 && !C.resistsFatigue(ob) ? '<span class="cap-tag tired">Tired −1</span>' : ''}
            <span class="cap-tag">${ob.pep >= 3 ? 'Can whistle' : 'Coast only'}</span>
            ${ob.run >= 2 ? `<span class="cap-tag gold-tag">${icon('flame', 12)} ${ob.run}W</span>` : ''}
            ${oq.delta ? `<span class="cap-tag ${oq.delta > 0 ? 'pos-tag' : 'risk-tag'}">${esc(qname(ob))} ${oq.delta > 0 ? '+1' : '−1'}</span>` : `<span class="cap-tag">${esc(qname(ob))}</span>`}
          </div>
        </div>
        <div class="scout-odds">
          <strong>${nicePct(coastPct)}</strong>
          <small>Coast vs Coast</small>
          <small>Range ${nicePct(lowC)}–${nicePct(bestHigh)}</small>
        </div>
      </div>
      <div class="scout-heats-mini">${cells}</div>
    </article>`;
  }).join('') : '';

  return title(C.division(o.div) + ' · Day ' + s.day + ' of 8', C.courseNames[f.course], backToDay()) +
    `<section class="panel pad" aria-label="Match scouting report">
      <div class="match-pills">
        <span class="match-pill ${groundClass(c.ground)}">${groundIcon(c.ground)} ${c.ground} ground</span>
        <span class="match-pill">${esc(COURSE_FLAVOR[f.course])}</span>
        ${f.rank === 1 ? `<span class="match-pill pill-final">${icon('trophy', 14)} Tier final</span>` : ''}
        ${riv >= 30 ? `<span class="match-pill pill-grudge">${icon('flame', 14)} ${riv >= 60 ? 'Grudge match' : 'Rival'} (${riv}/100)</span>` : ''}
      </div>

      ${startTent(myBird, oppId, oppRoster)}

      <div class="scout-beats" aria-label="Course heats and beats">
        ${c.heats.map((sk, i) => `<div class="scout-beat">${skillIcon(sk, 22)}<div><b>${i + 1}. ${esc(c.beats[i])}</b><small>${C.skills[sk]}</small></div></div>`).join('')}
      </div>

      ${myBird ? `
        <div class="scout-rival-note">
          <span><b>${esc(them.farm)}</b> · ${esc(C.styles[them.style])} (favors ${C.skills[them.favorite]}) — ${esc(STYLE_NOTES[them.style] || '')}</span>
          ${btn('scout:' + oppId, 'Scout rival ' + icon('chevron-right'), 'link')}
        </div>

        ${myPicker}

        <div class="row">
          <h3>Possible rival entrants vs ${esc(myBird.name)}</h3>
          <small class="num">${myBird.pep}/4 Pep${myBird.pep < 2 && !C.resistsFatigue(myBird) ? ' (Tired −1)' : ''}${myQuirk.delta ? ` · ${esc(qname(myBird))} ${myQuirk.delta > 0 ? '+1' : '−1'} ${C.skills[myQuirk.skill]}` : ''}${myBird.run >= 2 ? ` · ${myBird.run}W (${C.pots[myBird.run]}¢${bankingStarter ? ', banking' : ''})` : ''}</small>
        </div>
        <div class="scout-grid">${oppCards}</div>

        <div class="row foot">
          <small>${tomCourse ? `Tomorrow (Day ${tom.day}): ${esc(tomCourse.name)} (${tomCourse.ground}) · ${tomCourse.heats.map(k => C.skills[k]).join(' / ')}.` : 'Fair night follows Day 8.'} Lock your lineup from the Yard to reveal both starters.</small>
          ${backToDay()}
        </div>
      ` : ''}
    </section>` + U.schedule();
}

function match() {
  const s = U.s;
  if (anim) return playback(anim.m);
  if (U.watch?.storyRace) return U.homecoming.result(U.watch);
  if (U.watch?.duel) return U.duel.result(U.watch);
  if (U.watch?.circuit) return U.circuit.result(U.watch);
  if (U.watch?.tournament) return U.cupResult(true);
  if (U.watch && U.watch===s.runback) return U.duelResult(true);
  if (freshWin(U.watch)) return winFirst(U.watch);
  if (U.watch) return scorecard(U.watch);
  if (s.phase === 'lineup') return U.coaching||s.held ? playback(C.liveRace(s),true) : lineup();
  if (s.phase === 'results') {
    const last = s.matches.find(m => m.id === s.last);
    return freshWin(last) ? winFirst(last) : scorecard(last);
  }
  return scoutingView();
}

// Your bird waits in front of the sheet. Their racer stays a shadow on it until
// lineups lock. lamplit.js draws the tent behind these names.
function startTent(mine, oppId, theirs) {
  const club = (id, note) => `<button data-do="owner:${id}" class="tnClub" style="--word:${Math.max(...U.s.owners[id].farm.split(/\s+/).map(w => w.length))}">${crest(id)}<span><b>${oname(id)}</b><small>${note}</small></span></button>`;
  return `<div class="tnRoom" data-bird="${mine?.id ?? ''}" data-rival="${oppId}"><canvas class="tnScene" aria-hidden="true"></canvas>
    <div class="tnSide"><span class="tnYou"></span>${club(0, mine ? esc(mine.name) : 'No racer')}</div>
    <div class="tnSheet">${theirs.length ? `<ul aria-label="Who ${esc(U.s.owners[oppId].farm)} may send" style="--fit:${theirs.length * Math.max(...theirs.map(b => b.name.length + 1))}">${theirs.map(b => `<li data-bird="${b.id}"><span>${esc(b.name)}</span></li>`).join('')}</ul>` : ''}${club(oppId, 'Racer hidden until lock')}</div>
  </div>`;
}

window.advanceTime = ms => step(ms);
Object.assign(U, { sfx, play, freeze, raceControl, raceStatus, matchTier, match, paintPlan, paintWin, howItHappened, resetWin, nearLine,howLine, playing: () => !!anim });
})();
