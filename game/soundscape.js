// Pure procedural Web Audio soundscape & non-blocking visual juice helpers.
// Zero external audio files, zero network calls, zero RNG/career-state mutation.
(() => {
  'use strict';

  const C = globalThis.CTL || (globalThis.CTL = {});

  const SCENES = Object.freeze(['title', 'yard', 'match', 'race', 'fair', 'market', 'nest', 'club', 'league', 'grounds', 'silent']);
  const STINGERS = Object.freeze([
    'counter-clash',
    'signature-burst',
    'sprint-whoosh',
    'egg-crack',
    'hatch-fanfare',
    'gavel-sold',
    'promotion-chime',
    'golden-egg',
    'pet-chirp',
    'milestone-chime',
    'bid-tick',
    'lamp-out'
  ]);
  const CLASH_KINDS = Object.freeze(['counter', 'dual-sig', 'decisive', 'whistle']);

  const FADE_OUT_SEC = 0.24;
  const FADE_IN_SEC = 0.32;
  const CLEANUP_DELAY_MS = 290;

  let ctx = null;
  let cachedCtor = null;
  let noiseBuf = null;
  let noiseBufCtx = null;
  let noiseBufRate = 0;

  let desiredScene = 'silent';
  let activeGroup = null;
  const retiringGroups = new Set();
  const stateBound = new WeakSet();
  const clashTimers = new WeakMap();
  const activeCheers = new Map();
  let boundDoc = null;

  const isRunning = ac => Boolean(ac && (!ac.state || ac.state === 'running'));

  const clamp01 = v => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return n < 0 ? 0 : n > 1 ? 1 : n;
  };

  const getPrefs = () => (C.ui && C.ui.prefs && typeof C.ui.prefs === 'object') ? C.ui.prefs : {};

  function isMuted() {
    return Boolean(getPrefs().mute);
  }

  function isAmbienceEnabled() {
    return getPrefs().ambience !== false;
  }

  function isHidden() {
    return typeof document !== 'undefined' && Boolean(document.hidden);
  }

  function isCalm() {
    const p = getPrefs();
    if (p.calm === true) return true;
    if (typeof document !== 'undefined' && document.body && document.body.classList && document.body.classList.contains('calm')) {
      return true;
    }
    if (p.calm === undefined && typeof globalThis.matchMedia === 'function') {
      try {
        return Boolean(globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch {}
    }
    return false;
  }

  function channelLevel(key) {
    const p = getPrefs();
    const fallback = key === 'birds' ? 85 : key === 'crowd' ? 60 : 80;
    const raw = p[key] === undefined ? fallback : p[key];
    return clamp01(Number(raw) / 100);
  }

  function safeCall(fn) {
    try { fn(); } catch {}
  }

  function safeDisconnect(node) {
    if (node && typeof node.disconnect === 'function') safeCall(() => node.disconnect());
  }

  function safeStop(node) {
    if (node && typeof node.stop === 'function') safeCall(() => node.stop());
  }

  function safeParamValue(param, value, atTime) {
    if (!param || !Number.isFinite(value) || !Number.isFinite(atTime)) return;
    if (typeof param.setValueAtTime === 'function') safeCall(() => param.setValueAtTime(value, atTime));
    else safeCall(() => { param.value = value; });
  }

  function safeRamp(param, value, endTime, exponential, startTime, anchorValue) {
    if (!param || !Number.isFinite(value) || !Number.isFinite(endTime)) return;
    const tStart = Number.isFinite(startTime) ? startTime : 0;
    const current = Number.isFinite(anchorValue) ? anchorValue : (Number.isFinite(param.value) ? param.value : 0);
    if (typeof param.cancelScheduledValues === 'function') safeCall(() => param.cancelScheduledValues(tStart));
    if (typeof param.setValueAtTime === 'function') {
      const safeStart = exponential ? Math.max(0.0001, current) : current;
      safeCall(() => param.setValueAtTime(safeStart, tStart));
    }
    if (exponential && typeof param.exponentialRampToValueAtTime === 'function' && value > 0) {
      safeCall(() => param.exponentialRampToValueAtTime(value, endTime));
    } else if (typeof param.linearRampToValueAtTime === 'function') {
      safeCall(() => param.linearRampToValueAtTime(value, endTime));
    } else {
      safeCall(() => { param.value = value; });
    }
  }

  function resumeContext() {
    if (!ctx || (ctx.state !== 'suspended' && ctx.state !== 'interrupted')) return;
    if (typeof ctx.resume === 'function') {
      safeCall(() => {
        const res = ctx.resume();
        if (res && typeof res.then === 'function') {
          res.then(() => {
            if (isRunning(ctx)) syncAmbience();
          }, () => {});
        }
      });
    }
  }

  function bindStateChange(ac) {
    if (!ac || ac.state === 'closed' || stateBound.has(ac)) return;
    if (typeof ac.addEventListener !== 'function') return;
    stateBound.add(ac);
    safeCall(() => ac.addEventListener('statechange', () => {
      if (ac === ctx && isRunning(ac)) syncAmbience();
    }));
  }

  function bindGlobalListeners() {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    if (boundDoc === document) return;
    boundDoc = document;

    document.addEventListener('visibilitychange', () => {
      if (isHidden()) {
        pauseActiveBed(true);
        C.signatureAudio?.stop?.();
      } else {
        if (!isMuted()) resumeContext();
        syncAmbience();
      }
    });

    const unlock = () => {
      resumeContext();
      if (isRunning(ctx)) syncAmbience();
    };

    for (const ev of ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click']) {
      safeCall(() => document.addEventListener(ev, unlock, { passive: true }));
    }
  }

  function getAudioCtor() {
    return globalThis.AudioContext || globalThis.webkitAudioContext || null;
  }

  function ensureContext() {
    const Ctor = getAudioCtor();
    if (!Ctor) return null;

    if (ctx && (ctx.state === 'closed' || (cachedCtor && cachedCtor !== Ctor))) {
      disposeAllGroupsImmediate();
      ctx = null;
      cachedCtor = null;
      noiseBuf = null;
      noiseBufCtx = null;
      noiseBufRate = 0;
    }

    if (!ctx) {
      try {
        ctx = new Ctor();
        cachedCtor = Ctor;
      } catch {
        return null;
      }
    }

    bindGlobalListeners();
    bindStateChange(ctx);
    resumeContext();
    return ctx;
  }

  function getNoiseBuffer(ac) {
    const rate = ac.sampleRate || 44100;
    if (noiseBuf && noiseBufCtx === ac && noiseBufRate === rate) return noiseBuf;
    const len = Math.max(1024, Math.floor(rate * 1.5));
    const buf = ac.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    // Warm slightly-smoothed noise to avoid harsh hiss on ambient beds.
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.18 + white * 0.82;
      data[i] = last;
    }
    noiseBuf = buf;
    noiseBufCtx = ac;
    noiseBufRate = rate;
    return buf;
  }

  function trackNode(group, node) {
    if (group && node) group.nodes.push(node);
    return node;
  }

  function trackTimer(group, id, isInterval) {
    if (!group) return id;
    if (isInterval) group.intervals.add(id);
    else group.timeouts.add(id);
    return id;
  }

  function clearGroupTimers(group) {
    for (const id of group.timeouts) clearTimeout(id);
    for (const id of group.intervals) clearInterval(id);
    group.timeouts.clear();
    group.intervals.clear();
  }

  function disposeGroupImmediate(group) {
    if (!group || group.disposed) return;
    group.disposed = true;
    clearGroupTimers(group);
    if (group.disposeTimer != null) {
      clearTimeout(group.disposeTimer);
      group.disposeTimer = null;
    }
    for (let i = group.nodes.length - 1; i >= 0; i--) {
      const node = group.nodes[i];
      safeStop(node);
      safeDisconnect(node);
    }
    group.nodes.length = 0;
    retiringGroups.delete(group);
    if (activeGroup === group) activeGroup = null;
  }

  function retireGroup(group, immediate) {
    if (!group || group.disposed) return;
    clearGroupTimers(group);
    if (activeGroup === group) activeGroup = null;

    if (immediate || !isRunning(group.ctx)) {
      disposeGroupImmediate(group);
      return;
    }

    retiringGroups.add(group);
    const now = group.ctx.currentTime || 0;
    if (group.master) {
      safeRamp(group.master.gain, 0.0001, now + FADE_OUT_SEC, false, now);
    }
    if (group.disposeTimer != null) clearTimeout(group.disposeTimer);
    group.disposeTimer = setTimeout(() => {
      disposeGroupImmediate(group);
    }, CLEANUP_DELAY_MS);
    if (group.disposeTimer && typeof group.disposeTimer.unref === 'function') {
      group.disposeTimer.unref();
    }

    // Prevent runaway overlap during rapid scene thrashing.
    if (retiringGroups.size > 2) {
      const oldest = retiringGroups.values().next().value;
      if (oldest && oldest !== group) disposeGroupImmediate(oldest);
    }
  }

  function disposeAllGroupsImmediate() {
    if (activeGroup) disposeGroupImmediate(activeGroup);
    for (const g of Array.from(retiringGroups)) disposeGroupImmediate(g);
  }

  function createLoopNoise(group, ac, dest, filterType, freq, q, gainValue, lfoFreq, lfoDepth) {
    const src = trackNode(group, ac.createBufferSource());
    src.buffer = getNoiseBuffer(ac);
    src.loop = true;

    const flt = trackNode(group, ac.createBiquadFilter());
    flt.type = filterType;
    if (flt.frequency) flt.frequency.value = freq;
    if (flt.Q) flt.Q.value = q;

    const g = trackNode(group, ac.createGain());
    safeParamValue(g.gain, gainValue, ac.currentTime || 0);

    if (lfoFreq && lfoDepth) {
      const lfo = trackNode(group, ac.createOscillator());
      const lg = trackNode(group, ac.createGain());
      lfo.type = 'sine';
      safeParamValue(lfo.frequency, lfoFreq, ac.currentTime || 0);
      safeParamValue(lg.gain, lfoDepth, ac.currentTime || 0);
      lfo.connect(lg);
      lg.connect(flt.frequency);
      safeCall(() => lfo.start(ac.currentTime || 0));
    }

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    safeCall(() => src.start(ac.currentTime || 0));
    return { src, flt, g };
  }

  function playTransientTone(ac, dest, f0, f1, len, delay, type, vol) {
    if (!isRunning(ac) || !Number.isFinite(vol) || vol <= 0.0001 || !Number.isFinite(len) || len <= 0) return null;
    const t0 = (ac.currentTime || 0) + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    const startF = Math.max(30, f0);
    const endF = Math.max(30, f1);
    safeParamValue(osc.frequency, startF, t0);
    if (endF !== startF && osc.frequency && typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
      safeCall(() => osc.frequency.exponentialRampToValueAtTime(endF, t0 + len));
    }
    safeParamValue(g.gain, 0.0001, t0);
    if (g.gain && typeof g.gain.exponentialRampToValueAtTime === 'function') {
      safeCall(() => g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.012, len * 0.25)));
      safeCall(() => g.gain.exponentialRampToValueAtTime(0.0001, t0 + len));
    }
    osc.connect(g);
    g.connect(dest);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(g);
    };
    safeCall(() => osc.start(t0));
    safeCall(() => osc.stop(t0 + len + 0.02));
    return osc;
  }

  function playTransientNoise(ac, dest, len, delay, filterType, freq0, freq1, q, vol) {
    if (!isRunning(ac) || !Number.isFinite(vol) || vol <= 0.0001 || !Number.isFinite(len) || len <= 0) return null;
    const t0 = (ac.currentTime || 0) + (delay || 0);
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);
    const flt = ac.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    if (flt.Q) flt.Q.value = q || 1.2;
    const startF = Math.max(50, freq0);
    const endF = Math.max(50, freq1);
    safeParamValue(flt.frequency, startF, t0);
    if (endF !== startF && flt.frequency && typeof flt.frequency.exponentialRampToValueAtTime === 'function') {
      safeCall(() => flt.frequency.exponentialRampToValueAtTime(endF, t0 + len));
    }
    const g = ac.createGain();
    safeParamValue(g.gain, 0.0001, t0);
    if (g.gain && typeof g.gain.linearRampToValueAtTime === 'function') {
      safeCall(() => g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.03, len * 0.28)));
    }
    if (g.gain && typeof g.gain.exponentialRampToValueAtTime === 'function') {
      safeCall(() => g.gain.exponentialRampToValueAtTime(0.0001, t0 + len));
    }
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.onended = () => {
      safeDisconnect(src);
      safeDisconnect(flt);
      safeDisconnect(g);
    };
    const offset = Math.random() * 0.4;
    safeCall(() => src.start(t0, offset, len + 0.025));
    safeCall(() => src.stop(t0 + len + 0.025));
    return src;
  }

  function scheduleLoop(group, minMs, maxMs, fn) {
    function later(delay) {
      const id=setTimeout(()=>{
        group.timeouts.delete(id);
        if(group.disposed||activeGroup!==group)return;
        if(isRunning(group.ctx))safeCall(fn);
        later(minMs+Math.random()*(maxMs-minMs));
      },delay);
      if(id&&typeof id.unref==='function')id.unref();
      trackTimer(group,id,false);
    }
    later(minMs*.65+Math.random()*(maxMs-minMs)*.5);
  }

  function distantCluck(ac, dest) {
    const bLevel = channelLevel('birds');
    if (bLevel <= 0) return;
    const base = 520 + Math.random() * 210;
    playTransientTone(ac, dest, base, base * 0.48, 0.085, 0, 'triangle', 0.028 * bLevel);
    playTransientTone(ac, dest, base * 0.86, base * 0.4, 0.11, 0.09, 'triangle', 0.022 * bLevel);
  }

  function distantMeadowBird(ac, dest) {
    const bLevel = channelLevel('birds');
    if (bLevel <= 0) return;
    const f = 1480 + Math.random() * 680;
    playTransientTone(ac, dest, f, f * 1.24, 0.09, 0, 'sine', 0.015 * bLevel);
    playTransientTone(ac, dest, f * 1.18, f * 0.94, 0.11, 0.12, 'sine', 0.013 * bLevel);
  }

  function cricketChirp(ac, dest) {
    const bLevel = channelLevel('birds');
    const vol = (0.008 + 0.012 * bLevel);
    const f = 3180 + Math.random() * 440;
    for (let i = 0; i < 3; i++) {
      playTransientTone(ac, dest, f, f * 0.985, 0.038, i * 0.056, 'sine', vol);
    }
  }

  // Small, irregular details sit over the longer stereo field recordings.
  // Each sound is attached to its location's fading master.
  function buildSceneGroup(scene, ac) {
    const master = ac.createGain();
    const t0 = ac.currentTime || 0;
    const targetVol = computeMasterAmbienceGain();
    safeParamValue(master.gain, 0.0001, t0);
    master.connect(ac.destination);

    const group = {
      scene,
      ctx: ac,
      master,
      nodes: [master],
      timeouts: new Set(),
      intervals: new Set(),
      crowdGains: [],
      birdGains: [],
      disposeTimer: null,
      disposed: false
    };

    const crowdScale = channelLevel('crowd');

    if (scene === 'title') {
      // Wind and the occasional distant cluck.
      createLoopNoise(group, ac, master, 'lowpass', 360, 0.7, 0.052, 0.09, 120);
      scheduleLoop(group, 5200, 9600, () => distantCluck(ac, master));
    } else if (scene === 'yard') {
      // Morning farm breeze + gentle meadow birdsong + cozy distant cluck.
      createLoopNoise(group, ac, master, 'lowpass', 430, 0.65, 0.055, 0.11, 160);
      createLoopNoise(group, ac, master, 'bandpass', 1120, 0.85, 0.011, 0.07, 260);
      scheduleLoop(group, 3400, 6800, () => {
        if (Math.random() < 0.56) distantCluck(ac, master);
        else distantMeadowBird(ac, master);
      });
    } else if (scene === 'grounds') {
      // A soft surf pulse, cloth snaps and scattered applause until the
      // Grounds recording is ready, or if a device cannot load it.
      createLoopNoise(group, ac, master, 'lowpass', 760, .51, .044, .15, 190);
      scheduleLoop(group, 2900, 5900, () => {
        playTransientNoise(ac, master, .21, 0, 'bandpass', 1380, 720, .84, .021);
        playTransientNoise(ac, master, .11, .15, 'bandpass', 900, 630, .97, .017);
      });
      scheduleLoop(group, 5300, 9600, () => {
        if (Math.random() < .5) return distantCluck(ac, master);
        for (let j = 0; j < 9; j++)
          playTransientNoise(ac, master, .085, j*.092+Math.random()*.06, 'bandpass', 1650, 830, .68, .034*channelLevel('crowd'));
      });
    } else if (scene === 'match') {
      // Cloth pennants and an occasional wooden gate rattle in the paddock.
      createLoopNoise(group, ac, master, 'lowpass', 360, .65, .038, .1, 160);
      scheduleLoop(group, 3400, 8700, () => {
        playTransientNoise(ac,master,.32,0,'bandpass',700,1250,1,.027);
        playTransientNoise(ac,master,.18,.24,'bandpass',1110,460,1,.018);
        if(Math.random()<.33)playTransientTone(ac,master,204,94,.084,.41,'triangle',.022);
      });
    } else if (scene === 'race') {
      // The music sets the pace. Dirt scuffs sit underneath the heat cues.
      const crowd=createLoopNoise(group,ac,master,'bandpass',780,1.1,.048*crowdScale,.19,190);
      group.crowdGains.push({node:crowd.g,base:.048});
      scheduleLoop(group, 800, 1540, () => {
        for(let i=0;i<4;i++)playTransientNoise(ac,master,.073,.115*i,'bandpass',830,270,1.3,.035);
      });
    } else if (scene === 'nest') {
      createLoopNoise(group,ac,master,'lowpass',280,.6,.024,.12,84);
      scheduleLoop(group,2600,6200,()=>{
        const v=.023*channelLevel('birds'),hz=1400+420*Math.random();
        playTransientTone(ac,master,hz,hz*1.45,.084,0,'sine',v);
        playTransientTone(ac,master,hz*1.28,hz,.102,.155,'sine',v*.73);
        playTransientNoise(ac,master,.25,.33,'bandpass',1550,1000,1,.012);
      });
    } else if (scene === 'club') {
      // A log shifts in the hearth.
      createLoopNoise(group,ac,master,'lowpass',245,.75,.04,.09,64);
      scheduleLoop(group,900,3500,()=>{
        playTransientNoise(ac,master,.065,0,'highpass',1480,830,.8,.018);
        playTransientNoise(ac,master,.11,.064,'bandpass',640,280,.9,.029);
      });
    } else if (scene === 'league') {
      // Paper score sheets turning over the fountain and the square.
      createLoopNoise(group,ac,master,'bandpass',1450,.8,.019,.23,250);
      scheduleLoop(group,4700,10300,()=>{
        playTransientNoise(ac,master,.24,0,'bandpass',1800,3300,1.4,.027);
        playTransientNoise(ac,master,.19,.19,'bandpass',2400,700,1.25,.018);
      });
    } else if (scene === 'fair') {
      // Warm fair-night lantern crickets and a gentle night breeze.
      createLoopNoise(group, ac, master, 'lowpass', 300, 0.7, 0.034, 0.08, 95);
      const crowd = createLoopNoise(group, ac, master, 'bandpass', 640, 1.2, 0.022 * crowdScale, 0.1, 120);
      group.crowdGains.push({ node: crowd.g, base: 0.022 });
      const cricketMin = isCalm() ? 1900 : 1200;
      const cricketMax = isCalm() ? 3100 : 2100;
      scheduleLoop(group, cricketMin, cricketMax, () => cricketChirp(ac, master));
    } else if (scene === 'market') {
      // Soft market murmur + occasional distant crate/bell/cluck textures.
      const m1 = createLoopNoise(group, ac, master, 'bandpass', 690, 1.25, 0.044 * crowdScale, 0.14, 150);
      const m2 = createLoopNoise(group, ac, master, 'bandpass', 1240, 1.5, 0.02 * crowdScale, 0.11, 210);
      group.crowdGains.push({ node: m1.g, base: 0.044 }, { node: m2.g, base: 0.02 });
      scheduleLoop(group, 3800, 7400, () => {
        const r = Math.random();
        if (r < 0.45 && channelLevel('birds') > 0) distantCluck(ac, master);
        else if (r < 0.78) {
          playTransientTone(ac, master, 240, 118, 0.06, 0, 'triangle', 0.02);
        } else {
          playTransientTone(ac, master, 987.77, 984, 0.28, 0, 'sine', 0.011);
        }
      });
    }

    safeRamp(master.gain, Math.max(0.0001, targetVol), t0 + FADE_IN_SEC, false, t0, 0.0001);
    return group;
  }

  function computeMasterAmbienceGain() {
    if (isMuted() || !isAmbienceEnabled() || isHidden() || desiredScene === 'silent') return 0;
    return channelLevel('ambienceVolume');
  }

  function pauseActiveBed(immediate) {
    if (activeGroup) retireGroup(activeGroup, immediate);
  }

  function syncAmbience() {
    const recorded = !!(C.score && typeof C.score.hasAmbience === 'function' && C.score.hasAmbience());
    const shouldPlay = desiredScene !== 'silent' && !isMuted() && isAmbienceEnabled() && !isHidden() && !recorded;
    const vol = computeMasterAmbienceGain();
    if (!shouldPlay || vol <= 0) {
      pauseActiveBed(false);
      return activeScene();
    }

    const Ctor = getAudioCtor();
    if (activeGroup && !activeGroup.disposed && activeGroup.scene === desiredScene &&
        isRunning(activeGroup.ctx) && (!cachedCtor || cachedCtor === Ctor)) {
      const now = activeGroup.ctx.currentTime || 0;
      safeRamp(activeGroup.master.gain, Math.max(0.0001, vol), now + 0.14, false, now);
      const crowdScale = channelLevel('crowd');
      for (const entry of activeGroup.crowdGains) {
        safeRamp(entry.node.gain, Math.max(0, entry.base * crowdScale), now + 0.14, false, now);
      }
      return activeGroup.scene;
    }

    const ac = ensureContext();
    if (!isRunning(ac)) {
      pauseActiveBed(true);
      if (ac && ac.state !== 'closed') bindStateChange(ac);
      return 'silent';
    }

    if (activeGroup) retireGroup(activeGroup, false);
    activeGroup = buildSceneGroup(desiredScene, ac);
    return activeGroup.scene;
  }

  function setScene(scene) {
    const normalized = SCENES.includes(scene) ? scene : 'silent';
    desiredScene = normalized;
    C.signatureAudio?.sync(normalized);
    if (normalized === 'silent') {
      pauseActiveBed(false);
      return 'silent';
    }
    return syncAmbience();
  }

  function stop() {
    desiredScene = 'silent';
    C.signatureAudio?.stop();
    disposeAllGroupsImmediate();
    for (const [id, removeEl] of Array.from(activeCheers.entries())) {
      clearTimeout(id);
      activeCheers.delete(id);
      safeCall(removeEl);
    }
  }

  function stinger(kind) {
    if (!STINGERS.includes(kind)) return false;
    if (isMuted() || isHidden()) return false;
    const vol = channelLevel('volume');
    if (vol <= 0) return false;
    const birds = channelLevel('birds');
    const crowd = channelLevel('crowd');
    if (kind === 'pet-chirp' && birds <= 0) return false;

    const ac = ensureContext();
    if (!isRunning(ac)) return false;

    const dest = ac.destination;
    const tone = (f0, f1, len, delay, type, amp) => playTransientTone(ac, dest, f0, f1, len, delay, type, amp * vol);
    const noise = (len, delay, type, f0, f1, q, amp) => playTransientNoise(ac, dest, len, delay, type, f0, f1, q, amp * vol);

    try {
      switch (kind) {
        case 'counter-clash':
          noise(0.11, 0, 'bandpass', 1900, 740, 2.1, 0.085);
          tone(220, 88, 0.11, 0, 'triangle', 0.11);
          tone(783.99, 768, 0.18, 0.02, 'triangle', 0.055);
          tone(587.33, 580, 0.24, 0.075, 'sine', 0.06);
          break;
        case 'signature-burst':
          noise(0.24, 0, 'bandpass', 620, 2400, 1.4, 0.07);
          tone(196, 98, 0.14, 0, 'triangle', 0.09);
          tone(523.25, 523.25, 0.18, 0.02, 'triangle', 0.06);
          tone(659.25, 659.25, 0.2, 0.075, 'triangle', 0.06);
          tone(783.99, 783.99, 0.24, 0.13, 'triangle', 0.055);
          tone(1046.5, 1052, 0.38, 0.185, 'sine', 0.065);
          break;
        case 'sprint-whoosh':
          noise(0.24, 0, 'bandpass', 320, 2350, 1.35, 0.085);
          noise(0.18, 0.12, 'bandpass', 1950, 620, 1.2, 0.055);
          tone(150, 76, 0.05, 0.03, 'triangle', 0.05);
          tone(162, 82, 0.05, 0.1, 'triangle', 0.045);
          break;
        case 'egg-crack':
          noise(0.032, 0, 'highpass', 1800, 2800, 1.2, 0.075);
          tone(420, 190, 0.04, 0, 'triangle', 0.055);
          noise(0.042, 0.11, 'highpass', 2100, 3200, 1.4, 0.085);
          noise(0.065, 0.145, 'bandpass', 2500, 1100, 1.6, 0.06);
          tone(920, 1180, 0.075, 0.19, 'sine', 0.035);
          break;
        case 'hatch-fanfare':
          tone(392.0, 392.0, 0.14, 0, 'triangle', 0.06);
          tone(493.88, 493.88, 0.14, 0.09, 'triangle', 0.06);
          tone(587.33, 587.33, 0.16, 0.18, 'triangle', 0.065);
          tone(783.99, 783.99, 0.34, 0.27, 'triangle', 0.075);
          tone(987.77, 987.77, 0.42, 0.29, 'sine', 0.04);
          if (birds > 0) {
            tone(1180, 1540, 0.085, 0.42, 'sine', 0.04 * birds);
            tone(1420, 1680, 0.09, 0.51, 'sine', 0.035 * birds);
          }
          break;
        case 'gavel-sold':
          tone(295, 102, 0.085, 0, 'triangle', 0.12);
          noise(0.04, 0, 'lowpass', 920, 340, 0.9, 0.075);
          tone(272, 92, 0.095, 0.12, 'triangle', 0.13);
          noise(0.045, 0.12, 'lowpass', 880, 320, 0.9, 0.08);
          tone(1318.51, 1312, 0.42, 0.21, 'sine', 0.055);
          tone(1975.53, 1966, 0.26, 0.21, 'sine', 0.025);
          if (crowd > 0) noise(0.28, 0.2, 'bandpass', 920, 1180, 1.3, 0.03 * crowd);
          break;
        case 'promotion-chime':
          tone(293.66, 293.66, 0.16, 0, 'triangle', 0.06);
          tone(369.99, 369.99, 0.16, 0.1, 'triangle', 0.06);
          tone(440.0, 440.0, 0.18, 0.2, 'triangle', 0.065);
          tone(587.33, 587.33, 0.36, 0.3, 'triangle', 0.07);
          tone(739.99, 739.99, 0.46, 0.36, 'sine', 0.05);
          tone(1174.66, 1170, 0.5, 0.36, 'sine', 0.025);
          break;
        case 'golden-egg': {
          const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
          notes.forEach((n, i) => {
            tone(n, n * 0.999, 0.34 + i * 0.04, i * 0.055, 'sine', 0.042);
            tone(n * 2, n * 1.996, 0.18, i * 0.055, 'sine', 0.014);
          });
          tone(261.63, 261.63, 0.55, 0, 'triangle', 0.032);
          break;
        }
        case 'pet-chirp':
          tone(1060, 1460, 0.075, 0, 'sine', 0.052 * birds);
          tone(1380, 1160, 0.065, 0.072, 'triangle', 0.038 * birds);
          tone(1240, 1660, 0.095, 0.135, 'sine', 0.046 * birds);
          break;
        case 'milestone-chime':
          tone(349.23, 349.23, 0.18, 0, 'triangle', 0.058);
          tone(440.0, 440.0, 0.2, 0.095, 'triangle', 0.056);
          tone(523.25, 523.25, 0.24, 0.19, 'triangle', 0.062);
          tone(698.46, 694, 0.44, 0.29, 'sine', 0.06);
          tone(1046.5, 1042, 0.28, 0.29, 'sine', 0.022);
          break;
        // The auction: a coin on the rail, and a wick pinched out.
        case 'bid-tick':
          noise(0.02, 0, 'bandpass', 2600, 1700, 1.8, 0.03);
          tone(1174.66, 1160, 0.07, 0, 'triangle', 0.028);
          break;
        case 'lamp-out':
          noise(0.2, 0, 'bandpass', 1250, 240, 0.9, 0.075);
          noise(0.34, 0.07, 'highpass', 3400, 2300, 0.7, 0.014);
          tone(176, 92, 0.13, 0, 'sine', 0.05);
          break;
      }
      return true;
    } catch {
      return false;
    }
  }

  function currentScene() {
    return desiredScene;
  }

  function activeScene() {
    if (!activeGroup || activeGroup.disposed) return 'silent';
    return activeGroup.scene;
  }

  function isPaused() {
    return desiredScene !== 'silent' && activeScene() === 'silent';
  }

  function activeNodeCount() {
    let total = activeGroup && !activeGroup.disposed ? activeGroup.nodes.length : 0;
    for (const g of retiringGroups) {
      if (!g.disposed) total += g.nodes.length;
    }
    return total;
  }

  // --- Visual juice helpers ---

  function normalizeClashKind(kind) {
    const raw = String(kind || 'whistle').toLowerCase().replace(/[^a-z0-9-]/g, '');
    return CLASH_KINDS.includes(raw) ? raw : 'whistle';
  }

  function clearExistingClash(container) {
    const prevTimer = clashTimers.get(container);
    if (prevTimer != null) {
      clearTimeout(prevTimer);
      clashTimers.delete(container);
    }
    if (typeof container.querySelectorAll === 'function') {
      const existing = container.querySelectorAll('.juice-clash');
      for (const node of existing) safeCall(() => node.remove());
    }
  }

  function clash(container, kind, title, detail) {
    if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }

    const safeKind = normalizeClashKind(kind);
    const calm = isCalm();

    clearExistingClash(container);

    const overlay = document.createElement('div');
    overlay.className = 'juice-clash juice-clash--' + safeKind + (calm ? ' is-calm' : '');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('data-kind', safeKind);
    overlay.setAttribute('data-calm', calm ? '1' : '0');

    const flash = document.createElement('div');
    flash.className = 'juice-flash';
    overlay.appendChild(flash);

    const banner = document.createElement('div');
    banner.className = 'juice-clash-banner';

    const titleEl = document.createElement('div');
    titleEl.className = 'juice-clash-title';
    titleEl.textContent = title ? String(title) : '';
    banner.appendChild(titleEl);

    if (detail) {
      const detailEl = document.createElement('div');
      detailEl.className = 'juice-clash-detail';
      detailEl.textContent = String(detail);
      banner.appendChild(detailEl);
    }

    if (!calm) {
      const sparks = document.createElement('div');
      sparks.className = 'juice-clash-sparks';
      for (let i = 0; i < 6; i++) {
        const dot = document.createElement('span');
        dot.className = 'juice-spark juice-spark--' + i;
        sparks.appendChild(dot);
      }
      overlay.appendChild(sparks);
    }

    overlay.appendChild(banner);
    if (typeof container.appendChild === 'function') container.appendChild(overlay);
    else if (typeof container.append === 'function') container.append(overlay);

    const durationMs = calm ? 760 : 1380;
    const cleanup = () => {
      const t = clashTimers.get(container);
      if (t === timerId) clashTimers.delete(container);
      safeCall(() => overlay.remove());
    };
    const timerId = setTimeout(cleanup, durationMs);
    if (timerId && typeof timerId.unref === 'function') timerId.unref();
    clashTimers.set(container, timerId);

    return overlay;
  }

  function cheer(el, birdName) {
    // Always trigger the gentle pet-chirp stinger (honors mute/volume/birds).
    stinger('pet-chirp');

    if (!el || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return null;
    }

    const calm = isCalm();
    const pop = document.createElement('div');
    pop.className = 'juice-cheer' + (calm ? ' is-calm' : '');
    pop.setAttribute('aria-hidden', 'true');
    pop.setAttribute('data-calm', calm ? '1' : '0');

    const heart = document.createElement('span');
    heart.className = 'juice-heart';
    heart.textContent = '♥';
    pop.appendChild(heart);

    if (birdName) {
      const tag = document.createElement('span');
      tag.className = 'juice-cheer-name';
      tag.textContent = String(birdName);
      pop.appendChild(tag);
    }

    if (!calm) {
      for (let i = 0; i < 4; i++) {
        const sp = document.createElement('span');
        sp.className = 'juice-cheer-spark juice-cheer-spark--' + i;
        sp.textContent = '✦';
        pop.appendChild(sp);
      }
    }

    let mountedOnBody = false;
    if (document.body && typeof el.getBoundingClientRect === 'function' && typeof document.body.appendChild === 'function') {
      try {
        const rect = el.getBoundingClientRect();
        if (rect && (rect.width > 0 || rect.height > 0)) {
          pop.classList.add('juice-cheer--fixed');
          pop.style.left = Math.round(rect.left + rect.width / 2) + 'px';
          pop.style.top = Math.round(rect.top + Math.min(rect.height * 0.35, 36)) + 'px';
          document.body.appendChild(pop);
          mountedOnBody = true;
        }
      } catch {}
    }

    if (!mountedOnBody) {
      if (typeof el.appendChild === 'function') el.appendChild(pop);
      else if (typeof el.append === 'function') el.append(pop);
    }

    const durationMs = calm ? 620 : 1080;
    const removePop = () => safeCall(() => pop.remove());
    const timerId = setTimeout(() => {
      activeCheers.delete(timerId);
      removePop();
    }, durationMs);
    if (timerId && typeof timerId.unref === 'function') timerId.unref();
    activeCheers.set(timerId, removePop);

    return pop;
  }

  C.soundscape = {
    context: ensureContext,
    scenes: SCENES,
    stingers: STINGERS,
    setScene,
    stinger,
    stop,
    sync: syncAmbience,
    currentScene,
    activeScene,
    isPaused,
    activeNodeCount
  };

  C.juice = {
    clashKinds: CLASH_KINDS,
    clash,
    cheer,
    isCalm
  };
})();
