/*
  Balansoarul — drawing. render() reads the sim state and the effects object
  (fx, owned by game.js) and never changes either.

  Art direction: cut-paper circus by lamplight. A tomato-and-cream big top
  converging overhead, navy stands with paper-cut heads, a sawdust ring under
  a pale paper spotlight; flat paper animals with ink outlines; a two-colour
  plank (coral left, sky-blue right). Gold appears only for balance.
*/
(function (root) {
  'use strict';
  var G = root.G = root.G || {};
  var sim = G.sim, A = G.animals;
  var INK = A.INK, CREAM = A.CREAM, GOLD = A.GOLD, FONT = A.FONT;
  var CORAL = '#ef7d5f', CORAL_D = '#c95a3e', SKY = '#5aa9e6', SKY_D = '#3a82bd';
  var NAVY = '#1b2340', TOMATO = '#c84b3f', TENT = '#efdcb8', SAWDUST = '#e6c891';
  var TAU = Math.PI * 2;
  var TH_MAX = 0.23;
  var SEAT0 = 6, GAP = 36, HALF = 206, PTOP = -8, PBOT = 10;
  var AS = 1.1;   // animals on the plank are drawn a little larger than their seat

  function seatX(side, d) { return (side === 'L' ? -1 : 1) * (SEAT0 + GAP * d); }
  function angleFor(D) { return -TH_MAX * Math.tanh(D / 14); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function rot(x, y, th) { var c = Math.cos(th), s = Math.sin(th); return { x: x * c - y * s, y: x * s + y * c }; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // ---- layout ---------------------------------------------------------------
  // All world units (seesaw, animals) are scaled by k around the pivot.
  function layout(cssW, cssH, dpr, safeTop, safeBottom) {
    safeTop = safeTop || 0; safeBottom = safeBottom || 0;
    var v = { cssW: cssW, cssH: cssH, dpr: dpr, wide: cssW > cssH * 1.08 };
    var top = safeTop + 8;
    v.trackY = top + 23;
    v.rs = clamp(Math.min(cssW / 400, cssH / 700), 0.82, 1.45);
    var boardH = 58 * v.rs;
    v.readY = top + 46 + 10 + boardH / 2;
    var readBottom = v.readY + boardH / 2;
    if (!v.wide) {
      var k = clamp(Math.min((cssW - 8) / 430, (cssH - 40) / 760), 0.55, 1.6);
      v.k = k;
      v.stageX = cssW / 2;
      v.readX = cssW / 2;
      v.msgY = readBottom + 20 * v.rs;
      v.podFloor = cssH - safeBottom - 16;
      var podTop = v.podFloor - 118 * k;
      v.stageY = Math.max(v.msgY + 16 + 160 * k, Math.min(cssH * 0.6, podTop - 136 * k));
      // on tall phones the podium moves up and a front row of heads fills the bottom
      v.podFloor = Math.min(v.podFloor, v.stageY + 86 * k + 215 * k);
      v.frontRow = cssH - safeBottom - v.podFloor > 34 ? v.podFloor + 30 * k : 0;
      v.podX = cssW * 0.46;
      v.podGap = 118 * k;
      v.standsTop = v.stageY - 150 * k;
    } else {
      // stage (444) + gap + podium (two drums) + the elephant peeking from the curtain
      var kw = clamp(Math.min((cssW - 24) / 760, (cssH - readBottom - 26) / 256), 0.5, 2.3);
      v.k = kw;
      var left = (cssW - 760 * kw) / 2;
      v.stageX = left + 222 * kw;
      v.readX = v.stageX;
      v.msgY = readBottom + 18 * v.rs;
      var extra = Math.max(0, cssH - safeBottom - (readBottom + 14 + 246 * kw + 24));
      v.stageY = readBottom + 14 + 160 * kw + extra * 0.55;
      v.podFloor = v.stageY + 86 * kw;
      v.podX = left + 444 * kw + 24 * kw + 82 * kw;
      v.podGap = 100 * kw;
      v.standsTop = Math.min(v.stageY - 168 * kw, v.msgY + 30 * v.rs);
    }
    v.floor = v.stageY + 86 * v.k;
    v.ringTop = v.floor - 36 * v.k;
    // the ticket track sits between the home button and the two right buttons
    var leftEdge = 66, rightEdge = cssW - 10 - 100 - 10;
    v.trackX = (leftEdge + rightEdge) / 2;
    v.trackR = Math.min(12 * v.rs, 11.5);
    v.trackSp = Math.min(31 * v.rs, (rightEdge - leftEdge - 2 * v.trackR - 16) / (5));
    v.bg = null;
    return v;
  }

  function toStage(v, px, py) { return { x: (px - v.stageX) / v.k, y: (py - v.stageY) / v.k }; }
  function toScreen(v, x, y) { return { x: v.stageX + x * v.k, y: v.stageY + y * v.k }; }

  // local plank point where stack index i on a seat sits
  function seatLocal(s, side, d, i) {
    var st = s.seats[side][d - 1], y = PTOP;
    for (var j = 0; j < i && j < st.length; j++) y -= A.SPEC[st[j].kind].h * 0.8 * AS;
    return { x: seatX(side, d), y: y };
  }
  function seatStage(s, side, d, i, th) { var p = seatLocal(s, side, d, i); return rot(p.x, p.y, th); }

  // podium spots for the animals waiting in this act
  function podSlots(v, n, hasElephant) {
    var out = [], k = v.k;
    var gap = n >= 3 ? v.podGap * 0.92 : v.podGap;
    for (var i = 0; i < n; i++) {
      var off = (i - (n - 1) / 2) * gap;
      if (hasElephant && n >= 3) off += (i === 0 ? -14 : 8) * k;
      var big = hasElephant && i === 0;
      out.push({ x: v.podX + off, floor: v.podFloor, drumW: (big ? 84 : 58) * k, drumH: (big ? 26 : 32) * k, sc: (big ? 1.08 : 1.42) * k });
    }
    return out;
  }

  // ---- background (pre-rendered on resize) -----------------------------------
  var grain = null;
  function grainCanvas() {
    if (grain) return grain;
    var c = document.createElement('canvas'); c.width = c.height = 180;
    var g = c.getContext('2d'), d = g.createImageData(180, 180), seed = 11;
    for (var i = 0; i < d.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      var n = seed / 2147483647;
      d.data[i] = 70; d.data[i + 1] = 52; d.data[i + 2] = 36; d.data[i + 3] = n * 30;
    }
    g.putImageData(d, 0, 0);
    grain = c;
    return c;
  }

  function buildBg(v) {
    var c = document.createElement('canvas');
    c.width = Math.round(v.cssW * v.dpr); c.height = Math.round(v.cssH * v.dpr);
    var g = c.getContext('2d');
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    var W = v.cssW, H = v.cssH, k = v.k, st = v.standsTop;

    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);

    // big-top canvas: stripes converging to a point above the screen
    var apX = v.stageX, apY = -Math.max(H, W) * 0.45, n = 18, span = Math.max(W, 600 * k) * 1.9, x0 = apX - span / 2;
    for (var i = 0; i < n; i++) {
      g.beginPath(); g.moveTo(apX, apY);
      g.lineTo(x0 + span * i / n, st + 4); g.lineTo(x0 + span * (i + 1) / n, st + 4); g.closePath();
      g.fillStyle = i % 2 ? TENT : TOMATO; g.fill();
    }
    var gr = g.createLinearGradient(0, 0, 0, st);
    gr.addColorStop(0, 'rgba(22,18,34,.62)'); gr.addColorStop(0.5, 'rgba(22,18,34,.18)'); gr.addColorStop(1, 'rgba(22,18,34,.34)');
    g.fillStyle = gr; g.fillRect(0, 0, W, st + 4);
    var gs = g.createLinearGradient(0, 0, W, 0);
    gs.addColorStop(0, 'rgba(22,18,34,.45)'); gs.addColorStop(0.25, 'rgba(22,18,34,0)'); gs.addColorStop(0.75, 'rgba(22,18,34,0)'); gs.addColorStop(1, 'rgba(22,18,34,.45)');
    g.fillStyle = gs; g.fillRect(0, 0, W, st + 4);

    // bunting: two swags of paper flags, where there is room under the readout
    var fy = v.msgY + (st - v.msgY) * 0.42, flagCols = [GOLD, '#38bfa4', CORAL, CREAM, SKY];
    var swags = st - v.msgY > 70 * k + 30 ? [[-12, W / 2], [W / 2, W + 12]] : [], fi = 0;
    swags.forEach(function (sw) {
      var a = sw[0], b = sw[1], sag = 34 * k + 10;
      var P = function (t) { return { x: a + (b - a) * t, y: fy + Math.sin(t * Math.PI) * sag }; };
      g.strokeStyle = INK; g.lineWidth = 1.6;
      g.beginPath();
      for (var t = 0; t <= 1.0001; t += 0.05) { var p = P(t); if (t === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); }
      g.stroke();
      var m = Math.max(5, Math.round((b - a) / (30 * k + 6)));
      for (var j = 1; j < m; j++) {
        var p0 = P((j - 0.32) / m), p1 = P((j + 0.32) / m), pm = P(j / m);
        var fl = 18 * k + 5;
        g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.lineTo(pm.x + 1, pm.y + fl); g.closePath();
        g.fillStyle = flagCols[fi++ % flagCols.length]; g.fill();
        g.lineWidth = 1.3; g.stroke();
      }
    });

    // stands
    var sg = g.createLinearGradient(0, st, 0, v.ringTop);
    sg.addColorStop(0, '#2b3763'); sg.addColorStop(1, '#1a2240');
    g.fillStyle = sg; g.fillRect(0, st, W, v.ringTop - st + 4);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2;
    for (var y = st + 26 * k; y < v.ringTop; y += 28 * k) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
    for (y = st + 28 * k; y < v.ringTop; y += 28 * k) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }

    // valance: gold band with scallops hanging over the stands
    var sc = 17 * k + 3;
    g.fillStyle = '#e6ad2f'; g.fillRect(0, st - 2, W, 7 * k + 2);
    g.strokeStyle = INK; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(0, st - 2); g.lineTo(W, st - 2); g.stroke();
    for (var x = -sc, q = 0; x < W + sc; x += sc * 2, q++) {
      g.beginPath(); g.moveTo(x - sc, st + 5 * k); g.arc(x, st + 5 * k, sc, 0, Math.PI); g.closePath();
      g.fillStyle = q % 2 ? '#e6ad2f' : '#b5362f'; g.fill(); g.stroke();
    }
    // a row of paper bulbs along the gold band
    var br = 2.6 * k + 1.2;
    for (x = sc, q = 0; x < W; x += sc * 2, q++) {
      g.fillStyle = 'rgba(255,236,170,.22)';
      g.beginPath(); g.arc(x, st + 1.5 * k, br * 2.6, 0, TAU); g.fill();
      g.fillStyle = q % 3 === 0 ? '#ffd35c' : '#fff3c4';
      g.beginPath(); g.arc(x, st + 1.5 * k, br, 0, TAU); g.fill();
      g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
    }

    // ring: curb and sawdust
    var rx = Math.max(W * 0.78, 330 * k), ry = Math.max(120 * k, (H - v.ringTop) * 0.9), cy = v.ringTop + ry;
    g.fillStyle = SAWDUST;
    g.beginPath(); g.ellipse(v.stageX, cy, rx, ry, 0, 0, TAU); g.fill();
    // speckles
    for (i = 0; i < 260; i++) {
      var a = hash(i) * TAU, rr2 = Math.sqrt(hash(i + 999));
      var px = v.stageX + Math.cos(a) * rx * rr2 * 0.97, py = cy + Math.sin(a) * ry * rr2 * 0.97;
      if (py > H + 4 || py < v.ringTop) continue;
      g.fillStyle = hash(i + 7) > 0.5 ? 'rgba(160,112,52,.35)' : 'rgba(255,246,220,.45)';
      g.fillRect(px, py, 2 + hash(i + 3) * 3, 1.2);
    }
    var cw = 14 * k + 3;
    g.lineWidth = cw + 3; g.strokeStyle = INK;
    g.beginPath(); g.ellipse(v.stageX, cy, rx, ry, 0, 0, TAU); g.stroke();
    g.lineWidth = cw; g.strokeStyle = '#c63d33';
    g.beginPath(); g.ellipse(v.stageX, cy, rx, ry, 0, 0, TAU); g.stroke();
    g.setLineDash([cw * 1.1, cw * 1.4]); g.lineWidth = cw * 0.55; g.strokeStyle = CREAM;
    g.beginPath(); g.ellipse(v.stageX, cy, rx, ry, 0, 0, TAU); g.stroke();
    g.setLineDash([]);

    // spotlight: a pale paper cone and its pool on the sawdust
    g.fillStyle = 'rgba(255,240,205,.075)';
    g.beginPath();
    g.moveTo(v.stageX - 26 * k, -10); g.lineTo(v.stageX + 26 * k, -10);
    g.lineTo(v.stageX + 250 * k, v.floor + 14 * k); g.lineTo(v.stageX - 250 * k, v.floor + 14 * k); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,248,224,.38)';
    g.beginPath(); g.ellipse(v.stageX, v.floor + 2 * k, 232 * k, 26 * k, 0, 0, TAU); g.fill();

    // two paper lamps hang from the top of the tent
    if (!v.wide || W > 900) {
      [0.17, 0.83].forEach(function (fxp, li) {
        var lx = W * fxp, ly = v.msgY + (st - v.msgY) * (li ? 0.2 : 0.26) + 8;
        if (ly - v.trackY < 60) return;
        g.strokeStyle = INK; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(lx, -4); g.lineTo(lx, ly - 12 * k); g.stroke();
        g.fillStyle = 'rgba(255,226,140,.16)';
        g.beginPath(); g.arc(lx, ly + 4 * k, 34 * k, 0, TAU); g.fill();
        g.fillStyle = '#e6ad2f';
        g.beginPath(); g.moveTo(lx - 7 * k, ly - 12 * k); g.lineTo(lx + 7 * k, ly - 12 * k); g.lineTo(lx + 16 * k, ly + 2 * k); g.lineTo(lx - 16 * k, ly + 2 * k); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#fff1bf';
        g.beginPath(); g.arc(lx, ly + 5 * k, 7.5 * k, 0, Math.PI); g.fill(); g.stroke();
      });
    }

    // the front row: big dark heads at the bottom edge, in front of everything
    if (v.frontRow) {
      g.fillStyle = '#0f1428';
      var fr = 30 * k, sp2 = 64 * k;
      for (x = -sp2 * 0.3, i = 0; x < W + sp2; x += sp2, i++) {
        var hy = v.frontRow + fr * 1.05 + hash(i + 300) * 10 * k, hr = fr * (0.85 + hash(i + 77) * 0.25);
        g.beginPath(); g.arc(x, hy, hr, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(x, hy + hr * 1.7, hr * 1.7, hr * 1.1, 0, 0, TAU); g.fill();
      }
      g.fillRect(0, v.frontRow + fr * 2.2, W, H);
    }

    var gp = g.createPattern(grainCanvas(), 'repeat');
    g.fillStyle = gp; g.fillRect(0, 0, W, H);
    v.bg = c;
  }

  // ---- pieces ---------------------------------------------------------------
  function audience(ctx, v, fx, now) {
    var k = v.k, W = v.cssW, cheer = fx.cheer ? clamp(1 - (now - fx.cheer) / 1.8, 0, 1) : 0;
    var rows = [];
    for (var y = v.ringTop - 12 * k, r = 0; y > v.standsTop + 30 * k && r < 12; y -= 28 * k, r++) rows.push(y);
    for (var ri = rows.length - 1; ri >= 0; ri--) {
      var ry = rows[ri], sp = 30 * k + 4, off = (ri % 2) * sp / 2;
      ctx.fillStyle = ri === 0 ? '#11172e' : ri === 1 ? '#151c37' : ri < 4 ? '#19213f' : '#1d2646';
      for (var x = -sp + off, i = 0; x < W + sp; x += sp, i++) {
        var h = hash(i * 13 + ri * 101), hr = (9 + h * 3) * k + 2;
        var bob = cheer > 0 ? Math.abs(Math.sin(now * 9 + h * 6)) * 6 * k * cheer : Math.sin(now * 1.2 + h * 9) * 0.6;
        var hx = x + (h - 0.5) * 8 * k, hy = ry - bob;
        ctx.beginPath(); ctx.ellipse(hx, ry + hr * 0.9, hr * 1.35, hr * 0.8, 0, Math.PI, 0); ctx.fill();
        ctx.beginPath(); ctx.arc(hx, hy - hr * 0.2, hr, 0, TAU); ctx.fill();
        if (cheer > 0.15 && h > 0.55) {
          ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3.2 * k + 1; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(hx + hr, hy + hr * 0.6); ctx.lineTo(hx + hr * 1.6, hy - hr * 1.3 - bob); ctx.stroke();
        }
        if (h > 0.86) {
          ctx.beginPath(); ctx.moveTo(hx - hr * 0.6, hy - hr * 0.8); ctx.lineTo(hx, hy - hr * 2.1); ctx.lineTo(hx + hr * 0.6, hy - hr * 0.8); ctx.fill();
        }
      }
    }
  }

  function drum(ctx) {
    // shadow
    ctx.fillStyle = 'rgba(36,29,21,.28)';
    ctx.beginPath(); ctx.ellipse(6, 86, 56, 8, 0, 0, TAU); ctx.fill();
    // body: cream with red bands
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-42, 38); ctx.lineTo(-42, 82); ctx.ellipse(0, 82, 42, 7, 0, Math.PI, 0, true); ctx.lineTo(42, 38); ctx.closePath();
    ctx.fillStyle = '#f4e4c1'; ctx.fill();
    ctx.clip();
    ctx.fillStyle = '#d0463b';
    for (var x = -46; x < 46; x += 21) {
      ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x + 10, 30); ctx.lineTo(x + 18, 92); ctx.lineTo(x + 8, 92); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(36,29,21,.18)'; ctx.fillRect(18, 30, 30, 70);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-42, 38); ctx.lineTo(-42, 82); ctx.ellipse(0, 82, 42, 7, 0, Math.PI, 0, true); ctx.lineTo(42, 38); ctx.stroke();
    // gold rims
    ctx.fillStyle = '#e6ad2f';
    ctx.beginPath(); ctx.moveTo(-42, 76); ctx.ellipse(0, 76, 42, 7, 0, Math.PI, 0, true); ctx.lineTo(42, 82); ctx.ellipse(0, 82, 42, 7, 0, 0, Math.PI, false); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 38, 42, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c98f1f'; ctx.beginPath(); ctx.ellipse(0, 38, 34, 6, 0, 0, TAU); ctx.fill();
    // star
    star(ctx, 0, 58, 9, 4, GOLD);
    // wooden wedge holding the plank
    A.part(ctx, A.poly([0, 6, -19, 38, 19, 38]), '#c48545', '#9b6230', 2);
  }

  function star(ctx, x, y, R, r, fill, lw) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw || 1.6; ctx.lineJoin = 'round'; ctx.stroke();
  }

  function plank(ctx, s, fx, th, now) {
    var level = fx.levelGlow ? clamp(1 - (now - fx.levelGlow) / 1.6, 0, 1) : 0;
    ctx.save();
    ctx.rotate(th);
    rr(ctx, -HALF, PTOP, HALF * 2, PBOT - PTOP, 6);
    ctx.save(); ctx.clip();
    ctx.fillStyle = CORAL; ctx.fillRect(-HALF, PTOP, HALF, 20);
    ctx.fillStyle = SKY; ctx.fillRect(0, PTOP, HALF, 20);
    ctx.fillStyle = CORAL_D; ctx.fillRect(-HALF, 5, HALF, 6);
    ctx.fillStyle = SKY_D; ctx.fillRect(0, 5, HALF, 6);
    ctx.fillStyle = '#f4e4c1'; ctx.fillRect(-15, PTOP, 30, 20);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-HALF, PTOP + 1.5, HALF * 2, 2);
    ctx.restore();
    rr(ctx, -HALF, PTOP, HALF * 2, PBOT - PTOP, 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    // seats: a pad on top, the number on the front
    ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['L', 'R'].forEach(function (side) {
      for (var d = 1; d <= sim.SEATS; d++) {
        var x = seatX(side, d), full = !sim.canPlace(s, side, d) && s.seats[side][d - 1].length >= sim.CAP;
        var hot = fx.snap && fx.snap.side === side && fx.snap.seat === d;
        rr(ctx, x - 9, PTOP - 3.5, 18, 4.5, 2);
        ctx.fillStyle = hot ? GOLD : full ? 'rgba(36,29,21,.35)' : '#fff3d6'; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke();
        ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
        ctx.strokeText(String(d), x, 2);
        ctx.fillStyle = hot ? GOLD : CREAM; ctx.fillText(String(d), x, 2);
      }
    });
    // spirit level: the bubble runs to the high end
    rr(ctx, -16, PTOP - 9, 32, 9, 4.5);
    ctx.fillStyle = level > 0 ? '#fff0b0' : '#dcefd0'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4.5, PTOP - 8); ctx.lineTo(-4.5, PTOP - 1); ctx.moveTo(4.5, PTOP - 8); ctx.lineTo(4.5, PTOP - 1);
    ctx.lineWidth = 1; ctx.stroke();
    var bx = clamp(-th / TH_MAX * 11, -11, 11);
    ctx.beginPath(); ctx.ellipse(bx, PTOP - 4.5, 4.6, 2.8, 0, 0, TAU);
    ctx.fillStyle = level > 0 ? GOLD : '#ffffff'; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  function animalOpts(a, now, fx, extra) {
    var ph = (a.id * 1.7) % TAU, bl = ((now + ph) % 4.2) < 0.13;
    var o = { t: now, ph: ph, blink: bl };
    if (fx.cheer && now - fx.cheer < 1.8 && fx.cheerIds && fx.cheerIds[a.id]) o.cheer = true;
    if (extra) for (var key in extra) o[key] = extra[key];
    return o;
  }

  function seatedAnimals(ctx, s, fx, th, now) {
    var cheerT = fx.cheer ? now - fx.cheer : 9;
    ['L', 'R'].forEach(function (side) {
      for (var d = 1; d <= sim.SEATS; d++) {
        var stk = s.seats[side][d - 1];
        for (var i = 0; i < stk.length; i++) {
          var a = stk[i];
          if (fx.hidden[a.id] || fx.hops[a.id]) continue;
          var p = seatStage(s, side, d, i, th);
          var hop = 0;
          if (cheerT < 1.2) hop = Math.abs(Math.sin((cheerT - (a.id % 5) * 0.05) * 9)) * 6 * (1 - cheerT / 1.2);
          var sq = fx.squash[a.id], o = animalOpts(a, now, fx, { flip: side === 'R', lean: th * 0.6, scale: AS });
          if (sq !== undefined && now - sq < 0.22) {
            var u = (now - sq) / 0.22, amt = Math.sin(u * Math.PI) * 0.16 * (a.w >= 5 ? 1.3 : 1);
            o.sx = 1 + amt; o.sy = 1 - amt;
          }
          if (a.kind === 'elephant' && fx.trumpet) o.trumpet = clamp(1 - Math.abs((now - fx.trumpet) - 0.6) / 0.6, 0, 1);
          A.animal(ctx, a.kind, a.w, p.x, p.y - hop, o);
        }
      }
    });
  }

  function podium(ctx, s, v, fx, now) {
    var cur = s.over ? [] : s.cur, slots = podSlots(v, cur.length, cur.length && cur[0].kind === 'elephant');
    var intro = fx.intro ? clamp((now - fx.intro) / 0.7, 0, 1) : 1;
    var k = v.k;
    for (var i = 0; i < cur.length; i++) {
      var a = cur[i], sl = slots[i];
      if (fx.introPending) continue;
      var slide = (1 - ease(intro - i * 0.12)) * (v.cssW - sl.x + 80 * k);
      var x = sl.x + slide, fl = sl.floor;
      var sel = fx.sel === a.id;
      // drum
      ctx.fillStyle = 'rgba(36,29,21,.25)';
      ctx.beginPath(); ctx.ellipse(x + 4 * k, fl + 2 * k, sl.drumW * 0.62, 6 * k, 0, 0, TAU); ctx.fill();
      if (sel && !fx.drag) {
        ctx.fillStyle = 'rgba(255,246,214,.45)';
        ctx.beginPath(); ctx.ellipse(x, fl, sl.drumW * 0.95, 13 * k, 0, 0, TAU); ctx.fill();
      }
      podDrum(ctx, x, fl, sl.drumW, sl.drumH, i);
      if ((fx.drag && fx.drag.id === a.id) || (fx.cursorHeld && fx.snap && fx.cursorHeld.id === a.id)) continue;
      var bob = 0;
      if (sel && !fx.drag && fx.idle > 2.5) bob = Math.abs(Math.sin(now * 5)) * 5 * k;
      ctx.save();
      ctx.translate(x, fl - sl.drumH - bob);
      ctx.scale(sl.sc, sl.sc);
      A.animal(ctx, a.kind, a.w, 0, 0, animalOpts(a, now, fx, { flip: v.wide ? true : (i >= cur.length / 2), worried: fx.doomed, tagScale: 1.12 }));
      ctx.restore();
    }
  }

  function podDrum(ctx, x, fl, w, h, i) {
    ctx.save();
    ctx.translate(x, fl);
    var rx = w / 2, ry = Math.max(3, w * 0.13);
    ctx.beginPath(); ctx.moveTo(-rx, -h); ctx.lineTo(-rx, 0); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(rx, -h); ctx.closePath();
    ctx.fillStyle = i % 2 ? '#5aa9e6' : '#d0463b'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#f4e4c1';
    for (var sx = -rx; sx < rx; sx += rx * 0.5) { ctx.beginPath(); ctx.moveTo(sx, -h - 4); ctx.lineTo(sx + rx * 0.22, -h - 4); ctx.lineTo(sx + rx * 0.3, ry + 4); ctx.lineTo(sx + rx * 0.08, ry + 4); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(36,29,21,.18)'; ctx.fillRect(rx * 0.45, -h - 4, rx, h + ry + 8);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-rx, -h); ctx.lineTo(-rx, 0); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(rx, -h); ctx.stroke();
    ctx.fillStyle = '#e6ad2f';
    ctx.beginPath(); ctx.ellipse(0, -h, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function curtain(ctx, v, s, fx, now) {
    var k = v.k, W = v.cssW, H = v.cssH;
    var finaleOn = s.act >= sim.ACTS - 1 && !fx.introPending;
    if (!finaleOn && !s.over) {
      // the elephant waits backstage, peeking out
      var peek = 0.5 + 0.5 * Math.sin(now * 0.7);
      var ex = W - (16 + 18 * peek) * k, ey = v.podFloor - 4 * k;
      ctx.save(); ctx.translate(ex, ey); ctx.scale(k, k);
      A.animal(ctx, 'elephant', sim.ELEPHANT, 0, 0, { flip: true, t: now, ph: 1, blink: (now % 5) < 0.14, tagScale: 1.1 });
      ctx.restore();
    }
    // drape on the right edge (in portrait only below the seesaw, so no seat hides)
    var cw = 34 * k + 8, top = v.wide ? v.standsTop + 8 * k : v.floor + 10 * k;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W + 2, top); ctx.lineTo(W - cw, top); ctx.quadraticCurveTo(W - cw * 0.55, (top + H) / 2, W - cw * 0.9, H + 2); ctx.lineTo(W + 2, H + 2); ctx.closePath();
    ctx.fillStyle = '#9e2b2b'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 4 * k + 1;
    for (var f = 0; f < 3; f++) { var fx0 = W - cw * (0.2 + f * 0.27); ctx.beginPath(); ctx.moveTo(fx0, top); ctx.quadraticCurveTo(fx0 + 6 * k, (top + H) / 2, fx0 - 4 * k, H); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    // gold tie-back
    var ty = top + (H - top) * 0.42;
    rr(ctx, W - cw * 0.95, ty, cw * 1.1, 7 * k + 3, 3); ctx.fillStyle = '#e6ad2f'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function readout(ctx, v, fx, now) {
    var rs = v.rs, cx = v.readX, cy = v.readY, w = 232 * rs, h = 58 * rs;
    var L = fx.shownL, R = fx.shownR;
    var glow = fx.levelGlow ? clamp(1 - (now - fx.levelGlow) / 1.6, 0, 1) : 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.012);
    // torn paper board
    ctx.fillStyle = 'rgba(10,8,5,.35)';
    paperRect(ctx, -w / 2 + 3, -h / 2 + 4, w, h, 5);
    ctx.fill();
    paperRect(ctx, -w / 2, -h / 2, w, h, 0);
    ctx.fillStyle = CREAM; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(36,29,21,.45)'; ctx.stroke();
    // side colour tabs
    ctx.fillStyle = CORAL; rr(ctx, -w / 2 + 12 * rs, h / 2 - 11 * rs, 70 * rs, 5 * rs, 2.5 * rs); ctx.fill();
    ctx.fillStyle = SKY; rr(ctx, w / 2 - 82 * rs, h / 2 - 11 * rs, 70 * rs, 5 * rs, 2.5 * rs); ctx.fill();
    ctx.font = '900 ' + Math.round(38 * rs) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    num(ctx, L, -w / 2 + 47 * rs, -2 * rs, fx.bumpL, now);
    num(ctx, R, w / 2 - 47 * rs, -2 * rs, fx.bumpR, now);
    // comparison sign on an ink disc, drawn as strokes so it reads at any size
    var sign = L === R ? '=' : L < R ? '<' : '>';
    var dr = 21 * rs * (1 + glow * 0.18 * Math.sin(Math.min(1, (now - (fx.levelGlow || 0)) / 0.3) * Math.PI));
    ctx.beginPath(); ctx.arc(0, -1 * rs, dr, 0, TAU);
    ctx.fillStyle = glow > 0 ? GOLD : INK; ctx.fill();
    if (glow > 0) { ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.strokeStyle = glow > 0 ? INK : CREAM;
    ctx.lineWidth = 4.2 * rs; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var u = 8 * rs;
    ctx.beginPath();
    if (sign === '=') { ctx.moveTo(-u, -1 * rs - u * 0.45); ctx.lineTo(u, -1 * rs - u * 0.45); ctx.moveTo(-u, -1 * rs + u * 0.45); ctx.lineTo(u, -1 * rs + u * 0.45); }
    else if (sign === '<') { ctx.moveTo(u * 0.7, -1 * rs - u * 0.85); ctx.lineTo(-u * 0.7, -1 * rs); ctx.lineTo(u * 0.7, -1 * rs + u * 0.85); }
    else { ctx.moveTo(-u * 0.7, -1 * rs - u * 0.85); ctx.lineTo(u * 0.7, -1 * rs); ctx.lineTo(-u * 0.7, -1 * rs + u * 0.85); }
    ctx.stroke();
    ctx.restore();
  }
  function num(ctx, n, x, y, bump, now) {
    var b = bump && now - bump < 0.3 ? 1 - (now - bump) / 0.3 : 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(1 + b * 0.25, 1 + b * 0.25);
    ctx.fillStyle = INK; ctx.fillText(String(n), 0, 0);
    ctx.restore();
  }
  function paperRect(ctx, x, y, w, h, seed) {
    var n = 9;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) ctx.lineTo(x + w * i / n, y + (hash(i + seed) - 0.5) * 3);
    for (i = 0; i <= 3; i++) ctx.lineTo(x + w + (hash(i + 20 + seed) - 0.5) * 3, y + h * i / 3);
    for (i = n; i >= 0; i--) ctx.lineTo(x + w * i / n, y + h + (hash(i + 40 + seed) - 0.5) * 3);
    for (i = 3; i >= 0; i--) ctx.lineTo(x + (hash(i + 60 + seed) - 0.5) * 3, y + h * i / 3);
    ctx.closePath();
  }

  function message(ctx, v, fx, now) {
    if (!fx.msg) return;
    var age = now - fx.msg.t0, a = clamp(age / 0.2, 0, 1) * clamp((fx.msg.until - now) / 0.3, 0, 1);
    if (a <= 0) return;
    var rs = v.rs;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '800 ' + Math.round(17 * rs) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(fx.msg.text).width + 26 * rs, h = 30 * rs;
    ctx.translate(v.readX, v.msgY + (1 - ease(age / 0.25)) * -6);
    rr(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle = fx.msg.gold ? GOLD : INK; ctx.fill();
    ctx.fillStyle = fx.msg.gold ? INK : CREAM;
    ctx.fillText(fx.msg.text, 0, 1);
    ctx.restore();
  }

  function trackPos(v, i) { return { x: v.trackX + (i - (sim.ACTS - 1) / 2) * v.trackSp, y: v.trackY }; }
  function track(ctx, v, s, fx, now) {
    var rs = v.rs, n = sim.ACTS;
    var p0 = trackPos(v, 0), p1 = trackPos(v, n - 1), r = v.trackR;
    rr(ctx, p0.x - r - 7, v.trackY - r - 6, p1.x - p0.x + 2 * r + 14, 2 * r + 12, r + 6);
    ctx.fillStyle = 'rgba(17,23,46,.78)'; ctx.fill();
    for (var i = 0; i < n; i++) {
      var p = trackPos(v, i), res = fx.track[i], curAct = i === fx.shownAct && !s.over;
      ctx.save(); ctx.translate(p.x, p.y);
      if (res === true) {
        var b = fx.trackBump[i] && now - fx.trackBump[i] < 0.35 ? 1 - (now - fx.trackBump[i]) / 0.35 : 0;
        ctx.scale(1 + b * 0.4, 1 + b * 0.4);
        star(ctx, 0, 0, r * 1.02, r * 0.46, GOLD, 1.5);
      } else if (res === false) {
        ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, TAU); ctx.fillStyle = '#6b6f84'; ctx.fill();
        ctx.save(); ctx.rotate(-0.35); ctx.fillStyle = CREAM; ctx.fillRect(-r * 0.55, -1.5, r * 1.1, 3); ctx.restore();
      } else {
        var pulse = curAct ? 1 + 0.08 * Math.sin(now * 5) : 1;
        ctx.scale(pulse, pulse);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, TAU);
        ctx.fillStyle = curAct ? CREAM : 'rgba(248,241,224,.14)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = curAct ? GOLD : 'rgba(248,241,224,.55)'; ctx.stroke();
        if (i === n - 1) {
          // a little crown marks the finale
          ctx.fillStyle = curAct ? GOLD : 'rgba(248,241,224,.75)';
          ctx.strokeStyle = curAct ? INK : 'rgba(0,0,0,0)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
          var c = r * 0.5;
          ctx.beginPath();
          ctx.moveTo(-c, c * 0.7); ctx.lineTo(-c * 1.05, -c * 0.55); ctx.lineTo(-c * 0.45, 0); ctx.lineTo(0, -c * 0.85);
          ctx.lineTo(c * 0.45, 0); ctx.lineTo(c * 1.05, -c * 0.55); ctx.lineTo(c, c * 0.7); ctx.closePath();
          ctx.fill(); ctx.stroke();
        } else {
          ctx.fillStyle = curAct ? INK : 'rgba(248,241,224,.7)';
          ctx.font = '900 ' + Math.round(12 * rs) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(i + 1), 0, 1);
        }
      }
      ctx.restore();
    }
  }

  function chipLabel(ctx, x, y, text, rs, col) {
    ctx.save();
    ctx.font = '900 ' + Math.round(18 * rs) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(text).width + 18 * rs, h = 30 * rs;
    ctx.fillStyle = 'rgba(10,8,5,.3)'; rr(ctx, x - w / 2 + 2, y - h / 2 + 3, w, h, 7 * rs); ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, 7 * rs);
    ctx.fillStyle = col || CREAM; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  function drawHand(ctx, x, y, a, sc) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-10, -30); ctx.quadraticCurveTo(-5, -37, 0, -30);
    ctx.lineTo(0, -8);
    ctx.quadraticCurveTo(4, -13, 8, -8);
    ctx.quadraticCurveTo(12, -12, 16, -7);
    ctx.quadraticCurveTo(21, -10, 23, -4);
    ctx.lineTo(23, 14); ctx.quadraticCurveTo(22, 28, 8, 30);
    ctx.lineTo(-4, 30); ctx.quadraticCurveTo(-14, 28, -18, 16);
    ctx.lineTo(-24, 4); ctx.quadraticCurveTo(-24, -3, -16, -1);
    ctx.lineTo(-10, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ---- frame ----------------------------------------------------------------
  function render(ctx, s, v, fx, now) {
    var k = v.k, dpr = v.dpr;
    if (!v.bg) buildBg(v);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(v.bg, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    audience(ctx, v, fx, now);

    // light pool brightens when the seesaw is level
    var glow = fx.levelGlow ? clamp(1 - (now - fx.levelGlow) / 1.6, 0, 1) : 0;
    if (glow > 0) {
      ctx.fillStyle = 'rgba(255,226,120,' + (0.35 * glow) + ')';
      ctx.beginPath(); ctx.ellipse(v.stageX, v.floor + 2 * k, 250 * k, 30 * k, 0, 0, TAU); ctx.fill();
    }

    var th = fx.th;
    ctx.save();
    ctx.translate(v.stageX, v.stageY); ctx.scale(k, k);
    drum(ctx);
    plank(ctx, s, fx, th, now);
    seatedAnimals(ctx, s, fx, th, now);

    // where the held animal would land
    var held = fx.drag || fx.cursorHeld;
    if (held && fx.snap) {
      var ha = heldAnimal(s, held.id);
      if (ha) {
        var gi = s.seats[fx.snap.side][fx.snap.seat - 1].length;
        var gp = seatStage(s, fx.snap.side, fx.snap.seat, gi, th);
        A.animal(ctx, ha.kind, ha.w, gp.x, gp.y, { flip: fx.snap.side === 'R', alpha: 0.42, t: now, noTag: true, lean: th * 0.6, scale: AS });
      }
    }

    // monkey on the trapeze
    if (fx.trapeze) {
      var T = fx.trapeze, u = now - T.t0;
      var seatP = seatStage(s, T.side, T.seat, T.idx, th);
      var pivot = { x: seatP.x + (T.side === 'L' ? 30 : -30), y: -(v.stageY / k) - 40 }, len = seatP.y - 60 - pivot.y;
      var phi;
      if (u < 0.9) phi = (T.side === 'L' ? 1 : -1) * 1.15 * (1 - ease(u / 0.9)) + (T.side === 'L' ? -1 : 1) * 0.1 * Math.sin(u / 0.9 * Math.PI);
      else phi = (T.side === 'L' ? 1 : -1) * 1.15 * ease((u - 0.9) / 0.8);
      var bar = { x: pivot.x + Math.sin(phi) * len, y: pivot.y + Math.cos(phi) * len };
      ctx.strokeStyle = 'rgba(248,241,224,.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pivot.x - 12, pivot.y); ctx.lineTo(bar.x - 12, bar.y); ctx.moveTo(pivot.x + 12, pivot.y); ctx.lineTo(bar.x + 12, bar.y); ctx.stroke();
      ctx.save(); ctx.translate(bar.x, bar.y); ctx.rotate(-phi);
      rr(ctx, -15, -2.5, 30, 5, 2.5); ctx.fillStyle = GOLD; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.restore();
      if (u < 0.9) {
        var mo = heldAnimal(s, T.id, true);
        if (mo) A.animal(ctx, 'monkey', mo.w, bar.x, bar.y + 44 * AS, { hang: true, t: now, ph: 0, flip: T.side === 'R', lean: -phi * 0.5, scale: AS });
      }
    }

    // hops from the hand (or the trapeze) to the seat
    Object.keys(fx.hops).forEach(function (id) {
      var H = fx.hops[id], a = heldAnimal(s, +id, true);
      if (!a) return;
      var p = clamp((now - H.t0) / H.dur, 0, 1), e = ease(p);
      var to = seatStage(s, a.side, a.seat, s.seats[a.side][a.seat - 1].indexOf(a), th);
      var x = H.from.x + (to.x - H.from.x) * e, y = H.from.y + (to.y - H.from.y) * e - Math.sin(p * Math.PI) * H.arc;
      var sc = H.sc + (AS - H.sc) * e;
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      A.animal(ctx, a.kind, a.w, 0, 0, animalOpts(a, now, fx, { flip: a.side === 'R', hang: a.kind === 'monkey' && p < 0.5 }));
      ctx.restore();
    });
    ctx.restore();

    podium(ctx, s, v, fx, now);
    curtain(ctx, v, s, fx, now);

    // the animal in the hand
    if (fx.drag) {
      var da = heldAnimal(s, fx.drag.id);
      if (da) {
        var dsc = k * 1.25;
        ctx.save(); ctx.translate(fx.drag.x, fx.drag.y);
        ctx.rotate(clamp(-fx.drag.vx * 0.0011, -0.35, 0.35));
        ctx.scale(dsc, dsc);
        A.animal(ctx, da.kind, da.w, 0, 0, animalOpts(da, now, fx, { flip: fx.snap ? fx.snap.side === 'R' : fx.drag.x > v.stageX, noShadow: true }));
        ctx.restore();
      }
    }
    // keyboard: the held animal hovers over the chosen seat
    if (fx.cursorHeld && fx.snap) {
      var ca = heldAnimal(s, fx.cursorHeld.id);
      if (ca) {
        var cp = seatStage(s, fx.snap.side, fx.snap.seat, s.seats[fx.snap.side][fx.snap.seat - 1].length, th);
        var cs = toScreen(v, cp.x, cp.y - 34 - Math.sin(now * 4) * 3);
        ctx.save(); ctx.translate(cs.x, cs.y); ctx.scale(k * AS, k * AS);
        A.animal(ctx, ca.kind, ca.w, 0, 0, animalOpts(ca, now, fx, { flip: fx.snap.side === 'R' }));
        ctx.restore();
      }
    }
    // product label over the target seat
    if (held && fx.snap) {
      var la = heldAnimal(s, held.id);
      if (la) {
        var top = seatStage(s, fx.snap.side, fx.snap.seat, s.seats[fx.snap.side][fx.snap.seat - 1].length, th);
        var ls = toScreen(v, top.x, top.y - A.SPEC[la.kind].h * AS - 16);
        if (fx.cursorHeld) ls.y -= 40 * k;
        ls.x = clamp(ls.x, 70 * v.rs, v.cssW - 70 * v.rs);
        ls.y = Math.max(ls.y, v.msgY + 20 * v.rs);
        var txt = la.w + ' × ' + fx.snap.seat + ' = ' + (fx.help ? String(la.w * fx.snap.seat) : '?');
        chipLabel(ctx, ls.x, ls.y, txt, v.rs, fx.snap.side === 'L' ? '#ffd7c9' : '#d2e8fa');
      }
    }

    readout(ctx, v, fx, now);
    message(ctx, v, fx, now);
    track(ctx, v, s, fx, now);

    // products flying to the readout
    fx.chips.forEach(function (C) {
      var p = clamp((now - C.t0) / C.dur, 0, 1);
      if (p >= 1 || now < C.t0) return;
      var e = ease(p);
      var x = C.from.x + (C.to.x - C.from.x) * e, y = C.from.y + (C.to.y - C.from.y) * e - Math.sin(p * Math.PI) * 40;
      ctx.save(); ctx.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
      chipLabel(ctx, x, y, C.text, v.rs * (1 - 0.25 * e), C.side === 'L' ? '#ffd7c9' : '#d2e8fa');
      ctx.restore();
    });
    // stars flying to the track
    fx.stars.forEach(function (S) {
      var p = clamp((now - S.t0) / 0.7, 0, 1);
      if (p >= 1 || now < S.t0) return;
      var to = trackPos(v, S.act), e = ease(p);
      var x = S.from.x + (to.x - S.from.x) * e, y = S.from.y + (to.y - S.from.y) * e - Math.sin(p * Math.PI) * 60;
      star(ctx, x, y, 16 * v.rs * (1 - 0.3 * e), 7 * v.rs * (1 - 0.3 * e), GOLD, 2);
    });
    // confetti
    fx.confetti.forEach(function (c) {
      var t = now - c.t0;
      if (t < 0 || t > c.life) return;
      var x = c.x + c.vx * t + Math.sin(t * c.wob + c.ph) * 14, y = c.y + c.vy * t + 60 * t * t;
      ctx.save(); ctx.translate(x, y); ctx.rotate(c.rot + t * c.spin);
      ctx.scale(1, Math.cos(t * c.flip));
      ctx.globalAlpha = t > c.life - 0.4 ? (c.life - t) / 0.4 : 1;
      ctx.fillStyle = c.col; ctx.fillRect(-c.s / 2, -c.s / 3, c.s, c.s * 0.66);
      ctx.restore();
    });

    if (fx.hint > 0.02 && fx.hintPath) {
      var hp = fx.hintPath, u2 = (now % 2.4) / 2.4, e2 = ease(clamp(u2 / 0.7, 0, 1));
      var hx = hp.from.x + (hp.to.x - hp.from.x) * e2, hy = hp.from.y + (hp.to.y - hp.from.y) * e2 - Math.sin(e2 * Math.PI) * 50 * k;
      var fade = u2 > 0.85 ? (1 - u2) / 0.15 : 1;
      var hintA = heldAnimal(s, fx.sel);
      if (hintA) {
        ctx.save(); ctx.translate(hx, hy - 6 * k); ctx.scale(k * 1.15, k * 1.15);
        A.animal(ctx, hintA.kind, hintA.w, 0, 0, { t: now, ph: 0, alpha: 0.7 * fx.hint * fade, noShadow: true });
        ctx.restore();
      }
      drawHand(ctx, hx + 6, hy + 18, fx.hint * fade, Math.max(0.8, k));
    }
  }

  // the animal with this id: waiting in the act, or (with seated) on the plank
  function heldAnimal(s, id, seated) {
    for (var i = 0; i < s.cur.length; i++) if (s.cur[i].id === id) return s.cur[i];
    if (seated) {
      var sides = ['L', 'R'];
      for (var q = 0; q < 2; q++) for (var d = 0; d < sim.SEATS; d++) {
        var st = s.seats[sides[q]][d];
        for (var j = 0; j < st.length; j++) if (st[j].id === id) return st[j];
      }
    }
    return null;
  }

  G.art = {
    layout: layout, render: render, toStage: toStage, toScreen: toScreen,
    seatStage: seatStage, seatX: seatX, angleFor: angleFor, podSlots: podSlots, trackPos: trackPos,
    heldAnimal: heldAnimal, TH_MAX: TH_MAX, HALF: HALF, AS: AS
  };
})(this);
