/* Pașii lui Rex · everything on the trail that moves or changes: stones, Rex and the
   babies, Mama and her nest, eggs, fossils, particles, the plaque, the ghost hand.
   Reads the view state; never changes it. */
(function (root) {
'use strict';
const Rex = root.Rex;
const { tornPath, tornBlob, paper, grain, star4, ammonite, hexA, shade, lighten, rngFrom, TAU, DISPLAY } = Rex.Paper;
const UI = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const GOLD = '#ffc93a';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const back = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ---- dinosaurs --------------------------------------------------------- */
const REX_COL = { body: '#8dc63f', dark: '#6ea52f', rim: '#cbe98f', belly: '#f4e9c9', spike: '#f08a3c', spikeRim: '#ffc28e' };
const MAMA_COL = { body: '#3f9b8f', dark: '#2f7d73', rim: '#8fd0c4', belly: '#f1e4c4', spike: '#ef7a5a', spikeRim: '#ffb39e' };
const BABY_COLS = [
  { body: '#f0876a', dark: '#d66d52', rim: '#ffc0ad', belly: '#fbecd6', spike: '#ffd35c', spikeRim: '#ffe9a6' },
  { body: '#6fb7e0', dark: '#4f97c2', rim: '#b5dcf2', belly: '#f2ecd9', spike: '#f08a3c', spikeRim: '#ffc28e' },
  { body: '#a98bd8', dark: '#8a6dbb', rim: '#d6c6f0', belly: '#f4ead8', spike: '#8dd0a0', spikeRim: '#c4ecd0' },
  { body: '#f2c94c', dark: '#d6ab2e', rim: '#fbe6a0', belly: '#fbf1dc', spike: '#e86a5a', spikeRim: '#ffb0a6' },
  { body: '#ee8fb5', dark: '#d16f98', rim: '#f9c6db', belly: '#fbeee2', spike: '#7cc7d9', spikeRim: '#bfe6ef' },
  { body: '#8dc63f', dark: '#6ea52f', rim: '#cbe98f', belly: '#f4e9c9', spike: '#f08a3c', spikeRim: '#ffc28e' },
];
const GOLD_COL = { body: '#f6c33b', dark: '#d9a21d', rim: '#ffe9a0', belly: '#fff3cf', spike: '#ff9b3d', spikeRim: '#ffd29a' };

/* one paper part: shadow pass, then rim + fill */
function part(g, path, fill, rim, pass) {
  if (pass === 0) { g.fill(path); return; }
  if (rim) { g.lineWidth = 1.6 / g.__s; g.strokeStyle = rim; g.stroke(path); }
  g.fillStyle = fill; g.fill(path);
}

/* Rex in a unit box: feet at (0,0), head top near y=-1, facing +x.
   o: { col, t, walk, squash, dig, happy, oops, blink, look } */
function dino(g, x, y, s, dir, o) {
  const c = o.col || REX_COL;
  const t = o.t || 0;
  g.save();
  g.translate(x, y);
  const sq = o.squash || 0;
  g.scale(dir * s * (1 + sq * 0.12), s * (1 - sq * 0.16));
  g.__s = s;
  const dig = o.dig || 0;
  const breathe = Math.sin(t * 2.4) * 0.012;
  g.lineJoin = 'round';

  /* contact shadow, flat on the ground */
  g.fillStyle = 'rgba(14,8,3,.30)';
  g.beginPath(); g.ellipse(0.02, 0.02, 0.42, 0.075, 0, 0, TAU); g.fill();

  const walk = o.walk || 0;
  const legA = Math.sin(walk) * 0.35, legB = -legA;
  for (const pass of [0, 1]) {
    g.save();
    if (pass === 0) { g.translate(0.035, 0.05); g.fillStyle = 'rgba(14,8,3,.22)'; }
    /* far leg */
    g.save(); g.translate(0.06, -0.22); g.rotate(legB);
    part(g, rr(-0.08, -0.04, 0.17, 0.27, 0.07), c.dark, null, pass); g.restore();
    /* tail */
    const tw = Math.sin(t * 1.7) * 0.04;
    const tail = new Path2D();
    tail.moveTo(-0.18, -0.52); tail.quadraticCurveTo(-0.55, -0.42 + tw, -0.86, -0.18 + tw * 2);
    tail.quadraticCurveTo(-0.55, -0.22, -0.16, -0.24); tail.closePath();
    part(g, tail, c.body, c.rim, pass);
    g.save();
    g.translate(0, -0.06);
    g.rotate(dig * 0.42);
    g.translate(0, breathe);
    /* body */
    const body = new Path2D(); body.ellipse(0.0, -0.42, 0.33, 0.35, -0.25, 0, TAU);
    part(g, body, c.body, c.rim, pass);
    if (pass) {
      const belly = new Path2D(); belly.ellipse(0.1, -0.36, 0.19, 0.25, -0.35, 0, TAU);
      g.fillStyle = c.belly; g.fill(belly);
      g.strokeStyle = hexA('#8a6a3a', 0.18); g.lineWidth = 0.012;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0.0 + i * 0.03, -0.52 + i * 0.09); g.lineTo(0.2 + i * 0.01, -0.5 + i * 0.09); g.stroke(); }
    }
    /* spikes along the back */
    const sp = [[-0.30, -0.56, 0.11], [-0.18, -0.70, 0.13], [-0.03, -0.80, 0.14], [0.11, -0.97, 0.12], [0.22, -1.06, 0.1]];
    for (const [sx, sy, sz] of sp) {
      const p = new Path2D();
      p.moveTo(sx - sz * 0.55, sy + sz * 0.35); p.lineTo(sx - sz * 0.1, sy - sz * 0.75); p.lineTo(sx + sz * 0.6, sy + sz * 0.2); p.closePath();
      part(g, p, c.spike, c.spikeRim, pass);
    }
    /* head */
    g.save();
    g.translate(0.2, -0.82);
    g.rotate(dig * 0.35 + (o.look || 0) * 0.15);
    const head = new Path2D();
    head.moveTo(-0.16, 0.12);
    head.bezierCurveTo(-0.24, -0.06, -0.12, -0.24, 0.08, -0.24);
    head.bezierCurveTo(0.3, -0.24, 0.42, -0.12, 0.42, 0.0);
    head.bezierCurveTo(0.42, 0.12, 0.3, 0.17, 0.12, 0.17);
    head.bezierCurveTo(0.0, 0.17, -0.1, 0.18, -0.16, 0.12);
    head.closePath();
    part(g, head, c.body, c.rim, pass);
    if (pass) {
      /* cheek */
      g.fillStyle = 'rgba(255,140,110,.35)';
      g.beginPath(); g.ellipse(0.14, 0.07, 0.06, 0.035, 0, 0, TAU); g.fill();
      /* eye */
      const blink = o.blink || 0;
      if (o.happy) {
        g.strokeStyle = '#2a1a0e'; g.lineWidth = 0.035; g.lineCap = 'round';
        g.beginPath(); g.arc(0.08, -0.07, 0.055, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      } else {
        g.fillStyle = '#fffaf0';
        g.beginPath(); g.ellipse(0.08, -0.08, 0.075, 0.08 * (1 - blink * 0.9), 0, 0, TAU); g.fill();
        if (blink < 0.6) {
          g.fillStyle = '#2a1a0e';
          g.beginPath(); g.ellipse(0.1 + (o.look || 0) * 0.015, -0.075 + dig * 0.02, 0.042, 0.046 * (1 - blink), 0, 0, TAU); g.fill();
          g.fillStyle = '#fff';
          g.beginPath(); g.arc(0.115, -0.09, 0.014, 0, TAU); g.fill();
        }
        if (o.oops) {
          g.strokeStyle = '#2a1a0e'; g.lineWidth = 0.025; g.lineCap = 'round';
          g.beginPath(); g.moveTo(0.02, -0.19); g.lineTo(0.13, -0.17); g.stroke();
        }
      }
      /* nostril and mouth */
      g.fillStyle = shade(c.dark, 0.8);
      g.beginPath(); g.arc(0.36, -0.06, 0.014, 0, TAU); g.fill();
      g.strokeStyle = '#3a2412'; g.lineWidth = 0.022; g.lineCap = 'round';
      g.beginPath();
      if (o.happy) { g.moveTo(0.22, 0.04); g.quadraticCurveTo(0.32, 0.13, 0.4, 0.03); g.fillStyle = '#7a2e22'; g.fill(); }
      else if (o.oops) { g.arc(0.31, 0.06, 0.025, 0, TAU); }
      else { g.moveTo(0.24, 0.05); g.quadraticCurveTo(0.32, 0.1, 0.39, 0.04); }
      g.stroke();
    }
    g.restore();
    /* little arm */
    g.save(); g.translate(0.22, -0.5); g.rotate(-0.3 + dig * (0.6 + Math.sin(t * 22) * 0.4));
    part(g, rr(-0.03, -0.03, 0.15, 0.07, 0.035), c.body, c.rim, pass); g.restore();
    g.restore();
    /* near leg */
    g.save(); g.translate(-0.08, -0.22); g.rotate(legA);
    part(g, rr(-0.09, -0.04, 0.19, 0.27, 0.08), c.body, c.rim, pass);
    if (pass) { g.fillStyle = c.dark; g.fillRect(-0.09, 0.17, 0.19, 0.05); }
    g.restore();
    g.restore();
  }
  g.restore();
}
function rr(x, y, w, h, r) {
  const p = new Path2D();
  p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r);
  p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
  return p;
}

/* ---- eggs, fossils, paws ---------------------------------------------- */
function eggPath(cx, cy, h) {
  const w = h * 0.78, p = new Path2D();
  p.moveTo(cx, cy - h / 2);
  p.bezierCurveTo(cx + w * 0.62, cy - h / 2, cx + w * 0.58, cy + h / 2, cx, cy + h / 2);
  p.bezierCurveTo(cx - w * 0.58, cy + h / 2, cx - w * 0.62, cy - h / 2, cx, cy - h / 2);
  p.closePath();
  return p;
}
function egg(g, cx, cy, h, o) {
  o = o || {};
  const gold = o.gold;
  g.save();
  if (o.rot) { g.translate(cx, cy + h / 2); g.rotate(o.rot); g.translate(-cx, -cy - h / 2); }
  const p = eggPath(cx, cy, h);
  paper(g, p, gold ? '#f6c945' : (o.fill || '#f4ead2'), { rim: gold ? '#fff0b0' : '#fffaf0', rimW: Math.max(1.4, h * 0.04), sx: h * 0.03, sy: h * 0.06 });
  g.save(); g.clip(p);
  g.fillStyle = gold ? 'rgba(255,255,255,.35)' : 'rgba(196,108,72,.75)';
  const r = rngFrom(o.seed || 7);
  for (let i = 0; i < 7; i++) {
    g.beginPath(); g.ellipse(cx + (r() - 0.5) * h * 0.55, cy + (r() - 0.45) * h * 0.8, h * (0.03 + r() * 0.05), h * (0.025 + r() * 0.035), r() * 3, 0, TAU); g.fill();
  }
  g.fillStyle = 'rgba(80,50,20,.10)';
  g.beginPath(); g.ellipse(cx + h * 0.18, cy + h * 0.1, h * 0.25, h * 0.42, 0, 0, TAU); g.fill();
  g.restore();
  if (o.crack) {
    g.strokeStyle = '#6b4a2a'; g.lineWidth = Math.max(1.2, h * 0.035); g.lineJoin = 'round';
    g.beginPath();
    const y0 = cy - h * 0.05;
    g.moveTo(cx - h * 0.3, y0);
    for (let i = 1; i <= 6; i++) g.lineTo(cx - h * 0.3 + i * h * 0.1, y0 + (i % 2 ? -1 : 1) * h * 0.07 * o.crack);
    g.stroke();
  }
  g.restore();
}
function shellHalf(g, cx, cy, h, top) {
  const p = new Path2D();
  const w = h * 0.78;
  if (top) {
    p.moveTo(cx - w * 0.45, cy);
    p.bezierCurveTo(cx - w * 0.5, cy - h * 0.55, cx + w * 0.5, cy - h * 0.55, cx + w * 0.45, cy);
  } else {
    p.moveTo(cx - w * 0.45, cy);
    p.bezierCurveTo(cx - w * 0.5, cy + h * 0.45, cx + w * 0.5, cy + h * 0.45, cx + w * 0.45, cy);
  }
  for (let i = 0; i <= 6; i++) p.lineTo(cx + w * 0.45 - i * w * 0.15, cy + (i % 2 ? -1 : 1) * h * 0.06);
  p.closePath();
  paper(g, p, '#f4ead2', { rim: '#fffaf0', rimW: 1.4, sx: 1, sy: 2 });
}
function bone(g, x, y, s, rot, col) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const p = new Path2D();
  p.rect(-s * 0.45, -s * 0.09, s * 0.9, s * 0.18);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.arc(sx * s * 0.47, sy * s * 0.1, s * 0.13, 0, TAU);
  paper(g, p, col, { rim: '#fffaf0', rimW: 1.4, sx: 1, sy: 2.5 });
  g.restore();
}
function fossil(g, x, y, s, kind, rot) {
  if (kind === 0) {
    g.save(); g.translate(x, y); g.rotate(rot || 0);
    ammonite(g, 0, 0, s * 0.42, '#e9dcbc', '#9a7a52');
    g.restore();
  } else bone(g, x, y, s, rot || 0.4, '#efe4c8');
}
function paw(g, x, y, s, state) {
  /* state: 'full' | 'gold' | 'used' */
  g.save(); g.translate(x, y);
  const col = state === 'gold' ? '#f2b21b' : state === 'used' ? 'rgba(90,60,30,.0)' : '#b8542c';
  const line = state === 'used' ? 'rgba(90,60,30,.35)' : null;
  const shapes = [[0, 0.18, 0.36, 0.3], [-0.34, -0.16, 0.13, 0.17], [0, -0.32, 0.13, 0.17], [0.34, -0.16, 0.13, 0.17]];
  for (const [px, py, rx, ry] of shapes) {
    g.beginPath(); g.ellipse(px * s, py * s, rx * s, ry * s, 0, 0, TAU);
    if (line) { g.setLineDash([s * 0.08, s * 0.07]); g.strokeStyle = line; g.lineWidth = Math.max(1, s * 0.06); g.stroke(); g.setLineDash([]); }
    else {
      g.save(); g.translate(s * 0.03, s * 0.06); g.fillStyle = 'rgba(30,15,5,.22)'; g.fill(); g.restore();
      g.fillStyle = col; g.fill();
    }
  }
  if (state === 'gold') {
    g.fillStyle = 'rgba(255,255,255,.8)';
    star4(g, s * 0.42, -s * 0.48, s * 0.16);
  }
  g.restore();
}

/* ---- stones ----------------------------------------------------------- */
let stoneCache = { key: '', sprites: [] };
function stoneSprites(L, V) {
  const b = V.board, P = V.pal;
  const key = [L.W, L.H, L.r, L.dpr, b.S, b.fog, V.boardIdx, P.name].join('|');
  if (stoneCache.key === key) return stoneCache.sprites;
  const out = [];
  const r = L.r, pad = Math.ceil(r * 0.4);
  const w = Math.ceil(r * 2 + pad * 2), h = Math.ceil(r * 1.9 + pad * 2);
  for (let k = 0; k <= 10; k++) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * L.dpr); c.height = Math.ceil(h * L.dpr);
    const g = c.getContext('2d');
    g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    const rnd = rngFrom(k * 131 + b.S * 17 + V.boardIdx * 7 + 3);
    const cx = w / 2, cy = pad + r * 0.75;
    const rx = r * (k === 0 ? 0.82 : 1), ry = r * (k === 0 ? 0.56 : 0.7);
    /* the side of the slab, then its top */
    const side = tornBlob(cx, cy + r * 0.2, rx, ry, 1.2, rnd, 3.2, 26);
    paper(g, side, P.stoneSide, { sx: 1.5, sy: 3.5, shadowCol: 'rgba(14,8,3,.40)' });
    const top = tornBlob(cx, cy, rx, ry, 1.3, rnd, 3.2, 26);
    paper(g, top, k === 0 ? shade(P.stone, 0.9) : P.stone, { shadow: false, rim: P.stoneRim, rimW: 2.2 });
    grain(g, 0, 0, w, h, 0.56);
    if (k >= 1 && !b.fog) {
      const txt = String(b.S * k);
      const fs = Math.round(r * (txt.length > 2 ? 0.78 : 0.92));
      g.font = '900 ' + fs + 'px ' + DISPLAY;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(txt, cx, cy + fs * 0.06 + 1);
      g.fillStyle = P.ink; g.fillText(txt, cx, cy + fs * 0.06);
    } else if (k >= 1) {
      /* blank stone: a faint carved swirl, no number */
      g.strokeStyle = hexA(P.stoneSide, 0.7); g.lineWidth = Math.max(1.2, r * 0.06); g.lineCap = 'round';
      g.beginPath();
      for (let a = 0; a < TAU * 1.6; a += 0.2) { const q = r * 0.34 * Math.exp(-a * 0.25); const px = cx + Math.cos(a) * q * 1.3, py = cy + Math.sin(a) * q; a ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    } else {
      g.font = '900 ' + Math.round(r * 0.62) + 'px ' + DISPLAY;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = hexA(P.ink, 0.55); g.fillText('0', cx, cy + 1);
    }
    out.push({ c, w, h, ox: cx, oy: cy });
  }
  stoneCache = { key, sprites: out };
  return out;
}

function drawStones(g, L, V) {
  const b = V.board, P = V.pal, sp = stoneSprites(L, V), t = V.t;
  for (let k = 0; k <= 10; k++) {
    const n = L.nodes[k], s = sp[k], st = V.stones[k];
    const cr = st.crumble;
    if (cr >= 0 && cr > 0.55) { hole(g, n.x, n.y, L.r, V, k, cr); continue; }
    /* the stone Rex can hop to next glows gold */
    if (k === V.next && V.canAct) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 4.2);
      const gr = g.createRadialGradient(n.x, n.y + L.r * 0.1, L.r * 0.5, n.x, n.y + L.r * 0.1, L.r * 1.6);
      gr.addColorStop(0, hexA(GOLD, 0.55 * pulse + 0.25)); gr.addColorStop(1, hexA(GOLD, 0));
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(n.x, n.y + L.r * 0.1, L.r * 1.7, L.r * 1.25, 0, 0, TAU); g.fill();
    }
    g.save();
    let dy = 0, sc = 1, a = 1;
    if (cr >= 0) { dy = ease(cr / 0.55) * L.r * 0.5; sc = 1 - ease(cr / 0.55) * 0.35; a = 1 - cr / 0.55; }
    if (st.bump > 0) dy -= Math.sin(st.bump * Math.PI) * L.r * 0.12;
    g.globalAlpha = a;
    g.translate(n.x, n.y + dy); g.scale(sc, sc);
    g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h);
    if (b.scoutStone && k === b.scoutStone && !b.dug[k] && cr < 0) {
      g.fillStyle = '#ffe29b';
      g.beginPath(); g.ellipse(0, L.r * 0.21, L.r * 0.65, L.r * 0.39, 0, 0, TAU); g.fill();
      g.fillStyle = P.ink;
      g.font = '900 ' + Math.round(L.r * 0.75) + 'px ' + DISPLAY;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(b.S * k), 0, L.r * 0.24, L.r * 1.17);
    }
    g.restore();
    if (k === V.next && V.canAct && V.hint > 0) footprint(g, n.x, n.y - L.r * 1.05 - Math.abs(Math.sin(t * 5)) * L.r * 0.25, L.r * 0.5, V.hint);
    /* a dug hole on the stone Rex stands on */
    if (b.dug[k] && cr < 0) {
      g.fillStyle = 'rgba(40,24,12,.75)';
      g.beginPath(); g.ellipse(n.x, n.y + L.r * 0.05, L.r * 0.5, L.r * 0.28, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(120,80,45,.9)';
      g.beginPath(); g.ellipse(n.x, n.y + L.r * 0.1, L.r * 0.36, L.r * 0.16, 0, 0, TAU); g.fill();
    }
  }
}
function hole(g, x, y, r, V, k, cr) {
  const glow = 0.6 + 0.4 * Math.sin(V.t * 2 + k);
  const gr = g.createRadialGradient(x, y + r * 0.1, 0, x, y + r * 0.1, r * 0.9);
  gr.addColorStop(0, hexA('#ffb347', 0.95)); gr.addColorStop(0.45, hexA('#f2642a', 0.85 * glow + 0.15)); gr.addColorStop(1, 'rgba(60,20,10,0)');
  g.fillStyle = 'rgba(20,10,6,.85)';
  g.beginPath(); g.ellipse(x, y + r * 0.12, r * 0.78, r * 0.42, 0, 0, TAU); g.fill();
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(x, y + r * 0.12, r * 0.62, r * 0.3, 0, 0, TAU); g.fill();
  const rnd = rngFrom(k * 9 + 1);
  for (let i = 0; i < 5; i++) {
    const a = rnd() * TAU, d = r * (0.75 + rnd() * 0.3);
    const px = x + Math.cos(a) * d, py = y + r * 0.12 + Math.sin(a) * d * 0.5;
    paper(g, tornBlob(px, py, r * (0.1 + rnd() * 0.1), r * (0.07 + rnd() * 0.06), 0.8, rnd, 2.4, 8), V.pal.stoneSide, { sx: 0.8, sy: 1.6, rim: V.pal.stoneRim, rimW: 1 });
  }
}
function footprint(g, x, y, s, a) {
  g.save(); g.globalAlpha = clamp(a, 0, 1) * 0.95;
  g.fillStyle = '#fff3d0';
  g.translate(x, y);
  g.beginPath(); g.ellipse(0, s * 0.15, s * 0.32, s * 0.4, 0, 0, TAU); g.fill();
  for (const [px, py] of [[-0.32, -0.38], [0, -0.52], [0.32, -0.38]]) { g.beginPath(); g.ellipse(px * s, py * s, s * 0.12, s * 0.2, px * 1.2, 0, TAU); g.fill(); }
  g.restore();
}

/* ---- Mama and the nest -------------------------------------------------- */
function drawNest(g, L, V, mode) {
  const n = L.nodes[11], r = L.r, w = r * 1.55;
  const x = n.x, y = n.y + r * 0.1;
  if (mode === 'back') {
    const b = V.board;
    if (V.canAct && (b.at === 10 || b.found + b.lost === b.eggs.length || b.paws === 0)) {
      const light = g.createRadialGradient(x, y, r * 0.5, x, y, r * 1.9);
      light.addColorStop(0, '#ffdc85');
      light.addColorStop(1, 'rgba(255,220,133,0)');
      g.fillStyle = light; g.beginPath(); g.ellipse(x, y, r * 1.9, r * 1.2, 0, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(14,8,3,.35)';
    g.beginPath(); g.ellipse(x + 2, y + r * 0.42, w * 1.05, r * 0.32, 0, 0, TAU); g.fill();
    g.fillStyle = '#3b2414';
    g.beginPath(); g.ellipse(x, y - r * 0.05, w * 0.9, r * 0.36, 0, 0, TAU); g.fill();
    return;
  }
  if (mode === 'babies') {
    /* babies sitting in the nest, two rows once it gets crowded */
    const babies = V.nest.length > 10 ? V.nest.slice(V.nest.length - 10) : V.nest;
    const perRow = 5;
    for (let i = 0; i < babies.length; i++) {
      const bb = babies[i];
      const row = Math.floor(i / perRow), inRow = Math.min(perRow, babies.length - row * perRow), j = i % perRow;
      const span = w * 1.5 * Math.min(1, inRow / 4 + 0.2);
      const bx = x - span / 2 + span * (inRow === 1 ? 0.5 : j / (inRow - 1));
      const jump = bb.t < 0.5 ? Math.sin(bb.t / 0.5 * Math.PI) * r * 0.9 : 0;
      const bob = Math.sin(V.t * 3 + i * 1.3) * r * 0.03;
      const by = y + r * 0.12 - (1 - row) * r * 0.3 * (babies.length > perRow ? 1 : 0) - jump + bob;
      dino(g, bx, by, r * (bb.golden ? 0.85 : 0.72), i % 2 ? -1 : 1, { col: bb.golden ? GOLD_COL : BABY_COLS[bb.col % BABY_COLS.length], t: V.t + i, blink: blinkAt(V.t + i * 2.1) });
      if (bb.golden) sparkle(g, bx + r * 0.3, by - r * 0.7, r * 0.18, V.t + i);
    }
    return;
  }
  /* front rim of woven paper strips */
  const strips = ['#a8743f', '#8a5a2e', '#c18e55', '#94653a'];
  for (let i = 0; i < 6; i++) {
    const yy = y + r * 0.02 + i * r * 0.07;
    g.strokeStyle = strips[i % 4]; g.lineWidth = r * 0.13; g.lineCap = 'round';
    g.beginPath(); g.ellipse(x, yy, w * (1 - i * 0.05), r * 0.3, 0, 0.05 * Math.PI, 0.95 * Math.PI); g.stroke();
  }
  g.strokeStyle = 'rgba(255,230,190,.35)'; g.lineWidth = 1;
  for (let i = 0; i < 9; i++) { const a = 0.1 * Math.PI + i * 0.09 * Math.PI; g.beginPath(); g.moveTo(x + Math.cos(a) * w * 0.95, y + Math.sin(a) * r * 0.3); g.lineTo(x + Math.cos(a + 0.1) * w * 0.7, y + Math.sin(a + 0.1) * r * 0.45 + r * 0.2); g.stroke(); }
}
function drawMama(g, L, V) {
  const n = L.nodes[11], r = L.r;
  const m = V.mama;
  const s = r * 2.3;
  const x = Math.min(n.x + r * 0.55, L.W - s * 0.93), y = n.y - r * 0.05;
  let dy = 0, look = 0, happy = false, oops = false, squash = 0;
  if (m.kind === 'cheer') { dy = -Math.abs(Math.sin(m.t * 8)) * r * 0.5 * Math.max(0, 1 - m.t / 1.6); happy = true; squash = -Math.sin(m.t * 8) * 0.5 * Math.max(0, 1 - m.t / 1.6); }
  else if (m.kind === 'lean') { look = 1; }
  else if (m.kind === 'tilt') { oops = true; }
  else if (m.kind === 'dance') { dy = -Math.abs(Math.sin(m.t * 6)) * r * 0.35; happy = true; }
  dino(g, x, y + dy, s, -1, { col: MAMA_COL, t: V.t, look, happy, oops, squash, blink: blinkAt(V.t + 1.3) });
}
function blinkAt(t) { const p = t % 3.7; return p < 0.12 ? Math.sin(p / 0.12 * Math.PI) : 0; }
function sparkle(g, x, y, s, t) {
  g.save(); g.fillStyle = 'rgba(255,244,190,' + (0.5 + 0.5 * Math.sin(t * 5)).toFixed(2) + ')';
  star4(g, x, y, s * (0.7 + 0.3 * Math.sin(t * 5))); g.restore();
}

/* ---- Rex with babies on his back -------------------------------------- */
const BACK = [[-0.2, -0.74], [0.2, -1.02], [-0.42, -0.5], [0.02, -1.22], [-0.05, -0.92]];
function drawRexAndBack(g, L, V) {
  const R = V.rex, s = L.r * 2.2;
  const x = clamp(R.x, s * (R.dir > 0 ? 0.92 : 0.66), L.W - s * (R.dir > 0 ? 0.66 : 0.92));
  dino(g, x, R.y, s, R.dir, { col: REX_COL, t: V.t, walk: R.walk, squash: R.squash, dig: R.dig, happy: R.happy, oops: R.oops, blink: blinkAt(V.t), look: R.look });
  const sq = R.squash || 0;
  for (let i = 0; i < V.back.length && i < BACK.length; i++) {
    const bb = V.back[i];
    let bx = x + BACK[i][0] * s * R.dir, by = R.y + BACK[i][1] * s * (1 - sq * 0.16) + R.dig * s * 0.1;
    if (bb.t < 1) { /* flying up from the egg */
      const p = ease(bb.t);
      bx = bb.fx + (bx - bb.fx) * p; by = bb.fy + (by - bb.fy) * p - Math.sin(p * Math.PI) * L.r * 1.6;
    }
    const bob = Math.sin(V.t * 4 + i) * s * 0.012;
    dino(g, bx, by + bob, s * 0.36, R.dir, { col: bb.golden ? GOLD_COL : BABY_COLS[bb.col % BABY_COLS.length], t: V.t + i * 0.7, blink: blinkAt(V.t + i * 1.7), happy: R.happy });
  }
}

/* ---- pops: eggs out of the ground, fossils, lost eggs -------------------- */
function drawPops(g, L, V) {
  const r = L.r;
  for (const p of V.pops) {
    const nd = L.nodes[p.k], n = { x: nd.x + (p.ox || 0) * r, y: nd.y + (p.oy || 0) * r };
    if (p.kind === 'egg') {
      const t = p.t;
      if (t > 1.05) continue;
      const rise = ease(t / 0.3);
      const ey = n.y - r * 0.2 - rise * r * 1.05;
      const wob = t > 0.3 && t < 0.72 ? Math.sin((t - 0.3) * 40) * 0.18 * (1 - (t - 0.3) / 0.42) : 0;
      if (t < 0.72) egg(g, n.x, ey, r * 1.25, { rot: wob, crack: t > 0.5 ? (t - 0.5) / 0.22 : 0, seed: p.k * 7, gold: p.gold });
      else {
        const q = (t - 0.72) / 0.33;
        g.save(); g.globalAlpha = 1 - q;
        shellHalf(g, n.x - r * 0.25 - q * r * 0.6, ey - r * 0.1 - q * r * 0.4, r * 1.2, true);
        shellHalf(g, n.x + q * r * 0.2, ey + r * 0.25, r * 1.2, false);
        g.restore();
      }
    } else if (p.kind === 'fossil') {
      const t = p.t, q = ease(t / 0.35);
      const fx = n.x + p.side * r * 0.95 * q, fy = n.y - r * 0.15 - Math.sin(clamp(t / 0.5, 0, 1) * Math.PI) * r * 1.2 + q * r * 0.25;
      if (V.stones[p.k].crumble > 0.3) continue;
      fossil(g, fx, fy, r * 1.05, p.kind2, p.rot * q);
    } else if (p.kind === 'lost') {
      const t = p.t;
      if (t > 2.4) continue;
      const up = ease(t / 0.35);
      const roll = clamp((t - 0.9) / 1.5, 0, 1);
      const ex = n.x + p.side * roll * r * 3.2, ey = n.y - r * 0.4 - up * r * 0.9 + roll * roll * r * 0.6;
      g.save(); g.globalAlpha = 1 - clamp((t - 1.8) / 0.6, 0, 1);
      egg(g, ex, ey, r * 1.1, { rot: p.side * roll * 7, seed: p.k * 7 });
      g.restore();
      if (t < 2.2) tag(g, n.x, n.y - r * 2.15, p.label, r, clamp(t / 0.25, 0, 1) * (1 - clamp((t - 1.9) / 0.3, 0, 1)), V.pal);
    }
  }
}
function tag(g, x, y, text, r, a, P) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const fs = Math.round(r * 0.62);
  g.font = '900 ' + fs + 'px ' + DISPLAY;
  const w = g.measureText(text).width + fs * 1.1, h = fs * 1.55;
  const rnd = rngFrom(text.length * 13);
  paper(g, tornBlob(x, y, w / 2, h / 2, 1.2, rnd, 4, 22), '#fff4dc', { rim: '#ffffff', rimW: 1.6, sx: 1.5, sy: 3 });
  g.fillStyle = '#7a3a1c'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + fs * 0.06);
  g.restore();
}

/* ---- particles ---------------------------------------------------------- */
const BITS = (() => {
  const r = rngFrom(5), out = [];
  for (let i = 0; i < 4; i++) {
    const p = new Path2D(), n = 5;
    for (let j = 0; j < n; j++) { const a = j / n * TAU, d = 0.6 + r() * 0.5; j ? p.lineTo(Math.cos(a) * d, Math.sin(a) * d) : p.moveTo(Math.cos(a) * d, Math.sin(a) * d); }
    p.closePath(); out.push(p);
  }
  return out;
})();
function drawParticles(g, parts) {
  for (const p of parts) {
    if (p.life <= 0) continue;
    const a = clamp(p.life / p.max * 1.6, 0, 1);
    g.save(); g.globalAlpha = a;
    g.translate(p.x, p.y); g.rotate(p.rot);
    if (p.kind === 'spark') { g.fillStyle = p.col; star4(g, 0, 0, p.size); }
    else if (p.kind === 'dirt') { g.fillStyle = p.col; g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.fill(); }
    else if (p.kind === 'smoke') {
      g.globalAlpha = a * 0.55;
      g.fillStyle = p.col; g.beginPath(); g.arc(0, 0, p.size * (1.6 - a * 0.6), 0, TAU); g.fill();
    } else {
      g.scale(p.size, p.size * (0.6 + 0.4 * Math.abs(Math.cos(p.rot * 2))));
      g.fillStyle = p.col; g.fill(BITS[p.shape & 3]);
    }
    g.restore();
  }
}

/* ---- the plaque ---------------------------------------------------------- */
let plaqueCache = { key: '', c: null };
function plaqueSheet(L) {
  const Q = L.plaque;
  const key = [Q.x, Q.y, Q.w, Q.h, L.dpr].join('|');
  if (plaqueCache.key === key) return plaqueCache.c;
  const pad = 12;
  const c = document.createElement('canvas');
  c.width = Math.ceil((Q.w + pad * 2) * L.dpr); c.height = Math.ceil((Q.h + pad * 2) * L.dpr);
  const g = c.getContext('2d'); g.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
  const rnd = rngFrom(2024);
  const p = tornPath([[pad, pad], [pad + Q.w, pad], [pad + Q.w, pad + Q.h], [pad, pad + Q.h]], true, 1.6, 7, rnd);
  paper(g, p, '#f6ecd4', { rim: '#fffaf0', rimW: 2.4, sx: 2.5, sy: 5, shadowCol: 'rgba(10,6,2,.38)' });
  grain(g, 0, 0, Q.w + pad * 2, Q.h + pad * 2, 0.44);
  /* two strips of paper tape */
  for (const [tx, ang] of [[pad + 22, -0.5], [pad + Q.w - 22, 0.45]]) {
    g.save(); g.translate(tx, pad + 2); g.rotate(ang);
    g.fillStyle = 'rgba(236,220,170,.78)';
    g.fill(tornPath([[-20, -7], [20, -7], [20, 7], [-20, 7]], true, 1.2, 4, rnd));
    g.restore();
  }
  plaqueCache = { key, c };
  return c;
}

function drawPlaque(g, L, V) {
  const Q = L.plaque, b = V.board, P = V.pal;
  if (!b) return;
  const sheet = plaqueSheet(L);
  g.drawImage(sheet, Q.x - 12, Q.y - 12, Q.w + 24, Q.h + 24);
  const lay = L.plaqueLayout(b.eggs.length, b.pawsMax);

  /* stride badge: one footprint = this many */
  const bd = lay.badge;
  g.save();
  g.fillStyle = '#e7d6b0';
  g.beginPath(); g.arc(bd.x, bd.y, bd.r, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(120,80,40,.35)'; g.setLineDash([3, 3]); g.lineWidth = 1.4; g.stroke(); g.setLineDash([]);
  footprintInk(g, bd.x - bd.r * 0.42, bd.y - bd.r * 0.02, bd.r * 0.55);
  g.fillStyle = '#5a3418'; g.font = '900 ' + Math.round(bd.r * 0.95) + 'px ' + DISPLAY;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(b.S), bd.x + bd.r * 0.32, bd.y + bd.r * 0.08);
  g.restore();

  /* egg tokens, in the plaque's order */
  for (let i = 0; i < b.order.length; i++) {
    const e = b.eggs[b.order[i]], T = lay.tokens[i];
    const anim = V.tokenAnim[b.order[i]] || 0;
    token(g, T, e, b, V, anim, P);
  }
  /* paws */
  const pw = lay.paws;
  const spent = b.pawsMax - b.paws;
  for (let i = 0; i < b.pawsMax; i++) {
    /* spent from the left, so the gold one (kept while no dig was wasted) goes last */
    const isGold = i === b.pawsMax - 1 && V.goldOk;
    const state = i < spent ? 'used' : (isGold ? 'gold' : 'full');
    g.save();
    const x = pw.x + i * pw.gap, y = pw.y;
    const pop = V.pawPop[i] || 0;
    g.translate(x, y); g.scale(1 + pop * 0.4, 1 + pop * 0.4);
    paw(g, 0, 0, pw.size, state);
    g.restore();
  }
  const gx = L.land ? Q.x + Q.w - 24 : pw.x + (b.pawsMax - 1) * pw.gap + 29;
  const gy = L.land ? Q.y + 21 : pw.y;
  g.save();
  g.globalAlpha = V.goldOk ? 1 : 0.45;
  egg(g, gx, gy, pw.size * 1.12, { gold: true, seed: 33 });
  if (!V.goldOk) {
    g.strokeStyle = '#542b17'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(gx - 6, gy + 8); g.lineTo(gx + 6, gy - 8); g.stroke();
  }
  g.restore();
  /* board progress: four suns going down */
  const pr = lay.progress;
  for (let i = 0; i < 4; i++) {
    const x = pr.x + i * pr.gap, y = pr.y;
    const done = i < V.boardIdx, cur = i === V.boardIdx;
    g.fillStyle = done ? '#e9a93a' : cur ? '#f28c3a' : 'rgba(90,60,30,.22)';
    g.beginPath(); g.arc(x, y, pr.r * (cur ? 1.15 : 0.85), 0, TAU); g.fill();
    if (i === 3) { g.fillStyle = done || cur ? '#2a3a6a' : 'rgba(90,60,30,.0)'; g.beginPath(); g.arc(x + pr.r * 0.45, y - pr.r * 0.3, pr.r * 0.85, 0, TAU); g.fill(); }
  }
}
function footprintInk(g, x, y, s) {
  g.fillStyle = '#8a4a24';
  g.beginPath(); g.ellipse(x, y + s * 0.15, s * 0.3, s * 0.38, 0, 0, TAU); g.fill();
  for (const [px, py] of [[-0.3, -0.36], [0, -0.5], [0.3, -0.36]]) { g.beginPath(); g.ellipse(x + px * s, y + py * s, s * 0.11, s * 0.18, px, 0, TAU); g.fill(); }
}
function token(g, T, e, b, V, anim, P) {
  const cx = T.x + T.w / 2, cy = T.y + T.h / 2;
  const h = T.h;
  const label = b.fog ? String(e.P) : b.S + '×' + e.N;
  g.save();
  if (anim > 0) { const s = 1 + Math.sin(clamp(anim, 0, 1) * Math.PI) * 0.22; g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); }
  if (V.shownFound[e.N]) {
    /* hatched: open shell with the baby looking out */
    const baby = V.tokenBaby[e.N];
    dino(g, cx - h * 0.02, cy + h * 0.2, h * 0.62, 1, { col: baby && baby.golden ? GOLD_COL : BABY_COLS[(baby ? baby.col : 0) % BABY_COLS.length], t: V.t, happy: true });
    shellHalf(g, cx, cy + h * 0.2, h * 0.86, false);
    g.font = '900 ' + Math.round(h * 0.25) + 'px ' + DISPLAY;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#3f6a1f';
    const full = b.S + '×' + e.N + '=' + e.P;
    g.font = '900 ' + Math.round(h * (full.length > 7 ? 0.22 : 0.25)) + 'px ' + DISPLAY;
    g.fillText(full, cx, T.y + T.h + h * 0.03, T.w * 1.45);
  } else if (V.shownLost[e.N]) {
    g.globalAlpha = 0.55;
    g.setLineDash([4, 4]); g.strokeStyle = 'rgba(90,60,30,.7)'; g.lineWidth = 1.6;
    g.stroke(eggPath(cx, cy, h));
    g.setLineDash([]);
    g.globalAlpha = 1;
    g.font = '900 ' + Math.round(h * (label.length > 4 ? 0.24 : 0.28)) + 'px ' + DISPLAY;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(90,60,30,.75)';
    g.fillText(label, cx, cy + h * 0.04);
    g.font = '800 ' + Math.round(h * 0.2) + 'px ' + DISPLAY;
    g.fillStyle = '#8a4a24';
    g.fillText('↺ ' + (b.fog ? b.S + '×' + e.N : e.P), cx, T.y + T.h + h * 0.03);
  } else {
    egg(g, cx, cy, h, { seed: e.N * 13 + b.S });
    const example = V.boardIdx === 0 && e.N === 2 && !b.fog;
    const fs = Math.round(h * (label.length > 4 ? 0.32 : label.length > 3 ? 0.38 : 0.44));
    const ty = cy + h * (example ? -0.07 : 0.06);
    g.font = '900 ' + fs + 'px ' + DISPLAY;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeStyle = '#fff5dc'; g.lineWidth = Math.max(2, fs * 0.13); g.lineJoin = 'round';
    g.strokeText(label, cx, ty, T.w * 1.18);
    g.fillStyle = '#3b230f';
    g.fillText(label, cx, ty, T.w * 1.18);
    if (example) {
      const dot = Math.min(h * 0.034, h * 0.23 / b.S);
      g.fillStyle = '#8a4a24';
      for (let row = 0; row < 2; row++) for (let col = 0; col < b.S; col++) {
        g.beginPath();
        g.arc(cx + (col - (b.S - 1) / 2) * dot * 2.8, cy + h * 0.22 + row * dot * 3, dot, 0, TAU);
        g.fill();
      }
    }
  }
  g.restore();
}

/* the one line of words, on a paper tag hung under the plaque */
function drawMessage(g, L, V) {
  const m = V.msg;
  if (!m || !m.text) return;
  const a = clamp(m.t / 0.2, 0, 1) * clamp((m.dur - m.t) / 0.35, 0, 1);
  if (a <= 0) return;
  const T = L.tagAt;
  const fs = T.fs;
  g.save();
  g.globalAlpha = a;
  g.font = '800 ' + fs + 'px ' + UI;
  const w = Math.min(T.maxW, g.measureText(m.text).width + fs * 1.6), h = fs * 2.1;
  const x = T.x, y = T.y + (1 - a) * -6;
  const rnd = rngFrom(m.text.length * 7 + 3);
  paper(g, tornPath([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]], true, 1.3, 6, rnd), m.gold ? '#ffe39a' : '#fff4dc', { rim: '#fffaf0', rimW: 2, sx: 1.5, sy: 3.5 });
  g.fillStyle = '#3b230f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(m.text, x, y + h / 2 + 1, w - fs);
  g.restore();
}

/* ---- the ghost hand that shows how to play ------------------------------ */
function drawHand(g, L, V) {
  const H = V.hand;
  if (!H || H.a <= 0.01) return;
  const s = L.r * 1.25;
  g.save();
  g.globalAlpha = H.a * 0.92;
  g.translate(H.x, H.y);
  if (H.press > 0) {
    g.strokeStyle = 'rgba(255,248,225,' + (0.8 * (1 - H.press)).toFixed(2) + ')';
    g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, s * (0.3 + H.press * 0.6), 0, TAU); g.stroke();
  }
  g.scale(1 - H.press * 0.08, 1 - H.press * 0.08);
  const p = new Path2D();
  /* finger points up-left at (0,0) */
  p.moveTo(-0.08 * s, 0); p.quadraticCurveTo(0, -0.1 * s, 0.09 * s, 0);
  p.lineTo(0.12 * s, 0.5 * s);
  p.quadraticCurveTo(0.2 * s, 0.38 * s, 0.3 * s, 0.5 * s);
  p.quadraticCurveTo(0.38 * s, 0.44 * s, 0.46 * s, 0.56 * s);
  p.quadraticCurveTo(0.56 * s, 0.52 * s, 0.6 * s, 0.66 * s);
  p.lineTo(0.58 * s, 0.98 * s);
  p.quadraticCurveTo(0.5 * s, 1.2 * s, 0.22 * s, 1.18 * s);
  p.quadraticCurveTo(0.0, 1.12 * s, -0.12 * s, 0.86 * s);
  p.lineTo(-0.26 * s, 0.6 * s);
  p.quadraticCurveTo(-0.28 * s, 0.48 * s, -0.12 * s, 0.56 * s);
  p.closePath();
  paper(g, p, '#fffaf0', { rim: 'rgba(120,90,60,.5)', rimW: 1.6, sx: 2, sy: 4 });
  g.restore();
}

function resetCaches() { stoneCache = { key: '', sprites: [] }; plaqueCache = { key: '', c: null }; }

Rex.Actors = { dino, egg, paw, fossil, drawStones, drawNest, drawMama, drawRexAndBack, drawPops, drawParticles, drawPlaque, drawMessage, drawHand, sparkle, resetCaches,
               REX_COL, MAMA_COL, BABY_COLS, GOLD_COL, GOLD };
})(window);
