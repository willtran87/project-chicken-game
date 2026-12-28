(() => {
'use strict';
const C = CTL, U = C.ui;
const {
  btn, ib, esc, icon, skillIcon, me, oname, coin, fixture, sim,
  title, versus, pip, named, birdPic, nicePct, backToDay, band, sex, qname, farmLink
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
function forecastPanel({tactic,chance,coast,pep,pepWin,pepMiss}){
  const odds=([lo,hi])=>nicePct(lo)+(lo===hi?'':'–'+nicePct(hi));
  const label=tactic<0?'Coast':'Whistle H'+(tactic+1);
  const meter=([lo,hi])=>'<span class="chanceTrack" aria-hidden="true" style="--low:'+lo+'%;--high:'+hi+'%"></span>';
  const other=tactic<0?'':'<div class="coastLine"><span>Coast</span>'+meter(coast)+'<span>'+odds(coast)+'</span></div>';
  const left=pepWin===pepMiss?pepWin+'/4 left':pepWin+'/4 on hit · '+pepMiss+'/4 on miss';
  return '<div class="planForecast" role="status" aria-atomic="true">'+
    '<div class="forecast-strip"><span>Win chance</span>'+meter(chance)+'<b>'+odds(chance)+'</b></div>'+other+
    '<div class="pepPlan"><span>'+label+'</span><span>Pep '+pep+' → '+left+'</span></div></div>';
}

// --- Lineup Reveal (Post-lock tactic selection) ---
function lineup() {
  const s = U.s, m = fixture(), r = C.opponent(m), them = s.owners[r], o = me();
  const c = C.courses[m.course];
  const a = s.birds[s.lineups[0].bird], b = s.birds[s.lineups[r].bird];
  const plan=racePlan(),{tactic,pepWin,pepMiss}=plan;
  U.tactic=tactic;
  const oppCanWhistle = b.pep >= 3;
  const oppMoves = C.possibleCalls(b,them.div);
  const homecoming = a.transfers.some(t => t.from === r) || b.transfers.some(t => t.from === 0);
  const riv = them.rivalry?.[0] || 0;
  const previous=C.series(s,r).last;
  const bill = C.bill(o.roster.length,o);
  const day8Award = s.day === 8 ? C.awards[C.standings(s, o.div).indexOf(0)] : 0;
  const benchedDay8Bank = s.day === 8
    ? o.roster.filter(id => id !== a.id).reduce((sum, id) => sum + (C.pots[s.birds[id]?.run] || 0), 0)
    : 0;
  const shift=C.shift(s,a.id,s.lineups[0]?.drill);
  const minAfter = Math.max(0, o.coins + 30 - bill) + (shift?.coins||0) + day8Award + benchedDay8Bank;
  const needsRelief = o.coins + 30 < bill;

  const myQuirk = quirkInfo(a, c.ground), oppQuirk = quirkInfo(b, c.ground);
  const quirkChip = (bird, qi) => qi.delta
    ? `<span class="cap-tag ${qi.delta > 0 ? 'pos-tag' : 'risk-tag'}">${esc(qname(bird))} ${C.skills[qi.skill]} ${qi.delta > 0 ? '+1' : '−1'}</span>`
    : `<span class="cap-tag">${esc(qname(bird))} · 0</span>`;

  const info = (id, bird, qi, isHuman) => `
    <div class="contender ${isHuman ? 'is-human' : ''}">
      ${birdPic(bird, !isHuman)}
      <div>
        <div class="contender-role">${isHuman ? 'Your ' + sex(bird) : 'Rival ' + sex(bird)} · ${band(bird)}</div>
        <h3>${named(bird)}</h3>
        <small>${farmLink(id)}</small>
        <div class="contender-meta">
          <span class="pep-readout">${pip(bird.pep)} <span class="num">${bird.pep}/4 Pep</span></span>
          ${bird.pep < 2 && !C.resistsFatigue(bird) ? '<span class="cap-tag tired">Tired −1</span>' : ''}
          ${!isHuman ? `<span class="cap-tag">${bird.pep >= 3 ? 'Can whistle' : 'Coast only'}</span>` : ''}
          ${bird.run >= 2
            ? `<span class="cap-tag gold-tag">${icon('flame', 13)} ${bird.run}W · ${C.pots[bird.run]}¢ on the line</span>`
            : bird.run === 1
              ? `<span class="cap-tag">${icon('flame', 13)} 1W (+1% momentum)</span>`
              : ''}
          ${quirkChip(bird, qi)}
          ${U.traits(bird)?'<span class="cap-tag">'+U.traits(bird)+'</span>':''}
        </div>
      </div>
    </div>`;

  const heatRows = c.heats.map((k, i) => {
    const myEff = C.skill(a, k, c.ground, i, tactic, -1, b) + (tactic === i ? 3 : 0);
    const oppEff = C.skill(b, k, c.ground, i, -1, tactic, a);
    const heatProbs = oppMoves.map(([om,sig]) => C.chances(a, b, m.course, tactic, om,0,sig)[i]);
    const hMin = Math.min(...heatProbs), hMax = Math.max(...heatProbs);
    const rawVsCoast = 50 + 5 * (myEff - oppEff) + Math.min(3, a.run) - Math.min(3, b.run);
    const capped = tactic === i && rawVsCoast > 85;
    const heatLabel='Heat '+(i+1)+' · '+C.skills[k]+' · '+(tactic===i?'Remove whistle':'Plan whistle');
    const tag=a.pep<3?'div':'button';
    const control=a.pep<3?'':' type="button" data-do="planHeat:'+i+'" aria-pressed="'+(tactic===i)+'" title="'+heatLabel+'"';
    return `<${tag}${control} class="compare-grid-row ${tactic === i ? 'is-boosted' : ''}">
      ${a.pep>=3?'<span class="visuallyHidden">'+heatLabel+'</span>':''}
      <span class="compare-skill-cell mine num">${C.skill(a, k, c.ground, i, tactic, -1, b)}${tactic === i ? '<strong class="positive"> +3</strong>' : ''}</span>
      <span class="compare-beat-cell">
        <span class="compare-beat-title"><span class="heat-num" aria-hidden="true">${i + 1}</span>${skillIcon(k, 16)} ${esc(c.beats[i])}</span>
        <small>${C.skills[k]}</small>
      </span>
      <span class="compare-skill-cell num">${oppEff}${oppCanWhistle ? (b.breed===7?'<small> (+4?)</small>':'<small> (+3?)</small>') : ''}</span>
      <span class="compare-odds-cell num">${hMin === hMax ? hMin + '%' : hMin + '–' + hMax + '%'}${capped ? '<small>85% cap</small>' : ''}</span>
    </${tag}>`;
  }).join('');

  const pick = (k, i) => {
    const chosen = tactic === i;
    const disabled = i >= 0 && a.pep < 3;
    const body = `<span class="moveIcon">${i<0?icon('feather',21):skillIcon(k,21)}</span>
      <span class="moveName"><b>${i<0?'Coast':'Heat '+(i+1)+' · '+C.skills[k]}</b>
      <small>${disabled?'Needs 3 Pep':i<0?'Save energy':a.breed===7?'Overdrive +4':'Whistle +3'}</small></span>
      <span class="moveCost">${C.pepCost(a,i)} Pep</span>
      <span class="moveChosen">${chosen?icon('check',14):''}</span>
      <span class="visuallyHidden">Ends with ${pepLeft(a,i,shift?.care||0,true)} Pep${i<0?'':' on a heat win or '+pepLeft(a,i,shift?.care||0,false)+' Pep on a miss'}</span>`;
    return `<button type="button" data-do="tactic:${i}" class="tactic ${chosen ? 'chosen' : ''}" aria-pressed="${chosen ? 'true' : 'false'}" ${disabled ? 'disabled' : ''}>${body}</button>`;
  };

  // Rest & drill status for the other birds on the player's roster.
  const drillId = s.lineups[0]?.drill;
  const resting = o.roster.filter(id => id !== a.id && id !== drillId).map(id => s.birds[id]?.name+' (+'+C.resting(s.birds[id])+')').filter(Boolean);
  const drilling = drillId != null ? s.birds[drillId]?.name : null;
  const flockLine = [
    shift?C.jobs[shift.job]+' · '+s.birds[shift.worker].name+(shift.coins?' earns '+shift.coins+' coins.':' restores '+shift.care+' Pep after racing.'):C.board(s).job?'No free reserve for this shift.':'',
    resting.length ? `${resting.join(', ')} ${resting.length === 1 ? 'is' : 'are'} resting.` : '',
    drilling ? `${drilling} is drilling today (${C.installed(o,1)?'+1 Pep':'no rest'}).` : ''
  ].filter(Boolean).join(' ') || 'No other birds on the bench today.';

  const tom = tomorrowInfo(s, 0);
  const tomCourse = tom ? C.courses[tom.course] : null;
  const confirmLabel = tactic < 0 ? 'Coast' : 'Whistle H' + (tactic+1);

  const rivalryBanter = (riv >= 30 || homecoming) && C.ceremony?.banter ? `<p class="notice">${C.ceremony.banter(them, { favorite: them.favorite })}</p>` : '';
  return title('Matchday ' + s.day + ' of 8 · ' + C.division(o.div), m.rank === 1 ? 'Tier final · ' + c.name : c.name, ib('help', 'circle-help', 'Match rules')) +
    `${C.story?.marquee?.(m,a,b)||''}${rivalryBanter}<section class="lineup-panel" aria-label="Lineup reveal and tactics">
      <div class="matchPreview panel">
      <button type="button" class="moreMatch outline" aria-expanded="false">${esc(a.name)} vs ${esc(b.name)} · Details ${icon('chevron-right',14)}</button>
      <div class="match-pills">
        <span class="match-pill ${groundClass(c.ground)}">${groundIcon(c.ground)} ${esc(COURSE_FLAVOR[m.course])}</span>
        ${m.rank === 1 ? `<span class="match-pill pill-final">${icon('trophy', 14)} Tier final</span>` : s.day === 8 ? `<span class="match-pill pill-fair">${icon('star', 14)} County fair</span>` : ''}
        ${previous ? `<span class="match-pill">${icon('flag',14)} Last meeting ${previous.score}–${3-previous.score}${previous.won?'':' · Win for a pennant'}</span>` : ''}
        ${homecoming ? `<span class="match-pill pill-home">${icon('heart-handshake', 14)} Former-owner reunion</span>` : ''}
        ${riv >= 30 ? `<span class="match-pill pill-grudge">${icon('flame', 14)} ${riv >= 60 ? 'Grudge match' : 'Rival fixture'}</span>` : ''}
        ${C.ceremony?.archetypeBadge?`<span class="match-pill">${C.ceremony.archetypeBadge(them.style)}${esc(C.styles[them.style]||'')}</span>`:''}
      </div>

      <div class="pair">${info(0, a, myQuirk, true)}<em>VS</em>${info(r, b, oppQuirk, false)}</div>

      <div class="compare lineup-compare" aria-label="Heat-by-heat skill and odds comparison">
        <div class="compare-head"><span>${esc(a.name)}</span><span>Three heats</span><span>${esc(b.name)}</span><span>Win %</span></div>
        ${heatRows}
      </div>

      <div class="purse-bar">
        <span><b>Win ${coin(54)}</b> / Loss ${coin(30)}</span>
        <span>Feed <b>−${bill}</b></span>
        <span>Wallet <b>${o.coins} → ≥${minAfter}</b>${needsRelief ? ' (relief covers shortfall)' : ''}${day8Award ? ' (incl. +' + day8Award + ' place' + (benchedDay8Bank ? ', +' + benchedDay8Bank + ' bench streaks' : '') + ')' : ''}</span>
        ${a.run >= 2
          ? `<span class="risk-inline">${icon('flame', 14)} Streak ${coin(C.pots[a.run])} at risk${C.pots[a.run + 1] ? ` (next win ${coin(C.pots[a.run + 1])})` : ''}</span>`
          : ''}
      </div>

      </div>
      <div class="callBox panel">
        <h3>Plan your race</h3>
        <div class="tactics" role="group" aria-label="Choose Coast or a heat to whistle">
          ${pick(-1,-1)}${c.heats.map(pick).join('')}
        </div>
        ${forecastPanel(plan)}
        <small class="forecastHelp" ${tactic>=0?'hidden':''}>${a.pep < 3 ? 'Under 3 Pep. Coast is your only option.' : 'Coach live to decide heat by heat.'}</small>
        <div class="raceChoices">
          ${a.pep>=3?btn('coach',icon('flag',17)+'Coach live','startHeat'):''}
          ${btn('compete',esc(confirmLabel)+icon('chevron-right',15),a.pep>=3?'gold':'startHeat')}
        </div>
      </div>
      <details class="matchNotes">
        <summary>${icon('info',16)} Pep, odds &amp; tomorrow’s fixture</summary>
        <p>${oppCanWhistle ? 'The forecast covers every tactic '+esc(b.name)+' can choose. Stripes show the range of possible win chances.' : esc(b.name)+' has under 3 Pep and must Coast, so the forecast is exact.'} All three heats count for standings.</p>
      <div class="tactic-notes">
        <div class="tactic-note-box">
          <strong>Pep & bench</strong>
          ${tactic < 0
            ? `${esc(a.name)} spends <b>${C.pepCost(a,tactic)} Pep</b> and finishes at <b>${pepWin}/4 Pep</b>${pepWin < 2 && !C.resistsFatigue(a) ? ' (tired −1 tomorrow)' : ''}.`
            : `${esc(a.name)} spends <b>${C.pepCost(a,tactic)} Pep</b> → <b>${pepWin}/4</b> if Heat ${tactic + 1} wins, or <b>4 Pep</b> → <b>${pepMiss}/4</b> if missed.`}
          <br>${esc(flockLine)}
        </div>
        <div class="tactic-note-box">
          <strong>${tomCourse ? 'Tomorrow · Day ' + tom.day : 'Fair night next'}</strong>
          ${tomCourse
            ? `<b>${esc(tomCourse.name)}</b> (${tomCourse.ground}) · ${tomCourse.heats.map(k => C.skills[k]).join(' / ')}${tom.oppId != null ? ' vs ' + oname(tom.oppId) : ' · Fair draw'}.`
            : 'All surviving streaks bank after Day 8, then market and breeding open.'}
        </div>
      </div>

      </details>
    </section>`;
}

// --- Live Playback View & Animation Step ---
function playback(m,gate=false) {
  const c = C.courses[m.course];
  const sideA = matchBird(m, 0), sideB = matchBird(m, 1);
  const farmA = matchFarm(m, 0), farmB = matchFarm(m, 1);
  const tierIdx = matchTier(m);
  const isFair = m.day === 8;

  return `<section class="panel arena-shell ${m.duel?'dualTeams':''} ${gate?'coached atGate':anim.coached?'coached':''}" aria-label="${gate?'Live coaching':'Race'}">
    <div class="livebar">
      <div class="livebar-side"><i class="laneNo">1</i><span class="runner-cue" id="cue0"></span>
        ${m.duel?'':m.storyRace?C.crest(m.a):U.crest(m.a)}
        <div class="livebar-text">
          <b>${esc(sideA.name)}</b>
          <small>${esc(farmA.name)}${m.duel?' · P1':m.a ? ' · SIM' : ' · YOU'}</small>
        </div>
      </div>
      <div class="livebar-center">
        <div id="score" aria-label="Current heat score">0 – 0</div>
        <div class="heat-pips" aria-hidden="true">
          <span class="heat-pip" id="heatpip0"></span>
          <span class="heat-pip" id="heatpip1"></span>
          <span class="heat-pip" id="heatpip2"></span>
        </div>
      </div>
      <div class="livebar-side right">
        <div class="livebar-text">
          <b>${esc(sideB.name)}</b>
          <small>${esc(farmB.name)}${m.duel?' · P2':m.b ? ' · SIM' : ' · YOU'}</small>
        </div>
        ${m.duel?'':m.storyRace?C.crest(m.b):U.crest(m.b)}<span class="runner-cue" id="cue1"></span><i class="laneNo">2</i>
      </div>
    </div>
    <div class="arena ${groundClass(c.ground)} tier-${tierIdx} ${isFair ? 'is-fair' : ''}">

      ${C.racing.markup()}
      <span class="heatlabel" id="heatlabel">${esc(c.name)} · ${c.ground}</span>
      ${gate?btn('exitGate',icon('chevron-left',16)+(U.s.held?'Farm':'Tactics'),'leaveGate timber'):'<div id="prize" aria-hidden="true">'+icon('flag',24)+'</div>'}
      <div class="arena-stamp" id="arena-stamp" aria-hidden="true"></div>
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
        ${btn('raceFollow','Follow','outline',false,'Follow the runners')}
        ${btn('skip','Skip '+icon('skip-forward'),'outline',false,anim.partial?'Skip to next gate':'Skip to scorecard')}
      </div>
      <div class="raceRail"><input type="range" min="0" step="1" value="0" aria-label="Race position"></div>
    </div>`}
  </section>`;
}

let follow=false;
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
  step(Math.min(100,Math.max(0,now-anim.last)));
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
  if(anim)silence();
  anim=null;
}
function hold(paused){
  if(!anim)return;
  anim.paused=paused;
  anim.pause.textContent=paused?'Play':'Pause';
  if(paused){
    stopLoop();
    silence();
  }else{
    anim.last=performance.now();
    if(!anim.waiting)anim.sound.sync(anim.t-anim.start,speed());
    scheduleTick();
  }
}
function raceControl(act){
  if(!anim)return;
  if(act==='racePause')return hold(!anim.paused);
  if(act==='raceFollow'){
    follow=!follow;
    anim.follow.setAttribute('aria-pressed',String(follow));
    return frameCamera();
  }
  anim.half=act==='raceSlow'&&!anim.half;
  anim.slow.setAttribute('aria-pressed',String(anim.half));
  anim.fast.setAttribute('aria-pressed',String(!anim.half));
  if(!anim.paused&&!anim.waiting)anim.sound.sync(anim.t-anim.start,speed());
}
function raceStatus(){
  if(!anim)return null;
  const {t,start,end,paused,poses,stage,orders}=anim;
  return {paused,rate:speed(),follow,elapsed:t-start,duration:end-start,
    calls:orders[stage]||[],lanes:poses.map(({action,frame,gait,lift,progress})=>({action,frame,gait,lift,progress}))};
}
// Track the midpoint of the two ground contacts. A jump never jerks the
// camera, and the rendered border of the oval stays outside the viewport.
function frameCamera(){
  const {world,poses}=anim;
  world.classList.toggle('following',follow);
  if(!follow||!poses.length){world.style.transform='';return}
  const [a,b]=poses,{W,H,border}=C.trackArt,zoom=2.25;
  if(!anim.bounds){
    const view=world.parentElement;
    if(!view||!world.offsetWidth||!world.offsetHeight)return;
    anim.bounds={
      x:border.width/2-W*view.clientWidth/(2*zoom*world.offsetWidth)-1,
      y:border.height/2-H*view.clientHeight/(2*zoom*world.offsetHeight)-1
    };
  }
  const limit=(d,bound)=>Math.sign(d)*Math.min(Math.abs(d),Math.max(0,bound));
  const x=limit(W/2-(a.x+b.x)/2,anim.bounds.x);
  const y=limit(H/2-(a.y+b.y)/2+14,anim.bounds.y);
  world.style.transform='translate(-50%,-50%) scale('+zoom+') translate('+x/W*100+'%,'+y/H*100+'%)';
}
function heading(order,name,k){
  const lines={
    whistle:'kicks on the whistle',sprint:k===2?'sprints for the line':'sprints · −1 next heat',
    pace:'holds a steady pace · 2 Pep',focus:'locks in · +1 next heat',
    counter:'counters · no rival call',parry:'matches the rival call · +6',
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
    C.racing.foresee(m,birds,m.day,k,leader,pct,reaction,anim.seen,intro?'intro':final?'final':'heat',heat?anim.orders[k]:null);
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
    for(let i=0;i<3;i++){
      const cls=i<done?(m.heats[i]===m.a?'win-a':'win-b'):heat&&i===k?'active':'';
      $('heatpip'+i).className='heat-pip '+cls;
    }
    const skill=c.heats[k],close=isCloseHeat(m,k);
    $('heatlabel').textContent=intro?c.name+' · '+c.ground:final?'Final · '+c.name:'Heat '+(k+1)+'/3 · '+C.skills[skill];
    $('prize').innerHTML=icon(intro?'flag':final?'trophy':['flag','wheat','sparkles'][skill],24);
    const powerNotes=[];
    for(const j of [0,1]){
      const order=heat&&orders[j],power=showing&&powers[j],cue=$('cue'+j);
      const trait=power?C.signatures[power]:'';
      cue.textContent=order?order.label:power?trait+' +1':'';
      cue.className='runner-cue'+(cue.textContent?' show':'')+(order?.value<0?' oops':'');
      if(power)powerNotes.push(trait+(order?.style==='signature'&&order.value===4?' included':' +1'));
    }
    const home=m.a===0?0:m.b===0?1:-1,side=home<0?0:home;
    const odds=side?100-m.p[k]:m.p[k],roll=side?101-m.rolls[k]:m.rolls[k];
    const change=impact?.heat===k?impact:anim.carry?.heat===k?anim.carry:null;
    let line,detail,stamp='',tone='';
    if(intro){
      line=names.join(' vs ')+' · To the line!';
      detail=m.tournament?'Harvest Cup · '+C.stages[m.stage]:m===U.s.runback?'Rematch · Race for a pennant':
        (m.rank===1?'Tier final · ':'')+'First to two heats wins';
    }else if(final){
      const hi=Math.max(sc,3-sc);
      stamp=winner+' wins '+hi+'–'+(3-hi)+'!';
      tone='final';
      const reason=anim.carry?.flipped?'Focus carried into Heat '+(anim.carry.heat+1):
        anim.carry?.lost?'Sprint fatigue cost you Heat '+(anim.carry.heat+1):
        impact?.flipped?'Your call flipped Heat '+(impact.heat+1):'';
      line=impact?.decisive?'Your '+(C.signals[m.signal||0]?.[0]||'Whistle')+' turned the race!':stamp;
      detail=reason||(m.streak>=2?winner+' reaches '+m.streak+' straight wins · '+C.pots[m.streak]+' coins':'Opening scorecard…');
    }else if(finished){
      stamp=(close?'Photo finish · ':'')+winner+' takes Heat '+(k+1);
      tone=close?'photo':'';
      line=change?.lost?'Sprint fatigue cost you Heat '+(k+1):
        change?.flipped?'Your '+orders[side].name+' turned Heat '+(k+1)+'!':stamp;
      detail=(change?change.coast+'% → '+odds+'%':names[side]+' '+odds+'%')+' · Roll '+roll+
        (change&&!change.flipped&&!change.lost?(side===leader?' · Won even without the call':' · Still short'):' · '+c.beats[k]);
    }else{
      const parry=orders.findIndex(o=>o?.matched);
      const active=parry>=0?parry:orders[side]?side:1-side;
      const call=orders[active];
      line=call?heading(call,names[active],k):anim.partial?'You hold the whistle · '+c.beats[k]:c.beats[k]+' · Both coast';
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
    const st=$('arena-stamp');
    st.className='arena-stamp'+(stamp?' show '+tone:'');
    st.textContent=stamp;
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
  if(follow)frameCamera();
  const elapsed=anim.t-anim.start,duration=anim.end-anim.start;
  anim.seek.value=Math.round(elapsed);
  anim.seek.style.setProperty('--played',elapsed/duration*100+'%');
  anim.seek.setAttribute('aria-valuetext',$('heatlabel').textContent+' · '+(elapsed/1000).toFixed(1)+' of '+(duration/1000).toFixed(1)+' seconds');
  if(!anim.paused&&!anim.fresh)anim.sound.sync(elapsed,speed());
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
  anim={m,birds,names:sides.map(s=>s.name),orders,powers,impact,carry:C.leagueMotion.carryImpact(m,orders,impact),
    start,end,t:start,partial,coached:from!==null,paused:false,half:false};
  U.render();
  const world=document.querySelector('main .raceWorld');
  const controls=world?.closest('.arena-shell')?.querySelector('.arena-controls');
  if(!world||!controls){freeze();return}
  const button=key=>controls.querySelector('[data-do="'+key+'"]');
  const seek=controls.querySelector('input');
  const sound=C.olympicAudio.timeline(C.leagueAudio.sheet(m,birds,orders,start,end),world,end-start);
  Object.assign(anim,{world,sound,seek,pause:button('racePause'),slow:button('raceSlow'),fast:button('speed'),follow:button('raceFollow')});
  anim.slow.setAttribute('aria-pressed','false');
  anim.fast.setAttribute('aria-pressed','true');
  anim.follow.setAttribute('aria-pressed',String(follow));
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
  // The track is normally laid while the lineup is on screen. If the race is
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
    document.getElementById('comment').textContent='Raking the track…';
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
window.addEventListener('resize',()=>{
  if(!anim)return;
  anim.bounds=null;
  if(anim.poses&&follow)frameCamera();
});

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
      ? btn('owner:' + farm.id, esc(farm.name) + ' ' + (farm.id ? sim : '<span class="you-badge">YOU</span>'), 'link')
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
                const effect=call?.style==='signature'&&call.value===4?C.signatures[side.bird.breed]+' included':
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
      <p>For ${esc(perspective.name)}, each heat begins at 50%. Every point of effective skill (base + drills + type, build and personality bonuses + ground quirk − tired penalty) adds 5 percentage points. The standard whistle adds 3 skill (+15%). ${m.signal&&C.signals[m.signal]?C.signals[m.signal].join(" · "):""} Each active streak win before the match adds 1 percentage point, capped at +3%. Heat odds clamp to 15%–85%. Match odds follow ab + ac + bc − 2abc = <b>${nicePct(C.majority(odds))}</b>.</p>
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
      : `<section class="panel pad center"><p>Season ${s.season} fixtures are complete. Finish fair night to open Season ${s.season + 1}.</p>${backToDay()}</section>`;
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
      return `<div class="scout-heat-cell ${cls}">${skillIcon(sk, 13)} ${mine} vs ${theirs}<small>H${idx + 1} ${C.skills[sk]}</small></div>`;
    }).join('');
    return `<article class="scout-card">
      <div class="scout-card-top">
        ${birdPic(ob, true)}
        <div class="scout-card-info">
          <h3>${named(ob)}</h3>
          <small>${band(ob)} · ${sex(ob)} · Age ${ob.age}</small>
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

      ${versus(0, oppId)}

      <div class="scout-beats" aria-label="Course heats and beats">
        ${c.heats.map((sk, i) => `<div class="scout-beat">${skillIcon(sk, 22)}<div><b>${i + 1}. ${esc(c.beats[i])}</b><small>${C.skills[sk]}</small></div></div>`).join('')}
      </div>

      ${myBird ? `
        <div class="scout-rival-note">
          <span><b>${esc(them.farm)}</b> ${sim} · ${esc(C.styles[them.style])} (favors ${C.skills[them.favorite]}) — ${esc(STYLE_NOTES[them.style] || '')}</span>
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
  if (U.watch) return scorecard(U.watch);
  if (s.phase === 'lineup') return U.coaching||s.held ? playback(C.liveRace(s),true) : lineup();
  if (s.phase === 'results') return scorecard(s.matches.find(m => m.id === s.last));
  return scoutingView();
}

window.advanceTime = ms => step(ms);
Object.assign(U, { sfx, play, freeze, raceControl, raceStatus, matchTier, match, playing: () => !!anim });
})();
