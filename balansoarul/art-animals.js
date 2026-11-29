/*
  Balansoarul — the circus animals, drawn in cut paper. Each one is drawn in
  its own units with the feet at (0, 0), facing +x (toward the middle when it
  sits on the left). Every part is a paper shape: a darker underside, the main
  colour nudged toward the light (top-left), and an ink outline.
*/
(function (root) {
  'use strict';
  var G = root.G = root.G || {};

  var INK = '#241d15', CREAM = '#f8f1e0', GOLD = '#f2b707';
  var FONT = '"Grandstander", "Trebuchet MS", ui-rounded, system-ui, sans-serif';
  var TAU = Math.PI * 2;

  // size in world units and where the weight medallion sits
  var SPEC = {
    mouse:    { h: 25, w: 32, tag: [-1, -9],  r: 8 },
    cat:      { h: 37, w: 30, tag: [-1, -11], r: 8 },
    pig:      { h: 32, w: 40, tag: [-3, -13], r: 8.5 },
    sheep:    { h: 36, w: 42, tag: [-3, -17], r: 8.5 },
    bear:     { h: 53, w: 42, tag: [-2, -17], r: 9 },
    monkey:   { h: 38, w: 32, tag: [0, -11],  r: 8 },
    elephant: { h: 72, w: 82, tag: [-7, -43], r: 10.5 }
  };
  var NAME = { mouse: 'șoricelul', cat: 'pisica', pig: 'purcelul', sheep: 'oaia', bear: 'ursul', monkey: 'maimuța', elephant: 'elefantul' };

  var lightDx = -1.3;
  function part(ctx, path, fill, shade, lw) {
    ctx.save();
    path(ctx); ctx.fillStyle = shade; ctx.fill();
    ctx.clip();
    ctx.translate(lightDx, -1.7);
    path(ctx); ctx.fillStyle = fill; ctx.fill();
    ctx.restore();
    path(ctx);
    ctx.lineWidth = lw || 1.8; ctx.strokeStyle = INK; ctx.stroke();
  }
  function flat(ctx, path, fill, lw) {
    path(ctx); ctx.fillStyle = fill; ctx.fill();
    if (lw !== 0) { ctx.lineWidth = lw || 1.6; ctx.strokeStyle = INK; ctx.stroke(); }
  }
  function ell(cx, cy, rx, ry, rot) { return function (c) { c.beginPath(); c.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU); }; }
  function circ(cx, cy, r) { return ell(cx, cy, r, r, 0); }
  function poly(pts) {
    return function (c) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
  }
  function rope(ctx, draw, col, w) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); draw(ctx); ctx.strokeStyle = INK; ctx.lineWidth = w + 2.6; ctx.stroke();
    ctx.beginPath(); draw(ctx); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  }
  function eye(ctx, x, y, r, blink, worried) {
    if (blink) {
      ctx.beginPath(); ctx.moveTo(x - r * 1.2, y); ctx.quadraticCurveTo(x, y + r * 0.9, x + r * 1.2, y);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.stroke();
      return;
    }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.35, r * 0.38, 0, TAU); ctx.fill();
    if (worried) {
      ctx.beginPath(); ctx.moveTo(x - r * 1.6, y - r * 2.6); ctx.lineTo(x + r * 1.2, y - r * 1.8);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    }
  }
  function smile(ctx, x, y, w, open) {
    ctx.beginPath();
    if (open) {
      ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + w * 1.6, x + w, y); ctx.closePath();
      ctx.fillStyle = '#7a2b2b'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    } else {
      ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + w * 0.9, x + w, y);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  function whiskers(ctx, x, y) {
    ctx.strokeStyle = 'rgba(36,29,21,.7)'; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 7, y - 2);
    ctx.moveTo(x, y + 1); ctx.lineTo(x + 7, y + 2);
    ctx.stroke();
  }

  // ---- species ---------------------------------------------------------------
  var draw = {};

  draw.mouse = function (ctx, p) {
    var sw = Math.sin(p.t * 3.1 + p.ph) * 2;
    rope(ctx, function (c) { c.moveTo(-9, -3); c.bezierCurveTo(-20, -1, -24, -12 + sw, -16, -15 + sw); }, '#cfa9a6', 1.7);
    flat(ctx, ell(5, -1.2, 3.6, 2.1), '#f2b3bd', 1.2);
    flat(ctx, ell(-5, -1.2, 3.6, 2.1), '#f2b3bd', 1.2);
    part(ctx, ell(-1, -9.5, 11.5, 9.2), '#bdb5ad', '#968c83');
    part(ctx, circ(3, -22.5, 5.8), '#bdb5ad', '#968c83');
    flat(ctx, circ(3.3, -22.6, 3.5), '#f4b6c2', 0);
    part(ctx, ell(9, -15.5, 8.2, 6.4, -0.2), '#bdb5ad', '#968c83');
    flat(ctx, circ(16.6, -17.2, 1.9), '#ef8fa3', 1.1);
    eye(ctx, 10.5, -17.6, 1.4, p.blink);
    whiskers(ctx, 15, -15.5);
    smile(ctx, 13, -13, 1.6, p.cheer);
  };

  draw.cat = function (ctx, p) {
    var sw = Math.sin(p.t * 2.3 + p.ph) * 3;
    rope(ctx, function (c) { c.moveTo(-8, -3); c.bezierCurveTo(-21, -4, -20 + sw, -22, -13 + sw, -28); }, '#f39a3c', 3.4);
    part(ctx, ell(-1, -11.5, 10.5, 11.5), '#f39a3c', '#cf7a24');
    ctx.strokeStyle = '#c56b17'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, -15); ctx.quadraticCurveTo(-6, -13, -7, -10);
    ctx.moveTo(-9, -8); ctx.quadraticCurveTo(-5, -6, -6, -3.5);
    ctx.moveTo(-4, -20); ctx.quadraticCurveTo(-1, -18, -2, -16);
    ctx.stroke();
    flat(ctx, ell(5.5, -2, 3.4, 2.5), '#fbe3c2', 1.3);
    flat(ctx, ell(0, -2, 3.4, 2.5), '#fbe3c2', 1.3);
    part(ctx, poly([-2.5, -28, -1.5, -37.5, 4, -32]), '#f39a3c', '#cf7a24', 1.5);
    part(ctx, poly([6, -32.5, 11.5, -37, 11.8, -28]), '#f39a3c', '#cf7a24', 1.5);
    part(ctx, circ(4.5, -25.5, 8.8), '#f39a3c', '#cf7a24');
    flat(ctx, poly([-0.6, -31, -0.6, -35, 2.4, -32.5]), '#f6b6c0', 0);
    flat(ctx, ell(9.8, -22.6, 3.8, 2.8), '#fbe3c2', 1.1);
    flat(ctx, poly([11.4, -25.2, 13.6, -25.2, 12.5, -23.6]), '#ef8fa3', 1);
    eye(ctx, 7.8, -27.4, 1.5, p.blink, p.worried);
    whiskers(ctx, 12, -22.5);
    smile(ctx, 10.5, -21.2, 1.6, p.cheer);
  };

  draw.pig = function (ctx, p) {
    ctx.save();
    ctx.translate(-17.5, -14);
    ctx.rotate(Math.sin(p.t * 4 + p.ph) * 0.25);
    rope(ctx, function (c) { c.moveTo(0, 0); c.bezierCurveTo(-5, -1, -6, -6, -2.5, -6.5); c.bezierCurveTo(0.5, -7, 0, -3, -3, -3); }, '#f08ea4', 1.6);
    ctx.restore();
    flat(ctx, ell(-9, -2.6, 3.6, 3.6), '#e98da1', 1.4);
    flat(ctx, ell(8, -2.6, 3.6, 3.6), '#e98da1', 1.4);
    part(ctx, ell(-1.5, -13.5, 17.5, 11.5), '#f7a8b8', '#de869d');
    part(ctx, circ(12, -20, 9.4), '#f7a8b8', '#de869d');
    part(ctx, poly([6.5, -26.5, 9.5, -33, 14.5, -27.5]), '#f08ea4', '#d9758e', 1.5);
    part(ctx, ell(20.8, -18.6, 3.7, 4.7), '#f08ea4', '#d9758e', 1.5);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(20.2, -20.2, 0.8, 1.2, 0, 0, TAU); ctx.ellipse(21.6, -17.2, 0.8, 1.2, 0, 0, TAU); ctx.fill();
    flat(ctx, ell(13.5, -15.5, 2.6, 1.7), 'rgba(226,92,126,.35)', 0);
    eye(ctx, 14, -23, 1.5, p.blink, p.worried);
    smile(ctx, 15.5, -14.5, 1.8, p.cheer);
  };

  function woolPath(cx, cy, rx, ry, n, r) {
    return function (c) {
      c.beginPath();
      for (var i = 0; i < n; i++) {
        var a = TAU * i / n, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
      }
      c.moveTo(cx + rx, cy); c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    };
  }
  draw.sheep = function (ctx, p) {
    flat(ctx, ell(-9, -3.5, 2.6, 4.8), '#3d3631', 1.2);
    flat(ctx, ell(8, -3.5, 2.6, 4.8), '#3d3631', 1.2);
    var wool = woolPath(-2.5, -17.5, 14.5, 10.5, 11, 6.6);
    wool(ctx); ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save();
    wool(ctx); ctx.fillStyle = '#ddd1bb'; ctx.fill();
    ctx.clip();
    ctx.translate(lightDx, -1.8);
    wool(ctx); ctx.fillStyle = '#faf4e6'; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(160,140,110,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(-7, -18, 3, 0.2, 2.6); ctx.moveTo(2, -14); ctx.arc(-1, -14, 3, 0, 2.4); ctx.stroke();
    part(ctx, ell(15, -23.5, 6.6, 8.2, 0.3), '#3d3631', '#272220');
    part(ctx, ell(9.5, -27, 4.4, 2.2, -0.5), '#3d3631', '#272220', 1.3);
    flat(ctx, circ(12, -31.2, 3.2), '#faf4e6', 1.2);
    flat(ctx, circ(15.6, -31.8, 2.8), '#faf4e6', 1.2);
    if (p.blink) eye(ctx, 17, -25, 1.6, true);
    else {
      flat(ctx, circ(17, -25, 1.9), '#fff', 0);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(17.5, -25, 1, 0, TAU); ctx.fill();
    }
    if (p.cheer) { ctx.fillStyle = '#e88'; ctx.beginPath(); ctx.ellipse(19.5, -19, 1.5, 1.2, 0, 0, TAU); ctx.fill(); }
  };

  draw.bear = function (ctx, p) {
    flat(ctx, ell(-9, -3.6, 5, 4), '#8d5c30', 1.5);
    flat(ctx, ell(9, -3.6, 5, 4), '#8d5c30', 1.5);
    part(ctx, ell(-1, -18, 15.5, 15.5), '#a9713f', '#84552a');
    flat(ctx, ell(2.5, -15.5, 8, 9.5), '#dcb283', 1.3);
    part(ctx, ell(9.5, -18, 4, 7.5, -0.6), '#a9713f', '#84552a', 1.5);
    part(ctx, circ(-1, -44, 4), '#a9713f', '#84552a', 1.5);
    flat(ctx, circ(-1, -44, 2), '#dcb283', 0);
    part(ctx, circ(6.5, -36, 10.5), '#a9713f', '#84552a');
    part(ctx, circ(11, -46, 3.8), '#a9713f', '#84552a', 1.5);
    flat(ctx, ell(14.5, -33.5, 5.4, 4.2), '#dcb283', 1.2);
    flat(ctx, ell(19, -35.2, 2.3, 1.7), INK, 0);
    eye(ctx, 10, -39, 1.6, p.blink, p.worried);
    smile(ctx, 15.5, -31.2, 1.8, p.cheer);
    // little fez with a gold tassel
    ctx.save();
    ctx.translate(4, -46); ctx.rotate(-0.25);
    part(ctx, poly([-5.5, 0, -4, -8, 4, -8, 5.5, 0]), '#d9453a', '#b23026', 1.4);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(-6, -8, -7, -2); ctx.stroke();
    flat(ctx, circ(-7, -1.5, 1.6), GOLD, 1);
    ctx.restore();
  };

  draw.monkey = function (ctx, p) {
    var sw = Math.sin(p.t * 2.6 + p.ph) * 3;
    rope(ctx, function (c) { c.moveTo(-6, -6); c.bezierCurveTo(-20, -8, -18 + sw, -30, -9 + sw, -27); }, '#8f5e3b', 2.4);
    flat(ctx, ell(-4.5, -2.4, 4.2, 2.6), '#eac9a0', 1.3);
    flat(ctx, ell(5, -2.4, 4.2, 2.6), '#eac9a0', 1.3);
    part(ctx, ell(0, -12, 9, 10.5), '#8f5e3b', '#6d4429');
    flat(ctx, ell(1.8, -11, 5.2, 7), '#eac9a0', 1.2);
    if (p.hang) {
      rope(ctx, function (c) { c.moveTo(3, -18); c.lineTo(6, -44); }, '#8f5e3b', 3);
      rope(ctx, function (c) { c.moveTo(-3, -18); c.lineTo(-4, -44); }, '#8f5e3b', 3);
    } else {
      part(ctx, ell(7.5, -13, 2.8, 6.5, -0.5), '#8f5e3b', '#6d4429', 1.4);
    }
    part(ctx, circ(-4.5, -28, 3.8), '#8f5e3b', '#6d4429', 1.4);
    flat(ctx, circ(-4.5, -28, 2), '#eac9a0', 0);
    part(ctx, circ(3, -27, 8.8), '#8f5e3b', '#6d4429');
    flat(ctx, ell(6.6, -25.5, 5.8, 5.2), '#eac9a0', 1.2);
    eye(ctx, 8, -28, 1.4, p.blink);
    eye(ctx, 4.5, -28, 1.3, p.blink);
    smile(ctx, 7.5, -23.5, 2.2, true);
    // bellhop cap
    ctx.save();
    ctx.translate(1, -35.5); ctx.rotate(-0.2);
    part(ctx, function (c) { c.beginPath(); c.rect(-4.5, -4.5, 9, 5); }, '#d9453a', '#b23026', 1.3);
    ctx.fillStyle = GOLD; ctx.fillRect(-4.5, -1.6, 9, 1.5);
    ctx.restore();
  };

  draw.elephant = function (ctx, p) {
    var trumpet = p.trumpet || 0;
    flat(ctx, function (c) { c.beginPath(); c.roundRect ? c.roundRect(-30, -17, 13, 17, 3) : c.rect(-30, -17, 13, 17); }, '#8aa0b6', 1.6);
    flat(ctx, function (c) { c.beginPath(); c.roundRect ? c.roundRect(9, -17, 13, 17, 3) : c.rect(9, -17, 13, 17); }, '#8aa0b6', 1.6);
    rope(ctx, function (c) { c.moveTo(-36, -30); c.quadraticCurveTo(-42, -24, -41, -16); }, '#8aa0b6', 1.6);
    part(ctx, ell(-6, -31, 31.5, 22.5), '#a7b9cc', '#8197ad');
    part(ctx, function (c) { c.beginPath(); c.roundRect ? c.roundRect(-24, -17.5, 13, 17.5, 3) : c.rect(-24, -17.5, 13, 17.5); }, '#a7b9cc', '#8197ad', 1.6);
    part(ctx, function (c) { c.beginPath(); c.roundRect ? c.roundRect(14, -17.5, 13, 17.5, 3) : c.rect(14, -17.5, 13, 17.5); }, '#a7b9cc', '#8197ad', 1.6);
    ctx.fillStyle = CREAM;
    [-21, -17.5, 17, 20.5, 24].forEach(function (x) { ctx.beginPath(); ctx.arc(x, -1.2, 1.4, Math.PI, 0); ctx.fill(); });
    // circus blanket with a gold trim
    part(ctx, function (c) {
      c.beginPath(); c.moveTo(-27, -44); c.quadraticCurveTo(-8, -58, 11, -46); c.lineTo(9, -31); c.lineTo(-25, -31); c.closePath();
    }, '#d9453a', '#b23026', 1.6);
    ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 1;
    for (var x = -24; x < 8; x += 5.6) {
      ctx.beginPath(); ctx.moveTo(x, -31); ctx.lineTo(x + 2.8, -26.5); ctx.lineTo(x + 5.6, -31); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    var trunk = function (c) {
      if (trumpet > 0.01) {
        var u = trumpet;
        c.moveTo(35, -38);
        c.bezierCurveTo(45, -36 - 6 * u, 49, -30 - 26 * u, 45 + 2 * u, -18 - 46 * u);
      } else {
        c.moveTo(35, -37); c.bezierCurveTo(45, -34, 47, -21, 42, -12); c.quadraticCurveTo(39.5, -7.5, 43.5, -6.5);
      }
    };
    part(ctx, circ(25, -41, 15.5), '#a7b9cc', '#8197ad');
    rope(ctx, trunk, '#a7b9cc', 7.2);
    // cover the trunk's root so it grows out of the face
    flat(ctx, circ(31.5, -38.5, 4.6), '#a7b9cc', 0);
    flat(ctx, function (c) { c.beginPath(); c.moveTo(33.5, -33); c.quadraticCurveTo(39, -30, 41, -26); c.quadraticCurveTo(36, -27, 32, -30); c.closePath(); }, CREAM, 1.1);
    part(ctx, ell(15.5, -40, 11.5, 14.5, 0.12), '#a7b9cc', '#8197ad');
    flat(ctx, ell(16.3, -39.5, 7.5, 10.5, 0.12), '#f2b8c0', 0);
    eye(ctx, 29, -46, 1.8, p.blink, p.worried);
    if (p.cheer || trumpet > 0.3) smile(ctx, 33, -36.5, 2, true);
    // plume
    ctx.save();
    ctx.translate(21, -56);
    ctx.rotate(-0.25 + Math.sin(p.t * 2 + p.ph) * 0.06);
    part(ctx, function (c) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-7, -6, -6, -16, 1, -21); c.bezierCurveTo(4, -14, 5, -6, 0, 0); c.closePath(); }, '#e24a6b', '#bf2f52', 1.3);
    flat(ctx, circ(0, 0, 3), GOLD, 1.2);
    ctx.restore();
  };

  // Medallion with the weight, never mirrored.
  function tag(ctx, kind, w, x, y, scale) {
    var sp = SPEC[kind], r = sp.r * (scale || 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(36,29,21,.22)';
    ctx.beginPath(); ctx.arc(0.8, 1.2, r, 0, TAU); ctx.fill();
    ctx.fillStyle = kind === 'monkey' ? '#ffe39a' : CREAM;
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '900 ' + (w >= 10 ? r * 1.15 : r * 1.45) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(w), 0, r * 0.1);
    ctx.restore();
  }

  // Draw one animal. o: { flip, t, ph, blink, cheer, worried, hang, trumpet,
  // sx, sy, alpha, noTag, tagScale, lean }
  function animal(ctx, kind, w, x, y, o) {
    o = o || {};
    var sp = SPEC[kind];
    ctx.save();
    ctx.translate(x, y);
    if (o.lean) ctx.rotate(o.lean);
    if (o.scale) ctx.scale(o.scale, o.scale);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.save();
    if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
    // contact shadow
    if (!o.noShadow) {
      ctx.fillStyle = 'rgba(36,29,21,.2)';
      ctx.beginPath(); ctx.ellipse(1.5, 0.5, sp.w * 0.42, 2.6, 0, 0, TAU); ctx.fill();
    }
    if (o.flip) ctx.scale(-1, 1);
    lightDx = o.flip ? 1.3 : -1.3;
    draw[kind](ctx, { t: o.t || 0, ph: o.ph || 0, blink: o.blink, cheer: o.cheer, worried: o.worried, hang: o.hang, trumpet: o.trumpet });
    ctx.restore();
    if (!o.noTag) {
      var tx = sp.tag[0] * (o.flip ? -1 : 1) * (o.sx || 1), ty = sp.tag[1] * (o.sy || 1);
      tag(ctx, kind, w, tx, ty, o.tagScale);
    }
    ctx.restore();
  }

  G.animals = { SPEC: SPEC, NAME: NAME, animal: animal, tag: tag, part: part, flat: flat, ell: ell, circ: circ, poly: poly, INK: INK, CREAM: CREAM, GOLD: GOLD, FONT: FONT };
})(this);
