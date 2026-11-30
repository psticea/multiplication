/*
  Bule de 10 — rules and physics. No DOM, canvas, timers or audio.

  Loop: drop a numbered bubble (1–9) into a jar; bubbles that touch and add up
  to exactly the round's target (10 by default, or 11–18 when chosen; two or
  three of them) pop. A pop lets the bubbles above fall, and if that makes
  another group it is a chain (golden). A bubble resting above the line too
  long floats away — lost, never a game over.

  Target 10 keeps the classic bags (1..9 plus a 5) and RNG order, so a seed
  replays exactly as before. Other targets build every bag from whole groups
  that make the target, so an empty jar is always possible.

  State is one plain JSON-safe object; step(state, action) advances one tick.
*/
(function (root) {
  'use strict';

  var W = 300, H = 460;          // jar interior, sim units
  var LINE = 92;                 // overflow line (y, measured from the jar top)
  var SPAWN_Y = 44;              // where the waiting bubble hangs
  var DT = 1 / 60, SUB = 3, ITER = 4;
  var GRAV = 1500;
  var DAMP = 0.992;              // per substep
  var TOUCH = 2.5;               // contact tolerance
  var COOL = 0.5;                // s between drops
  var OVER_T = 1.6;              // s above the line before floating away
  var BAGS = 3;                  // each bag is 1..9 plus a 5
  var END_CALM = 0.9;            // s of calm after the last drop before the end
  var T_MIN = 10, T_MAX = 18;

  function radius(v) { return 15 + 3.6 * v; }

  function clampTarget(t) {
    t = Math.round(Number(t));
    return t >= T_MIN && t <= T_MAX ? t : 10;
  }

  // Every pair and triple of 1..9 (sorted, as multisets) that makes t.
  function groupsFor(t) {
    var pairs = [], triples = [];
    for (var a = 1; a <= 9; a++) {
      for (var b = a; b <= 9; b++) {
        if (a + b === t) pairs.push([a, b]);
        var c = t - a - b;
        if (c >= b && c <= 9) triples.push([a, b, c]);
      }
    }
    return { pairs: pairs, triples: triples };
  }

  // Can these values be split entirely into groups of 2 or 3 that each make t?
  function partitionable(vals, t) {
    var cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i];
      if (v < 1 || v > 9 || v !== Math.floor(v)) return false;
      cnt[v]++;
    }
    var memo = {};
    function go() {
      var a = 1;
      while (a <= 9 && !cnt[a]) a++;
      if (a > 9) return true;
      var key = cnt.join('');
      if (key in memo) return memo[key];
      var ok = false;
      cnt[a]--;
      var b = t - a;
      if (b >= a && b <= 9 && cnt[b]) { cnt[b]--; ok = go(); cnt[b]++; }
      for (b = a; !ok && b <= 9; b++) {
        var c = t - a - b;
        if (c < b || c > 9 || !cnt[b]) continue;
        cnt[b]--;
        if (cnt[c]) { cnt[c]--; ok = go(); cnt[c]++; }
        cnt[b]++;
      }
      cnt[a]++;
      memo[key] = ok;
      return ok;
    }
    return go();
  }

  function rngNext(s) {
    var t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function shuffle(s, a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rngNext(s) * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(s, list) { return list[Math.floor(rngNext(s) * list.length)]; }

  function makeQueue(s) {
    var q = [];
    for (var b = 0; b < BAGS; b++) {
      var bag = s.target === 10 ? [1, 2, 3, 4, 5, 5, 6, 7, 8, 9] : bondBag(s);
      q = q.concat(shuffle(s, bag));
    }
    return q;
  }

  // Above 10: a bag of ten is two pairs and two triples that each make the
  // target, so partners arrive within the same ten drops and the bag clears.
  function bondBag(s) {
    var g = groupsFor(s.target), bag = [];
    [g.pairs, g.pairs, g.triples, g.triples].forEach(function (list) { bag = bag.concat(pick(s, list)); });
    return bag;
  }

  function addBubble(s, v, x, y) {
    var b = { id: s.nextId++, v: v, r: radius(v), x: x, y: y, px: x, py: y, vx: 0, vy: 0, born: s.t, over: 0, landed: false };
    s.bubbles.push(b);
    return b;
  }

  function create(seed, target) {
    seed = (seed >>> 0) || 1;
    var s = {
      seed: seed, target: clampTarget(target === undefined ? 10 : target), rng: seed, t: 0, tick: 0, nextId: 1,
      bubbles: [], queue: null, qi: 0,
      aimX: W / 2, cool: 0.35, lastDrop: -1, dropId: 0, dropPops: 0,
      tens: 0, gold: 0, lost: 0, drops: 0, pops: [],
      calm: 0, over: false, events: []
    };
    s.queue = makeQueue(s);
    if (s.target !== 10) { bondStarters(s); return s; }
    // Three resting starters that never touch: together they make 10, so with
    // the queue (sum 150) an empty jar at the end is always possible.
    var sets = [[1, 2, 7], [1, 3, 6], [1, 4, 5], [2, 3, 5]];
    var starters = sets[Math.floor(rngNext(s) * sets.length)].slice();
    for (var k = starters.length - 1; k > 0; k--) {
      var m = Math.floor(rngNext(s) * (k + 1));
      var tmp = starters[k]; starters[k] = starters[m]; starters[m] = tmp;
    }
    var xs = [W * 0.2, W * 0.5, W * 0.8];
    for (var i = 0; i < 3; i++) {
      var r = radius(starters[i]);
      var b = addBubble(s, starters[i], xs[i] + (rngNext(s) - 0.5) * 14, H - r - 1);
      b.born = -9; b.landed = true;
    }
    return s;
  }

  // Three resting starters that make the target: the smallest in the middle,
  // the others against the walls, so no two of them touch.
  function bondStarters(s) {
    var vals = pick(s, groupsFor(s.target).triples).slice();
    vals.sort(function (a, b) { return a - b; });
    var sides = rngNext(s) < 0.5 ? [vals[1], vals[2]] : [vals[2], vals[1]];
    var rl = radius(sides[0]), rr = radius(sides[1]), rm = radius(vals[0]);
    var spots = [
      [sides[0], rl + 1 + rngNext(s) * 8, rl],
      [vals[0], W / 2 + (rngNext(s) - 0.5) * 14, rm],
      [sides[1], W - rr - 1 - rngNext(s) * 8, rr]
    ];
    spots.forEach(function (p) {
      var b = addBubble(s, p[0], p[1], H - p[2] - 1);
      b.born = -9; b.landed = true;
    });
  }

  function current(s) { return s.qi < s.queue.length ? s.queue[s.qi] : null; }
  function next(s) { return s.qi + 1 < s.queue.length ? s.queue[s.qi + 1] : null; }
  function remaining(s) { return s.queue.length - s.qi; }

  function clampAim(s, x) {
    var v = current(s);
    var r = v ? radius(v) : 20;
    return Math.max(r + 1, Math.min(W - r - 1, x));
  }

  function physics(s) {
    var bs = s.bubbles, n = bs.length, h = DT / SUB;
    for (var sub = 0; sub < SUB; sub++) {
      for (var i = 0; i < n; i++) {
        var b = bs[i];
        b.vy += GRAV * h;
        b.px = b.x; b.py = b.y;
        b.x += b.vx * h; b.y += b.vy * h;
      }
      for (var it = 0; it < ITER; it++) {
        for (i = 0; i < n; i++) {
          var a = bs[i];
          for (var j = i + 1; j < n; j++) {
            var c = bs[j];
            var dx = c.x - a.x, dy = c.y - a.y, rr = a.r + c.r;
            if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
            var d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr) continue;
            var d = Math.sqrt(d2) || 0.0001;
            var o = rr - d, nx = dx / d, ny = dy / d;
            var ma = a.r * a.r, mc = c.r * c.r, tot = ma + mc;
            var ka = o * mc / tot, kc = o * ma / tot;
            a.x -= nx * ka; a.y -= ny * ka;
            c.x += nx * kc; c.y += ny * kc;
          }
        }
        for (i = 0; i < n; i++) {
          b = bs[i];
          if (b.x < b.r) b.x = b.r;
          else if (b.x > W - b.r) b.x = W - b.r;
          if (b.y > H - b.r) b.y = H - b.r;
        }
      }
      for (i = 0; i < n; i++) {
        b = bs[i];
        b.vx = (b.x - b.px) / h * DAMP;
        b.vy = (b.y - b.py) / h * DAMP;
        // rolling resistance on the floor so the jar settles
        if (b.y >= H - b.r - 0.5) b.vx *= 0.97;
      }
    }
  }

  function contacts(s) {
    var bs = s.bubbles, n = bs.length, adj = [];
    for (var i = 0; i < n; i++) adj.push([]);
    for (i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var a = bs[i], c = bs[j];
        var dx = c.x - a.x, dy = c.y - a.y, rr = a.r + c.r + TOUCH;
        if (dx * dx + dy * dy <= rr * rr) { adj[i].push(j); adj[j].push(i); }
      }
    }
    return adj;
  }

  // Connected groups of 2 or 3 bubbles summing to exactly the target, best first.
  function findGroups(s, adj) {
    var bs = s.bubbles, out = [], seen = {}, T = s.target || 10;
    adj = adj || contacts(s);
    for (var i = 0; i < bs.length; i++) {
      for (var k = 0; k < adj[i].length; k++) {
        var j = adj[i][k];
        if (j > i && bs[i].v + bs[j].v === T) out.push([i, j]);
      }
      // triples where i is the middle of a path (covers triangles too)
      for (k = 0; k < adj[i].length; k++) {
        for (var m = k + 1; m < adj[i].length; m++) {
          var p = adj[i][k], q = adj[i][m];
          if (bs[i].v + bs[p].v + bs[q].v !== T) continue;
          var key = [i, p, q].sort(function (a, b) { return a - b; }).join(',');
          if (seen[key]) continue;
          seen[key] = 1;
          out.push([i, p, q]);
        }
      }
    }
    out.sort(function (A, B) {
      if (A.length !== B.length) return B.length - A.length;
      return newest(bs, B) - newest(bs, A);
    });
    return out;
  }
  function newest(bs, g) { var m = 0; for (var i = 0; i < g.length; i++) m = Math.max(m, bs[g[i]].id); return m; }

  function resolvePops(s) {
    var groups = findGroups(s);
    if (!groups.length) return;
    var used = {}, kill = {};
    for (var g = 0; g < groups.length; g++) {
      var grp = groups[g];
      if (grp.some(function (i) { return used[i]; })) continue;
      grp.forEach(function (i) { used[i] = 1; kill[i] = 1; });
      var parts = grp.map(function (i) { var b = s.bubbles[i]; return { id: b.id, v: b.v, x: b.x, y: b.y, r: b.r }; });
      var gold = s.dropPops >= 1;
      s.dropPops++;
      s.tens++;
      if (gold) s.gold++;
      s.pops.push({ vals: parts.map(function (p) { return p.v; }), gold: gold, drop: s.dropId });
      s.events.push({ k: 'pop', parts: parts, gold: gold, chain: s.dropPops, t: s.t });
    }
    s.bubbles = s.bubbles.filter(function (b, i) { return !kill[i]; });
  }

  function overflow(s) {
    var keep = [];
    for (var i = 0; i < s.bubbles.length; i++) {
      var b = s.bubbles[i];
      var speed = Math.abs(b.vx) + Math.abs(b.vy);
      var settled = s.t - b.born > 1.0 && speed < 90;
      if (b.y - b.r < LINE && settled) b.over += DT;
      else b.over = Math.max(0, b.over - DT * 2);
      if (b.over >= OVER_T) {
        s.lost++;
        s.events.push({ k: 'lost', b: { id: b.id, v: b.v, x: b.x, y: b.y, r: b.r }, t: s.t });
      } else keep.push(b);
    }
    s.bubbles = keep;
  }

  function landings(s) {
    var adj = null;
    for (var i = 0; i < s.bubbles.length; i++) {
      var b = s.bubbles[i];
      if (b.landed) continue;
      var onFloor = b.y >= H - b.r - 1;
      if (!onFloor) {
        adj = adj || contacts(s);
        if (!adj[i].length) continue;
      }
      b.landed = true;
      s.events.push({ k: 'land', id: b.id, v: b.v, x: b.x, y: b.y, r: b.r, t: s.t });
    }
  }

  function maxSpeed(s) {
    var m = 0;
    for (var i = 0; i < s.bubbles.length; i++) {
      var b = s.bubbles[i];
      m = Math.max(m, Math.abs(b.vx) + Math.abs(b.vy));
    }
    return m;
  }

  function canDrop(s) { return !s.over && current(s) !== null && s.cool <= 0; }

  // action: null | { aim: x } | { drop: true, x?: number }
  function step(s, action) {
    if (s.over) return s;
    if (action) {
      if (typeof action.x === 'number') s.aimX = clampAim(s, action.x);
      else if (typeof action.aim === 'number') s.aimX = clampAim(s, action.aim);
      if (action.drop && canDrop(s)) {
        var v = current(s);
        s.aimX = clampAim(s, s.aimX);
        // a hair of wobble so bubbles dropped on the same spot roll off instead of towering
        addBubble(s, v, s.aimX + (rngNext(s) - 0.5) * 1.2, SPAWN_Y);
        s.qi++; s.drops++;
        s.cool = COOL; s.lastDrop = s.t; s.dropId++; s.dropPops = 0;
        s.events.push({ k: 'drop', v: v, x: s.aimX, t: s.t });
      }
    }
    s.t += DT; s.tick++;
    if (s.cool > 0) s.cool -= DT;
    physics(s);
    landings(s);
    resolvePops(s);
    overflow(s);
    if (current(s) === null) {
      if (maxSpeed(s) < 40 && s.t - s.lastDrop > 0.8) s.calm += DT; else s.calm = 0;
      if (s.calm >= END_CALM || s.t - s.lastDrop > 6) {
        s.over = true;
        s.events.push({ k: 'end', tens: s.tens, gold: s.gold, lost: s.lost, t: s.t });
      }
    }
    return s;
  }

  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  // Starters (one group) + queue (whole groups): every round can end with an
  // empty jar. At 10 that is 10 + 150 = 16 tens; above 10, 1 + 12 groups.
  function maxTens(s) {
    var T = s.target || 10, sum = s.queue.reduce(function (a, v) { return a + v; }, T);
    return Math.floor(sum / T);
  }
  function left(s) { return s.bubbles.length; }

  var api = {
    W: W, H: H, LINE: LINE, SPAWN_Y: SPAWN_Y, DT: DT, COOL: COOL, OVER_T: OVER_T,
    T_MIN: T_MIN, T_MAX: T_MAX, clampTarget: clampTarget, groupsFor: groupsFor, partitionable: partitionable,
    radius: radius, create: create, step: step, clone: clone,
    current: current, next: next, remaining: remaining, canDrop: canDrop,
    clampAim: clampAim, contacts: contacts, findGroups: findGroups, maxSpeed: maxSpeed,
    maxTens: maxTens, left: left
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.G = root.G || {}).sim = api;
})(this);
