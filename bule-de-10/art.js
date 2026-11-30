/*
  Bule de 10 — drawing. render() reads the sim state and the visual-effects
  list (fx, owned by game.js) and never changes either.

  Art direction: cut-paper kitchen table. Each number is a flat, opaque paper
  disc in its own colour with an ink outline, a darker crescent on the
  bottom-right and a cut white highlight top-left (light from the top-left);
  the jar is pale glass drawn with ink strokes; gold is kept for tens only.
*/
(function (root) {
  'use strict';
  var G = root.G = root.G || {};
  var sim = G.sim;

  var INK = '#241d15', SHEET = '#ece2cc', STRIP = '#f8f1e0', GOLD = '#f2b707', SOFT = '#5d5140';
  var FONT = '"Grandstander", "Trebuchet MS", ui-rounded, system-ui, sans-serif';
  // value -> [paper, shade, digit]
  var COL = {
    1: ['#ffb8c6', '#e793a5', INK],
    2: ['#ff9a5e', '#de7840', INK],
    3: ['#e8495f', '#be3045', STRIP],
    4: ['#bb8ae3', '#9767c2', INK],
    5: ['#55a8e6', '#3a86c2', INK],
    6: ['#38bfa4', '#239a83', INK],
    7: ['#93cc45', '#72a92c', INK],
    8: ['#3a62ad', '#284a8a', STRIP],
    9: ['#6a3b91', '#4f2a6f', STRIP]
  };

  // Two arrangements in sim units. Tall (portrait): tens stand as upright rods on
  // a shelf under the jar, the next bubble waits above the jar. Wide: a tube on
  // the right with rods lying down, the next bubble above it.
  function arrangement(mode) {
    var W = sim.W, H = sim.H;
    if (mode === 'tall') {
      var shelf = { x: 0, y: H + 44, w: W - 62, h: 80 };
      return { mode: mode, box: { x0: -18, x1: W + 18, y0: -76, y1: H + 132 }, shelf: shelf,
        labelX: W - 24, labelY: shelf.y + shelf.h / 2, nextX: W - 30, nextY: -44, goalX: 34, goalY: -44, dotsY: H + 24, slots: 16 };
    }
    var tube = { x: W + 30, w: 56, h: 16 * 14.5 + 14 };
    tube.y = H - tube.h;
    return { mode: mode, box: { x0: -18, x1: W + 96, y0: -30, y1: H + 40 }, tube: tube,
      labelX: tube.x + tube.w / 2, labelY: tube.y - 20, nextX: tube.x + tube.w / 2, nextY: 38, goalX: tube.x + tube.w / 2, goalY: 118, dotsY: H + 26, slots: 16 };
  }

  function layout(cssW, cssH, dpr) {
    var portrait = cssW < cssH * 1.05;
    var A = arrangement(portrait ? 'tall' : 'wide'), B = A.box;
    var bw = B.x1 - B.x0, bh = B.y1 - B.y0;
    var topPad = portrait ? 62 : 12, sidePad = portrait ? 10 : 66, botPad = 10;
    var k = Math.min((cssW - sidePad * 2) / bw, (cssH - topPad - botPad) / bh);
    k = Math.max(0.3, k);
    var ox = (cssW - bw * k) / 2 - B.x0 * k;
    var oy = topPad + ((cssH - topPad - botPad) - bh * k) / 2 - B.y0 * k;
    return { k: k, ox: ox, oy: oy, cssW: cssW, cssH: cssH, dpr: dpr, A: A };
  }

  function toSim(view, px, py) { return { x: (px - view.ox) / view.k, y: (py - view.oy) / view.k }; }

  var grain = null;
  function grainPattern(ctx) {
    if (grain) return grain;
    var c = document.createElement('canvas'); c.width = c.height = 160;
    var g = c.getContext('2d'), d = g.createImageData(160, 160);
    var seed = 7;
    for (var i = 0; i < d.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      var n = seed / 2147483647;
      d.data[i] = 82; d.data[i + 1] = 66; d.data[i + 2] = 46; d.data[i + 3] = n * 34;
    }
    g.putImageData(d, 0, 0);
    grain = ctx.createPattern(c, 'repeat');
    return grain;
  }

  function easeOut(t) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3); }

  function bubble(ctx, v, x, y, r, o) {
    o = o || {};
    var c = COL[v];
    ctx.save();
    ctx.translate(x, y);
    if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    // contact shadow, offset down-right
    ctx.fillStyle = 'rgba(36,29,21,.16)';
    ctx.beginPath(); ctx.arc(r * 0.08, r * 0.12, r, 0, Math.PI * 2); ctx.fill();
    // paper: shade crescent, then the main disc nudged toward the light
    ctx.fillStyle = c[1];
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = c[0];
    ctx.beginPath(); ctx.arc(-r * 0.09, -r * 0.1, r * 0.95, 0, Math.PI * 2); ctx.fill();
    // cut highlight
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, -r * 0.46, r * 0.26, r * 0.12, -0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // ink outline
    ctx.lineWidth = o.lw || 2.4;
    ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    if (o.ring) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,' + o.ring + ')';
      ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.stroke();
    }
    // digit
    var fs = Math.max(14, r * 1.08);
    ctx.font = '900 ' + fs + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (c[2] === INK) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillText(String(v), 1, fs * 0.07 + 1.5); }
    ctx.fillStyle = c[2];
    ctx.fillText(String(v), 0, fs * 0.07);
    ctx.restore();
  }

  function jarPath(ctx) {
    var W = sim.W, H = sim.H, rc = 18;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, H - rc);
    ctx.quadraticCurveTo(0, H, rc, H);
    ctx.lineTo(W - rc, H);
    ctx.quadraticCurveTo(W, H, W, H - rc);
    ctx.lineTo(W, -2);
  }

  function drawJarBack(ctx) {
    var W = sim.W, H = sim.H;
    // table shadow
    ctx.fillStyle = 'rgba(36,29,21,.14)';
    ctx.beginPath(); ctx.ellipse(W / 2 + 8, H + 9, W * 0.56, 10, 0, 0, Math.PI * 2); ctx.fill();
    jarPath(ctx); ctx.closePath();
    ctx.fillStyle = 'rgba(190,222,226,.38)';
    ctx.fill();
  }

  function drawJarFront(ctx, danger, now, near) {
    var W = sim.W, H = sim.H;
    // glass highlights
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(11, 60); ctx.lineTo(11, H - 60); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(21, 80); ctx.lineTo(21, 150); ctx.stroke();
    // walls
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(0, 0);
    var W2 = W, H2 = H;
    ctx.beginPath();
    ctx.moveTo(-2, -2); ctx.lineTo(-2, H2 - 18); ctx.quadraticCurveTo(-2, H2 + 2, 18, H2 + 2);
    ctx.lineTo(W2 - 18, H2 + 2); ctx.quadraticCurveTo(W2 + 2, H2 + 2, W2 + 2, H2 - 18); ctx.lineTo(W2 + 2, -2);
    ctx.stroke();
    ctx.restore();
    // rim
    ctx.fillStyle = STRIP; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    roundRect(ctx, -12, -12, 22, 12, 4); ctx.fill(); ctx.stroke();
    roundRect(ctx, W - 10, -12, 22, 12, 4); ctx.fill(); ctx.stroke();
    // overflow line: only shown once the pile gets close, pulses while a bubble is above it
    if (near <= 0 && danger <= 0) return;
    var a = 0.32 * Math.min(1, near), lw = 2;
    if (danger > 0) { a = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(now * 9)); lw = 3; }
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = lw;
    ctx.strokeStyle = danger > 0 ? 'rgba(214,83,61,' + a + ')' : 'rgba(36,29,21,' + a + ')';
    ctx.beginPath(); ctx.moveTo(6, sim.LINE); ctx.lineTo(W - 6, sim.LINE); ctx.stroke();
    ctx.setLineDash([]);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function rodSlot(A, i) {
    if (A.mode === 'tall') {
      var sh = A.shelf, gap = 4.2, w = (sh.w - 8 - gap * (A.slots - 1)) / A.slots;
      return { x: sh.x + 4 + i * (w + gap), y: sh.y + 4, w: w, h: sh.h - 14, up: true, cells: A.cells };
    }
    var t = A.tube, rh = 11, g = 3.5;
    return { x: t.x + 7, y: sim.H - 8 - (i + 1) * (rh + g) + g, w: t.w - 14, h: rh, up: false, cells: A.cells };
  }

  // A rod of the round's total: one cell per unit. Above 10 a darker mark
  // splits the ten from the rest (15 = 10 + 5), counted from the bottom/left.
  function rod(ctx, sl, gold, alpha) {
    var x = sl.x, y = sl.y, w = sl.w, h = sl.h, n = sl.cells || 10;
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha *= alpha;
    ctx.fillStyle = gold ? GOLD : '#f6e7b8';
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    roundRect(ctx, x, y, w, h, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(36,29,21,.45)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 1; i < n; i++) {
      if (sl.up) { ctx.moveTo(x + 1.5, y + h * i / n); ctx.lineTo(x + w - 1.5, y + h * i / n); }
      else { ctx.moveTo(x + w * i / n, y + 1.5); ctx.lineTo(x + w * i / n, y + h - 1.5); }
    }
    ctx.stroke();
    if (n > 10) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath();
      if (sl.up) { var my = y + h * (n - 10) / n; ctx.moveTo(x, my); ctx.lineTo(x + w, my); }
      else { var mx = x + w * 10 / n; ctx.moveTo(mx, y); ctx.lineTo(mx, y + h); }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTens(ctx, A, fx, now) {
    var shown = fx.rods.filter(function (r) { return r.arrived; });
    if (A.mode === 'tall') {
      var sh = A.shelf;
      // empty sockets show how many tens fit
      ctx.fillStyle = 'rgba(36,29,21,.08)';
      for (var e = 0; e < A.slots; e++) { var es = rodSlot(A, e); roundRect(ctx, es.x, es.y, es.w, es.h, 2); ctx.fill(); }
    } else {
      var t = A.tube;
      ctx.fillStyle = 'rgba(190,222,226,.38)';
      roundRect(ctx, t.x, t.y, t.w, t.h, 14); ctx.fill();
    }
    for (var i = 0; i < shown.length && i < A.slots; i++) {
      var sl = rodSlot(A, i), pulse = 0;
      if (now - shown[i].arrivedAt < 0.25) pulse = 1 - (now - shown[i].arrivedAt) / 0.25;
      ctx.save();
      ctx.translate(sl.x + sl.w / 2, sl.y + sl.h / 2);
      ctx.scale(1 + pulse * (sl.up ? 0.25 : 0.12), 1 + pulse * (sl.up ? 0.12 : 0.25));
      rod(ctx, { x: -sl.w / 2, y: -sl.h / 2, w: sl.w, h: sl.h, up: sl.up, cells: sl.cells }, shown[i].gold);
      ctx.restore();
    }
    if (A.mode === 'tall') {
      // the shelf the rods stand on
      ctx.fillStyle = '#c99a63'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      roundRect(ctx, sh.x - 4, sh.y + sh.h - 10, sh.w + 8, 9, 3); ctx.fill(); ctx.stroke();
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      roundRect(ctx, t.x, t.y, t.w, t.h, 14); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(t.x + 7, t.y + 20); ctx.lineTo(t.x + 7, t.y + t.h - 26); ctx.stroke();
    }
    // value next to the rods: the total per rod, so 7 rods of 10 read 70
    var val = shown.length * A.cells;
    var bump = fx.countBump && now - fx.countBump < 0.3 ? 1 - (now - fx.countBump) / 0.3 : 0;
    ctx.save();
    ctx.translate(A.labelX, A.labelY);
    ctx.scale(1 + bump * 0.25, 1 + bump * 0.25);
    ctx.font = '900 30px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = SHEET; ctx.lineJoin = 'round';
    ctx.strokeText(String(val), 0, 0);
    ctx.fillStyle = INK; ctx.fillText(String(val), 0, 0);
    ctx.restore();
  }

  // the round's total as a paper tag: "= 15", the same form as the pop labels
  function drawGoal(ctx, s, A, fx) {
    if (fx.choosing || (s.over && fx.endT)) return;
    var text = '= ' + s.target;
    ctx.save();
    ctx.translate(A.goalX, A.goalY); ctx.rotate(-0.035);
    ctx.font = '900 26px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(text).width + 20;
    ctx.fillStyle = 'rgba(36,29,21,.16)';
    roundRect(ctx, -w / 2 + 2.5, -15, w, 34, 6); ctx.fill();
    ctx.fillStyle = STRIP; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    roundRect(ctx, -w / 2, -17, w, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.fillText(text, 0, 2);
    ctx.restore();
  }

  function drawNext(ctx, s, A) {
    var nv = sim.next(s);
    var cx = A.nextX, cy = A.nextY;
    if (nv === null) return;
    var r = 19;
    // little paper tag behind it
    ctx.fillStyle = STRIP; ctx.strokeStyle = 'rgba(36,29,21,.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    bubble(ctx, nv, cx, cy, r, { lw: 2 });
    // arrow pointing back at the jar: "this one comes next"
    ctx.strokeStyle = SOFT; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r - 12, cy); ctx.lineTo(cx - r - 22, cy);
    ctx.moveTo(cx - r - 18, cy - 4); ctx.lineTo(cx - r - 22, cy); ctx.lineTo(cx - r - 18, cy + 4);
    ctx.stroke();
  }

  function drawDots(ctx, s, A) {
    var n = s.queue.length, left = sim.remaining(s);
    var span = sim.W - 20, step = span / (n - 1), y = A.dotsY;
    for (var i = 0; i < n; i++) {
      var x = 10 + i * step;
      var used = i < n - left;
      ctx.beginPath(); ctx.arc(x, y, used ? 2.4 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = used ? 'rgba(36,29,21,.25)' : INK;
      ctx.fill();
    }
  }

  // classic pointer hand: index finger up, folded knuckles to the right, thumb left
  function drawHand(ctx, x, y, a) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.fillStyle = STRIP; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-10, -30); ctx.quadraticCurveTo(-5, -37, 0, -30);   // index finger
    ctx.lineTo(0, -8);
    ctx.quadraticCurveTo(4, -13, 8, -8);                            // knuckle
    ctx.quadraticCurveTo(12, -12, 16, -7);                          // knuckle
    ctx.quadraticCurveTo(21, -10, 23, -4);                          // knuckle
    ctx.lineTo(23, 14); ctx.quadraticCurveTo(22, 28, 8, 30);
    ctx.lineTo(-4, 30); ctx.quadraticCurveTo(-14, 28, -18, 16);
    ctx.lineTo(-24, 4); ctx.quadraticCurveTo(-24, -3, -16, -1);     // thumb
    ctx.lineTo(-10, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawMatch(ctx, match, target, now) {
    var parts = match.event.parts;
    var top = sim.H, bottom = 0;
    parts.forEach(function (b) {
      top = Math.min(top, b.y - b.r);
      bottom = Math.max(bottom, b.y + b.r);
      if (match.popped) return;
      ctx.lineWidth = 6;
      ctx.strokeStyle = STRIP;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2); ctx.stroke();
      bubble(ctx, b.v, b.x, b.y, b.r);
    });

    var r = 17, step = 60, h = 47;
    var w = 52 + parts.length * step;
    var x = Math.max(w / 2 + 5, Math.min(sim.W - w / 2 - 5, match.x));
    var y = top >= 59 ? top - 31 : Math.min(sim.H - 26, bottom + 32);
    ctx.save();
    ctx.globalAlpha = Math.min(1, (match.end - now) / 0.24);
    ctx.translate(x - w / 2, y);
    ctx.fillStyle = 'rgba(36,29,21,.19)';
    roundRect(ctx, 2, -h / 2 + 3, w, h, 9); ctx.fill();
    ctx.fillStyle = match.event.gold ? GOLD : STRIP;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, 0, -h / 2, w, h, 9); ctx.fill(); ctx.stroke();
    ctx.font = '900 25px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    parts.forEach(function (b, i) {
      var px = 27 + i * step;
      bubble(ctx, b.v, px, 0, r, { lw: 1.8 });
      ctx.fillStyle = INK;
      ctx.fillText(i + 1 < parts.length ? '+' : '=', px + step / 2, 1);
    });
    ctx.fillText(String(target), w - 25, 2);
    ctx.restore();
  }

  function render(ctx, s, view, fx, now) {
    var dpr = view.dpr, k = view.k;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = SHEET;
    ctx.fillRect(0, 0, view.cssW, view.cssH);
    ctx.fillStyle = grainPattern(ctx);
    ctx.fillRect(0, 0, view.cssW, view.cssH);

    var sx = 0, sy = 0;
    if (fx.shake && now < fx.shake.until) {
      var amp = fx.shake.amp * (fx.shake.until - now) / fx.shake.len;
      sx = Math.sin(now * 91) * amp; sy = Math.cos(now * 73) * amp;
    }
    ctx.translate(view.ox + sx, view.oy + sy);
    ctx.scale(k, k);

    // the layout plus this round's total: one rod per possible group, one cell per unit
    var A = Object.assign({}, view.A, { slots: sim.maxTens(s), cells: s.target || 10 });
    drawJarBack(ctx);
    drawDots(ctx, s, A);
    drawTens(ctx, A, fx, now);
    drawNext(ctx, s, A);
    drawGoal(ctx, s, A, fx);

    // jar contents, clipped so floating-away bubbles can leave over the top
    var danger = 0;
    var bs = s.bubbles;
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i];
      var o = {};
      var sq = fx.squash[b.id];
      if (sq !== undefined && now - sq < 0.22) {
        var p = (now - sq) / 0.22, amt = Math.sin(p * Math.PI) * 0.12;
        o.sx = 1 + amt; o.sy = 1 - amt;
      }
      if (b.over > 0) {
        danger = Math.max(danger, b.over);
        o.ring = (0.4 + 0.4 * Math.sin(now * 9)) * Math.min(1, b.over * 2);
      }
      bubble(ctx, b.v, b.x, b.y, b.r, o);
    }
    fx.matches.forEach(function (ev) {
      ev.parts.forEach(function (b) { bubble(ctx, b.v, b.x, b.y, b.r); });
    });

    // waiting bubble and its drop guide
    var cv = sim.current(s);
    if (cv !== null && !s.over) {
      var r = sim.radius(cv);
      var ax = sim.clampAim(s, s.aimX);
      // the next bubble grows in only once the dropped one has fallen clear
      var grow = s.cool > 0 ? easeOut(Math.max(0, (1 - s.cool / sim.COOL) - 0.45) / 0.55) : 1;
      if (grow > 0.02) {
        ctx.strokeStyle = 'rgba(36,29,21,' + (0.22 * grow) + ')';
        ctx.lineWidth = 2; ctx.setLineDash([3, 8]); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ax, sim.SPAWN_Y + r + 4); ctx.lineTo(ax, sim.H - 4); ctx.stroke();
        ctx.setLineDash([]);
        var bob = Math.sin(now * 3) * 1.5;
        bubble(ctx, cv, ax, sim.SPAWN_Y + bob, r * grow, {});
      }
    }

    var near = 0;
    for (var q = 0; q < bs.length; q++) {
      if (bs[q].landed) near = Math.max(near, (sim.LINE + 40 - (bs[q].y - bs[q].r)) / 30);
    }
    drawJarFront(ctx, danger, now, near);

    // bubbles floating away
    fx.lost.forEach(function (L) {
      var p = (now - L.t0) / 1.3;
      if (p >= 1) return;
      var y = L.y - easeOut(p) * (L.y + 120);
      bubble(ctx, L.v, L.x + Math.sin(p * 10) * 6, y, L.r, { alpha: 1 - p * p });
    });

    // pop rings and paper bits
    fx.rings.forEach(function (R) {
      var p = (now - R.t0) / 0.32;
      if (p >= 1) return;
      ctx.strokeStyle = R.gold ? 'rgba(242,183,7,' + (1 - p) + ')' : 'rgba(36,29,21,' + (0.5 * (1 - p)) + ')';
      ctx.lineWidth = 3 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(R.x, R.y, R.r * (1 + p * 0.6), 0, Math.PI * 2); ctx.stroke();
    });
    fx.bits.forEach(function (B) {
      var p = (now - B.t0) / B.life;
      if (p >= 1) return;
      var t = now - B.t0;
      var x = B.x + B.vx * t, y = B.y + B.vy * t + 260 * t * t;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(B.rot + t * B.spin);
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = B.c;
      ctx.fillRect(-B.s / 2, -B.s / 3, B.s, B.s * 0.66);
      ctx.restore();
    });

    // flying rods from a pop to the tube
    var arrivedCount = fx.rods.filter(function (r) { return r.arrived; }).length;
    var flyingIdx = arrivedCount;
    fx.rods.forEach(function (R) {
      if (R.arrived) return;
      var p = Math.max(0, (now - R.t0) / R.dur);
      var sl = rodSlot(A, Math.min(A.slots - 1, flyingIdx++));
      var e = easeOut(p);
      var x = R.x + (sl.x - R.x) * e, y = R.y + (sl.y - R.y) * e - Math.sin(e * Math.PI) * 50;
      rod(ctx, { x: x, y: y, w: sl.w, h: sl.h, up: sl.up, cells: sl.cells }, R.gold);
    });

    // cork when the round is over
    if (s.over && fx.endT && !fx.match && !fx.matches.length) {
      var pc = easeOut((now - fx.endT) / 0.5);
      var cy = -60 + pc * 52;
      ctx.save();
      ctx.translate(sim.W / 2, cy);
      ctx.fillStyle = '#c99a63'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-sim.W / 2 + 8, -16); ctx.lineTo(sim.W / 2 - 8, -16);
      ctx.lineTo(sim.W / 2 - 18, 14); ctx.lineTo(-sim.W / 2 + 18, 14); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(36,29,21,.25)';
      for (var d = -5; d <= 5; d++) { ctx.beginPath(); ctx.arc(d * 24 + 6, (d % 2) * 5, 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    if (fx.match) drawMatch(ctx, fx.match, s.target, now);

    if (fx.hint) {
      var hx = sim.W / 2 + Math.sin(now * 1.6) * 70;
      drawHand(ctx, hx, sim.SPAWN_Y + 92, fx.hint);
    }
  }

  G.art = { layout: layout, toSim: toSim, render: render, COL: COL };
})(this);
