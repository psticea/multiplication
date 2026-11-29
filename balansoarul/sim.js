/*
  Balansoarul — rules. No DOM, canvas, timers or audio.

  Loop: drag the next circus animal onto a seat of the seesaw (seats 1–5 on
  each side of the middle). A side weighs the sum of weight × seat. An act is a
  pair of animals (both visible); after the pair the seesaw should be level
  again (left = right) for a star. Some acts open with a monkey (2) swinging
  in onto a seat; the finale is the elephant (10) and two partners. Each seat
  holds two animals. Nothing is undone and nothing fails: an act that ends
  tilted keeps its tilt and the next act can fix it.

  Every act is generated at its start, from the current board, so that a level
  ending exists (`solve`). State is one plain JSON-safe object.
*/
(function (root) {
  'use strict';

  var SEATS = 5, CAP = 2, ACTS = 6;
  var ELEPHANT = 10, MONKEY = 2;
  var KIND = { 1: 'mouse', 2: 'cat', 3: 'pig', 4: 'sheep', 5: 'bear', 10: 'elephant' };

  function rngNext(s) {
    var t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(s, arr) { return arr[Math.floor(rngNext(s) * arr.length)]; }
  function shuffle(s, a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rngNext(s) * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function create(seed, level) {
    seed = (seed >>> 0) || 1;
    var s = {
      seed: seed, rng: seed, level: Math.max(0, Math.min(2, level | 0)),
      seats: { L: [], R: [] }, nextId: 1,
      act: -1, stars: [], cur: [], actWs: [], guest: null, actStartD: 0,
      placed: 0, log: [], over: false, events: []
    };
    for (var d = 0; d < SEATS; d++) { s.seats.L.push([]); s.seats.R.push([]); }
    startAct(s, 0);
    return s;
  }

  function totals(s) {
    var L = 0, R = 0;
    for (var d = 0; d < SEATS; d++) {
      for (var i = 0; i < s.seats.L[d].length; i++) L += s.seats.L[d][i].w * (d + 1);
      for (i = 0; i < s.seats.R[d].length; i++) R += s.seats.R[d][i].w * (d + 1);
    }
    return { L: L, R: R };
  }
  function diff(s) { var t = totals(s); return t.L - t.R; }

  function current(s) { return s.cur.length ? s.cur[0] : null; }
  function waiting(s) { return s.cur.slice(1); }
  function free(s, side, seat) { return s.seats[side][seat - 1].length < CAP; }
  function canPlace(s, side, seat) {
    return !s.over && s.cur.length > 0 && (side === 'L' || side === 'R') &&
      seat >= 1 && seat <= SEATS && free(s, side, seat);
  }
  function legal(s) {
    var out = [];
    if (s.over || !s.cur.length) return out;
    ['L', 'R'].forEach(function (side) {
      for (var d = 1; d <= SEATS; d++) if (free(s, side, d)) out.push({ side: side, seat: d });
    });
    return out;
  }

  // ---- search ---------------------------------------------------------------
  function counts(s) {
    var c = { L: [], R: [] };
    for (var d = 0; d < SEATS; d++) { c.L.push(s.seats.L[d].length); c.R.push(s.seats.R[d].length); }
    return c;
  }
  // Ways (up to `limit`) to place weights ws in order so the board ends level.
  function solutionsFrom(cnt, D, ws, limit) {
    var out = [], path = [];
    limit = limit || 1;
    (function rec(k, D) {
      if (out.length >= limit) return;
      if (k === ws.length) { if (D === 0) out.push(path.slice()); return; }
      var reach = 0;
      for (var j = k; j < ws.length; j++) reach += ws[j] * SEATS;
      if (Math.abs(D) > reach) return;
      var w = ws[k];
      for (var side = 0; side < 2; side++) {
        var sd = side ? 'R' : 'L';
        for (var d = 1; d <= SEATS; d++) {
          if (cnt[sd][d - 1] >= CAP) continue;
          cnt[sd][d - 1]++;
          path.push({ side: sd, seat: d });
          rec(k + 1, D + (side ? -w * d : w * d));
          path.pop();
          cnt[sd][d - 1]--;
          if (out.length >= limit) return;
        }
      }
    })(0, D);
    return out;
  }
  // Level endings for the animals still to place in this act, in any order.
  // Each solution is a list of { id, w, side, seat }.
  function solve(s, limit) {
    limit = limit || 1;
    var out = [], cnt = counts(s), D = diff(s), seen = {};
    permutations(s.cur).forEach(function (order) {
      if (out.length >= limit) return;
      var key = order.map(function (a) { return a.w; }).join(',');
      if (seen[key]) return;
      seen[key] = 1;
      solutionsFrom(cnt, D, order.map(function (a) { return a.w; }), limit - out.length).forEach(function (path) {
        out.push(path.map(function (m, k) { return { id: order[k].id, w: order[k].w, side: m.side, seat: m.seat }; }));
      });
    });
    return out;
  }
  function permutations(arr) {
    if (arr.length <= 1) return [arr.slice()];
    var out = [];
    arr.forEach(function (x, i) {
      permutations(arr.slice(0, i).concat(arr.slice(i + 1))).forEach(function (p) { out.push([x].concat(p)); });
    });
    return out;
  }
  function anyOrder(cnt, D, ws) {
    var p = permutations(ws), seen = {};
    for (var i = 0; i < p.length; i++) {
      var key = p[i].join(',');
      if (seen[key]) continue;
      seen[key] = 1;
      if (solutionsFrom(cnt, D, p[i], 1).length) return true;
    }
    return false;
  }

  // ---- acts -----------------------------------------------------------------
  function hasGuest(s, i) {
    if (i === 0 || i === ACTS - 1) return false;
    if (s.level >= 2) return true;
    return i === 2 || i === 4;
  }
  function pairFor(s, i) {
    var a, b;
    if (i === 0) { a = pick(s, s.level ? [2, 3, 4] : [1, 2, 3]); return [a, a]; }
    if (i === 1 && s.level < 2) { a = pick(s, [1, 2]); return shuffle(s, [a, a * 2]); }
    if (i === 3) {
      b = pick(s, [4, 5]);
      do { a = 1 + Math.floor(rngNext(s) * 5); } while (a === b);
      return shuffle(s, [a, b]);
    }
    if (i === ACTS - 1) {
      a = 1 + Math.floor(rngNext(s) * 5); b = 1 + Math.floor(rngNext(s) * 5);
      return [ELEPHANT, a, b];
    }
    a = 1 + Math.floor(rngNext(s) * 5);
    do { b = 1 + Math.floor(rngNext(s) * 5); } while (b === a);
    return [a, b];
  }
  function freeSeats(cnt) {
    var out = [];
    ['L', 'R'].forEach(function (sd) { for (var d = 1; d <= SEATS; d++) if (cnt[sd][d - 1] < CAP) out.push({ side: sd, seat: d }); });
    return out;
  }

  // Pick this act's animals (and the monkey's seat) so a level ending exists.
  // Tiers: the act's own recipe; then any pair (no monkey); then a third small
  // animal joins. A child who filled the middle or left a big tilt still gets
  // an act that can end level.
  function planAct(s, i) {
    var cnt = counts(s), D0 = diff(s), guest = hasGuest(s, i), finale = i === ACTS - 1;
    var head = finale ? [ELEPHANT] : [];
    for (var tries = 0; tries < 120; tries++) {
      var ws = pairFor(s, i);
      var g = null, D = D0, c = cnt;
      if (guest) {
        var opts = freeSeats(cnt);
        if (opts.length) {
          g = pick(s, opts);
          c = { L: cnt.L.slice(), R: cnt.R.slice() };
          c[g.side][g.seat - 1]++;
          D = D0 + (g.side === 'L' ? 1 : -1) * MONKEY * g.seat;
          if (D === 0 && tries < 100) continue;   // a monkey that levels it is no surprise
        }
      }
      if (anyOrder(c, D, ws)) return { ws: ws, guest: g, tier: 0 };
    }
    var n, k, combos;
    for (n = 2; n <= 3; n++) {
      combos = [];
      (function gen(acc) {
        if (acc.length === n) { combos.push(acc.slice()); return; }
        for (var w = 1; w <= 5; w++) { acc.push(w); gen(acc); acc.pop(); }
      })([]);
      shuffle(s, combos);
      for (k = 0; k < combos.length; k++) {
        var cand = head.concat(combos[k]);
        // one order is enough to prove a level ending exists
        if (solutionsFrom(cnt, D0, cand, 1).length) return { ws: cand, guest: null, tier: n - 1 };
      }
    }
    return { ws: pairFor(s, i), guest: null, tier: 3 };
  }

  function addAnimal(s, w, kind) { return { id: s.nextId++, w: w, kind: kind || KIND[w] }; }

  function startAct(s, i) {
    s.act = i;
    var plan = planAct(s, i);
    s.guest = null;
    if (plan.guest) {
      var m = addAnimal(s, MONKEY, 'monkey');
      m.side = plan.guest.side; m.seat = plan.guest.seat; m.act = i; m.guest = true;
      s.seats[m.side][m.seat - 1].push(m);
      s.guest = m;
    }
    s.cur = plan.ws.map(function (w) { var a = addAnimal(s, w); a.act = i; return a; });
    s.actWs = plan.ws.slice();
    s.actTier = plan.tier;
    s.actStartD = diff(s);
    s.events.push({ k: 'act', act: i, ws: plan.ws.slice(), guest: s.guest ? { id: s.guest.id, side: s.guest.side, seat: s.guest.seat } : null });
  }

  function endAct(s) {
    var t = totals(s), lv = t.L === t.R;
    s.stars[s.act] = lv;
    s.events.push({ k: 'actEnd', act: s.act, level: lv, L: t.L, R: t.R });
    if (s.act >= ACTS - 1) {
      s.over = true;
      s.events.push({ k: 'end', stars: starCount(s) });
    } else startAct(s, s.act + 1);
  }

  // Place the waiting animal `id` (default: the first one waiting).
  function place(s, side, seat, id) {
    if (!canPlace(s, side, seat)) return false;
    var k = 0;
    if (id !== undefined && id !== null) {
      for (k = 0; k < s.cur.length && s.cur[k].id !== id; k++);
      if (k >= s.cur.length) return false;
    }
    var a = s.cur.splice(k, 1)[0];
    a.side = side; a.seat = seat;
    s.seats[side][seat - 1].push(a);
    s.placed++;
    var t = totals(s);
    s.log.push({ act: s.act, w: a.w, side: side, seat: seat });
    s.events.push({ k: 'place', id: a.id, w: a.w, kind: a.kind, side: side, seat: seat, L: t.L, R: t.R, last: s.cur.length === 0 });
    if (!s.cur.length) endAct(s);
    return true;
  }

  // action: { place: { side, seat, id? } }
  function step(s, action) {
    if (action && action.place) place(s, action.place.side, action.place.seat, action.place.id);
    return s;
  }

  function starCount(s) { return s.stars.filter(function (x) { return x === true; }).length; }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  function stack(s, side, seat) { return s.seats[side][seat - 1]; }

  var api = {
    SEATS: SEATS, CAP: CAP, ACTS: ACTS, ELEPHANT: ELEPHANT, MONKEY: MONKEY, KIND: KIND,
    create: create, step: step, place: place, clone: clone,
    totals: totals, diff: diff, current: current, waiting: waiting,
    canPlace: canPlace, legal: legal, solve: solve, solutionsFrom: solutionsFrom, counts: counts,
    starCount: starCount, stack: stack
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.G = root.G || {}).sim = api;
})(this);
