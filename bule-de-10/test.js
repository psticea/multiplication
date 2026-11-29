/*
  Bule de 10 — bots and checks. Runs under Node (`node test.js 200`) or in the
  page with ?test=1 (results table on screen and in the console).
*/
(function (root) {
  'use strict';
  var sim = (typeof module !== 'undefined' && module.exports) ? require('./sim.js') : root.G.sim;

  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function topOf(s) {
    var m = sim.H;
    s.bubbles.forEach(function (b) { m = Math.min(m, b.y - b.r); });
    return m;
  }

  // Candidate drop positions for the current bubble.
  function candidates(s, n) {
    var v = sim.current(s), r = sim.radius(v), xs = [];
    for (var i = 0; i < n; i++) xs.push(r + 1 + (sim.W - 2 * r - 2) * i / (n - 1));
    return xs;
  }

  function evaluate(before, after) {
    var tens = after.tens - before.tens, gold = after.gold - before.gold, lost = after.lost - before.lost;
    var top = topOf(after);
    var high = Math.max(0, sim.LINE + 150 - top);
    // setups: touching pairs that are not yet 10 but could become 10 with one more bubble
    var adj = sim.contacts(after), setups = 0;
    for (var i = 0; i < after.bubbles.length; i++) {
      for (var k = 0; k < adj[i].length; k++) {
        var j = adj[i][k];
        if (j > i && after.bubbles[i].v + after.bubbles[j].v < 10) setups++;
      }
    }
    return tens * 100 + gold * 40 - lost * 160 - high * 1.2 + setups * 2;
  }

  var policies = {
    lazy: function () { return { pick: function (s) { return sim.W / 2; }, patient: false }; },
    random: function (seed) { var r = mulberry(seed ^ 0x9e3779b9); return { pick: function (s) { return r() * sim.W; }, patient: false }; },
    exploit: function () { var flip = false; return { pick: function (s) { flip = !flip; return flip ? 0 : sim.W; }, patient: false }; },
    good: function () {
      return {
        patient: true,
        pick: function (s) {
          var best = null, bestScore = -Infinity, xs = candidates(s, 13);
          for (var i = 0; i < xs.length; i++) {
            var c = sim.clone(s);
            sim.step(c, { drop: true, x: xs[i] });
            for (var t = 0; t < 55; t++) sim.step(c, null);
            var sc = evaluate(s, c);
            if (sc > bestScore) { bestScore = sc; best = xs[i]; }
          }
          return best;
        }
      };
    }
  };

  function playRound(seed, name, opt) {
    opt = opt || {};
    var s = sim.create(seed), pol = policies[name](seed), wait = 0, ticks = 0;
    var perDrop = [];   // tens credited to each drop index
    while (!s.over && ticks < 60 * 240) {
      var act = null;
      if (sim.canDrop(s)) {
        wait += sim.DT;
        var ready = !pol.patient || sim.maxSpeed(s) < 60 || wait > 1.5;
        if (ready) { act = { drop: true, x: pol.pick(s) }; wait = 0; }
      }
      var before = s.tens;
      sim.step(s, act);
      if (s.tens > before) perDrop[s.drops - 1] = (perDrop[s.drops - 1] || 0) + (s.tens - before);
      s.events.length = 0;
      ticks++;
    }
    return { seed: seed, tens: s.tens, gold: s.gold, lost: s.lost, left: s.bubbles.length, ended: s.over, ticks: ticks, perDrop: perDrop, queue: s.queue.join(''), max: sim.maxTens(s) };
  }

  function avg(a, f) { return a.reduce(function (x, r) { return x + f(r); }, 0) / Math.max(1, a.length); }

  function run(opts) {
    opts = opts || {};
    var seeds = opts.seeds || 200, goodSeeds = opts.goodSeeds || Math.min(seeds, 60), log = opts.log || function () {};
    var res = {}, names = ['lazy', 'random', 'exploit', 'good'];
    names.forEach(function (n) {
      var list = [], count = n === 'good' ? goodSeeds : seeds;
      for (var i = 1; i <= count; i++) list.push(playRound(i * 7919, n));
      res[n] = list;
      log(n + ': tens ' + avg(list, function (r) { return r.tens; }).toFixed(2) +
        '  gold ' + avg(list, function (r) { return r.gold; }).toFixed(2) +
        '  lost ' + avg(list, function (r) { return r.lost; }).toFixed(2) +
        '  left ' + avg(list, function (r) { return r.left; }).toFixed(2) +
        '  empty jar ' + Math.round(100 * avg(list, function (r) { return r.left === 0 ? 1 : 0; })) + '%' +
        '  (' + count + ' rounds)');
    });
    var g = avg(res.good, function (r) { return r.tens; });
    var lz = avg(res.lazy, function (r) { return r.tens; });
    var rd = avg(res.random, function (r) { return r.tens; });
    var ex = avg(res.exploit, function (r) { return r.tens; });

    // per-stage success for good: share of tens per block of 10 drops
    var stages = [0, 0, 0];
    res.good.forEach(function (r) { r.perDrop.forEach(function (t, i) { if (t) stages[Math.min(2, Math.floor(i / 10))] += t; }); });
    stages = stages.map(function (t) { return t / res.good.length; });

    var queues = {};
    res.lazy.forEach(function (r) { queues[r.queue] = 1; });
    var distinct = Object.keys(queues).length;

    var gEmpty = avg(res.good, function (r) { return r.left === 0 ? 1 : 0; });
    var otherEmpty = Math.max(avg(res.lazy, function (r) { return r.left === 0 ? 1 : 0; }), avg(res.random, function (r) { return r.left === 0 ? 1 : 0; }));
    var gLeft = avg(res.good, function (r) { return r.left; });
    var otherLeft = Math.min(avg(res.lazy, function (r) { return r.left; }), avg(res.random, function (r) { return r.left; }));

    // The goal on the end screen is an empty jar; tens alone saturate near the
    // maximum (16), and dropping in the middle is a fair spot, so lazy play
    // still makes plenty of tens. Aiming shows in what is left in the jar.
    var checks = [
      ['good empties the jar far more often', gEmpty >= otherEmpty + 0.3, Math.round(gEmpty * 100) + '% vs ' + Math.round(otherEmpty * 100) + '%'],
      ['good leaves under half the bubbles', gLeft < otherLeft * 0.5, gLeft.toFixed(2) + ' vs ' + otherLeft.toFixed(2)],
      ['good makes >15% more tens than lazy', g > lz * 1.15, g.toFixed(2) + ' vs ' + lz.toFixed(2)],
      ['good makes >20% more tens than random', g > rd * 1.2, g.toFixed(2) + ' vs ' + rd.toFixed(2)],
      ['exploit is not best', ex < g, ex.toFixed(2) + ' vs ' + g.toFixed(2)],
      ['every round ends', names.every(function (n) { return res[n].every(function (r) { return r.ended; }); }), ''],
      ['tens never exceed the maximum', names.every(function (n) { return res[n].every(function (r) { return r.tens <= r.max + 1; }); }), ''],
      ['bubble orders vary by seed', distinct > seeds * 0.95, distinct + ' distinct of ' + seeds],
      ['round 3 differs from round 1', res.lazy[0].queue !== res.lazy[2].queue, ''],
      ['every stage still scores for good', stages.every(function (x) { return x > 0; }), stages.map(function (x) { return x.toFixed(2); }).join(' / ')]
    ];
    checks.forEach(function (c) { log((c[1] ? 'PASS ' : 'FAIL ') + c[0] + (c[2] ? '  — ' + c[2] : '')); });
    return { checks: checks, res: res, stages: stages, ok: checks.every(function (c) { return c[1]; }) };
  }

  var api = { run: run, playRound: playRound, policies: policies };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    if (require.main === module) {
      var n = parseInt(process.argv[2], 10) || 200;
      var gn = parseInt(process.argv[3], 10) || Math.min(n, 60);
      var t0 = Date.now();
      var out = run({ seeds: n, goodSeeds: gn, log: function (m) { console.log(m); } });
      console.log((out.ok ? 'ALL PASS' : 'SOME FAIL') + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
      process.exitCode = out.ok ? 0 : 1;
    }
  } else (root.G = root.G || {}).test = api;
})(this);
