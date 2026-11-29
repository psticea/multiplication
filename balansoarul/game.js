/*
  Balansoarul — input, act timeline, plank spring, sound, UI, storage.
  Wires sim.js and art.js.

  One way to do each thing: press anywhere and drag; the animal follows the
  finger and lands where the finger lifts over a seat (lift elsewhere puts it
  back). Pressing on a waiting animal picks that one. Keyboard: ←/→ choose a
  seat, ↑/↓ choose the animal, Enter/Space place, Esc put back.
*/
(function () {
  'use strict';
  var G = window.G, sim = G.sim, art = G.art, A = G.animals;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $('stage'), ctx = canvas.getContext('2d');
  var endSign = $('end'), againBtn = $('again'), parents = $('parents'), live = $('live');
  var params = new URLSearchParams(location.search);
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- storage -----------------------------------------------------------
  var KEY = 'balansoarul';
  var store = { best: 0, shows: 0, perfect: 0, stage: 0, sound: true };
  try { var raw = localStorage.getItem(KEY); if (raw) store = Object.assign(store, JSON.parse(raw)); } catch (e) { /* private mode */ }
  store.stage = Math.max(0, Math.min(2, store.stage | 0));
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }

  // ---- state -------------------------------------------------------------
  function newSeed() { return (Math.random() * 4294967295) >>> 0 || 1; }
  var fixedSeed = params.has('seed') ? (parseInt(params.get('seed'), 10) >>> 0) : null;
  var s, fx, tasks = [], endShownAt = 0, lastInput = 0, usedKeys = false;

  function nowS() { return performance.now() / 1000; }
  function later(delay, fn) { tasks.push({ at: nowS() + delay, fn: fn }); }

  function freshFx() {
    return {
      th: 0, vel: 0, shownL: 0, shownR: 0, bumpL: 0, bumpR: 0,
      hidden: {}, hops: {}, squash: {}, chips: [], stars: [], confetti: [],
      track: [], trackBump: [], shownAct: 0,
      msg: null, levelGlow: 0, cheer: 0, cheerIds: {}, trumpet: 0,
      trapeze: null, intro: 0, introPending: true,
      sel: null, drag: null, snap: null, cursorHeld: null,
      help: store.stage === 0, doomed: false, idle: 0, hint: 0, hintPath: null,
      busyUntil: 0, placedAny: false
    };
  }
  function newShow() {
    tasks = [];
    s = sim.create(fixedSeed !== null ? fixedSeed : newSeed(), store.stage);
    fx = freshFx();
    endSign.hidden = true;
    lastInput = nowS();
    drainEvents();
  }

  // ---- view --------------------------------------------------------------
  var view, probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
  document.body.appendChild(probe);
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var cs = getComputedStyle(probe);
    view = art.layout(w, h, dpr, parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0);
  }
  window.addEventListener('resize', function () { cancelHold(); resize(); });
  window.addEventListener('orientationchange', function () { cancelHold(); setTimeout(resize, 120); });

  // ---- sound -------------------------------------------------------------
  var ac = null, master = null;
  var NOTE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
  function audioOn() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = store.sound ? 0.85 : 0;
    master.connect(ac.destination);
  }
  function tone(freq, dur, type, gain, toFreq, delay, vib) {
    if (!ac || !store.sound) return;
    var t = ac.currentTime + (delay || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    if (vib) {
      var l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = vib; lg.gain.value = freq * 0.03;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, freq, gain, type, delay, q) {
    if (!ac || !store.sound) return;
    var t = ac.currentTime + (delay || 0);
    var n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1; g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }
  var sfx = {
    pick: function () { tone(420, 0.09, 'sine', 0.08, 640); },
    select: function () { tone(660, 0.07, 'triangle', 0.07); },
    back: function () { tone(500, 0.12, 'sine', 0.06, 320); },
    land: function (w) {
      var f = Math.max(70, 250 - w * 16);
      tone(f, 0.18, 'sine', 0.22, f * 0.55);
      noise(0.07, 600 - w * 20, 0.12 + w * 0.02, 'lowpass');
      tone(880 - w * 40, 0.06, 'triangle', 0.035, null, 0.01);
    },
    creak: function (amt) { tone(110, 0.28, 'sawtooth', Math.min(0.05, 0.015 + amt * 0.06), 82); },
    tick: function (side) { tone(side === 'L' ? 1046 : 1318, 0.05, 'triangle', 0.07); },
    level: function () {
      noise(1.1, 7000, 0.12, 'highpass');
      [0, 2, 4, 7].forEach(function (n, i) { tone(NOTE[Math.min(8, n + 1)], 0.32, 'triangle', 0.13, null, 0.05 + i * 0.09); });
      noise(1.2, 1400, 0.05, 'bandpass', 0.15, 0.6);
    },
    miss: function () { tone(392, 0.2, 'triangle', 0.08); tone(349, 0.32, 'triangle', 0.08, null, 0.16); },
    whoosh: function () { noise(0.6, 900, 0.09, 'bandpass', 0, 0.7); },
    monkey: function () { tone(900, 0.1, 'square', 0.035, 1300); tone(950, 0.12, 'square', 0.035, 1500, 0.14); },
    trumpet: function () {
      tone(233, 0.7, 'sawtooth', 0.07, 349, 0, 6);
      tone(466, 0.6, 'sawtooth', 0.025, 698, 0.02, 6);
    },
    roll: function (dur) { for (var i = 0; i < dur * 22; i++) noise(0.05, 260, 0.05 + 0.04 * i / (dur * 22), 'lowpass', i / 22); },
    fanfare: function (perfect) {
      var seq = perfect ? [0, 2, 4, 7, 4, 7, 8] : [0, 2, 4, 7];
      seq.forEach(function (n, i) { tone(NOTE[n], 0.3, 'triangle', 0.13, null, i * 0.12); });
    }
  };

  var soundBtn = $('sound');
  function syncSound() {
    soundBtn.setAttribute('aria-pressed', store.sound ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', store.sound ? 'Sunet pornit' : 'Sunet oprit');
    if (master) master.gain.value = store.sound ? 0.85 : 0;
  }
  soundBtn.addEventListener('click', function () { store.sound = !store.sound; save(); audioOn(); syncSound(); canvas.focus(); });
  syncSound();

  // ---- the act timeline -----------------------------------------------------
  function landedTotals() {
    var L = 0, R = 0;
    ['L', 'R'].forEach(function (side) {
      for (var d = 0; d < sim.SEATS; d++) {
        s.seats[side][d].forEach(function (a) {
          if (fx.hidden[a.id] || fx.hops[a.id]) return;
          if (side === 'L') L += a.w * (d + 1); else R += a.w * (d + 1);
        });
      }
    });
    return { L: L, R: R };
  }
  function readNumPos(side) {
    var rs = view.rs;
    return { x: view.readX + (side === 'L' ? -1 : 1) * (116 - 47) * rs, y: view.readY };
  }
  function setMsg(text, dur, gold) { fx.msg = { text: text, t0: nowS(), until: nowS() + dur, gold: !!gold }; }
  function say(text) { live.textContent = text; }

  function drainEvents() {
    var evs = s.events.slice();
    s.events.length = 0;
    var evalAt = null;
    evs.forEach(function (ev) {
      if (ev.k === 'place') onPlace(ev);
      else if (ev.k === 'actEnd') evalAt = scheduleActEnd(ev);
      else if (ev.k === 'act') scheduleAct(ev, evalAt);
      else if (ev.k === 'end') scheduleEnd(evalAt);
    });
  }

  var pendingFrom = null;   // where the placed animal starts its hop (stage units) and its scale
  function onPlace(ev) {
    var now = nowS();
    var from = pendingFrom || { x: art.seatX(ev.side, ev.seat), y: -120, sc: art.AS };
    pendingFrom = null;
    fx.hops[ev.id] = { from: from, t0: now, dur: 0.3, arc: 26, sc: from.sc || 1 };
    fx.placedAny = true;
    later(0.3, function () { land(ev.id, ev.w, ev.side, ev.seat, ev.kind); });
  }

  function land(id, w, side, seat, kind) {
    var now = nowS();
    var before = landedTotals();
    delete fx.hops[id];
    fx.squash[id] = now;
    sfx.land(w);
    var after = landedTotals();
    var jump = Math.abs(art.angleFor(after.L - after.R) - art.angleFor(before.L - before.R));
    if (jump > 0.03) sfx.creak(jump);
    // the product flies to its side of the readout
    var a = art.heldAnimal(s, id, true);
    var sp = a ? art.seatStage(s, side, seat, s.seats[side][seat - 1].indexOf(a), fx.th) : { x: 0, y: 0 };
    var scr = art.toScreen(view, sp.x, sp.y - (A.SPEC[kind] ? A.SPEC[kind].h * art.AS : 30));
    var prod = w * seat;
    fx.chips.push({ text: w + ' × ' + seat + ' = ' + prod, side: side, from: scr, to: readNumPos(side), t0: now, dur: 0.55 });
    later(0.55, function () {
      if (side === 'L') { fx.shownL += prod; fx.bumpL = nowS(); } else { fx.shownR += prod; fx.bumpR = nowS(); }
      sfx.tick(side);
      say('Stânga ' + fx.shownL + ', dreapta ' + fx.shownR + '.');
    });
  }

  function scheduleActEnd(ev) {
    var delay = 0.3 + 0.55 + 0.35;
    later(delay, function () { actResult(ev); });
    return delay;
  }

  function missing(L, R) {
    var d = Math.abs(L - R), side = L < R ? 'stânga' : 'dreapta';
    return (d === 1 ? 'Lipsește 1 în ' : 'Lipsesc ' + d + ' în ') + side;
  }

  function actResult(ev) {
    var now = nowS();
    if (ev.level) {
      fx.levelGlow = now;
      fx.cheer = now;
      fx.cheerIds = {};
      ['L', 'R'].forEach(function (side) { s.seats[side].forEach(function (st) { st.forEach(function (a) { fx.cheerIds[a.id] = 1; }); }); });
      if (ev.act === sim.ACTS - 1) { fx.trumpet = now; sfx.trumpet(); }
      sfx.level();
      confetti(now);
      fx.stars.push({ act: ev.act, from: { x: view.readX, y: view.readY }, t0: now + 0.2 });
      later(0.9, function () { fx.track[ev.act] = true; fx.trackBump[ev.act] = nowS(); sfx.select(); });
      setMsg('Drept! ' + ev.L + ' = ' + ev.R, 1.6, true);
      say('Drept! ' + ev.L + ' egal cu ' + ev.R + '. O stea.');
    } else {
      fx.track[ev.act] = false;
      sfx.miss();
      var m = missing(ev.L, ev.R);
      setMsg(m, 2.6);
      say(m + '.');
    }
  }

  function confetti(now) {
    var cols = [A.GOLD, '#ef7d5f', '#5aa9e6', '#38bfa4', '#f8f1e0', '#e24a6b'];
    var n = reduceMotion ? 18 : 70;
    for (var i = 0; i < n; i++) {
      fx.confetti.push({
        x: Math.random() * view.cssW, y: -20 - Math.random() * 120, vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
        rot: Math.random() * 6, spin: (Math.random() - 0.5) * 8, flip: 3 + Math.random() * 6, wob: 2 + Math.random() * 3, ph: Math.random() * 6,
        s: 7 + Math.random() * 6, col: cols[i % cols.length], life: 2.2 + Math.random() * 0.8, t0: now + Math.random() * 0.25
      });
    }
  }

  function scheduleAct(ev, evalAt) {
    fx.introPending = true;
    if (ev.guest) fx.hidden[ev.guest.id] = true;
    var wait = evalAt === null ? 0.25 : evalAt + (s.stars[ev.act - 1] ? 1.6 : 1.9);
    fx.busyUntil = Infinity;
    later(wait, function () { introAct(ev); });
  }

  function introAct(ev) {
    var now = nowS();
    fx.introPending = false;
    fx.intro = now;
    fx.shownAct = ev.act;
    fx.doomed = false;
    fx.sel = s.cur.length ? s.cur[0].id : null;
    lastInput = now;
    var ready = 0.75;
    if (ev.act === 0) setMsg('Fă balansoarul drept!', 4.5);
    if (ev.act === sim.ACTS - 1) {
      setMsg('Marele final: elefantul!', 2.8);
      sfx.roll(0.8);
      later(0.85, function () { sfx.trumpet(); fx.trumpet = nowS(); });
      say('Marele final: elefantul, 10, și ' + (s.cur.length - 1 === 1 ? 'un animal.' : (s.cur.length - 1) + ' animale.'));
    } else {
      say('Numărul ' + (ev.act + 1) + ': ' + s.cur.map(function (a) { return A.NAME[a.kind] + ' ' + a.w; }).join(' și ') + '.');
    }
    if (ev.guest) {
      var g = ev.guest;
      later(0.5, function () {
        var gi = s.seats[g.side][g.seat - 1].findIndex(function (a) { return a.id === g.id; });
        fx.trapeze = { t0: nowS(), side: g.side, seat: g.seat, idx: gi, id: g.id };
        sfx.whoosh();
        later(0.9, function () {
          var T = fx.trapeze;
          var seatP = art.seatStage(s, g.side, g.seat, gi, fx.th);
          delete fx.hidden[g.id];
          fx.hops[g.id] = { from: { x: seatP.x + (g.side === 'L' ? 30 : -30), y: seatP.y - 60 + 44 * art.AS }, t0: nowS(), dur: 0.32, arc: 8, sc: art.AS };
          sfx.monkey();
          later(0.32, function () { land(g.id, sim.MONKEY, g.side, g.seat, 'monkey'); });
          setMsg('Hop! A venit maimuța.', 2.2);
          later(0.9, function () { if (fx.trapeze === T) fx.trapeze = null; });
        });
      });
      ready = 0.5 + 0.9 + 0.32 + 0.6;
    }
    fx.busyUntil = now + ready;
  }

  function scheduleEnd(evalAt) {
    fx.busyUntil = Infinity;
    later((evalAt || 0) + 2.4, showEnd);
  }

  // ---- end sign ------------------------------------------------------------
  var STAR_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8 6.2 20.1l1.4-6.4L2.7 9.3l6.5-.7z" fill="F" stroke="#241d15" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  function sideEq(entries) { return entries.map(function (e) { return e.w + ' × ' + e.seat; }).join(' + '); }
  function bestEquation() {
    // the last act that started level and ended level: its own animals balance
    for (var act = sim.ACTS - 1; act >= 0; act--) {
      if (!s.stars[act]) continue;
      var L = [], R = [];
      ['L', 'R'].forEach(function (side) {
        for (var d = 0; d < sim.SEATS; d++) s.seats[side][d].forEach(function (a) { if (a.act === act) (side === 'L' ? L : R).push({ w: a.w, seat: d + 1 }); });
      });
      var sumL = L.reduce(function (x, e) { return x + e.w * e.seat; }, 0), sumR = R.reduce(function (x, e) { return x + e.w * e.seat; }, 0);
      if (sumL === sumR && L.length && R.length) return sideEq(L) + ' = ' + sideEq(R);
    }
    return '';
  }
  function showEnd() {
    var n = sim.starCount(s), prevBest = store.best;
    store.shows++;
    if (n > store.best) store.best = n;
    if (n === sim.ACTS) store.perfect++;
    var oldStage = store.stage, next = '';
    if (n >= 5 && store.stage < 2) store.stage++;
    else if (n <= 2 && store.stage > 0) store.stage--;
    if (store.stage > oldStage) next = store.stage === 1 ? 'Data viitoare: rezultatul înmulțirii stă ascuns.' : 'Data viitoare: maimuța vine mai des.';
    else if (store.stage < oldStage) next = 'Data viitoare: cu puțin ajutor.';
    save();
    $('endTitle').textContent = n === sim.ACTS ? 'Spectacol perfect!' : n >= 3 ? 'Bravo!' : 'Gata spectacolul!';
    endSign.querySelector('.card').classList.toggle('win', n === sim.ACTS);
    $('endStars').innerHTML = s.stars.map(function (x) { return STAR_SVG.replace('F', x ? '#f2b707' : '#cfc6b4'); }).join('');
    $('endCount').textContent = n === 1 ? '1 număr drept din ' + sim.ACTS : n + ' numere drepte din ' + sim.ACTS;
    $('endEq').textContent = bestEquation();
    var best = n > prevBest && store.shows > 1 ? 'Record nou!' : 'Recordul tău: ' + store.best + ' din ' + sim.ACTS;
    $('endBest').textContent = best;
    $('endNext').textContent = next;
    endSign.hidden = false;
    endShownAt = nowS();
    againBtn.disabled = true;
    setTimeout(function () { againBtn.disabled = false; if (usedKeys) againBtn.focus(); }, 700);
    sfx.fanfare(n === sim.ACTS);
    say($('endTitle').textContent + ' ' + $('endCount').textContent + '. ' + $('endEq').textContent);
  }
  againBtn.addEventListener('click', function () {
    if (nowS() - endShownAt < 0.7) return;
    newShow();
    canvas.focus();
  });

  // ---- input ---------------------------------------------------------------
  function blocked() { return !endSign.hidden || parents.open; }
  function ready() { return !blocked() && !fx.introPending && nowS() >= fx.busyUntil && !s.over && s.cur.length > 0; }
  function touched() { lastInput = nowS(); fx.hint = 0; audioOn(); }

  function podHit(px, py) {
    var slots = art.podSlots(view, s.cur.length, s.cur.length && s.cur[0].kind === 'elephant');
    for (var i = 0; i < slots.length; i++) {
      var sl = slots[i], a = s.cur[i], h = A.SPEC[a.kind].h * sl.sc;
      if (Math.abs(px - sl.x) < Math.max(sl.drumW * 0.75, 36) && py > sl.floor - sl.drumH - h - 16 && py < sl.floor + 14) return a;
    }
    return null;
  }

  function snapFor(fx0, fy0) {
    var p = art.toStage(view, fx0, fy0);
    if (p.y < -300 || p.y > 80 || Math.abs(p.x) > art.HALF + 34 || Math.abs(p.x) < 22) return null;
    var best = null, bd = Infinity;
    ['L', 'R'].forEach(function (side) {
      for (var d = 1; d <= sim.SEATS; d++) {
        var sp = art.seatStage(s, side, d, s.seats[side][d - 1].length, fx.th);
        var dx = Math.abs(p.x - sp.x);
        if (dx < bd) { bd = dx; best = { side: side, seat: d }; }
      }
    });
    if (!best || bd > 30 || !sim.canPlace(s, best.side, best.seat)) return null;
    return best;
  }

  var pointerId = null, downAt = null;
  canvas.addEventListener('pointerdown', function (e) {
    usedKeys = false;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    touched();
    if (!ready() || fx.drag) return;
    var a = podHit(e.clientX, e.clientY) || art.heldAnimal(s, fx.sel);
    if (!a) return;
    fx.cursorHeld = null;
    pointerId = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var off = e.pointerType === 'mouse' ? 12 : 58;
    fx.drag = { id: a.id, x: e.clientX, y: e.clientY - off, vx: 0, off: off, lastX: e.clientX, lastT: nowS(), fromPod: !!podHit(e.clientX, e.clientY), moved: 0 };
    downAt = { x: e.clientX, y: e.clientY };
    fx.snap = snapFor(fx.drag.x, fx.drag.y);
    canvas.classList.add('dragging');
    sfx.pick();
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!fx.drag || e.pointerId !== pointerId) return;
    var t = nowS(), D = fx.drag;
    var dt = Math.max(0.008, t - D.lastT);
    D.vx = D.vx * 0.7 + ((e.clientX - D.lastX) / dt) * 0.3;
    D.lastX = e.clientX; D.lastT = t;
    D.x = e.clientX; D.y = e.clientY - D.off;
    D.moved = Math.max(D.moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
    fx.snap = snapFor(D.x, D.y);
    lastInput = t;
  });
  function release(e, cancel) {
    if (!fx.drag || (e && e.pointerId !== pointerId)) return;
    var D = fx.drag;
    canvas.classList.remove('dragging');
    pointerId = null;
    if (e && !cancel) { D.x = e.clientX; D.y = e.clientY - D.off; fx.snap = snapFor(D.x, D.y); }
    if (!cancel && fx.snap && ready()) {
      var p = art.toStage(view, D.x, D.y);
      place(D.id, fx.snap.side, fx.snap.seat, { x: p.x, y: p.y, sc: 1.25 });
    } else {
      // a tap on a waiting animal chooses it; anything else puts it back
      if (!cancel && D.fromPod && D.moved < 12) { fx.sel = D.id; sfx.select(); }
      else sfx.back();
      fx.drag = null; fx.snap = null;
    }
  }
  canvas.addEventListener('pointerup', function (e) { release(e, false); });
  canvas.addEventListener('pointercancel', function (e) { release(e, true); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function cancelHold() {
    if (fx && fx.drag) { canvas.classList.remove('dragging'); pointerId = null; fx.drag = null; }
    if (fx) { fx.snap = null; fx.cursorHeld = null; }
  }

  function place(id, side, seat, from) {
    pendingFrom = from;
    var ok = sim.place(s, side, seat, id);
    fx.drag = null; fx.snap = null; fx.cursorHeld = null;
    if (!ok) { pendingFrom = null; return; }
    drainEvents();
    if (fx.busyUntil !== Infinity) fx.busyUntil = Math.max(fx.busyUntil, nowS() + 0.32);
    if (!fx.introPending && s.cur.length) {
      fx.sel = s.cur[0].id;
      fx.doomed = !sim.solve(s, 1).length;
    }
  }

  // keyboard: a seat cursor over the ten seats
  var ORDER = [];
  ['L', 'R'].forEach(function (side) { for (var d = 1; d <= sim.SEATS; d++) ORDER.push({ side: side, seat: side === 'L' ? sim.SEATS + 1 - d : d }); });
  function cursorStep(dir) {
    var i = fx.snap ? ORDER.findIndex(function (o) { return o.side === fx.snap.side && o.seat === fx.snap.seat; }) : (dir > 0 ? sim.SEATS : sim.SEATS - 1);
    if (!fx.snap) { if (sim.canPlace(s, ORDER[i].side, ORDER[i].seat)) return ORDER[i]; }
    for (var k = 1; k <= ORDER.length; k++) {
      var j = i + dir * k;
      if (j < 0 || j >= ORDER.length) break;
      if (sim.canPlace(s, ORDER[j].side, ORDER[j].seat)) return ORDER[j];
    }
    return fx.snap;
  }
  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (blocked()) return;
    var onCanvas = document.activeElement === canvas || document.activeElement === document.body;
    if (!onCanvas) return;
    usedKeys = true;
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault(); touched();
      if (!ready() || fx.drag) return;
      if (!fx.cursorHeld) fx.cursorHeld = { id: fx.sel };
      fx.snap = cursorStep(k === 'ArrowRight' ? 1 : -1);
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault(); touched();
      if (!ready() || s.cur.length < 2) return;
      var i = s.cur.findIndex(function (a) { return a.id === fx.sel; });
      fx.sel = s.cur[(i + (k === 'ArrowDown' ? 1 : s.cur.length - 1)) % s.cur.length].id;
      if (fx.cursorHeld) fx.cursorHeld = { id: fx.sel };
      sfx.select();
    } else if (k === 'Enter' || k === ' ') {
      e.preventDefault(); touched();
      if (e.repeat || !ready() || fx.drag) return;
      if (fx.cursorHeld && fx.snap) {
        var sp = art.seatStage(s, fx.snap.side, fx.snap.seat, s.seats[fx.snap.side][fx.snap.seat - 1].length, fx.th);
        place(fx.cursorHeld.id, fx.snap.side, fx.snap.seat, { x: sp.x, y: sp.y - 34, sc: art.AS });
      } else {
        fx.cursorHeld = { id: fx.sel };
        fx.snap = cursorStep(-1);
      }
    } else if (k === 'Escape') {
      if (fx.cursorHeld) { fx.cursorHeld = null; fx.snap = null; sfx.back(); }
    }
  });
  window.addEventListener('blur', function () { if (fx && fx.drag) release(null, true); });

  // ---- grown-ups dialog ---------------------------------------------------
  function syncChips() {
    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) {
      c.setAttribute('aria-checked', +c.dataset.stage === store.stage ? 'true' : 'false');
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) {
    c.addEventListener('click', function () { store.stage = +c.dataset.stage; save(); syncChips(); });
  });
  $('info').addEventListener('click', function () { cancelHold(); syncChips(); parents.showModal(); });
  parents.addEventListener('close', function () { canvas.focus(); });
  $('restart').addEventListener('click', function () { parents.close(); newShow(); });
  $('resetBest').addEventListener('click', function () { store.best = 0; store.shows = 0; store.perfect = 0; save(); this.textContent = 'Record șters'; });

  // ---- loop --------------------------------------------------------------
  var DT = 1 / 120, acc = 0, last = 0, running = true;
  function physics(dt) {
    var t = landedTotals();
    var target = art.angleFor(t.L - t.R);
    var a = 70 * (target - fx.th) - 8.5 * fx.vel;
    fx.vel += a * dt;
    fx.th += fx.vel * dt;
    if (reduceMotion) { fx.th = fx.th + (target - fx.th) * Math.min(1, dt * 8); fx.vel = 0; }
  }
  function updateFx(now) {
    for (var i = 0; i < tasks.length; i++) {
      if (now >= tasks[i].at) { var t = tasks[i]; tasks.splice(i, 1); i--; t.fn(); }
    }
    fx.chips = fx.chips.filter(function (C) { return now - C.t0 < C.dur; });
    fx.stars = fx.stars.filter(function (S) { return now - S.t0 < 0.8; });
    fx.confetti = fx.confetti.filter(function (c) { return now - c.t0 < c.life; });
    if (fx.msg && now > fx.msg.until) fx.msg = null;
    if (fx.msg && fx.placedAny && fx.msg.text === 'Fă balansoarul drept!') fx.msg.until = Math.min(fx.msg.until, now + 0.3);
    fx.idle = now - lastInput;
    // wordless hint before the first placement: a hand carries an animal to a seat
    var want = (!fx.placedAny && ready() && !fx.drag && !fx.cursorHeld && fx.idle > 3) ? 0.9 : 0;
    fx.hint += (want - fx.hint) * 0.08;
    if (fx.hint < 0.01) fx.hint = 0;
    if (fx.hint > 0) {
      var a = art.heldAnimal(s, fx.sel), slots = art.podSlots(view, s.cur.length, s.cur.length && s.cur[0].kind === 'elephant');
      var idx = Math.max(0, s.cur.indexOf(a));
      var sl = slots[idx] || slots[0];
      var to = art.seatStage(s, 'L', 3, s.seats.L[2].length, fx.th);
      var ts = art.toScreen(view, to.x, to.y - 10);
      fx.hintPath = { from: { x: sl.x, y: sl.floor - sl.drumH - 30 * view.k }, to: ts };
    }
  }
  function frame(tms) {
    if (!running) return;
    var t = tms / 1000;
    var dt = last ? Math.min(0.1, t - last) : 0;
    last = t;
    acc += dt;
    while (acc >= DT) { physics(DT); acc -= DT; }
    var now = nowS();
    updateFx(now);
    if (fx.drag) fx.drag.vx *= 0.9;
    art.render(ctx, s, view, fx, now);
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { running = false; if (fx.drag) release(null, true); }
    else if (!running) { running = true; last = 0; acc = 0; requestAnimationFrame(frame); }
  });

  // ---- boot --------------------------------------------------------------
  resize();
  newShow();
  if (document.fonts && document.fonts.load) {
    document.fonts.load('900 24px Grandstander').then(function () { if (view) view.bg = null; }).catch(function () {});
  }
  requestAnimationFrame(frame);
  canvas.focus({ preventScroll: true });

  if (params.get('test') === '1' && G.test) {
    var out = $('testOut');
    out.hidden = false; out.textContent = 'Rulez boții…\n';
    setTimeout(function () {
      var lines = [];
      var r = G.test.run({ seeds: parseInt(params.get('seeds'), 10) || 200, log: function (m) { lines.push(m); console.log(m); } });
      out.textContent = lines.join('\n') + '\n' + (r.ok ? 'ALL PASS' : 'SOME FAIL');
      window.__testResult = r.ok;
    }, 50);
  }

  // hooks for automated playtests: read-only peeks plus screen positions the child sees
  window.__bal = {
    state: function () { return s; }, fx: function () { return fx; }, view: function () { return view; },
    ready: function () { return ready(); },
    seatScreen: function (side, seat) {
      var p = art.seatStage(s, side, seat, s.seats[side][seat - 1].length, fx.th);
      return art.toScreen(view, p.x, p.y - 6);
    },
    podScreen: function (i) {
      var sl = art.podSlots(view, s.cur.length, s.cur.length && s.cur[0].kind === 'elephant')[i];
      return sl ? { x: sl.x, y: sl.floor - sl.drumH - 20 * view.k } : null;
    }
  };
})();
