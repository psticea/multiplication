/* Pașii lui Rex · bots and checks. Node: `node test.js`. Browser: ?test=1 prints the table. */
(function (root) {
'use strict';
const Sim = (typeof module !== 'undefined' && module.exports) ? require('./sim.js') : root.Rex.Sim;

/* each bot sees what a child sees: the stride, the stone it stands on, the plaque */
const BOTS = {
  /* knows every fact */
  good: (run, rng) => {
    const b = run.board;
    return b.at >= 1 && !b.dug[b.at] && b.eggs.some(e => e.N === b.at && !e.found) ? 'dig' : 'hop';
  },
  /* knows each fact 70% of the time, otherwise is one hop out */
  shaky: (run, rng, mem) => {
    const b = run.board;
    if (!mem.board || mem.board !== b) {
      mem.board = b;
      mem.plan = b.eggs.map(e => rng() < 0.7 ? e.N : Math.max(1, Math.min(10, e.N + (rng() < 0.5 ? -1 : 1))));
    }
    return b.at >= 1 && !b.dug[b.at] && mem.plan.indexOf(b.at) >= 0 && b.paws > 0 ? 'dig' : 'hop';
  },
  /* the obvious trick: dig on every stone until the paws run out */
  lazy: (run) => {
    const b = run.board;
    return b.at >= 1 && b.paws > 0 && !b.dug[b.at] ? 'dig' : 'hop';
  },
  /* spends its paws evenly along the trail */
  exploit: (run) => {
    const b = run.board;
    const every = Math.max(1, Math.floor(10 / b.pawsMax));
    return b.at >= 1 && b.at % every === 0 && b.paws > 0 && !b.dug[b.at] ? 'dig' : 'hop';
  },
  random: (run, rng) => {
    const b = run.board;
    return b.at >= 1 && b.paws > 0 && rng() < 0.4 ? 'dig' : 'hop';
  },
};

function play(botName, seed, group, level) {
  const run = Sim.newRun({ seed, group, level: level == null ? 0.2 : level, firstRun: false });
  const rng = Sim.mulberry32(seed ^ 0x9e3779b9);
  const bot = BOTS[botName], mem = {};
  let guard = 0;
  const perBoard = [];
  const levels = [];
  while (!run.over && guard++ < 500) {
    const b = run.board;
    const legal = Sim.legal(run);
    if (!legal.length) return { stuck: true };
    let a = b.done ? 'next' : bot(run, rng, mem);
    if (legal.indexOf(a) < 0) a = legal[0];
    if (a === 'next') { perBoard.push(b.found / b.eggs.length); levels.push(run.level); }
    Sim.step(run, a);
  }
  return { stuck: guard >= 500, eggs: run.found, total: run.eggsTotal, golden: run.golden, perBoard, level: run.level,
           strides: run.stridesUsed.join(','), first: run.history.slice(0, 3).map(h => h.S + 'x' + h.N).join(' ') };
}

function runAll(nSeeds) {
  const N = nSeeds || 200;
  const rows = [], checks = [];
  const mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const res = {};
  for (const name of Object.keys(BOTS)) {
    const r = { eggs: [], golden: [], stuck: 0, perBoard: [[], [], [], []], level: [] };
    for (const g of Sim.GROUPS) for (let s = 1; s <= N; s++) {
      const o = play(name, s * 7919 + g.id.length, g.id, 0.2);
      if (o.stuck) { r.stuck++; continue; }
      r.eggs.push(o.eggs / o.total); r.golden.push(o.golden); r.level.push(o.level);
      o.perBoard.forEach((v, i) => r.perBoard[i].push(v));
    }
    res[name] = r;
    rows.push({ bot: name, eggs: (100 * mean(r.eggs)).toFixed(0) + '%', golden: mean(r.golden).toFixed(2),
                boards: r.perBoard.map(a => (100 * mean(a)).toFixed(0)).join('/'), level: mean(r.level).toFixed(2), stuck: r.stuck });
  }
  const g = mean(res.good.eggs);
  for (const other of ['lazy', 'random', 'exploit']) {
    const o = mean(res[other].eggs);
    checks.push([`good beats ${other} by >20 points`, g - o > 0.2, `${(100 * g).toFixed(0)}% vs ${(100 * o).toFixed(0)}%`]);
  }
  const best = Object.keys(res).sort((a, b) => mean(res[b].eggs) - mean(res[a].eggs))[0];
  checks.push(['no trick beats knowing the facts', best === 'good', 'best: ' + best]);
  checks.push(['every run ends (no soft lock)', Object.values(res).every(r => r.stuck === 0), Object.values(res).map(r => r.stuck).join(',')]);
  checks.push(['golden eggs only for clean boards', mean(res.lazy.golden) < 0.3 && mean(res.good.golden) > 3.5,
               `good ${mean(res.good.golden).toFixed(2)} · lazy ${mean(res.lazy.golden).toFixed(2)}`]);
  checks.push(['shaky still wins most eggs', mean(res.shaky.eggs) > 0.55, (100 * mean(res.shaky.eggs)).toFixed(0) + '%']);
  /* variety: strides and first facts differ across seeds */
  const sigs = new Set(), firsts = new Set();
  for (let s = 1; s <= 50; s++) { const o = play('good', s, 'tot', 0.4); sigs.add(o.strides); firsts.add(o.first); }
  checks.push(['variety across seeds', sigs.size > 20 && firsts.size > 30, `${sigs.size} stride orders, ${firsts.size} openings / 50`]);
  /* board 3 differs from board 1 */
  let diff = 0;
  for (let s = 1; s <= 50; s++) {
    const run = Sim.newRun({ seed: s, group: 'tot', level: 0.5 });
    const b1 = run.board.S + ':' + run.board.eggs.map(e => e.N).join(',');
    while (run.idx < 2) { const l = Sim.legal(run); Sim.step(run, l.indexOf('next') >= 0 ? 'next' : 'hop'); }
    if (run.board.S + ':' + run.board.eggs.map(e => e.N).join(',') !== b1) diff++;
  }
  checks.push(['board 3 differs from board 1', diff >= 48, diff + '/50']);
  /* difficulty: a good player climbs while mistakes keep the trail assisted */
  checks.push(['good climbs, lazy does not', mean(res.good.level) > 0.6 && mean(res.lazy.level) < 0.35,
               `good ${mean(res.good.level).toFixed(2)} · lazy ${mean(res.lazy.level).toFixed(2)}`]);
  function finishBoard(run, knowsFacts) {
    while (!run.board.done) Sim.step(run, knowsFacts ? BOTS.good(run) : 'hop');
  }
  let earlyFog = 0, beginnerLanes = 0, scoutWorks = 0;
  for (let s = 1; s <= N; s++) {
    const make = () => Sim.newRun({ seed: s, group: 'mic', level: 0.05, firstRun: true });
    const aimed = make(), novice = make();
    const guided = !aimed.board.fog && !Sim.canScout(aimed.board);
    finishBoard(aimed, true);
    finishBoard(novice, false);
    Sim.step(aimed, 'next');
    Sim.step(novice, 'next');
    if (guided && aimed.board.fog) earlyFog++;
    if (!novice.board.fog) beginnerLanes++;
    const b = aimed.board, goldBefore = aimed.golden;
    Sim.step(aimed, 'hop');
    const ev = Sim.step(aimed, 'scout');
    const revealedOnce = ev.length === 1 && ev[0].value === b.S && b.scoutStone === 1 &&
      b.paws === b.eggs.length && Sim.step(aimed, 'scout').length === 0;
    finishBoard(aimed, true);
    if (revealedOnce && b.found === b.eggs.length && aimed.golden === goldBefore) scoutWorks++;
  }
  checks.push(['successful first board brings fog; missed eggs retain assistance',
               earlyFog === N && beginnerLanes === N, `${earlyFog}/${N} fog · ${beginnerLanes}/${N} guided`]);
  checks.push(['lantern trades only the spare; every egg is still reachable',
               scoutWorks === N, `${scoutWorks}/${N}`]);
  /* facts: products within 10x10, no fact twice on a board, x10 at most once a board */
  let bad = 0;
  for (let s = 1; s <= 300; s++) for (const gr of Sim.GROUPS) {
    const run = Sim.newRun({ seed: s, group: gr.id, level: (s % 10) / 10 });
    while (!run.over) {
      const b = run.board;
      const ns = b.eggs.map(e => e.N);
      if (new Set(ns).size !== ns.length || ns.some(n => n < 2 || n > 10) || ns.filter(n => n === 10).length > 1) bad++;
      if (gr.steps.indexOf(b.S) < 0) bad++;
      Sim.step(run, b.done ? 'next' : 'hop');
    }
  }
  checks.push(['boards are well formed', bad === 0, bad + ' bad']);
  return { rows, checks, pass: checks.every(c => c[1]) };
}

const Test = { BOTS, play, runAll };
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Test;
  if (require.main === module) {
    const r = runAll(+process.argv[2] || 200);
    console.table(r.rows);
    for (const c of r.checks) console.log((c[1] ? 'PASS ' : 'FAIL ') + c[0] + ' — ' + c[2]);
    process.exitCode = r.pass ? 0 : 1;
  }
} else {
  root.Rex = root.Rex || {};
  root.Rex.Test = Test;
}
})(typeof window !== 'undefined' ? window : globalThis);
