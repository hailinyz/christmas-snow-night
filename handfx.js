/* 手势特效：发光的手、丝带、魔法阵、灯串。只画在手的周围，所以很省。 */
window.HandFX = (() => {
'use strict';
const TAU = Math.PI * 2, { sin, cos, min, max, hypot, random, exp, PI, atan2 } = Math;
const CHAINS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]], TIPS = [4, 8, 12, 16, 20];
const BULB = ['#ff4d5e', '#ffc94d', '#4fe08a', '#59b8ff', '#ff8ad0'];
const TONE = { open: '#ffd68a', pinch: '#fff0c0', fist: '#ff9a4d', thumb: '#7fe6b0', victory: '#8fe0ff', point: '#c9b0ff', heart: '#ff7fa8' };
let cv, g, W = 0, H = 0, K = 1, calm = false, hot = false, time = 0; const parts = [], waves = [], hands = new Map(); let ribbon = 0, heartU = 0;
const sprites = {};
function sprite(key, n, draw) { if (sprites[key]) return sprites[key]; const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.translate(n / 2, n / 2); draw(q, n / 2); return sprites[key] = c; }
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const glow = c => sprite('g' + c, 64, (q, r) => { const f = q.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(.14, rgba(c, .95)); f.addColorStop(.4, rgba(c, .28)); f.addColorStop(1, rgba(c, 0)); q.fillStyle = f; q.fillRect(-r, -r, r * 2, r * 2); });
const star = c => sprite('s' + c, 64, (q, r) => { q.drawImage(glow(c), -r * .6, -r * .6, r * 1.2, r * 1.2); q.fillStyle = '#fff'; for (let k = 0; k < 2; k++) { q.rotate(PI / 2); q.beginPath(); q.moveTo(-r * .96, 0); q.quadraticCurveTo(0, r * .07, r * .96, 0); q.quadraticCurveTo(0, -r * .07, -r * .96, 0); q.fill(); } });
function arms(q, r, w) { q.lineWidth = w; q.lineCap = 'round'; for (let i = 0; i < 6; i++) { q.rotate(TAU / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -r); for (const [t, l] of [[.42, .26], [.66, .22], [.86, .12]]) for (const s of [-1, 1]) { q.moveTo(0, -r * t); q.lineTo(s * r * l * .8, -r * (t + l * .55)); } q.stroke(); } }
const flake = c => sprite('f' + c, 64, (q, r) => { q.shadowColor = c; q.shadowBlur = 5; q.strokeStyle = '#fff'; arms(q, r * .8, 2.6); });
const heartPath = (q, r) => { q.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * TAU, x = 16 * sin(t) ** 3, y = -(13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)); q[i ? 'lineTo' : 'moveTo'](x / 17 * r, y / 17 * r); } q.closePath(); };
const love = c => sprite('h' + c, 64, (q, r) => { q.shadowColor = c; q.shadowBlur = 10; q.fillStyle = c; heartPath(q, r * .62); q.fill(); });
// 魔法阵：外圈刻度、六角星、中间一片大雪花
const magic = c => sprite('m' + c, 320, (q, r) => { q.shadowColor = c; q.shadowBlur = 9; q.strokeStyle = rgba(c, .95); q.lineWidth = 2.2; for (const k of [.93, .80]) { q.beginPath(); q.arc(0, 0, r * k, 0, TAU); q.stroke(); }
  for (let i = 0; i < 48; i++) { q.save(); q.rotate(i / 48 * TAU); q.lineWidth = i % 4 ? 1.2 : 2.6; q.beginPath(); q.moveTo(0, -r * .83); q.lineTo(0, -r * (i % 4 ? .87 : .90)); q.stroke(); q.restore(); }
  q.lineWidth = 1.6; for (const o of [0, PI]) { q.beginPath(); for (let i = 0; i <= 3; i++) q[i ? 'lineTo' : 'moveTo'](sin(o + i * TAU / 3) * r * .80, -cos(o + i * TAU / 3) * r * .80); q.stroke(); } q.strokeStyle = 'rgba(255,255,255,.92)'; arms(q, r * .40, 2.4); });

function init(host, gentle) { calm = gentle; cv = document.createElement('canvas'); cv.id = 'handfx'; host.prepend(cv); g = cv.getContext('2d'); size(); addEventListener('resize', size); }
function size() { if (!cv) return; W = innerWidth; H = innerHeight; K = min(devicePixelRatio || 1, 1.25, Math.sqrt(2.1e6 / (W * H))); cv.width = Math.round(W * K); cv.height = Math.round(H * K); }
function put(o) { if (parts.length < 340) parts.push({ vx: 0, vy: 0, g: 0, d: 1.2, r: 6, a: random() * TAU, w: (random() - .5) * 4, t: 0, l: 1, ...o }); }
function burst(x, y, n, o = {}) { if (calm) n = n * .4 | 0; for (let i = 0; i < n; i++) { const a = random() * TAU, v = (o.v || 300) * (.25 + random() * .85); put({ x, y, vx: cos(a) * v, vy: sin(a) * v - (o.up || 0), d: 2.6, g: o.g ?? 90, l: .55 + random() * .75, r: (o.r || 9) * (.5 + random()), s: (o.s || ['star', 'glow', 'flake'])[random() * (o.s || [1, 2, 3]).length | 0], c: (o.c || BULB)[random() * (o.c || BULB).length | 0] }); } }
const wave = (x, y, o = {}) => waves.push({ x, y, t: 0, l: .6, c: '#ffd68a', k: 'ring', ...o, r: (o.r || 130) * .55, w: (o.w || 4) * .6 });

/* 发生了什么：捏、松开、挥手、握拳成功、剪刀手成功、比心成功 */
function hit(kind, x, y, o = {}) {
  if (!cv) return; x *= W; y *= H;
  if (kind === 'pinch') { wave(x, y, { r: 95, l: .45 }); wave(x, y, { r: 150, l: .7, c: '#ff9ab0', w: 2 }); burst(x, y, 16, { v: 260, r: 8 }); }
  else if (kind === 'free') burst(x, y, 8, { v: 170, r: 7, s: ['star'], c: ['#ffd68a'] });
  else if (kind === 'swipe') { const s = o.dir || 1; waves.push({ k: 'sweep', x, y, dir: s, t: 0, l: .75 }); for (let i = 0; i < (calm ? 20 : 70); i++) put({ x: x - s * random() * 120, y: y + (random() - .5) * H * .55, vx: s * (700 + random() * 1300), vy: (random() - .5) * 160, d: 1.5, l: .6 + random() * .7, r: 5 + random() * 12, s: random() < .65 ? 'flake' : 'star', c: random() < .5 ? '#bfe6ff' : '#ffd68a' }); }
  else if (kind === 'fist') { wave(x, y, { r: 260, l: .8, c: '#ffb45a', w: 7 }); wave(x, y, { r: 380, l: 1.1, c: '#fff0c0', w: 2 }); burst(x, y, 80, { v: 620, r: 12, c: ['#ffd68a', '#ff9a4d', '#fff0c0'] }); }
  else if (kind === 'open') { wave(x, y, { r: 700, l: 1, c: '#c9b0ff', w: 7 }); wave(x, y, { r: 1100, l: 1.3, c: '#9fdcff', w: 4 }); burst(x, y, 110, { v: 980, r: 11, c: ['#ffd68a', '#c9b0ff', '#9fdcff', '#ff9ab8'] }); }
  else if (kind === 'victory') { wave(x, y, { r: 300, l: .9, c: '#8fe0ff', w: 5 }); for (const s of [-1, 1]) for (let i = 0; i < (calm ? 14 : 46); i++) { const a = -PI / 2 + s * (.28 + random() * .16), v = 500 + random() * 900; put({ x: x + s * 24, y: y - 60, vx: cos(a) * v, vy: sin(a) * v, g: 620, d: .7, l: .9 + random() * .9, r: 5 + random() * 9, s: random() < .5 ? 'star' : 'glow', c: BULB[random() * 5 | 0] }); } }
  else if (kind === 'heart') { waves.push({ k: 'heart', x, y, t: 0, l: 1.2 }); burst(x, y, 60, { v: 480, g: -60, r: 15, s: ['heart', 'heart', 'star'], c: ['#ff5a86', '#ff9ab8', '#ffd0dc'] }); }
}

function spr(im, x, y, r, a, rot) { if (a <= .004) return; g.globalAlpha = min(1, a); if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -r, -r, r * 2, r * 2); g.restore(); } else g.drawImage(im, x - r, y - r, r * 2, r * 2); }
const pick = (s, c) => s === 'flake' ? flake('#9fd4ff') : s === 'star' ? star(c) : s === 'heart' ? love(c) : glow(c);

/* 每一帧画一次。o: { aspect, lock(吸住按钮), adv(冒险里), mid(冒险里的中间点), heart(比心进度) } */
function step(dt, list, o) {
  if (!cv) return; if (!list.length && !parts.length && !waves.length && !hands.size) { if (hot) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); hot = false; cv.style.display = 'none'; } return; }
  if (!hot) { hot = true; cv.style.display = 'block'; } time += dt; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cv.width, cv.height); g.setTransform(K, 0, 0, K, 0, 0); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  const unit = min(W, H) * (o.adv ? .042 : .052), seen = new Set();
  list.forEach((h, i) => {
    seen.add(h); let q = hands.get(h); const x = (h.rx ?? h.x) * W, y = (h.ry ?? h.y) * H; if (!q) { q = { x, y, a: 0, pin: 0, rot: 0, trail: [], pts: null, dim: 1, shed: 0 }; hands.set(h, q); wave(x, y, { r: 120, l: .7 }); burst(x, y, 12, { v: 160 }); }
    const mx = x - q.x, my = y - q.y, sp = hypot(mx, my) / max(dt, .001), e = k => 1 - exp(-dt * k); q.x = x; q.y = y; q.a += (1 - q.a) * e(9); q.pin += ((h.g === 'pinch' ? 1 : 0) - q.pin) * e(16); q.dim += ((o.lock && i === 0 ? .42 : 1) - q.dim) * e(12); q.rot += dt * .9 + mx * .006;
    const tone = TONE[h.g] || TONE.open, P = h.p, a0 = h.aspect || 1.33;
    // 手的形状：放大到一样大，离镜头远近都一样
    let cx = 0, cy = 0; for (const k of [0, 5, 9, 13, 17]) { cx += P[k][0] / 5; cy += P[k][1] / 5; } const s = unit / max(h.size || .2, .05), tgt = P.map(p => [(p[0] - cx) * s, (p[1] - cy) * s]);
    if (!q.pts) q.pts = tgt; else { const k = e(34); q.pts.forEach((p, j) => { p[0] += (tgt[j][0] - p[0]) * k; p[1] += (tgt[j][1] - p[1]) * k; }); } const tx = q.pts[8][0], ty = q.pts[8][1], ux = (q.pts[4][0] + tx) / 2, uy = (q.pts[4][1] + ty) / 2; q.po = (q.po || 0) + ((h.g === 'point' ? 1 : 0) - (q.po || 0)) * e(16); const ox = -tx * q.po - ux * q.pin, oy = -ty * q.po - uy * q.pin, pt = j => [x + ox + q.pts[j][0], y + oy + q.pts[j][1]]; // 食指尖和捏住的地方，就是光圈的位置
    // 丝带
    const head = [x, y]; q.trail.push([head[0], head[1], time]); const long = h.g === 'point' ? 1.15 : .42; while (q.trail.length > 2 && (time - q.trail[0][2] > long || q.trail.length > 130)) q.trail.shift();
    const T = q.trail; for (const [wd, al, col] of [[h.g === 'point' ? 13 : 11, .10, tone], [h.g === 'point' ? 4 : 2.6, .42, '#fff3d6']]) { g.strokeStyle = col; let j0 = 0; const parts = 9, n = T.length - 1; for (let k = 0; k < parts; k++) { const j1 = Math.round((k + 1) / parts * n); if (j1 <= j0) continue; const u = (k + 1) / parts; g.globalAlpha = al * u * q.a * min(1, .25 + sp / 500); g.lineWidth = wd * u; g.beginPath(); g.moveTo(T[j0][0], T[j0][1]); for (let j = j0 + 1; j <= j1; j++) g.lineTo(T[j][0], T[j][1]); g.stroke(); j0 = j1; } }
    q.sp = (q.sp || 0) + (min(1, max(0, sp - 90) / 520) * (h.g === 'open' && !o.adv && !calm ? 1 : 0) - (q.sp || 0)) * e(9); (q.tips = q.tips || []).push([time, ...TIPS.flatMap(j => pt(j))]); while (q.tips.length > 2 && (time - q.tips[0][0] > .34 || q.tips.length > 44)) q.tips.shift();
    if (q.sp > .03 && q.tips.length > 3) { const Q = q.tips, m = Q.length - 1; for (let n = 0; n < 5; n++) { const a = 1 + n * 2; g.strokeStyle = BULB[n]; for (let k = 0; k < 4; k++) { const i0 = Math.round(k / 4 * m), i1 = Math.round((k + 1) / 4 * m); if (i1 <= i0) continue; g.beginPath(); g.moveTo(Q[i0][a], Q[i0][a + 1]); for (let i = i0 + 1; i <= i1; i++) g.lineTo(Q[i][a], Q[i][a + 1]); const u = (k + 1) / 4; g.globalAlpha = .16 * u * q.sp * q.a; g.lineWidth = 7 * u; g.stroke(); g.globalAlpha = .75 * u * q.sp * q.a; g.lineWidth = 1.8 * u; g.stroke(); } } }
    q.shed += hypot(mx, my); if (q.shed > 60) { q.shed = 0; put({ x: head[0] + (random() - .5) * 12, y: head[1] + (random() - .5) * 12, vx: mx / max(dt, .001) * .12, vy: my / max(dt, .001) * .12, g: 50, l: .7 + random() * .7, r: 5 + random() * 8, s: random() < .5 ? 'flake' : 'star', c: BULB[random() * 5 | 0] }); }
    // 张开手：手心里往上飘雪花
    if (h.g === 'open' && !calm && random() < dt * 5) put({ x: x + (random() - .5) * unit * 1.6, y: y - unit * .3, vx: (random() - .5) * 40, vy: -40 - random() * 60, g: -14, d: .5, l: 1 + random() * .8, r: 5 + random() * 7, s: 'flake', c: '#fff' });
    // 魔法阵：捏住时打开，跟着手转
    if (q.pin > .02) { const k = q.pin * (1 + .12 * sin(q.pin * PI)), r = unit * 1.75 * k; spr(magic('#ffc766'), x, y, r, .85 * q.pin * q.dim, q.rot); spr(glow('#ffb45a'), x, y, r * 1.25, .28 * q.pin * q.dim); }
    // 发光的手
    const vis = q.a * q.dim * (o.adv ? .6 : .78); const shape = new Path2D(); for (const b of CHAINS) b.forEach((j, n) => { const p = pt(j); n ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1]); }); const palm = new Path2D(); [0, 1, 5, 9, 13, 17].forEach((j, n) => { const p = pt(j); n ? palm.lineTo(p[0], p[1]) : palm.moveTo(p[0], p[1]); }); palm.closePath();
    const body = (w, c, al) => { g.globalAlpha = al; g.strokeStyle = g.fillStyle = c; g.lineWidth = w; g.stroke(shape); g.fill(palm); g.stroke(palm); }, th = unit * .30;
    // 霓虹灯手：外面一圈光，中间一条亮边，里面半透明
    g.globalCompositeOperation = 'source-over'; body(th + 9, rgba(tone, .10), vis); body(th + 5, rgba(tone, .18), vis); body(th + 2.6, tone, vis); body(th + 1, '#fffaf0', vis); g.globalCompositeOperation = 'destination-out'; body(th - 1.2, '#000', 1); g.globalCompositeOperation = 'source-over'; const G = g.createLinearGradient(x, y + unit, x, y - unit * 1.9); G.addColorStop(0, rgba(tone, .05)); G.addColorStop(.5, rgba(tone, .11)); G.addColorStop(1, 'rgba(255,255,255,.24)'); body(th - 1.2, G, vis); g.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 21; j++) if (!TIPS.includes(j)) { const p = pt(j); spr(glow(BULB[j % 5]), p[0], p[1], unit * (.13 + .03 * sin(time * 4 - j)), .8 * vis); }
    TIPS.forEach((j, n) => { const p = pt(j), tw = .78 + .22 * sin(time * 5 + n * 1.7); spr(glow(BULB[n]), p[0], p[1], unit * .36 * tw, vis); spr(star(BULB[n]), p[0], p[1], unit * .34 * tw, .7 * vis, time * .5 + n); });
    // 握拳、剪刀手：蓄力，越来越亮
    const u = h.ring || 0; if (u > .02) { const R = Math.max(30, unit * 1.7); g.globalAlpha = .9; g.strokeStyle = tone; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, R, -PI / 2, -PI / 2 + TAU * u); g.stroke(); const ex = x + cos(-PI / 2 + TAU * u) * R, ey = y + sin(-PI / 2 + TAU * u) * R; spr(star(tone), ex, ey, 15, 1, time * 3); spr(glow(tone), x, y, R * (.5 + u * .6), .35 * u); if (!calm) for (let n = 0; n < 2; n++) if (h.g === 'fist') { const a = random() * TAU, r = R * (1.6 + random()); put({ x: x + cos(a) * r, y: y + sin(a) * r, vx: -cos(a) * r * 2.6 - sin(a) * 160, vy: -sin(a) * r * 2.6 + cos(a) * 160, g: 0, d: .4, l: .36, r: 7, s: 'glow', c: '#ffb45a' }); } else for (const j of [8, 12]) { const p = pt(j); put({ x: p[0], y: p[1], vx: (random() - .5) * 70, vy: -180 - random() * 260, g: 300, l: .6, r: 6, s: 'star', c: BULB[random() * 5 | 0] }); } }
    // 冒险里：从中间到手画一条光，看得出往哪边走
    if (o.adv && o.mid && i === 0 && o.mid.n > 8) { const ax = o.mid.x * W, ay = o.mid.y * H, d = hypot(x - ax, y - ay), go = d > o.mid.r * min(W, H * 1.1) && h.g !== 'fist', an = atan2(y - ay, x - ax); g.globalAlpha = .5; g.strokeStyle = go ? '#ffd68a' : '#bfe6ff'; g.lineWidth = 2; g.beginPath(); g.arc(ax, ay, 26, 0, TAU); g.stroke(); if (go) { for (let k = 0; k < 3; k++) { const f = ((time * 1.6 + k / 3) % 1), px = ax + cos(an) * d * f, py = ay + sin(an) * d * f; g.globalAlpha = .75 * sin(f * PI); g.lineWidth = 4; g.beginPath(); g.moveTo(px - cos(an - .7) * 13, py - sin(an - .7) * 13); g.lineTo(px, py); g.lineTo(px - cos(an + .7) * 13, py - sin(an + .7) * 13); g.stroke(); } } }
  });
  for (const [h, q] of hands) if (!seen.has(h)) { hands.delete(h); burst(q.x, q.y, 14, { v: 140, g: 30 }); }
  // 两只手之间：一串圣诞灯
  const two = list.length === 2 && !o.adv; ribbon += ((two ? 1 : 0) - ribbon) * (1 - exp(-dt * 7)); if (two && ribbon > .03) { const [A, B] = list.map(h => hands.get(h)), d = hypot(A.x - B.x, A.y - B.y), sag = max(30, 190 - d * .16), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 + sag * 1.6, at = u => [(1 - u) ** 2 * A.x + 2 * u * (1 - u) * mx + u * u * B.x, (1 - u) ** 2 * A.y + 2 * u * (1 - u) * my + u * u * B.y + sin(u * 9 + time * 2) * 5]; const full = list.every(h => h.g === 'pinch') ? 1 : .55; g.globalAlpha = .7 * ribbon * full; g.strokeStyle = '#ffe2a8'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 30; i++) { const p = at(i / 30); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); const n = max(6, min(18, d / 58 | 0)); for (let i = 1; i < n; i++) { const p = at(i / n), b = .8 + .2 * sin(time * 6 - i * 1.1); spr(glow(BULB[i % 5]), p[0], p[1] + 8, 22 * b, ribbon * full); spr(star(BULB[i % 5]), p[0], p[1] + 8, 13 * b, ribbon * full * .8); } }
  // 双手比心：一颗心慢慢亮起来
  heartU += ((o.heart || 0) - heartU) * (1 - exp(-dt * 12)); if (heartU > .02 && list.length === 2) { const [A, B] = list.map(h => hands.get(h)), r = unit * (1.5 + heartU * .5 + .06 * sin(time * 9)); g.save(); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2); g.strokeStyle = '#ff7fa8'; for (const [w, a] of [[22, .16], [5, .9]]) { g.globalAlpha = a * heartU; g.lineWidth = w; heartPath(g, r); g.stroke(); } g.globalAlpha = .22 * heartU; g.fillStyle = '#ff5a86'; g.fill(); g.restore(); }
  for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.l; if (u >= 1) { waves.splice(i, 1); continue; } const e = 1 - (1 - u) ** 3;
    if (w.k === 'ring') { g.strokeStyle = w.c; for (const [lw, a] of [[(w.w || 4) * 4, .13], [w.w || 4, .85]]) { g.globalAlpha = a * (1 - u) ** 1.5; g.lineWidth = lw * (1 - u * .7); g.beginPath(); g.arc(w.x, w.y, 14 + w.r * e, 0, TAU); g.stroke(); } }
    else if (w.k === 'heart') { g.save(); g.translate(w.x, w.y); g.strokeStyle = '#ff7fa8'; for (const m of [1, .72, .46]) { g.globalAlpha = .8 * (1 - u) * m; g.lineWidth = 7 * m; heartPath(g, (60 + 420 * e) * m); g.stroke(); } g.restore(); }
    else { const X = w.x + w.dir * W * 1.05 * e; for (let k = 0; k < 5; k++) { const oy = (k - 2) * H * .085, x1 = X - Math.abs(k - 2) * 46 * w.dir, len = W * .42 * (1 - u * .5); const f = g.createLinearGradient(x1 - w.dir * len, 0, x1, 0), c = k % 2 ? '#bfe6ff' : '#ffd68a'; f.addColorStop(0, rgba(c, 0)); f.addColorStop(1, rgba(c, .85)); g.strokeStyle = f; g.globalAlpha = (1 - u) ** .8; g.lineWidth = 10 - Math.abs(k - 2) * 2.6; g.beginPath(); g.moveTo(x1 - w.dir * len, w.y + oy * .5); g.quadraticCurveTo(x1 - w.dir * len * .4, w.y + oy * .6, x1, w.y + oy); g.stroke(); spr(star(c), x1, w.y + oy, 26, 1 - u, time * 2); } } }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.l) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } const k = exp(-dt * p.d); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; const u = p.t / p.l; spr(pick(p.s, p.c), p.x, p.y, p.r * (p.s === 'glow' ? 1.3 : 1.5) * (1 - u * .4), min(1, u * 12) * (1 - u) ** .7 * (p.s === 'star' ? .7 + .3 * sin(time * 14 + i) : 1), p.a); }
  g.globalAlpha = 1;
}
// 先把图案画好，第一次捏手时就不会卡一下
function warm() { for (const c of [...BULB, ...Object.values(TONE), '#ffb45a']) { glow(c); star(c); } magic('#ffc766'); flake('#9fd4ff'); for (const c of ['#ff5a86', '#ff9ab8', '#ffd0dc']) { love(c); star(c); } star('#bfe6ff'); }
return { init, step, hit, warm, get count() { return parts.length; } };
})();
