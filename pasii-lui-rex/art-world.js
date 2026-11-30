/* Pașii lui Rex · paper and the valley. Torn sheets, grain, the four times of day.
   Everything here is painted once per board into the background canvas. */
(function (root) {
'use strict';
const Rex = root.Rex = root.Rex || {};
const TAU = Math.PI * 2;
const rngFrom = seed => Rex.Sim.mulberry32(seed >>> 0);
const DISPLAY = '"Grandstander", "Trebuchet MS", ui-rounded, system-ui, sans-serif';

/* ---- paper primitives ------------------------------------------------ */

/* a polyline whose straight edges are broken into short, slightly wandering tears */
function tornPath(pts, closed, amp, seg, rnd, path) {
  const p = path || new Path2D();
  const n = pts.length, last = closed ? n : n - 1;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < last; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const m = Math.max(1, Math.round(len / seg));
    const nx = -dy / len, ny = dx / len;
    for (let j = 1; j <= m; j++) {
      const t = j / m, jit = j === m ? 0 : (rnd() - 0.5) * 2 * amp;
      p.lineTo(a[0] + dx * t + nx * jit, a[1] + dy * t + ny * jit);
    }
  }
  if (closed) p.closePath();
  return p;
}

/* a rounded slab (superellipse) with a torn rim: stones, plaques, tokens */
function tornBlob(cx, cy, rx, ry, amp, rnd, squareness, n) {
  const pts = [], N = n || Math.max(18, Math.round((rx + ry) * 0.7));
  const e = 2 / (squareness || 2);
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a);
    const jr = 1 + (rnd() - 0.5) * 2 * amp / Math.max(rx, ry);
    pts.push([cx + Math.sign(c) * Math.pow(Math.abs(c), e) * rx * jr, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * ry * jr]);
  }
  const p = new Path2D();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < N; i++) p.lineTo(pts[i][0], pts[i][1]);
  p.closePath();
  return p;
}

/* fill a sheet: a soft shadow under it, a pale torn fibre rim, then the colour */
function paper(g, path, fill, o) {
  o = o || {};
  if (o.shadow !== false) {
    g.save();
    g.translate(o.sx == null ? 1.5 : o.sx, o.sy == null ? 3 : o.sy);
    g.fillStyle = o.shadowCol || 'rgba(18,10,4,.30)';
    g.fill(path);
    g.restore();
  }
  if (o.rim) {
    g.lineJoin = 'round';
    g.lineWidth = o.rimW || 2.2;
    g.strokeStyle = o.rim;
    g.stroke(path);
  }
  g.fillStyle = fill;
  g.fill(path);
}

let grainCanvas = null;
function grainTile() {
  if (grainCanvas) return grainCanvas;
  const S = 192, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const rnd = rngFrom(4242);
  const img = g.createImageData(S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = rnd(), k = Math.abs(v - 0.5) * 2;
    const dark = v < 0.5;
    d[i] = d[i + 1] = d[i + 2] = dark ? 46 : 255;
    d[i + 3] = Math.round(Math.pow(k, 2.6) * (dark ? 64 : 44));
  }
  g.putImageData(img, 0, 0);
  /* a few paper fibres */
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, a = rnd() * TAU, l = 3 + rnd() * 9;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(40,24,10,.08)';
    g.lineWidth = 0.6 + rnd() * 0.6;
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.6, y + Math.sin(a + 0.6) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  grainCanvas = c;
  return c;
}

/* grain only on what is already painted in the rectangle */
function grain(g, x, y, w, h, alpha) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = alpha == null ? 1 : alpha;
  g.fillStyle = g.createPattern(grainTile(), 'repeat');
  g.fillRect(x, y, w, h);
  g.restore();
}

/* ---- the four times of day ------------------------------------------- */
const PALETTES = [
  { name: 'după-amiază',
    sky: ['#195766', '#286f77', '#4b998e', '#81b8a0'], glow: '#efae5c', sun: '#f7e5bf', sunY: 0.56, moon: false, stars: 0,
    mtnFar: '#527b8b', mtnNear: '#3e6965', volcano: '#714333', lava: '#f69a55',
    ground: ['#986742', '#835430', '#6a4228', '#56321c'], trail: '#c29563', trailRim: '#e3c598',
    fern: '#4b8a4e', fernDark: '#2f6238', ink: '#2c1d10', stone: '#f1e4c6', stoneRim: '#fff6e2', stoneSide: '#c9b38a' },
  { name: 'apus',
    sky: ['#173f52', '#235567', '#c8683a', '#ee9c4c'], glow: '#f5b35a', sun: '#f9d9a0', sunY: 0.86, moon: false, stars: 0,
    mtnFar: '#41566a', mtnNear: '#2c4153', volcano: '#61352a', lava: '#f6762a',
    ground: ['#83532f', '#714427', '#5f3820', '#4d2d19'], trail: '#b4845a', trailRim: '#d9b98b',
    fern: '#457f49', fernDark: '#2b5a34', ink: '#2c1d10', stone: '#f1e2c2', stoneRim: '#fff4dc', stoneSide: '#c4ab80' },
  { name: 'amurg',
    sky: ['#1d2346', '#2f3563', '#73466d', '#c76a57'], glow: '#e48a55', sun: '#f2bf7a', sunY: 1.04, moon: false, stars: 18,
    mtnFar: '#30395a', mtnNear: '#232b47', volcano: '#4f2d2c', lava: '#ff7a2e',
    ground: ['#694431', '#5a3a2a', '#4b3024', '#3e281e'], trail: '#9c7552', trailRim: '#c6a37c',
    fern: '#3b6c4c', fernDark: '#264a36', ink: '#2c1d10', stone: '#eedcb9', stoneRim: '#fbefd5', stoneSide: '#b89d74' },
  { name: 'noapte',
    sky: ['#0d1430', '#152049', '#1e2c5a', '#2a3a69'], glow: '#5a6aa0', sun: '#f5ecd2', sunY: 0.30, moon: true, stars: 46,
    mtnFar: '#1f2a4b', mtnNear: '#161e38', volcano: '#3c2228', lava: '#ff8a34',
    ground: ['#4c3428', '#402b22', '#34231c', '#2a1c17'], trail: '#7f6248', trailRim: '#a88a68',
    fern: '#2e5a45', fernDark: '#1d3d2f', ink: '#2c1d10', stone: '#ead6b0', stoneRim: '#f8ecd0', stoneSide: '#ac916a' },
];

/* the ground line of a sheet: a few slow hills plus small tears */
function ridge(W, y0, amp, rnd, step) {
  const ph1 = rnd() * TAU, ph2 = rnd() * TAU, f1 = 1.2 + rnd() * 1.4, f2 = 3 + rnd() * 3;
  const pts = [];
  for (let x = -20; x <= W + 20; x += step) {
    pts.push([x, y0 - amp * (0.6 * Math.sin(x / W * f1 * TAU / 2 + ph1) + 0.4 * Math.sin(x / W * f2 * TAU / 2 + ph2))]);
  }
  return pts;
}
function sheetBelow(pts, bottom, rnd, amp, seg) {
  const all = pts.slice();
  all.push([pts[pts.length - 1][0], bottom], [pts[0][0], bottom]);
  return tornPath(all, true, amp, seg, rnd);
}

function fern(g, x, y, len, ang, P, rnd, flip) {
  g.save();
  g.translate(x, y); g.rotate(ang); if (flip) g.scale(-1, 1);
  const leaves = 9 + Math.floor(rnd() * 4);
  const bend = 0.25 + rnd() * 0.2;
  const pt = t => [Math.sin(t * bend * 2) * len * 0.18, -t * len];
  for (const pass of [0, 1]) {
    g.save();
    if (pass === 0) { g.translate(2, 3); }
    for (let i = 1; i <= leaves; i++) {
      const t = i / (leaves + 1), p = pt(t);
      const ll = len * 0.34 * (1 - t * 0.75);
      for (const side of [-1, 1]) {
        const lp = new Path2D();
        const a = side * (1.1 - t * 0.3);
        const ex = p[0] + Math.sin(a) * ll, ey = p[1] - Math.cos(a) * ll * 0.55;
        lp.moveTo(p[0], p[1]);
        lp.quadraticCurveTo((p[0] + ex) / 2 + side * ll * 0.08, (p[1] + ey) / 2 - ll * 0.22, ex, ey);
        lp.quadraticCurveTo((p[0] + ex) / 2 - side * ll * 0.05, (p[1] + ey) / 2 + ll * 0.16, p[0], p[1]);
        g.fillStyle = pass === 0 ? 'rgba(10,6,3,.28)' : (i % 2 ? P.fern : P.fernDark);
        g.fill(lp);
      }
    }
    g.strokeStyle = pass === 0 ? 'rgba(10,6,3,.28)' : P.fernDark;
    g.lineWidth = Math.max(1.5, len * 0.025);
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0);
    for (let i = 1; i <= 12; i++) { const p = pt(i / 12); g.lineTo(p[0], p[1]); }
    g.stroke();
    g.restore();
  }
  g.restore();
}

function ammonite(g, x, y, r, col, line) {
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(10,6,3,.25)';
  g.beginPath(); g.arc(1.5, 2.5, r, 0, TAU); g.fill();
  g.fillStyle = col;
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = line; g.lineWidth = Math.max(1, r * 0.09); g.lineCap = 'round';
  g.beginPath();
  for (let a = 0; a < TAU * 2.6; a += 0.15) {
    const rr = r * 0.92 * Math.exp(-a * 0.17);
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
  }
  g.stroke();
  for (let a = 0; a < TAU * 1.8; a += 0.55) {
    const r1 = r * 0.92 * Math.exp(-a * 0.17), r2 = r * 0.92 * Math.exp(-(a + TAU) * 0.17);
    g.beginPath(); g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.stroke();
  }
  g.restore();
}

/* stars cut from paper: four soft points */
function star4(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.36 : r;
    i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

const flyer = new Path2D('M-34 2Q-22-12-5-3l6-6 4 1 4 6q12-9 25 0Q23-2 17 4l-8 9-5-5-7 6-7-10Q-20-2-34 2Z');
function drawFlyer(g, x, y, s, tilt, ink) {
  g.save();
  g.translate(x, y); g.rotate(tilt); g.scale(s / 68, s / 68);
  g.fillStyle = ink; g.fill(flyer);
  g.restore();
}

function drawSkyStamp(g, x, y, r, P, idx) {
  const rnd = rngFrom(189 + idx * 21);
  const stamp = tornBlob(x, y, r * 1.24, r, r * 0.04, rnd, 2, 32);
  paper(g, stamp, '#f3e5bf', { sx: 3, sy: 7, rim: '#fff5db', rimW: 2 });
  g.save();
  g.clip(stamp);
  g.fillStyle = P.sky[1]; g.fillRect(x - r * 2, y - r, r * 4, r);
  g.fillStyle = P.sky[2]; g.fillRect(x - r * 2, y - r * 0.45, r * 4, r * 0.8);
  drawSun(g, x - r * 0.2, y - r * 0.25, r * 0.42, P, rnd);
  const hills = [[x-r*1.6,y+r*.48],[x-r*.76,y+r*.1],[x-r*.32,y+r*.38],[x+r*.48,y-r*.02],[x+r*.69,y+r*.18],[x+r*1.6,y+r*.55],[x+r*1.6,y+r*1.1],[x-r*1.6,y+r*1.1]];
  paper(g, tornPath(hills, true, r * 0.02, r * 0.15, rnd), P.mtnNear, { sx: 1, sy: 2 });
  if (P.moon) {
    g.fillStyle = '#ffdb91';
    star4(g, x + r * 0.63, y - r * 0.43, r * 0.14);
    star4(g, x + r * 0.82, y - r * 0.24, r * 0.07);
  } else {
    drawFlyer(g, x + r * 0.42, y - r * 0.36, r * 0.58, -0.15, P.mtnNear);
  }
  g.restore();
}

/* ---- the valley ------------------------------------------------------- */
/* L: layout from game.js. idx: time of day. S: the board's stride (pebbles between stones). */
function paintBackground(g, L, idx, seed, S, fog) {
  const P = PALETTES[Math.max(0, Math.min(3, idx))];
  const rnd = rngFrom((seed | 0) * 31 + idx * 977 + 5);
  const W = L.W, H = L.H, hz = L.horizon, u = L.u;
  g.clearRect(0, 0, W, H);

  /* sky: torn bands from cool to warm toward the horizon */
  g.fillStyle = P.sky[0];
  g.fillRect(0, 0, W, hz + 30);
  const sx = L.sunX, sr = Math.min(W, H) * 0.085 + u * 0.6;
  const bands = P.sky.length - 1;
  for (let i = 1; i <= bands; i++) {
    const y = hz * (0.18 + 0.24 * i) - hz * 0.05;
    if (i === bands && !P.moon) drawSun(g, sx, Math.max(L.skyTop + sr * 0.9, hz - hz * (1 - P.sunY) * 0.9 - sr * 0.2), sr, P, rnd);
    const pts = ridge(W, y, hz * 0.035, rnd, 26);
    paper(g, sheetBelow(pts, hz + 30, rnd, 1.6, 9), P.sky[i], { sx: 0, sy: -2, shadowCol: 'rgba(6,10,24,.18)' });
  }
  const moonY = L.skyTop + (hz - L.skyTop) * 0.36;
  if (P.moon) drawSun(g, sx, moonY, sr * 0.72, P, rnd);
  if (P.stars) {
    for (let i = 0; i < P.stars; i++) {
      const x = rnd() * W, y = rnd() * hz * 0.82;
      if (Math.hypot(x - sx, y - moonY) < sr * 1.5) continue;
      g.fillStyle = 'rgba(255,244,214,' + (0.35 + rnd() * 0.5).toFixed(2) + ')';
      star4(g, x, y, 1.2 + rnd() * (i % 7 === 0 ? 3.6 : 1.6));
    }
  }
  /* a warm glow strip right on the horizon */
  const gl = g.createLinearGradient(0, hz - hz * 0.22, 0, hz + 4);
  gl.addColorStop(0, 'rgba(0,0,0,0)'); gl.addColorStop(1, hexA(P.glow, P.moon ? 0.25 : 0.55));
  g.fillStyle = gl; g.fillRect(0, hz - hz * 0.22, W, hz * 0.22 + 4);

  /* mountains far, volcano, mountains near */
  const peaks = (y0, hmin, hmax, n) => {
    const pts = [[-30, y0 + 10]];
    const stepX = (W + 60) / n;
    for (let i = 0; i <= n; i++) {
      const x = -30 + i * stepX + (rnd() - 0.5) * stepX * 0.4;
      pts.push([x - stepX * 0.25, y0 - (hmin + rnd() * (hmax - hmin)) * 0.55]);
      pts.push([x, y0 - (hmin + rnd() * (hmax - hmin))]);
    }
    pts.push([W + 30, y0 + 10], [W + 30, hz + 40], [-30, hz + 40]);
    return tornPath(pts, true, 1.6, 8, rnd);
  };
  const mh = Math.min(hz * 0.42, H * 0.14);
  paper(g, peaks(hz + 4, mh * 0.45, mh, Math.max(4, Math.round(W / 150))), P.mtnFar, { sx: 0, sy: -2, shadowCol: 'rgba(6,10,24,.20)' });
  drawVolcano(g, L, P, rnd, mh);
  paper(g, peaks(hz + 8, mh * 0.2, mh * 0.5, Math.max(5, Math.round(W / 110))), P.mtnNear, { sx: 0, sy: -3, shadowCol: 'rgba(6,10,24,.22)' });
  const air = Math.max(L.skyTop + u * 2.8, hz - mh * 0.95);
  if (!P.moon) {
    drawFlyer(g, sx - u * 6.7, air, u * 4.2, -0.2, P.mtnNear);
    drawFlyer(g, sx - u * 3.8, air - u * 1.45, u * 2.1, 0.18, P.mtnFar);
  } else {
    g.fillStyle = '#ffdc9b';
    star4(g, sx - u * 5, air + u * 0.3, u * 0.68);
    star4(g, sx - u * 3.5, air - u * 1.2, u * 0.36);
  }

  /* ground: four torn strata, each casting a thin shadow up onto the one behind */
  const strata = [0, 0.12, 0.42, 0.78];
  for (let i = 0; i < 4; i++) {
    const y = hz + (H - hz) * strata[i];
    const pts = ridge(W, y, i === 0 ? u * 0.5 : u * 0.9, rnd, 22);
    const p = sheetBelow(pts, H + 20, rnd, 1.8, 8);
    g.save(); g.translate(0, -3); g.fillStyle = 'rgba(14,8,3,.22)'; g.fill(p); g.restore();
    paper(g, p, P.ground[i], { shadow: false, rim: hexA(lighten(P.ground[i], 0.25), 0.8), rimW: 2.4 });
  }

  /* decorations kept clear of the trail */
  const clear = (x, y, pad) => {
    for (const n of L.nodes) if (Math.hypot(n.x - x, n.y - y) < pad) return false;
    for (let i = 0; i < 11; i++) for (let t = 0.25; t < 1; t += 0.25) {
      const p = L.seg(i, t); if (Math.hypot(p.x - x, p.y - y) < pad * 0.8) return false;
    }
    return x > -10 && x < W + 10 && y > hz + 6 && y < H + 10;
  };
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = hz + 10 + rnd() * (H - hz);
    if (!clear(x, y, u * 2.6)) continue;
    const r = u * (0.18 + rnd() * 0.32);
    paper(g, tornBlob(x, y, r * 1.3, r, 1.2, rnd, 2.6, 12), shade(P.ground[2], 0.75 + rnd() * 0.4), { rim: hexA(lighten(P.ground[1], 0.35), 0.7), rimW: 1.4, sy: 2 });
  }
  for (let i = 0, made = 0; i < 40 && made < 2; i++) {
    const x = rnd() * W, y = hz + (H - hz) * (0.25 + rnd() * 0.7);
    if (!clear(x, y, u * 3)) continue;
    ammonite(g, x, y, u * (0.55 + rnd() * 0.3), shade(P.ground[1], 1.35), shade(P.ground[3], 0.9));
    made++;
  }

  if (fog) {
    const veil = g.createLinearGradient(0, hz, 0, L.rows[0] + L.r);
    veil.addColorStop(0, hexA(P.sky[3], 0.57));
    veil.addColorStop(1, hexA(P.sky[3], 0));
    g.fillStyle = veil; g.fillRect(0, hz, W, L.rows[0] + L.r - hz);
  }
  /* the trail: a paler strip of earth through every stone */
  paintTrail(g, L, P, rnd, S);

  /* ferns frame the scene at the edges and along the bottom */
  const fernSpots = [];
  for (let i = 0; i < 60 && fernSpots.length < (L.land ? 7 : 9); i++) {
    const edge = rnd();
    const x = edge < 0.33 ? rnd() * W * 0.12 : edge < 0.66 ? W - rnd() * W * 0.12 : rnd() * W;
    const y = edge < 0.66 ? hz + (H - hz) * (0.3 + rnd() * 0.7) : H - rnd() * u * 1.2 + u;
    if (!clear(x, y - u * 1.5, u * 2.4)) continue;
    fernSpots.push([x, y]);
  }
  for (const [x, y] of fernSpots) {
    const flip = x > W / 2;
    fern(g, x, y + u * 0.6, u * (3.4 + rnd() * 2.6), (flip ? -1 : 1) * (0.15 + rnd() * 0.5), P, rnd, flip);
  }

  grain(g, 0, 0, W, H, 0.60);
}

function paintTrail(g, L, P, rnd, S) {
  /* centre line, sampled */
  const pts = [];
  for (let i = 0; i < 11; i++) for (let j = 0; j < 14; j++) { const p = L.seg(i, j / 14); pts.push(p); }
  pts.push(L.nodes[11]);
  const w = L.r * 1.35;
  const left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b.x - a.x, dy = b.y - a.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const j1 = (rnd() - 0.5) * 3, j2 = (rnd() - 0.5) * 3;
    left.push([pts[i].x - dy * (w + j1), pts[i].y + dx * (w + j1)]);
    right.push([pts[i].x + dy * (w + j2), pts[i].y - dx * (w + j2)]);
  }
  const poly = left.concat(right.reverse());
  const path = tornPath(poly, true, 1.4, 7, rnd);
  paper(g, path, P.trail, { rim: hexA(P.trailRim, 0.9), rimW: 2.6, sy: 3, shadowCol: 'rgba(14,8,3,.28)' });
  /* little dents of earth along it */
  g.fillStyle = hexA(shade(P.trail, 0.82), 0.55);
  for (let i = 0; i < pts.length; i += 2) {
    const p = pts[i];
    g.beginPath(); g.ellipse(p.x + (rnd() - 0.5) * w * 1.3, p.y + (rnd() - 0.5) * w * 1.1, 1 + rnd() * 2.2, 0.8 + rnd() * 1.4, rnd() * 3, 0, TAU); g.fill();
  }
  /* pebbles: one stride is S small steps, so the gap between two stones shows the size of the stride */
  const n = S - 1;
  for (let i = 0; i < 10; i++) {
    for (let j = 1; j <= n; j++) {
      const t = 0.2 + 0.6 * j / (n + 1);
      const p = L.seg(i, t);
      const pr = Math.max(1.8, L.r * 0.085);
      g.fillStyle = 'rgba(14,8,3,.35)';
      g.beginPath(); g.ellipse(p.x + 0.6, p.y + 1.4, pr * 1.15, pr * 0.85, 0, 0, TAU); g.fill();
      g.fillStyle = hexA(P.trailRim, 0.95);
      g.beginPath(); g.ellipse(p.x, p.y, pr * 1.15, pr * 0.85, 0, 0, TAU); g.fill();
    }
  }
}

function drawSun(g, x, y, r, P, rnd) {
  const halo = g.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6);
  halo.addColorStop(0, hexA(P.glow, P.moon ? 0.25 : 0.45)); halo.addColorStop(1, hexA(P.glow, 0));
  g.fillStyle = halo; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  paper(g, tornBlob(x, y, r, r, 1.4, rnd, 2, 40), P.sun, { sx: 1.5, sy: 2.5, shadowCol: 'rgba(10,10,20,.18)', rim: '#fffaf0', rimW: 1.6 });
  if (P.moon) {
    g.fillStyle = 'rgba(160,150,130,.25)';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r, r * (0.1 + rnd() * 0.12), 0, TAU); g.fill(); }
  }
}

function drawVolcano(g, L, P, rnd, mh) {
  const x = L.volX, base = L.horizon + 6, h = mh * 1.25, w = h * 1.5;
  const top = base - h;
  L.volTop = { x: x, y: top + 2, w: w * 0.16 };
  const path = tornPath([[x - w, base + 30], [x - w * 0.13, top], [x + w * 0.13, top], [x + w, base + 30]], true, 1.8, 7, rnd);
  paper(g, path, P.volcano, { sx: 0, sy: -2, shadowCol: 'rgba(8,4,4,.25)', rim: hexA(lighten(P.volcano, 0.3), 0.6), rimW: 2 });
  /* glowing lava seams */
  g.save(); g.clip(path);
  g.strokeStyle = P.lava; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const sx0 = x + (i - 1) * w * 0.06;
    g.lineWidth = Math.max(2, w * 0.035) * (i === 1 ? 1.2 : 0.8);
    g.globalAlpha = i === 1 ? 0.95 : 0.7;
    g.beginPath(); g.moveTo(sx0, top);
    let cx = sx0, cy = top;
    for (let k = 0; k < 6; k++) { cx += (rnd() - 0.5 + (i - 1) * 0.5) * w * 0.07; cy += h * (0.08 + rnd() * 0.06); g.lineTo(cx, cy); }
    g.stroke();
  }
  g.restore();
}

/* ---- colour helpers -------------------------------------------------- */
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function hexA(h, a) { const c = hexRGB(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
function shade(h, k) { const c = hexRGB(h).map(v => Math.max(0, Math.min(255, Math.round(v * k)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
function lighten(h, k) { const c = hexRGB(h).map(v => Math.round(v + (255 - v) * k)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }

Rex.Paper = { tornPath, tornBlob, paper, grain, grainTile, star4, ammonite, fern, hexA, shade, lighten, rngFrom, TAU, DISPLAY };
Rex.World = { PALETTES, paintBackground, drawSkyStamp };
})(window);
