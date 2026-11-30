/* Pașii lui Rex · input, layout, the loop, animation, screens and storage.
   sim.js decides what happens; this file decides when it is shown. */
(function () {
'use strict';
const Rex = window.Rex, Sim = Rex.Sim, World = Rex.World, A = Rex.Actors, Sound = Rex.Sound;
const $ = id => document.getElementById(id);
const bgC = $('bg'), fgC = $('fg');
const trailActions = $('trailActions'), digBtn = $('digBtn'), scoutBtn = $('scoutBtn');
const bctx = bgC.getContext('2d'), ctx = fgC.getContext('2d');
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const clamp = Sim.clamp, lerp = (a, b, t) => a + (b - a) * t;
const easeIO = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/* named so the feel can be re-tuned without reading the code */
const FEEL = {
  hopS: 0.31,          // one hop to the next stone
  runHopS: 0.17,       // each hop on the way to a stone further ahead
  hopLift: 1.05,       // in stone radii
  digS: 0.36,          // scratching before the ground answers
  hatchS: 0.88,        // egg up, wobble, crack, baby out
  fossilS: 0.56,
  crackAt: 0.72,       // fraction of the hatch when the shell breaks
  babyFlyS: 0.5,
  crumbleS: 0.9,
  lostRevealS: 0.9,    // when a passed egg's token turns grey
  msgS: 3.2,
  idleHintS: 6,
  gateS: 0.4,          // input ignored after a board appears or a screen closes
  turnS: 0.5,          // each half of the page turn between boards
  nestHopS: 0.26,
  endHoldS: 0.68,
  shakePx: 2, shakeS: 0.12,
};
const STEP = 1 / 120;

function store(k, v) { try { localStorage.setItem('rex.' + k, v); } catch (e) {} }
function load(k, d) { try { const v = localStorage.getItem('rex.' + k); return v === null ? d : v; } catch (e) { return d; } }
function announce(s) { $('live').textContent = s; }

/* ---- layout ---------------------------------------------------------------- */
const L = { W: 0, H: 0, dpr: 1, land: false, r: 28, u: 10, nodes: [], plaque: {}, horizon: 0, skyTop: 0, sunX: 0, volX: 0, tagAt: {}, cols: [], rows: [] };
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
document.body.appendChild(probe);
function safe(name) {
  const cs = getComputedStyle(probe);
  const v = parseFloat({ '--sat': cs.paddingTop, '--sab': cs.paddingBottom, '--sal': cs.paddingLeft, '--sar': cs.paddingRight }[name]);
  return isFinite(v) ? v : 0;
}

function layout() {
  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  for (const c of [bgC, fgC]) {
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    c.style.width = W + 'px'; c.style.height = H + 'px';
  }
  Object.assign(L, { W, H, dpr, land: W / H > 1.05 });
  const sat = safe('--sat'), sab = safe('--sab'), sal = safe('--sal'), sar = safe('--sar');
  const menuW = 56;
  let areaX, areaW, rowTop, rowBot;
  if (!L.land) {
    const Q = { x: 10 + sal, y: 10 + sat, w: W - 20 - sal - sar - menuW, h: clamp(H * 0.16, 112, 156) };
    L.plaque = Q;
    L.skyTop = Q.y + Q.h + 4;
    L.r = clamp(Math.min(W * 0.075, H * 0.041), 17, 46);
    L.horizon = Math.max(H * 0.33, L.skyTop + L.r * 2.6);
    L.tagAt = { x: W / 2, y: Q.y + Q.h + 8, fs: clamp(Math.round(W * 0.04), 14, 18), maxW: W - 24 };
    areaX = 0; areaW = W;
    rowTop = L.horizon + L.r * 2.3; rowBot = H - sab - Math.max(82, L.r * 1.7);
  } else {
    const Q = { x: 10 + sal, y: 10 + sat, w: clamp(W * 0.3, 226, 390), h: H - 20 - sat - sab };
    L.plaque = Q;
    L.skyTop = 0;
    areaX = Q.x + Q.w + 8; areaW = W - areaX - sar;
    L.r = clamp(Math.min(areaW * 0.062, H * 0.068), 16, 46);
    L.horizon = Math.max(H * 0.2, sat + 64);
    L.tagAt = { x: areaX + areaW / 2, y: sat + 10, fs: clamp(Math.round(H * 0.036), 14, 18), maxW: areaW - menuW * 2 };
    rowTop = L.horizon + L.r * 2.75; rowBot = H - sab - L.r * 1.3;
  }
  const r = L.r;
  L.u = r * 0.36;
  const mx = r * 1.6;
  const trailW = Math.min(areaW - 2 * mx, r * 15);
  const x0 = areaX + (areaW - trailW) / 2;
  L.cols = [0, 1, 2, 3].map(i => x0 + trailW * i / 3);
  const gap = Math.min((rowBot - rowTop) / 2, r * 6.2);
  const mid = (rowTop + rowBot) / 2;
  L.rows = [mid - gap, mid, mid + gap];
  L.nodes = [];
  for (let k = 0; k <= 11; k++) {
    const row = Math.floor(k / 4), col = row === 1 ? 3 - k % 4 : k % 4;
    L.nodes.push({ x: L.cols[col], y: L.rows[row] });
  }
  L.sunX = areaX + areaW * 0.36;
  L.volX = areaX + areaW * (L.land ? 0.88 : 0.84);
  L.bulge = Math.min(gap / 2, mx * 0.85);
  trailActions.style.setProperty('--action-x', (L.land ? L.plaque.x + L.plaque.w / 2 : W / 2) + 'px');
}

/* a point on the trail between stone i and i+1; row changes curve out past the edge */
L.seg = function (i, t) {
  const a = L.nodes[i], b = L.nodes[i + 1];
  if (!b) return { x: a.x, y: a.y };
  if (Math.abs(a.y - b.y) < 1) return { x: lerp(a.x, b.x, t), y: a.y };
  const dir = i === 3 ? 1 : -1;
  const ang = -Math.PI / 2 + Math.PI * t;
  const R = (b.y - a.y) / 2;
  return { x: a.x + dir * L.bulge * Math.cos(ang), y: (a.y + b.y) / 2 + R * Math.sin(ang) };
};

/* where things sit inside the plaque */
L.plaqueLayout = function (n, pawsMax) {
  const Q = L.plaque;
  const out = { tokens: [] };
  if (!L.land) {
    const pawSize = clamp(Q.h * 0.13, 13, 19);
    out.paws = { x: Q.x + 16 + pawSize * 0.5, y: Q.y + Q.h - pawSize * 0.95, size: pawSize, gap: pawSize * 1.55 };
    out.progress = { x: Q.x + Q.w - 16 - 3 * 15, y: Q.y + Q.h - pawSize * 0.95, gap: 15, r: 4.5 };
    const top = Q.y + 12, bottom = out.paws.y - pawSize * 1.1;
    const badgeR = clamp((bottom - top) * 0.25, 16, 22);
    out.badge = { x: Q.x + 14 + badgeR, y: top + (bottom - top) * 0.42, r: badgeR };
    const x0 = out.badge.x + badgeR + 10, x1 = Q.x + Q.w - 8;
    const slot = (x1 - x0) / n;
    const th = Math.min((bottom - top) * 0.74, slot * 1.12);
    for (let i = 0; i < n; i++) {
      const w = th * 0.86;
      out.tokens.push({ x: x0 + slot * i + (slot - w) / 2, y: top, w, h: th });
    }
  } else {
    const pawSize = clamp(Q.w * 0.06, 14, 20);
    out.progress = { x: Q.x + Q.w / 2 - 1.5 * 16, y: Q.y + 20, gap: 16, r: 5 };
    const badgeR = clamp(Q.w * 0.09, 18, 28);
    out.badge = { x: Q.x + Q.w / 2, y: Q.y + 34 + badgeR, r: badgeR };
    out.paws = { x: Q.x + Q.w / 2 - (pawsMax - 1) * pawSize * 0.78, y: Q.y + Q.h - 50 - pawSize * 1.2, size: pawSize, gap: pawSize * 1.56 };
    const top = out.badge.y + badgeR + 14, bottom = out.paws.y - pawSize * 1.3;
    const perRow = 2, rows = Math.ceil(n / perRow);
    const cellW = (Q.w - 24) / perRow;
    const th = Math.min((bottom - top) / rows / 1.32, cellW * 0.95, 104);
    const cellH = th * 1.32;
    const blockTop = top + Math.max(0, (bottom - top - cellH * rows) / 2);
    for (let i = 0; i < n; i++) {
      const rI = Math.floor(i / perRow), cI = i % perRow;
      const inRow = Math.min(perRow, n - rI * perRow);
      const w = th * 0.86;
      const cx = Q.x + Q.w / 2 + (inRow === 1 ? 0 : (cI - 0.5) * Math.min(cellW, th * 1.25));
      out.tokens.push({ x: cx - w / 2, y: blockTop + rI * cellH + (cellH - th * 1.2) / 2, w, h: th });
    }
  }
  return out;
};

/* ---- state ----------------------------------------------------------------- */
const G = { phase: 'menu', paused: false, gate: 0, group: 'mic', run: null, timers: [], endReadyAt: 0, shake: 0, firstRun: false };
const M = { moving: false, from: 0, to: 0, t: 0, dur: 0, target: 0, pending: [], busy: 0, digT: -1, dropT: 1, happyT: 0, oopsT: 0, squashT: 1 };
const V = {
  t: 0, board: null, boardIdx: 0, pal: World.PALETTES[0],
  rex: { x: 0, y: 0, dir: 1, walk: 0, squash: 0, dig: 0, happy: false, oops: false, look: 0 },
  back: [], nest: [], stones: [], pops: [], parts: [], tokenAnim: {}, tokenBaby: {}, shownFound: {}, shownLost: {}, goldOk: true, pawPop: [],
  mama: { kind: 'watch', t: 0 }, next: 1, canAct: false, canDig: false, hint: 0, idle: 0, msg: null, hand: null, demo: null, turn: null,
};
let babyColour = 0;

function schedule(sec, fn) { G.timers.push({ at: V.t + sec, fn }); }
function msg(text, gold) { V.msg = { text, t: 0, dur: FEEL.msgS, gold: !!gold }; announce(text); }
function mood(kind) { V.mama = { kind, t: 0 }; }

function rexSpot(k) {
  const n = L.nodes[k];
  if (k === 11) return { x: n.x - L.r * 1.85, y: n.y + L.r * 0.1 };
  return { x: n.x, y: n.y - L.r * 0.3 };
}
function facingAt(k) {
  const a = L.nodes[k], b = L.nodes[Math.min(11, k + 1)];
  const d = b.x - a.x;
  return Math.abs(d) < 1 ? V.rex.dir : Math.sign(d);
}

/* ---- particles --------------------------------------------------------------- */
function burst(x, y, n, kind, cols, speed, up) {
  if (reduceMotion && kind !== 'spark') n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    if (V.parts.length > 260) V.parts.shift();
    const a = (up ? -Math.PI / 2 : 0) + (Math.random() - 0.5) * (up ? 2.2 : Math.PI * 2);
    const sp = speed * (0.45 + Math.random() * 0.75);
    V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
      size: kind === 'spark' ? L.r * (0.12 + Math.random() * 0.12) : kind === 'dirt' ? L.r * (0.05 + Math.random() * 0.07) : L.r * (0.1 + Math.random() * 0.1),
      col: cols[i % cols.length], life: 0.7 + Math.random() * 0.6, max: 1.3, kind, shape: i });
  }
}
function smoke(x, y, size) {
  if (V.parts.length > 260) return;
  V.parts.push({ x, y, vx: (Math.random() - 0.3) * L.r * 0.5, vy: -L.r * (0.6 + Math.random() * 0.4), rot: 0, vr: 0,
    size: size || L.r * (0.22 + Math.random() * 0.15), col: 'rgba(246,234,212,0.9)', life: 3.2, max: 3.2, kind: 'smoke' });
}

/* ---- boards ---------------------------------------------------------------- */
function paintBg() {
  bctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
  const b = V.board;
  World.paintBackground(bctx, L, V.boardIdx, G.run ? G.run.seed : 7, b ? b.S : 3, b && b.fog);
}

function setupBoard() {
  const run = G.run, b = run.board;
  V.board = b; V.boardIdx = run.idx; V.pal = World.PALETTES[run.idx];
  V.stones = []; for (let k = 0; k <= 11; k++) V.stones.push({ crumble: -1, bump: 0 });
  V.pops = []; V.back = []; V.tokenAnim = {}; V.tokenBaby = {}; V.shownFound = {}; V.shownLost = {}; V.goldOk = true; V.pawPop = [];
  V.msg = null; V.hint = 0; V.idle = 0; V.hand = null;
  G.timers = [];
  Object.assign(M, { moving: false, from: 0, to: 0, t: 0, target: 0, pending: [], busy: 0, digPending: false, digT: -1, dropT: 0, happyT: 0, oopsT: 0, squashT: 1 });
  const s = rexSpot(0);
  V.rex.x = s.x; V.rex.y = s.y; V.rex.dir = 1;
  mood('watch');
  paintBg();
  V.demo = (G.firstRun && run.idx === 0) ? { phase: 1, t: 0 } : null;
  G.gate = performance.now() + FEEL.gateS * 1000;
  const facts = b.order.map(i => b.eggs[i]).map(e => b.fog ? String(e.P) : b.S + ' ori ' + e.N).join(', ');
  announce('Pași de ' + b.S + '. ' + (b.fog ? 'Pietrele nu au numere. ' : '') + 'Ouăle: ' + facts + '. Ai ' + b.paws + ' labe.');
}

function newRun() {
  const seed = params.has('seed') ? (parseInt(params.get('seed'), 10) >>> 0) || 1 : (Math.random() * 4294967295) >>> 0;
  let review = [];
  try {
    const r = JSON.parse(load('review', '[]'));
    if (Array.isArray(r)) review = r.map(k => /^(\d+)x(\d+)$/.exec(k)).filter(Boolean).map(m => ({ S: +m[1], N: +m[2] }))
      .filter(f => Sim.groupOf(G.group).steps.indexOf(f.S) >= 0 || Sim.groupOf(G.group).steps.indexOf(f.N) >= 0);
  } catch (e) {}
  G.firstRun = load('done', '') !== '1';
  const level = G.firstRun ? 0.05 : clamp(parseFloat(load('level.' + G.group, '0.25')) - 0.1, 0.05, 0.85);
  G.run = Sim.newRun({ seed, group: G.group, level, firstRun: G.firstRun, review });
  V.nest = [];
  V.parts = [];
  babyColour = seed % 6;
  setupBoard();
  G.phase = 'play';
}

/* ---- hops ------------------------------------------------------------------ */
function tryHop() {
  if (G.phase !== 'play' || M.moving || M.busy > 0 || M.digPending) return false;
  const run = G.run, b = run.board;
  if (M.target <= b.at || b.done) return false;
  const ev = Sim.step(run, 'hop');
  for (const e of ev) {
    if (e.e === 'crumble') crumble(e.k);
    else if (e.e === 'lost') lostEgg(e);
    else if (e.e === 'hop') startHop(e.from, e.to);
    else M.pending.push(e);
  }
  return true;
}
function startHop(from, to) {
  if (from === 0) crumble(0);
  Object.assign(M, { moving: true, from, to, t: 0, dur: M.target > to ? FEEL.runHopS : FEEL.hopS });
  const d = L.nodes[to].x - L.nodes[from].x;
  if (Math.abs(d) > 1) V.rex.dir = Math.sign(d);
  Sound.hop();
  V.idle = 0; V.hint = 0;
  if (V.demo && V.demo.phase === 1) V.demo = { phase: 2, t: 0 };
}
function land() {
  const to = M.to;
  M.moving = false;
  const s = rexSpot(to);
  V.rex.x = s.x; V.rex.y = s.y;
  M.squashT = 0;
  if (to <= 10) V.rex.dir = facingAt(to);
  V.stones[to].bump = 0.001;
  Sound.stomp(to);
  burst(s.x, s.y + L.r * 0.1, 6, 'dirt', ['#c9a274', '#8a5f3a', '#efe0c0'], L.r * 2.2, true);
  const pend = M.pending; M.pending = [];
  for (const e of pend) if (e.e === 'boardEnd') boardEnd(e);
  if (G.phase === 'play' && M.target > G.run.board.at) {
    /* on the way to a stone further ahead: keep hopping */
    tryHop();
  }
}
function crumble(k) {
  if (V.stones[k].crumble >= 0) return;
  V.stones[k].crumble = 0;
  schedule(0.25, () => {
    Sound.crumble();
    const n = L.nodes[k];
    burst(n.x, n.y, 7, 'bit', [V.pal.stoneSide, V.pal.stone], L.r * 2, true);
    smoke(n.x, n.y - L.r * 0.2, L.r * 0.3);
  });
}
function lostEgg(e) {
  const b = G.run.board;
  V.goldOk = false;
  V.pops.push({ kind: 'lost', k: e.k, t: 0, side: -V.rex.dir, label: b.S + '×' + e.N + '=' + e.P });
  Sound.lost();
  schedule(FEEL.lostRevealS, () => { V.shownLost[e.N] = true; V.tokenAnim[b.eggs.indexOf(b.eggs.find(x => x.N === e.N))] = 0.001; });
  announce('Oul ' + b.S + ' ori ' + e.N + ' egal ' + e.P + ' a rămas în urmă.');
}

/* ---- digs ------------------------------------------------------------------ */
function canDig() {
  const b = G.run && G.run.board;
  return G.phase === 'play' && !M.moving && M.busy <= 0 && !M.digPending && M.dropT >= 1 &&
    b && b.at >= 1 && b.at <= 10 && !b.dug[b.at] && b.paws > 0 && M.target <= b.at;
}
function tryDig() {
  const b = G.run.board;
  const spentIdx = b.pawsMax - b.paws;
  const ev = Sim.step(G.run, 'dig');
  V.pawPop[spentIdx] = 0.001;
  M.busy = FEEL.digS; M.digT = 0; M.digPending = true;
  M.target = b.at;
  Sound.dig();
  mood('lean');
  V.idle = 0; V.hint = 0;
  if (V.demo) V.demo = null;
  const k = b.at, n = L.nodes[k];
  burst(n.x + V.rex.dir * L.r * 0.6, n.y - L.r * 0.1, 10, 'dirt', ['#7a5232', '#a77a4c', '#5a3a22'], L.r * 3, true);
  schedule(FEEL.digS, () => {
    M.digPending = false;
    for (const e of ev) {
      if (e.e === 'hatch') hatch(e);
      else if (e.e === 'fossil') foundFossil(e);
      else if (e.e === 'noPaw') schedule(FEEL.fossilS + 0.6, () => { if (G.phase === 'play' && G.run.board === b) msg('Nu mai ai labe. Sari până la Mama!'); });
    }
  });
  return true;
}
function tryScout() {
  const b = G.run && G.run.board;
  if (!b || !V.canAct || G.paused || performance.now() < G.gate) return;
  const [event] = Sim.step(G.run, 'scout');
  if (!event) return;
  V.goldOk = false;
  V.pawPop[b.pawsMax - 1] = 0.001;
  const n = L.nodes[event.k];
  burst(n.x, n.y - L.r * 0.2, 8, 'spark', ['#ffe08a', '#fff3c4'], L.r * 2);
  Sound.tick();
  msg('Indiciu: piatra ' + event.value + ' · fără ou de aur', true);
  fgC.focus({ preventScroll: true });
}
function requestDig() {
  if (G.paused || G.phase !== 'play' || performance.now() < G.gate) return;
  Sound.unlock();
  if (canDig()) { tryDig(); return; }
  const b = G.run.board;
  const cue = M.digPending ? 'Rex sapă…' :
    M.moving || M.dropT < 1 ? 'Așteaptă să aterizeze Rex.' :
    b.at === 0 ? 'Sari pe o piatră, apoi sapă.' :
    b.dug[b.at] ? 'Ai săpat aici. Sari mai departe!' : 'Nu mai ai labe. Sari până la Mama!';
  if (!V.msg) msg(cue);
  Sound.tick();
}
function hatch(e) {
  const b = G.run.board;
  const ox = V.rex.dir * 1.05;
  V.pops.push({ kind: 'egg', k: e.k, t: 0, ox, oy: 0.1 });
  M.busy = FEEL.hatchS * FEEL.crackAt + 0.15;
  schedule(FEEL.hatchS * FEEL.crackAt, () => {
    const n = L.nodes[e.k], x = n.x + ox * L.r, y = n.y - L.r * 1.3;
    Sound.hatch(e.combo);
    burst(x, y, 18, 'bit', ['#f4ead2', '#ffd35c', '#f0876a', '#8dc63f', '#6fb7e0'], L.r * 4.5, true);
    burst(x, y, 6, 'spark', ['#fff3c4'], L.r * 3);
    G.shake = reduceMotion ? 0 : FEEL.shakeS;
    const baby = { col: (babyColour++) % 6, golden: false, t: 0, fx: x, fy: y };
    V.back.push(baby);
    V.tokenBaby[e.N] = baby;
    V.shownFound[e.N] = true;
    V.tokenAnim[b.eggs.findIndex(x2 => x2.N === e.N)] = 0.001;
    M.happyT = 1.1;
    mood('cheer');
    if (e.combo >= 3) msg(e.combo + ' ouă la rând!');
    announce('Ou găsit: ' + b.S + ' ori ' + e.N + ' egal ' + e.P + '.');
  });
}
function foundFossil(e) {
  const b = G.run.board;
  V.pops.push({ kind: 'fossil', k: e.k, t: 0, side: V.rex.dir, ox: 0, kind2: (e.k + b.S) % 2, rot: (Math.random() - 0.5) * 1.2 });
  Sound.fossil();
  M.oopsT = 1.1; M.busy = FEEL.fossilS;
  mood('tilt');
  if (V.goldOk) {
    V.goldOk = false;
    V.pawPop[b.pawsMax - 1] = 0.001;
  }
  msg('Aici e ' + e.value + ' = ' + b.S + ' × ' + e.k + '. Nu e ou.');
}

/* ---- end of a board, of a run ---------------------------------------------- */
function boardEnd(e) {
  G.phase = 'boardEnd';
  mood('cheer');
  V.canAct = false;
  let t = 0.3;
  const babies = V.back.slice();
  babies.forEach((bb, i) => schedule(t + i * FEEL.nestHopS, () => {
    V.back.shift();
    V.nest.push({ col: bb.col, golden: false, t: 0 });
    Sound.parade(i);
    const n = L.nodes[11];
    burst(n.x, n.y - L.r * 0.4, 4, 'spark', ['#fff3c4'], L.r * 2);
  }));
  t += babies.length * FEEL.nestHopS + 0.25;
  if (e.perfect) {
    schedule(t, () => {
      V.pops.push({ kind: 'egg', k: 11, t: 0, gold: true, ox: 0, oy: -0.2 });
      const Q = L.plaque;
      burst(Q.x + Q.w * 0.2, Q.y + Q.h * 0.8, 10, 'spark', ['#ffe08a', '#fff3c4'], L.r * 3);
    });
    schedule(t + FEEL.hatchS * FEEL.crackAt, () => {
      const n = L.nodes[11];
      Sound.golden();
      V.nest.push({ col: 0, golden: true, t: 0 });
      burst(n.x, n.y - L.r, 22, 'spark', ['#ffe08a', '#fff3c4', '#ffc93a'], L.r * 5);
      burst(n.x, n.y - L.r, 14, 'bit', ['#ffd35c', '#f6c945', '#fff4dc'], L.r * 4, true);
      mood('dance');
      msg('Nicio labă irosită: oul de aur!', true);
    });
    t += FEEL.hatchS + 0.3;
  } else if (e.found === 0) {
    msg('Ouăle de aici revin mai târziu.');
  }
  G.endReadyAt = V.t + t;
  schedule(t + FEEL.endHoldS + (e.perfect ? 0.6 : 0), () => nextBoard());
}
function nextBoard() {
  if (G.phase !== 'boardEnd') return;
  const run = G.run;
  if (run.idx >= Sim.RULES.boards - 1) { finale(); return; }
  G.phase = 'turn';
  G.timers = [];
  V.turn = { t: 0, swapped: false, idx: run.idx + 1 };
  Sound.page();
}
function finale() {
  G.phase = 'finale';
  G.timers = [];
  mood('dance');
  Sound.fanfare();
  const n = L.nodes[11];
  burst(n.x, n.y - L.r, 30, 'bit', ['#f4ead2', '#ffd35c', '#f0876a', '#8dc63f', '#6fb7e0', '#a98bd8'], L.r * 6, true);
  saveRun();
  schedule(reduceMotion ? 0.6 : 1.7, showEnd);
}
function saveRun() {
  const run = G.run;
  store('done', '1');
  store('level.' + G.group, run.level.toFixed(3));
  /* facts left behind and never found later in the run come back next time */
  const found = {}, open = [];
  for (const h of run.history) if (h.result === 'found') found[h.S + 'x' + h.N] = 1;
  for (const h of run.history) {
    const k = h.S + 'x' + h.N;
    if (h.result === 'lost' && !found[k] && open.indexOf(k) < 0) open.push(k);
  }
  store('review', JSON.stringify(open.slice(0, 6)));
}

/* ---- input ------------------------------------------------------------------ */
function hitTest(x, y) {
  const b = G.run.board, r = L.r;
  let best = -1, bd = 1e9;
  for (let k = b.at + 1; k <= 11; k++) {
    const n = L.nodes[k], d = Math.hypot(x - n.x, (y - n.y) * 1.15);
    const reach = k === 11 ? r * 2.0 : Math.max(26, r * 1.3);
    if (d < reach && d < bd) { bd = d; best = k; }
  }
  if (best === 11 && b.at < 10 && b.found + b.lost < b.eggs.length && b.paws) return { kind: 'mama' };
  if (best > 0) return { kind: 'stone', k: best };
  return { kind: 'none' };
}
function goTo(k) {
  const b = G.run.board;
  if (k <= b.at || k <= M.target) return;
  /* while Rex digs, taps on the trail are ignored rather than queued: a queued hop
     would carry him past the stone he is digging on */
  if (!M.moving && (M.busy > 0 || M.digPending || G.phase !== 'play')) {
    if (M.digPending && !V.msg) msg('Rex sapă…');
    return;
  }
  M.target = k;
  tryHop();
}
function onPointer(e) {
  Sound.unlock();
  document.body.classList.remove('kbd');
  if (G.paused || isOpen('menu') || isOpen('start') || isOpen('end')) return;
  if (performance.now() < G.gate) return;
  e.preventDefault();
  V.idle = 0; V.hint = 0;
  if (G.phase === 'boardEnd') { if (V.t >= G.endReadyAt) nextBoard(); return; }
  if (G.phase !== 'play') return;
  const h = hitTest(e.clientX, e.clientY);
  if (h.kind === 'stone') goTo(h.k);
  else if (h.kind === 'mama') { mood('tilt'); Sound.tick(); msg('Mai sunt ouă pe potecă!'); }
}
fgC.addEventListener('pointerdown', onPointer);

window.addEventListener('keydown', e => {
  if (e.key === 'Tab' || e.key.indexOf('Arrow') === 0 || e.key === ' ' || e.key === 'Enter') document.body.classList.add('kbd');
  const k = e.key;
  if (k === 'Escape' || k === 'm' || k === 'M') {
    if (isOpen('menu')) { closeMenu(); e.preventDefault(); }
    else if (!isOpen('start') && !isOpen('end') && G.run) { openMenu(); e.preventDefault(); }
    return;
  }
  if (isOpen('menu') || isOpen('start') || isOpen('end')) return;
  if (!G.run || G.paused || performance.now() < G.gate) return;
  const hop = k === 'ArrowRight' || k === 'ArrowLeft' || k === 'ArrowUp' || k === 'd' || k === 'D';
  const dig = (k === ' ' || k === 'Enter' || k === 'ArrowDown' || k === 's' || k === 'S') && e.target === fgC;
  if (!hop && !dig) return;
  e.preventDefault();
  Sound.unlock();
  V.idle = 0; V.hint = 0;
  if (G.phase === 'boardEnd') { if (V.t >= G.endReadyAt) nextBoard(); return; }
  if (G.phase !== 'play' || e.repeat) return;
  if (hop) { const b = G.run.board; if (b.at <= 10) goTo(Math.max(b.at, M.target) + 1); }
  else requestDig();
});

/* ---- the loop ------------------------------------------------------------------ */
function update(dt) {
  V.t += dt;
  if (G.timers.length) {
    const due = G.timers.filter(x => x.at <= V.t);
    if (due.length) { G.timers = G.timers.filter(x => x.at > V.t); for (const x of due) x.fn(); }
  }
  const R = V.rex, r = L.r;
  if (V.turn) updateTurn(dt);
  if (!V.board) return;

  /* Rex */
  if (M.moving) {
    M.t += dt;
    const p = clamp(M.t / M.dur, 0, 1), q = easeIO(p);
    const a = rexSpot(M.from), b = rexSpot(M.to);
    let x, y;
    if (M.to <= 11 && Math.abs(L.nodes[M.from].y - L.nodes[M.to].y) > 1 && M.to !== 11) {
      const s = L.seg(M.from, q); x = s.x; y = s.y - r * 0.3;
    } else { x = lerp(a.x, b.x, q); y = lerp(a.y, b.y, q); }
    const lift = Math.sin(p * Math.PI) * r * FEEL.hopLift * (M.dur < FEEL.hopS ? 0.7 : 1);
    R.x = x; R.y = y - lift;
    R.walk += dt * 18;
    R.squash = p < 0.2 ? -0.6 * (p / 0.2) : -0.6 * (1 - p);
    if (p >= 1) land();
  } else {
    M.squashT += dt;
    R.squash = M.squashT < 0.18 ? Math.sin(M.squashT / 0.18 * Math.PI) * 0.9 : 0;
    R.walk *= 0.9;
  }
  if (M.dropT < 1) {
    M.dropT += dt / 0.45;
    const s = rexSpot(0);
    R.y = s.y - (1 - easeOut(M.dropT)) * r * 5;
    if (M.dropT >= 1) { R.y = s.y; M.squashT = 0; Sound.stomp(0); }
  }
  if (M.digT >= 0) {
    M.digT += dt;
    R.dig = M.digT < FEEL.digS ? Math.min(1, M.digT / 0.12) : Math.max(0, 1 - (M.digT - FEEL.digS) / 0.15);
    if (M.digT > FEEL.digS + 0.15) { M.digT = -1; R.dig = 0; }
  }
  if (M.busy > 0) M.busy -= dt;
  M.happyT -= dt; M.oopsT -= dt;
  R.happy = M.happyT > 0; R.oops = M.oopsT > 0;
  R.look = 0;

  /* everything else that ticks */
  for (const s of V.stones) {
    if (s.crumble >= 0 && s.crumble < 5) s.crumble += dt / FEEL.crumbleS * 0.55 / 0.55;
    if (s.bump > 0) { s.bump += dt / 0.25; if (s.bump >= 1) s.bump = 0; }
  }
  for (const p of V.pops) p.t += dt;
  V.pops = V.pops.filter(p => p.t < 3 || p.kind === 'fossil');
  for (const bb of V.back) if (bb.t < 1) bb.t += dt / FEEL.babyFlyS;
  for (const bb of V.nest) bb.t += dt;
  for (const k in V.tokenAnim) if (V.tokenAnim[k] > 0) { V.tokenAnim[k] += dt / 0.45; if (V.tokenAnim[k] >= 1) V.tokenAnim[k] = 0; }
  for (let i = 0; i < V.pawPop.length; i++) if (V.pawPop[i] > 0) { V.pawPop[i] += dt / 0.35; if (V.pawPop[i] >= 1) V.pawPop[i] = 0; }
  V.mama.t += dt;
  if (V.mama.kind !== 'watch' && V.mama.t > 1.8 && G.phase === 'play') mood('watch');
  if (V.msg) { V.msg.t += dt; if (V.msg.t > V.msg.dur) V.msg = null; }
  if (G.shake > 0) G.shake -= dt;

  const grav = r * 16;
  for (const p of V.parts) {
    p.life -= dt;
    if (p.kind === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.995; }
    else { p.vy += grav * dt * (p.kind === 'spark' ? 0.25 : p.kind === 'bit' ? 0.55 : 1); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.rot += p.vr * dt; }
  }
  if (V.parts.length && V.parts[0].life <= 0) V.parts = V.parts.filter(p => p.life > 0);
  if (!reduceMotion && L.volTop && Math.random() < dt * 1.3) smoke(L.volTop.x + (Math.random() - 0.5) * L.volTop.w, L.volTop.y);

  /* what the child can do right now */
  const b = V.board;
  V.canAct = G.phase === 'play' && !M.moving && M.busy <= 0 && !M.digPending && M.dropT >= 1;
  V.next = b.at + 1 <= 11 ? b.at + 1 : -1;
  if (V.next === 11 && b.at !== 10) V.next = -1;
  V.canDig = canDig();

  if (V.canAct) {
    V.idle += dt;
    if (V.idle > FEEL.idleHintS) V.hint = clamp((V.idle - FEEL.idleHintS) / 0.6, 0, 1);
  }
  updateDemo(dt);
}

/* Point along the first two hops; at the egg the dock takes over. */
function updateDemo(dt) {
  const D = V.demo;
  if (!D || !V.board || G.phase !== 'play') { V.hand = null; return; }
  D.t += dt;
  const b = V.board;
  const next = L.nodes[Math.min(11, b.at + 1)];
  let x, y, press = 0, a = 1;
  if (D.phase === 1 || b.at < 2) {
    const c = D.t % 2.4;
    const from = { x: next.x + L.r * 1.6, y: next.y + L.r * 2.4 };
    const p = easeIO(clamp(c / 0.9, 0, 1));
    x = lerp(from.x, next.x, p); y = lerp(from.y, next.y, p);
    if (c > 0.95 && c < 1.4) press = (c - 0.95) / 0.45;
    a = c < 0.2 ? c / 0.2 : c > 2.1 ? (2.4 - c) / 0.3 : 1;
  } else { V.hand = null; return; }
  V.hand = { x, y, press: clamp(press, 0, 1), a: clamp(a, 0, 1) * 0.95 };
}

function updateTurn(dt) {
  const T = V.turn;
  T.t += dt;
  if (!T.swapped && T.t >= FEEL.turnS) {
    T.swapped = true;
    Sim.step(G.run, 'next');
    setupBoard();
    G.phase = 'turnOut';
  }
  if (T.t >= FEEL.turnS * 2) {
    V.turn = null;
    G.phase = 'play';
    G.gate = performance.now() + FEEL.gateS * 1000;
  }
}

function render() {
  const g = ctx;
  g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
  g.clearRect(0, 0, L.W, L.H);
  if (!V.board) return;
  g.save();
  if (G.shake > 0) g.translate((Math.random() - 0.5) * 2 * FEEL.shakePx, (Math.random() - 0.5) * 2 * FEEL.shakePx);
  A.drawStones(g, L, V);
  A.drawNest(g, L, V, 'back');
  A.drawMama(g, L, V);
  A.drawNest(g, L, V, 'babies');
  A.drawNest(g, L, V, 'front');
  A.drawRexAndBack(g, L, V);
  A.drawPops(g, L, V);
  A.drawParticles(g, V.parts);
  g.restore();
  A.drawPlaque(g, L, V);
  A.drawMessage(g, L, V);
  A.drawHand(g, L, V);
  if (V.turn) drawTurn(g);
}

/* a torn sheet of the next sky sweeps across while the board changes underneath */
function drawTurn(g) {
  const T = V.turn, p = T.t / FEEL.turnS;
  const W = L.W, H = L.H;
  const x0 = reduceMotion ? -40 : p < 1 ? W - easeIO(p) * (W + 80) : -40;
  const x1 = reduceMotion || p < 1 ? W + 40 : (W + 80) * (1 - easeIO(p - 1)) - 40;
  if (x1 - x0 < 2) return;
  const P = World.PALETTES[Math.min(3, T.idx)];
  const rnd = Rex.Paper.rngFrom(17 + T.idx);
  const path = Rex.Paper.tornPath([[x0, -20], [x1, -20], [x1, H + 20], [x0, H + 20]], true, 7, 18, rnd);
  g.save();
  if (reduceMotion) g.globalAlpha = 1 - Math.abs(p - 1);
  g.save(); g.translate(p < 1 ? -6 : 6, 2); g.fillStyle = 'rgba(10,6,2,.35)'; g.fill(path); g.restore();
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, P.sky[0]); gr.addColorStop(0.7, P.sky[2]); gr.addColorStop(1, P.sky[3]);
  g.fillStyle = gr; g.fill(path);
  g.clip(path);
  World.drawSkyStamp(g, W / 2, H * 0.45, Math.min(W, H) * 0.17, P, T.idx);
  g.restore();
}

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;     // a backgrounded tab must not fast-forward the trail
  if (!G.paused) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard++ < 30) { update(STEP); acc -= STEP; }
  }
  const b = G.run && G.run.board;
  const showActions = G.phase === 'play' && !G.paused;
  const ready = !!(showActions && V.canDig && now >= G.gate);
  const guide = !!(ready && V.demo && b.at === 2);
  if (trailActions.hidden === showActions) trailActions.hidden = !showActions;
  if (digBtn.getAttribute('aria-disabled') !== String(!ready)) digBtn.setAttribute('aria-disabled', String(!ready));
  if (digBtn.dataset.guide !== String(guide)) digBtn.dataset.guide = String(guide);
  const showScout = showActions && b && b.fog && V.goldOk && !b.scoutStone && b.found < b.eggs.length;
  const scoutDisabled = !showScout || !V.canAct || !Sim.canScout(b) || now < G.gate;
  if (scoutBtn.hidden !== !showScout) scoutBtn.hidden = !showScout;
  if (scoutBtn.disabled !== scoutDisabled) scoutBtn.disabled = scoutDisabled;
  render();
}

/* ---- screens ------------------------------------------------------------------- */
function isOpen(id) { return !$(id).hidden; }
function show(id, focusId) {
  const el = $(id);
  el.hidden = false;
  el.classList.add('arming');
  setTimeout(() => el.classList.remove('arming'), 450);
  $('menuBtn').hidden = id !== 'menu' ? true : $('menuBtn').hidden;
  if (focusId) { try { $(focusId).focus({ preventScroll: true }); } catch (e) { $(focusId).focus(); } }
}
function hide(id) { $(id).hidden = true; }
function openMenu() {
  G.paused = true;
  $('restartBtn').hidden = false;
  $('restartNote').hidden = $('confirmRestart').hidden = true;
  show('menu', 'resumeBtn');
}
function closeMenu() {
  hide('menu');
  G.paused = false;
  last = performance.now();
  G.gate = performance.now() + FEEL.gateS * 1000;
  try { fgC.focus({ preventScroll: true }); } catch (e) {}
}

function buildPicker() {
  const wrap = $('groups');
  wrap.innerHTML = '';
  Sim.GROUPS.forEach((gr, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'group';
    b.setAttribute('aria-pressed', String(gr.id === G.group));
    const nums = gr.id === 'tot' ? '2 … 10' : gr.steps.join(' ');
    b.innerHTML = '<span class="nums">' + nums + '</span><span class="name">' + gr.name + '</span>';
    b.style.setProperty('--tilt', [-1.2, 0.9, -0.6, 1.1][i] + 'deg');
    b.addEventListener('click', () => {
      G.group = gr.id; store('group', gr.id);
      [].forEach.call(wrap.children, el => el.setAttribute('aria-pressed', String(el === b)));
      Sound.unlock(); Sound.tick();
    });
    wrap.appendChild(b);
  });
}
function drawStartArt() {
  const c = $('startArt');
  const w = c.clientWidth || 260, h = c.clientHeight || 120, dpr = Math.min(3, window.devicePixelRatio || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const s = h * 0.73;
  A.dino(g, w * 0.36, h * 0.9, s, 1, { col: A.REX_COL, t: 0.4 });
  A.dino(g, w * 0.36 - s * 0.2, h * 0.9 - s * 0.74, s * 0.36, 1, { col: A.BABY_COLS[0], t: 1, happy: true });
  A.egg(g, w * 0.7, h * 0.66, h * 0.5, { seed: 3, crack: 0.6 });
  A.egg(g, w * 0.86, h * 0.76, h * 0.32, { seed: 9, gold: true });
}

function begin() {
  if (['start', 'end'].some(id => isOpen(id) && $(id).classList.contains('arming'))) return;
  Sound.unlock();
  hide('start'); hide('end');
  $('menuBtn').hidden = false;
  G.paused = false;
  newRun();
  last = performance.now(); acc = 0;
  try { fgC.focus({ preventScroll: true }); } catch (e) {}
}

function showEnd() {
  const run = G.run;
  G.phase = 'done';
  const eggs = run.found, total = run.eggsTotal, gold = run.golden;
  const share = eggs / Math.max(1, total);
  $('endTitle').textContent = eggs === total ? 'Cuibul e plin!' : share >= 0.7 ? 'Ce turmă!' : share >= 0.4 ? 'Turmă frumoasă' : 'Primii pui';
  $('endSub').textContent = eggs + ' pui din ' + total + ' ouă' + (gold ? ' · ' + gold + (gold === 1 ? ' pui de aur' : ' pui de aur') : '');
  $('endBest').textContent = run.bestCombo >= 3 ? 'Cea mai lungă serie: ' + run.bestCombo + ' ouă la rând.' : '';
  const list = $('facts'); list.innerHTML = '';
  const seen = {};
  const found = {};
  for (const h of run.history) if (h.result === 'found') found[h.S + 'x' + h.N] = true;
  let open = 0;
  for (const h of run.history) {
    const k = h.S + 'x' + h.N;
    if (seen[k]) continue; seen[k] = 1;
    const d = document.createElement('li');
    const ok = !!found[k];
    if (!ok) open++;
    d.className = ok ? 'ok' : 'again';
    d.textContent = h.S + ' × ' + h.N + ' = ' + h.P;
    d.setAttribute('aria-label', d.textContent + (ok ? ', găsit' : ', revine data viitoare'));
    list.appendChild(d);
  }
  $('endFoot').textContent = open ? 'Ouăle cu ↺ revin în expediția următoare.' : 'Ai găsit toate ouăle!';
  show('end', 'againBtn');
  drawHerd();
  announce($('endTitle').textContent + '. ' + $('endSub').textContent + '.');
}
function drawHerd() {
  const c = $('herd');
  const w = c.clientWidth || 300, h = c.clientHeight || 90, dpr = Math.min(3, window.devicePixelRatio || 1);
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const babies = V.nest;
  const n = babies.length;
  if (!n) {
    A.egg(g, w / 2, h * 0.55, h * 0.6, { seed: 4 });
    return;
  }
  const mamaS = h * 0.77;
  A.dino(g, w - mamaS * 0.93, h * 0.95, mamaS, -1, { col: A.MAMA_COL, t: 0.3, happy: true });
  const room = w - mamaS * 1.55 - 20;
  const cols = n > 8 ? Math.ceil(n / 2) : n;
  const s = Math.min(h * 0.44, room / Math.max(4, cols) * 1.18);
  const step = Math.min(s * 0.95, (room - s) / Math.max(1, cols - 1));
  babies.forEach((bb, i) => {
    const x = 10 + s * 0.98 + (i % cols) * step, y = h * (n > cols && i < cols ? 0.69 : 0.95);
    A.dino(g, x, y, bb.golden ? s * 1.15 : s, 1, { col: bb.golden ? A.GOLD_COL : A.BABY_COLS[bb.col % 6], t: i, happy: i % 3 === 0 });
    if (bb.golden) A.sparkle(g, x + s * 0.3, y - s * 1.1, s * 0.16, i);
  });
}

$('startBtn').addEventListener('click', begin);
$('againBtn').addEventListener('click', begin);
$('pickBtn').addEventListener('click', () => {
  hide('end');
  G.phase = 'menu';
  V.board = null;
  buildPicker();
  show('start', 'startBtn');
  drawStartArt();
});
$('menuBtn').addEventListener('click', openMenu);
digBtn.addEventListener('click', () => { requestDig(); fgC.focus({ preventScroll: true }); });
scoutBtn.addEventListener('click', () => { Sound.unlock(); tryScout(); });
$('resumeBtn').addEventListener('click', closeMenu);
$('menu').addEventListener('click', e => { if (e.target === $('menu')) closeMenu(); });
$('restartBtn').addEventListener('click', () => {
  $('restartBtn').hidden = true;
  $('restartNote').hidden = $('confirmRestart').hidden = false;
  $('resumeBtn').focus({ preventScroll: true });
});
$('confirmRestart').addEventListener('click', () => { hide('menu'); begin(); });
const soundToggle = $('soundToggle');
function setSound(v) {
  Sound.enabled = v;
  soundToggle.setAttribute('aria-checked', String(v));
  soundToggle.querySelector('.state').textContent = v ? 'pornit' : 'oprit';
  store('sound', v ? '1' : '0');
}
soundToggle.addEventListener('click', () => setSound(soundToggle.getAttribute('aria-checked') !== 'true'));

document.addEventListener('visibilitychange', () => {
  if (document.hidden) G.paused = true;
  else if (!isOpen('menu')) { G.paused = false; last = performance.now(); acc = 0; }
});
let resizeTimer = 0;
function relayout() {
  layout();
  A.resetCaches();
  paintBg();
  if (V.board && !M.moving) {
    const s = rexSpot(V.board.at); V.rex.x = s.x; V.rex.y = s.y;
  }
  if (isOpen('start')) drawStartArt();
  if (isOpen('end')) drawHerd();
}
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(relayout, 90); });

/* ---- boot ------------------------------------------------------------------- */
G.group = load('group', 'mic');
if (!Sim.GROUPS.some(g => g.id === G.group)) G.group = 'mic';
layout();
buildPicker();
setSound(load('sound', '1') === '1');
paintBg();
show('start', 'startBtn');
drawStartArt();
$('menuBtn').hidden = true;
if (document.fonts && document.fonts.load) {
  document.fonts.load('900 20px "Grandstander"').then(() => { A.resetCaches(); paintBg(); if (isOpen('start')) drawStartArt(); }).catch(() => {});
}
requestAnimationFrame(frame);

if (params.get('test') === '1') {
    const s = document.createElement('script');
    s.src = 'test.js';
    s.onload = () => {
      const r = Rex.Test.runAll(200);
      console.table(r.rows);
      for (const c of r.checks) console.log((c[1] ? 'PASS ' : 'FAIL ') + c[0] + ' — ' + c[2]);
      const pre = document.createElement('pre');
      pre.className = 'testout';
      pre.textContent = r.rows.map(x => [x.bot, x.eggs, x.golden, x.boards, x.level].join('  ')).join('\n') + '\n\n' +
        r.checks.map(c => (c[1] ? '✓ ' : '✗ ') + c[0] + ' — ' + c[2]).join('\n');
      document.body.appendChild(pre);
    };
    document.head.appendChild(s);
}
})();
