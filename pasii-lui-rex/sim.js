/* Pașii lui Rex · rules. No DOM, canvas, timers or audio: state in, events out.
   A board: one stride S, ten stones worth S, 2S … 10S, a few eggs buried under
   some of them, and paws (digs) = eggs + 1. Rex only goes forward. */
(function (root) {
'use strict';

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const GROUPS = [
  { id: 'mic',   name: 'Pași mici',   steps: [2, 3, 4, 5, 10] },
  { id: 'mediu', name: 'Pași medii',  steps: [6, 7] },
  { id: 'mare',  name: 'Pași mari',   steps: [8, 9] },
  { id: 'tot',   name: 'Toată valea', steps: [2, 3, 4, 5, 6, 7, 8, 9, 10] },
];

/* named so the balance can be re-tuned without reading the code */
const RULES = {
  stones: 10,              // stones 1..10; 0 is the start post, 11 is Mama's nest
  boards: 4,
  eggs: [3, 3, 4, 4],
  eggsFirstRun: [3, 3, 3, 4],
  spare: 1,                // paws = eggs + spare
  fogLevel: [0.62, 0.16, 0.12, 0.12],
  levelFound: 0.06, levelFossil: 0.05, levelLost: 0.06,
  maxRetries: 2,           // retries placed on one board
};

/* how hard a factor feels to most children: x2, x10, x5 first, x7 and x8 last */
const TD = { 1: 0, 2: 0.05, 10: 0.10, 5: 0.20, 3: 0.35, 4: 0.42, 9: 0.60, 6: 0.66, 8: 0.80, 7: 0.86 };
const factDiff = (S, N) => (TD[S] + TD[N]) / 2;
const key = (S, N) => S + 'x' + N;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function groupOf(id) { return GROUPS.find(g => g.id === id) || GROUPS[3]; }

/* opts: { seed, group, level 0..1, firstRun, review: [{S,N}] } */
function newRun(opts) {
  const o = opts || {};
  const seed = (o.seed >>> 0) || 1;
  const run = {
    seed, rng: mulberry32(seed),
    group: groupOf(o.group).id,
    level: clamp(o.level == null ? 0.2 : o.level, 0, 1),
    firstRun: !!o.firstRun,
    idx: -1, board: null,
    babies: 0, golden: 0, found: 0, eggsTotal: 0,
    history: [],             // {S,N,P,fog,result:'found'|'lost'}
    retries: (o.review || []).filter(f => f && f.S >= 2 && f.N >= 2).map(f => ({ S: f.S, N: f.N })),
    used: {}, stridesUsed: [], combo: 0, bestCombo: 0, over: false,
  };
  startBoard(run);
  return run;
}

function pickStride(run) {
  const steps = groupOf(run.group).steps;
  if (run.firstRun && run.idx === 0) return steps[0];
  let lo = 9, hi = -9;
  for (const S of steps) { lo = Math.min(lo, TD[S]); hi = Math.max(hi, TD[S]); }
  /* a gentle climb inside the run: the night board is the hardest */
  const want = lo + clamp(run.level + 0.1 * run.idx, 0, 1) * (hi - lo);
  let cands = steps.filter(S => run.stridesUsed.indexOf(S) < 0);
  if (!cands.length) cands = steps.filter(S => S !== run.stridesUsed[run.stridesUsed.length - 1]);
  if (!cands.length) cands = steps.slice();
  cands = cands.map(S => ({ S, d: Math.abs(TD[S] - want) + run.rng() * 0.35 }));
  cands.sort((a, b) => a.d - b.d);
  return cands[0].S;
}

function pickFacts(run, S, n) {
  const out = [];
  const taken = {};
  if (run.firstRun && run.idx === 0) {
    out.push({ N: 2, retry: false });
    taken[2] = 1;
  }
  /* retries first: the same fact, or its twin turned round when the stride is the other factor */
  for (let i = 0; i < run.retries.length && out.length < Math.min(n - 1, RULES.maxRetries); i++) {
    const f = run.retries[i];
    let N = 0;
    if (f.S === S) N = f.N; else if (f.N === S) N = f.S;
    if (N >= 2 && N <= 10 && !taken[N]) {
      out.push({ N, retry: true }); taken[N] = 1;
      run.retries.splice(i, 1); i--;
    }
  }
  const want = 0.05 + clamp(run.level + 0.08 * run.idx, 0, 1) * 0.8;
  const cands = [];
  for (let N = 2; N <= 10; N++) {
    if (taken[N]) continue;
    const fresh = !run.used[key(S, N)] && !run.used[key(N, S)];
    cands.push({ N, d: Math.abs(TD[N] - want) + run.rng() * 0.45 + (fresh ? 0 : 0.5) });
  }
  cands.sort((a, b) => a.d - b.d);
  /* easy factors sit on the first stones; cap them so "dig the first stones" is not a strategy */
  const maxLow = Math.floor(n / 2);
  let tens = out.some(f => f.N === 10) ? 1 : 0;
  let low = out.filter(f => f.N <= 5).length;
  for (const c of cands) {
    if (out.length >= n) break;
    if (c.N === 10 && tens) continue;      // x10 is too easy to spend two eggs on
    if (c.N <= 5 && low >= maxLow) continue;
    if (c.N === 10) tens++;
    if (c.N <= 5) low++;
    out.push({ N: c.N, retry: false });
  }
  return out;
}

function startBoard(run) {
  run.idx++;
  if (run.idx >= RULES.boards) { run.over = true; run.board = null; return; }
  const S = pickStride(run);
  run.stridesUsed.push(S);
  const n = (run.firstRun ? RULES.eggsFirstRun : RULES.eggs)[run.idx];
  const fog = !(run.firstRun && run.idx === 0) && run.level >= RULES.fogLevel[run.idx];
  const facts = pickFacts(run, S, n);
  const eggs = facts.map(f => ({ N: f.N, P: S * f.N, retry: f.retry, found: false, lost: false }));
  for (const e of eggs) run.used[key(S, e.N)] = 1;
  /* the order the plaque lists them in: sorted for a first run, shuffled after that */
  const order = eggs.map((e, i) => i);
  if (!run.firstRun) for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(run.rng() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t;
  } else order.sort((a, b) => eggs[a].N - eggs[b].N);
  run.board = {
    S, fog, eggs, order,
    at: 0, paws: n + RULES.spare, pawsMax: n + RULES.spare,
    dug: new Array(RULES.stones + 2).fill(null),
    fossils: 0, found: 0, lost: 0, scoutStone: 0, done: false, perfect: false,
  };
  run.combo = 0;
  run.eggsTotal += n;
}

const value = (b, k) => b.S * k;
const eggAt = (b, k) => b.eggs.find(e => e.N === k) || null;
const canScout = b => b.fog && !b.done && !b.scoutStone && !b.fossils && !b.lost &&
  b.at >= 1 && b.at <= RULES.stones && !b.dug[b.at] &&
  b.found < b.eggs.length && b.paws > b.eggs.length - b.found;

function legal(run) {
  const b = run.board;
  if (run.over) return [];
  if (b.done) return ['next'];
  const out = [];
  if (b.at <= RULES.stones) out.push('hop');
  if (b.at >= 1 && b.at <= RULES.stones && b.paws > 0 && !b.dug[b.at]) out.push('dig');
  if (canScout(b)) out.push('scout');
  return out;
}

function step(run, action) {
  const ev = [];
  const b = run.board;
  const a = typeof action === 'string' ? action : action && action.t;
  if (run.over || !b) return ev;

  if (a === 'next') {
    if (!b.done) return ev;
    startBoard(run);
    ev.push(run.over ? { e: 'runEnd' } : { e: 'board', idx: run.idx });
    return ev;
  }
  if (b.done) return ev;

  if (a === 'scout' && canScout(b)) {
    b.scoutStone = b.at;
    b.paws--;
    ev.push({ e: 'scout', k: b.at, value: value(b, b.at) });
    return ev;
  }

  if (a === 'hop') {
    if (b.at > RULES.stones) return ev;
    const from = b.at;
    /* the stone left behind crumbles; an egg still in it is gone for this board */
    if (from >= 1) {
      const e = eggAt(b, from);
      if (e && !e.found && !e.lost) {
        e.lost = true; b.lost++;
        run.combo = 0;
        run.level = clamp(run.level - RULES.levelLost, 0, 1);
        run.history.push({ S: b.S, N: e.N, P: e.P, fog: b.fog, result: 'lost' });
        run.retries.push({ S: b.S, N: e.N });
        ev.push({ e: 'lost', k: from, N: e.N, P: e.P });
      }
      ev.push({ e: 'crumble', k: from });
    }
    b.at = from + 1;
    if (b.at <= RULES.stones) {
      ev.push({ e: 'hop', from, to: b.at, value: value(b, b.at) });
    } else {
      ev.push({ e: 'hop', from, to: b.at, value: 0, mama: true });
      endBoard(run, ev);
    }
    return ev;
  }

  if (a === 'dig') {
    const k = b.at;
    if (k < 1 || k > RULES.stones || b.dug[k]) return ev;
    if (b.paws <= 0) { ev.push({ e: 'noPaw' }); return ev; }
    b.paws--;
    const e = eggAt(b, k);
    if (e && !e.found && !e.lost) {
      e.found = true; b.found++; b.dug[k] = 'egg';
      run.found++; run.babies++;
      run.combo++; run.bestCombo = Math.max(run.bestCombo, run.combo);
      run.level = clamp(run.level + RULES.levelFound, 0, 1);
      run.history.push({ S: b.S, N: e.N, P: e.P, fog: b.fog, result: 'found' });
      ev.push({ e: 'hatch', k, N: e.N, P: e.P, combo: run.combo, retry: e.retry, last: b.found === b.eggs.length });
    } else {
      b.dug[k] = 'fossil'; b.fossils++;
      run.combo = 0;
      run.level = clamp(run.level - RULES.levelFossil, 0, 1);
      ev.push({ e: 'fossil', k, value: value(b, k), N: k, paws: b.paws });
    }
    if (b.paws === 0 && b.found < b.eggs.length) ev.push({ e: 'noPaw' });
    return ev;
  }
  return ev;
}

function endBoard(run, ev) {
  const b = run.board;
  b.done = true;
  b.perfect = b.found === b.eggs.length && b.fossils === 0 && !b.scoutStone;
  if (b.perfect) { run.golden++; run.babies++; }
  ev.push({ e: 'boardEnd', perfect: b.perfect, found: b.found, eggs: b.eggs.length, last: run.idx === RULES.boards - 1 });
}

const Sim = { GROUPS, RULES, TD, mulberry32, factDiff, key, groupOf, newRun, step, legal, value, eggAt, canScout, clamp };
if (typeof module !== 'undefined' && module.exports) module.exports = Sim;
root.Rex = root.Rex || {};
root.Rex.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
