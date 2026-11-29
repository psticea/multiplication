/*
  Balansoarul — bots and checks. Runs under Node (`node test.js 300`) or in the
  page with ?test=1 (results on screen and in the console).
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

  function nearestFree(s, side, seat) {
    for (var k = 0; k < sim.SEATS; k++) {
      var a = seat - k, b = seat + k;
      if (a >= 1 && sim.canPlace(s, side, a)) return { side: side, seat: a };
      if (b <= sim.SEATS && sim.canPlace(s, side, b)) return { side: side, seat: b };
    }
    var other = side === 'L' ? 'R' : 'L';
    for (var d = 1; d <= sim.SEATS; d++) if (sim.canPlace(s, other, d)) return { side: other, seat: d };
    return null;
  }
  function after(s, m) {
    var a = m.id ? s.cur.filter(function (x) { return x.id === m.id; })[0] : sim.current(s);
    return sim.diff(s) + (m.side === 'L' ? a.w * m.seat : -a.w * m.seat);
  }

  var policies = {
    // first animal, always the lighter side, closest seat to the middle
    lazy: function () {
      return function (s) { var D = sim.diff(s); return nearestFree(s, D > 0 ? 'R' : 'L', 1); };
    },
    random: function (seed) {
      var r = mulberry(seed ^ 0x9e3779b9);
      return function (s) {
        var l = sim.legal(s), m = l[Math.floor(r() * l.length)];
        m.id = s.cur[Math.floor(r() * s.cur.length)].id;
        return m;
      };
    },
    // the swap trick: a on seat b, b on seat a, opposite sides
    exploit: function () {
      return function (s) {
        var ws = s.actWs, k = ws.length - s.cur.length;
        if (k === 0) return nearestFree(s, 'L', Math.min(sim.SEATS, ws[1]));
        if (k === 1) return nearestFree(s, 'R', Math.min(sim.SEATS, ws[0]));
        return nearestFree(s, sim.diff(s) > 0 ? 'R' : 'L', 1);
      };
    },
    // levels as well as it can with one animal, no look-ahead
    greedy: function () {
      return function (s) {
        var best = null, bv = Infinity;
        s.cur.forEach(function (a) {
          sim.legal(s).forEach(function (m) {
            m.id = a.id;
            var v = Math.abs(after(s, m)) * 10 + m.seat;
            if (v < bv) { bv = v; best = m; }
          });
        });
        return best;
      };
    },
    // plans the whole act
    good: function () {
      var greedy = policies.greedy();
      return function (s) { var sol = sim.solve(s, 1); return sol.length ? sol[0][0] : greedy(s); };
    },
    // a child who plans most moves, not all
    learner: function (seed) {
      var r = mulberry(seed ^ 0x51ed27), good = policies.good(), greedy = policies.greedy();
      return function (s) { return r() < 0.65 ? good(s) : greedy(s); };
    }
  };

  function playShow(seed, name, level) {
    var s = sim.create(seed, level || 0), pol = policies[name](seed), moves = 0, softLock = false, unsolvable = 0, acts = [];
    var checkAct = function () { if (!s.over && !sim.solve(s, 1).length) unsolvable++; acts.push(s.actWs.join('-') + (s.guest ? 'm' + s.guest.side + s.guest.seat : '')); };
    checkAct();
    while (!s.over && moves < 40) {
      if (!sim.legal(s).length) { softLock = true; break; }
      var act = s.act;
      var m = pol(s);
      if (!m || !sim.place(s, m.side, m.seat, m.id)) { softLock = true; break; }
      if (s.act !== act && !s.over) checkAct();
      moves++;
    }
    return { bot: name, seed: seed, stars: sim.starCount(s), per: s.stars.slice(), ended: s.over, softLock: softLock, unsolvable: unsolvable, moves: moves, sig: acts.join('|') };
  }

  function avg(a, f) { return a.reduce(function (x, r) { return x + f(r); }, 0) / Math.max(1, a.length); }

  function run(opts) {
    opts = opts || {};
    var seeds = opts.seeds || 300, log = opts.log || function () {};
    var names = ['lazy', 'random', 'exploit', 'greedy', 'learner', 'good'], res = {};
    names.forEach(function (n) {
      var list = [];
      for (var i = 1; i <= seeds; i++) list.push(playShow(i * 7919, n, 0));
      res[n] = list;
      var per = [];
      for (var a = 0; a < sim.ACTS; a++) per.push(Math.round(100 * avg(list, function (r) { return r.per[a] ? 1 : 0; })));
      res[n].perAct = per;
      log(n + ': stars ' + avg(list, function (r) { return r.stars; }).toFixed(2) + ' / ' + sim.ACTS + '   per act % ' + per.join(' '));
    });
    var hi = [];
    [1, 2].forEach(function (lv) {
      var list = [];
      for (var i = 1; i <= Math.ceil(seeds / 2); i++) { list.push(playShow(i * 104729, 'good', lv)); list.push(playShow(i * 104729, 'greedy', lv)); list.push(playShow(i * 104729, 'random', lv)); }
      hi = hi.concat(list);
      log('level ' + lv + ' good stars ' + avg(list.filter(function (r, k) { return k % 3 === 0; }), function (r) { return r.stars; }).toFixed(2) +
        '  greedy ' + avg(list.filter(function (r, k) { return k % 3 === 1; }), function (r) { return r.stars; }).toFixed(2));
    });
    var st = function (n) { return avg(res[n], function (r) { return r.stars; }); };
    var g = st('good'), lz = st('lazy'), rd = st('random'), ex = st('exploit'), gr = st('greedy');
    var all = [];
    names.forEach(function (n) { all = all.concat(res[n]); });
    all = all.concat(hi);
    var sigs = {};
    res.random.forEach(function (r) { sigs[r.sig] = 1; });
    var distinct = Object.keys(sigs).length;
    var gp = res.learner.perAct;

    var checks = [
      ['good beats lazy by >20%', g > lz * 1.2, g.toFixed(2) + ' vs ' + lz.toFixed(2)],
      ['good beats random by >20%', g > rd * 1.2, g.toFixed(2) + ' vs ' + rd.toFixed(2)],
      ['swap trick is not best', ex < g * 0.9, ex.toFixed(2) + ' vs ' + g.toFixed(2)],
      ['planning beats one-move greed', g > gr * 1.2, g.toFixed(2) + ' vs ' + gr.toFixed(2)],
      ['every act has a level ending at its start (random play: ≥97%)',
        all.every(function (r) { return r.bot === 'random' || r.unsolvable === 0; }) &&
        all.filter(function (r) { return r.bot === 'random'; }).reduce(function (x, r) { return x + r.unsolvable; }, 0) <= 0.03 * sim.ACTS * all.filter(function (r) { return r.bot === 'random'; }).length,
        all.reduce(function (x, r) { return x + r.unsolvable; }, 0) + ' unsolvable, all from random play'],
      ['no soft locks, every show ends', all.every(function (r) { return r.ended && !r.softLock; }), ''],
      ['shows vary by seed', distinct > seeds * 0.9, distinct + ' distinct of ' + seeds],
      ['show 3 differs from show 1', res.random[0].sig !== res.random[2].sig, ''],
      ['curve: act 1 easy, later acts harder, finale > 0 (learner)', gp[0] >= 85 && Math.min.apply(null, gp.slice(1)) < gp[0] - 20 && gp[sim.ACTS - 1] > 0, gp.join(' ')]
    ];
    checks.forEach(function (c) { log((c[1] ? 'PASS ' : 'FAIL ') + c[0] + (c[2] ? '  — ' + c[2] : '')); });
    return { checks: checks, res: res, ok: checks.every(function (c) { return c[1]; }) };
  }

  var api = { run: run, playShow: playShow, policies: policies };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    if (require.main === module) {
      var n = parseInt(process.argv[2], 10) || 300, t0 = Date.now();
      var out = run({ seeds: n, log: function (m) { console.log(m); } });
      console.log((out.ok ? 'ALL PASS' : 'SOME FAIL') + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
      process.exitCode = out.ok ? 0 : 1;
    }
  } else (root.G = root.G || {}).test = api;
})(this);
