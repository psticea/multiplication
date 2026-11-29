/* Pașii lui Rex · sound, synthesized, built inside the first gesture. Never load-bearing. */
(function (root) {
'use strict';
const Rex = root.Rex = root.Rex || {};
Rex.Sound = (() => {
  let ctx = null, master = null, musicBus = null, sfxBus = null, on = true, started = false;
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 0.9 : 0.0001; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.13; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
    return true;
  }
  /* AudioContext starts suspended: resume it inside a real gesture or the first run is silent */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!started) { started = true; bed(); }
  }
  const now = () => ctx.currentTime;
  const midi = n => 261.63 * Math.pow(2, n / 12);

  function tone(freq, t0, dur, type, peak, glideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(t0, dur, peak, freq, q) {
    const len = Math.max(1, Math.ceil(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 420; f.Q.value = q || 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }
  /* a slow two-voice bed in the same key as the steps, mixed under everything */
  function bed() {
    if (!ctx) return;
    [0, 7].forEach((semi, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = midi(semi - 24) * (i ? 1.004 : 1);
      g.gain.value = 0.0;
      g.gain.linearRampToValueAtTime(0.5, now() + 3);
      lfo.frequency.value = 0.045 + i * 0.021; lg.gain.value = 0.24;
      lfo.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(musicBus);
      o.start(); lfo.start();
    });
  }
  function duck(amount, backS) {
    if (!musicBus) return;
    musicBus.gain.cancelScheduledValues(now());
    musicBus.gain.setTargetAtTime(amount, now(), 0.03);
    musicBus.gain.setTargetAtTime(0.13, now() + backS, 0.4);
  }
  const ok = () => ctx && on;

  return {
    unlock,
    get enabled() { return on; },
    set enabled(v) { on = v; if (ctx) master.gain.setTargetAtTime(v ? 0.9 : 0.0001, ctx.currentTime, 0.04); },
    /* each stone climbs a pentatonic scale, so a whole trail stays consonant */
    stomp(i) {
      if (!ok()) return;
      const t = now(), semi = PENTA[Math.min(i, PENTA.length - 1)];
      tone(midi(semi), t, 0.24, 'triangle', 0.18);
      tone(midi(semi + 12), t, 0.1, 'sine', 0.05);
      tone(150, t, 0.14, 'sine', 0.26, 62);
      noise(t, 0.11, 0.11, 300, 0.8);
    },
    hop() { if (!ok()) return; const t = now(); tone(330, t, 0.11, 'sine', 0.05, 540); noise(t, 0.07, 0.03, 1500, 1.4); },
    tick() { if (!ok()) return; tone(midi(19), now(), 0.045, 'square', 0.02); },
    dig() { if (!ok()) return; const t = now(); for (let i = 0; i < 3; i++) noise(t + i * 0.13, 0.11, 0.10, 260 + i * 50, 0.9); },
    hatch(combo) {
      if (!ok()) return;
      const t = now(), up = Math.min(7, Math.max(0, (combo || 1) - 1)) * 2;
      duck(0.05, 1.2);
      [0, 4, 7, 12, 16].forEach((s, i) => tone(midi(s + 12 + up), t + i * 0.06, 0.42, 'triangle', 0.16));
      noise(t + 0.02, 0.2, 0.08, 1900, 2.2);
      tone(midi(24 + up), t + 0.3, 0.5, 'sine', 0.08);
    },
    fossil() { if (!ok()) return; const t = now(); tone(midi(9), t, 0.12, 'triangle', 0.08); tone(midi(5), t + 0.1, 0.22, 'triangle', 0.07); },
    nope() { if (!ok()) return; const t = now(); tone(midi(2), t, 0.08, 'sine', 0.05); tone(midi(0), t + 0.07, 0.1, 'sine', 0.05); },
    crumble() { if (!ok()) return; const t = now(); noise(t, 0.35, 0.09, 180, 0.7); tone(90, t, 0.3, 'sine', 0.12, 50); },
    lost() { if (!ok()) return; const t = now(); [7, 4, 0].forEach((s, i) => tone(midi(s), t + i * 0.12, 0.26, 'sine', 0.07)); },
    golden() {
      if (!ok()) return;
      const t = now(); duck(0.03, 2.6);
      [0, 4, 7, 12, 16, 19, 24, 28].forEach((s, i) => tone(midi(s + 5), t + i * 0.07, 0.7, 'triangle', 0.12));
      tone(midi(36), t + 0.55, 0.9, 'sine', 0.05);
    },
    parade(i) { if (!ok()) return; tone(midi(PENTA[i % PENTA.length] + 12), now(), 0.14, 'triangle', 0.08); },
    fanfare() {
      if (!ok()) return;
      const t = now(); duck(0.04, 2.0);
      [0, 7, 12, 16, 19, 24].forEach((s, i) => tone(midi(s), t + i * 0.085, 0.62, 'triangle', 0.14));
    },
    page() { if (!ok()) return; const t = now(); noise(t, 0.4, 0.06, 2400, 0.6); tone(220, t, 0.35, 'sine', 0.03, 440); },
  };
})();
})(window);
