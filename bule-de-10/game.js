/*
  Bule de 10 — input, loop, sound, UI, storage. Wires sim.js and art.js.
  One way to do each thing: move (finger, mouse, ←/→) aims; lift / click /
  Space / Enter / ↓ drops. Home, sound and grown-ups are buttons outside the jar.
*/
(function () {
  'use strict';
  var G = window.G, sim = G.sim, art = G.art;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $('stage'), ctx = canvas.getContext('2d');
  var endSign = $('end'), againBtn = $('again'), parents = $('parents'), live = $('live');
  var params = new URLSearchParams(location.search);
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- storage -----------------------------------------------------------
  var KEY = 'bule-de-10';
  var store = { best: 0, empties: 0, sound: true, rounds: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) store = Object.assign(store, JSON.parse(raw)); } catch (e) { /* private mode */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }

  // ---- state -------------------------------------------------------------
  function newSeed() { return (Math.random() * 4294967295) >>> 0 || 1; }
  var fixedSeed = params.has('seed') ? (parseInt(params.get('seed'), 10) >>> 0) : null;
  var s, fx, wantDrop = false, dragging = false, lastInput = 0, hintSeen = false, endShownAt = 0;

  function freshFx() {
    return { squash: {}, lost: [], rings: [], bits: [], rods: [], labels: [], shake: null, countBump: 0, endT: 0, hint: 0 };
  }
  function newRound(seed) {
    s = sim.create(seed === undefined ? (fixedSeed !== null ? fixedSeed : newSeed()) : seed);
    fx = freshFx();
    wantDrop = false; dragging = false;
    lastInput = nowS();
    endSign.hidden = true;
  }

  // ---- view --------------------------------------------------------------
  var view;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    view = art.layout(w, h, dpr);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { dragging = false; setTimeout(resize, 120); });

  // ---- sound -------------------------------------------------------------
  var ac = null, master = null;
  var PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
  function audioOn() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = store.sound ? 0.9 : 0;
    master.connect(ac.destination);
  }
  function tone(freq, dur, type, gain, toFreq, delay) {
    if (!ac || !store.sound) return;
    var t = ac.currentTime + (delay || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, gain) {
    if (!ac || !store.sound) return;
    var n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }
  var sfx = {
    drop: function () { tone(700, 0.08, 'sine', 0.05, 520); },
    land: function (v) { var f = 330 - v * 20; tone(f, 0.12, 'sine', 0.16, f * 0.6); },
    pop: function (chain, size) {
      var i = Math.min(PENTA.length - 1, (chain - 1) * 2 + (size === 3 ? 1 : 0));
      noise(0.05, 2200, 0.25);
      tone(PENTA[i], 0.3, 'triangle', 0.2);
      tone(PENTA[i] * 2, 0.18, 'sine', 0.06, null, 0.02);
      if (size === 3) tone(PENTA[Math.min(PENTA.length - 1, i + 2)], 0.3, 'triangle', 0.12, null, 0.07);
    },
    rod: function () { tone(1600, 0.035, 'square', 0.03); },
    lost: function () { tone(520, 0.55, 'sine', 0.07, 260); },
    end: function (empty) {
      var seq = empty ? [0, 2, 3, 5, 7, 8] : [0, 2, 3, 5];
      seq.forEach(function (n, k) { tone(PENTA[n], 0.35, 'triangle', 0.16, null, k * 0.11); });
    }
  };

  var soundBtn = $('sound');
  function syncSound() {
    soundBtn.setAttribute('aria-pressed', store.sound ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', store.sound ? 'Sunet pornit' : 'Sunet oprit');
    if (master) master.gain.value = store.sound ? 0.9 : 0;
  }
  soundBtn.addEventListener('click', function () { store.sound = !store.sound; save(); audioOn(); syncSound(); canvas.focus(); });
  syncSound();

  // ---- input -------------------------------------------------------------
  function nowS() { return performance.now() / 1000; }
  function aimAt(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    var p = art.toSim(view, clientX - r.left, clientY - r.top);
    s.aimX = sim.clampAim(s, p.x);
  }
  function touched() { lastInput = nowS(); hintSeen = true; fx.hint = 0; audioOn(); }
  function blocked() { return !endSign.hidden || parents.open; }

  canvas.addEventListener('pointerdown', function (e) {
    usedKeys = false;
    if (blocked() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    touched();
    dragging = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    aimAt(e.clientX, e.clientY);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (blocked()) return;
    if (dragging || e.pointerType === 'mouse') { aimAt(e.clientX, e.clientY); if (dragging) lastInput = nowS(); }
  });
  canvas.addEventListener('pointerup', function (e) {
    if (!dragging) return;
    dragging = false;
    if (blocked()) return;
    aimAt(e.clientX, e.clientY);
    wantDrop = true;
  });
  canvas.addEventListener('pointercancel', function () { dragging = false; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  var keys = { left: false, right: false }, usedKeys = false;
  window.addEventListener('keydown', function (e) {
    usedKeys = true;
    if (blocked()) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; touched(); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; touched(); e.preventDefault(); }
    else if (k === ' ' || k === 'Enter' || k === 'ArrowDown') {
      if (document.activeElement && document.activeElement !== canvas && document.activeElement !== document.body) return;
      if (!e.repeat) { touched(); wantDrop = true; }
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });
  window.addEventListener('blur', function () { keys.left = keys.right = false; dragging = false; });

  // ---- grown-ups dialog ---------------------------------------------------
  $('info').addEventListener('click', function () { dragging = false; parents.showModal(); });
  parents.addEventListener('close', function () { canvas.focus(); });
  $('restart').addEventListener('click', function () { parents.close(); newRound(); });
  $('resetBest').addEventListener('click', function () {
    store.best = 0; store.empties = 0; save();
    this.textContent = 'Record șters';
  });

  // ---- end sign ------------------------------------------------------------
  function zeci(n) { return n === 1 ? '1 zece' : n + (n >= 20 ? ' de zeci' : ' zeci'); }
  function bule(n) { return n === 1 ? '1 bulă' : n + (n >= 20 ? ' de bule' : ' bule'); }
  function showEnd() {
    var empty = s.bubbles.length === 0;
    var prevBest = store.best;
    store.rounds++;
    if (s.tens > store.best) store.best = s.tens;
    if (empty) store.empties++;
    save();
    $('endTitle').textContent = empty ? 'Borcan gol!' : 'Gata!';
    endSign.querySelector('.card').classList.toggle('win', empty);
    $('endTens').textContent = zeci(s.tens) + ' = ' + (s.tens * 10);
    var left = empty ? 'Toate bulele au făcut 10.'
      : (s.bubbles.length === 1 ? 'A rămas 1 bulă în borcan.' : 'Au rămas ' + bule(s.bubbles.length) + ' în borcan.');
    if (s.gold > 0) left += ' ' + (s.gold === 1 ? '1 lanț de aur!' : s.gold + ' lanțuri de aur!');
    $('endLeft').textContent = left;
    var best = s.tens > prevBest && store.rounds > 1 ? 'Record nou!' : 'Recordul tău: ' + zeci(store.best);
    if (store.empties > 0) best += ' · Borcane goale: ' + store.empties;
    $('endBest').textContent = best;
    endSign.hidden = false;
    endShownAt = nowS();
    againBtn.disabled = true;
    setTimeout(function () { againBtn.disabled = false; if (usedKeys) againBtn.focus(); }, 700);
    live.textContent = $('endTitle').textContent + ' ' + $('endTens').textContent + '. ' + left;
  }
  againBtn.addEventListener('click', function () {
    if (nowS() - endShownAt < 0.7) return;
    newRound();
    canvas.focus();
  });

  // ---- events from the sim -> effects ---------------------------------------
  var lastLive = 0;
  function handle(ev, now) {
    if (ev.k === 'drop') sfx.drop();
    else if (ev.k === 'land') { fx.squash[ev.id] = now; sfx.land(ev.v); }
    else if (ev.k === 'pop') {
      var cx = 0, cy = 0;
      ev.parts.forEach(function (p) {
        cx += p.x; cy += p.y;
        fx.rings.push({ x: p.x, y: p.y, r: p.r, gold: ev.gold, t0: now });
        var col = art.COL[p.v][0], n = reduceMotion ? 4 : 10;
        for (var i = 0; i < n; i++) {
          var a = Math.PI * 2 * i / n + Math.random() * 0.5, sp = 90 + Math.random() * 120;
          fx.bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, rot: a, spin: (Math.random() - 0.5) * 12, s: 5 + Math.random() * 5, c: col, life: 0.6 + Math.random() * 0.3, t0: now });
        }
      });
      cx /= ev.parts.length; cy /= ev.parts.length;
      var vals = ev.parts.map(function (p) { return p.v; }).sort(function (a, b) { return a - b; });
      var text = vals.join(' + ') + ' = 10';
      fx.labels.push({ text: text, x: Math.max(70, Math.min(sim.W - 70, cx)), y: Math.max(sim.LINE + 10, cy - 10), gold: ev.gold, t0: now });
      fx.rods.push({ x: cx - 21, y: cy, gold: ev.gold, t0: now + 0.18, dur: 0.6, arrived: false });
      if (ev.gold && !reduceMotion) fx.shake = { until: now + 0.15, len: 0.15, amp: 3 };
      sfx.pop(ev.chain, ev.parts.length);
      if (now - lastLive > 1) { live.textContent = text; lastLive = now; }
    } else if (ev.k === 'lost') {
      fx.lost.push({ v: ev.b.v, x: ev.b.x, y: ev.b.y, r: ev.b.r, t0: now });
      sfx.lost();
    } else if (ev.k === 'end') {
      fx.endT = now;
      sfx.end(s.bubbles.length === 0);
      setTimeout(showEnd, 1100);
    }
  }

  function updateFx(now) {
    fx.rods.forEach(function (R) {
      if (!R.arrived && now - R.t0 >= R.dur) { R.arrived = true; R.arrivedAt = now; fx.countBump = now; sfx.rod(); }
    });
    if (fx.bits.length > 200) fx.bits = fx.bits.slice(-200);
    fx.bits = fx.bits.filter(function (B) { return now - B.t0 < B.life; });
    fx.rings = fx.rings.filter(function (R) { return now - R.t0 < 0.4; });
    fx.labels = fx.labels.filter(function (L) { return now - L.t0 < 1.5; });
    fx.lost = fx.lost.filter(function (L) { return now - L.t0 < 1.4; });
    // wordless hint: after 3 s with no input before the first drop, a hand sweeps
    var want = (!hintSeen && s.drops === 0 && now - lastInput > 3 && endSign.hidden && !parents.open) ? 0.85 : 0;
    fx.hint += (want - fx.hint) * 0.08;
    if (fx.hint < 0.01) fx.hint = 0;
    if (fx.hint > 0.3) s.aimX = sim.clampAim(s, sim.W / 2 + Math.sin(now * 1.6) * 70);
  }

  // ---- loop --------------------------------------------------------------
  var acc = 0, last = 0, running = true;
  function frame(tms) {
    if (!running) return;
    var t = tms / 1000;
    var dt = last ? Math.min(0.1, t - last) : 0;
    last = t;
    acc += dt;
    var now = nowS();
    while (acc >= sim.DT) {
      if (keys.left || keys.right) s.aimX = sim.clampAim(s, s.aimX + (keys.right - keys.left) * 280 * sim.DT);
      var act = null;
      if (wantDrop && sim.canDrop(s)) { act = { drop: true }; wantDrop = false; }
      else if (wantDrop && (s.over || sim.current(s) === null)) wantDrop = false;
      sim.step(s, act);
      for (var i = 0; i < s.events.length; i++) handle(s.events[i], now);
      s.events.length = 0;
      acc -= sim.DT;
    }
    updateFx(now);
    art.render(ctx, s, view, fx, now);
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { running = false; dragging = false; keys.left = keys.right = false; }
    else if (!running) { running = true; last = 0; acc = 0; requestAnimationFrame(frame); }
  });

  // ---- boot --------------------------------------------------------------
  resize();
  newRound();
  if (document.fonts && document.fonts.load) document.fonts.load('900 24px Grandstander').catch(function () {});
  requestAnimationFrame(frame);
  canvas.focus({ preventScroll: true });

  // ?test=1: bots and checks, on screen and in the console
  if (params.get('test') === '1' && G.test) {
    var out = $('testOut');
    out.hidden = false; out.textContent = 'Rulez boții…\n';
    setTimeout(function () {
      var lines = [];
      var r = G.test.run({ seeds: parseInt(params.get('seeds'), 10) || 200, goodSeeds: 30, log: function (m) { lines.push(m); console.log(m); } });
      out.textContent = lines.join('\n') + '\n' + (r.ok ? 'ALL PASS' : 'SOME FAIL');
      window.__testResult = r.ok;
    }, 50);
  }

  // test hooks for automated playtests (read-only peeks plus the same inputs a child has)
  window.__bule = { state: function () { return s; }, view: function () { return view; } };
})();
