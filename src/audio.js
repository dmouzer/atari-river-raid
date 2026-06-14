(function () {
  'use strict';
  window.RR = window.RR || {};
  const RR = window.RR;
  let ctx = null, engineOsc = null, engineGain = null, muted = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }
  function resume() { const c = ensureCtx(); if (c && c.state === 'suspended') c.resume(); startEngine(); }

  function blip(freq, dur, type, vol) {
    const c = ensureCtx(); if (!c || muted) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  function shoot() { blip(880, 0.08, 'square', 0.15); }

  function explosion() {
    const c = ensureCtx(); if (!c || muted) return;
    const dur = 0.35, n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = 0.4;
    src.connect(g).connect(c.destination); src.start();
  }

  function startEngine() {
    const c = ensureCtx(); if (!c || engineOsc) return;
    engineOsc = c.createOscillator(); engineGain = c.createGain();
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 70;
    engineGain.gain.value = muted ? 0 : 0.05;
    engineOsc.connect(engineGain).connect(c.destination); engineOsc.start();
  }
  function setEngine(scroll, cfg) {
    if (!engineOsc) return;
    const k = cfg ? (scroll - cfg.SCROLL_MIN) / (cfg.SCROLL_MAX - cfg.SCROLL_MIN) : 0;
    engineOsc.frequency.value = 55 + Math.max(0, Math.min(1, k)) * 60;
    engineGain.gain.value = muted ? 0 : (scroll <= 0 ? 0 : 0.05);
  }
  function lowFuel() { blip(440, 0.15, 'triangle', 0.18); }
  function toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = muted ? 0 : 0.05; return muted; }
  function isMuted() { return muted; }

  RR.audio = { resume, shoot, explosion, setEngine, lowFuel, toggleMute, isMuted };
})();
