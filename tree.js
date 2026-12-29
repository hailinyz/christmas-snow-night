/* 圣诞树：一层一层展开的冷杉枝、枝头的雪、暖白的小灯、红金白三色玻璃球、丝绒缎带、树顶的水晶星。
   每一根小枝、每一个装饰都记着自己“出生”的时刻，所以整棵树可以跟着一束光，从下往上一圈一圈长出来 */
window.TREE = (() => {
'use strict';
const { sin, cos, PI, hypot, floor, min, max, abs, pow, sqrt, atan2, round } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
const Y0 = -2.15, HT = 5.15, TOP = 3.27, HEADS = 3, coneR = u => 2.06 * pow(max(0, 1 - u), 1.06) + .04;
let sd = 2026; const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// 遮蔽和出生时刻放在同一个数里：小数部分是遮蔽，整数部分是时刻
const pack = (ao, tb) => min(ao, 1.9) + 2 * round(clamp(tb) * 1000);
// 三支光笔绕着树往上走：第一遍（LEAF）把枝条一根根拉出来，第二遍（DECO）挂上装饰。at：从什么时候开始，len：走多久，m：一共几圈
const LEAF = { at: .015, len: .45, m: 2.3 }, DECO = { at: .52, len: .37, m: 2.7 };
// 高度 u、角度 a 的地方，什么时候被光笔碰到
const when = (P, u, a) => { const M = HEADS * P.m, w = ((a * HEADS / TAU) % 1 + 1) % 1, k = Math.ceil(clamp(u) * M - w); return P.at + P.len * clamp((k + w) / (M + 1)); };
/* 时刻 t，第 j 支光笔在哪里：往上（长枝条）→ 在树顶聚一聚 → 往下（挂装饰）→ 冲上树顶。返回空间里的点 */
const pen = (t, j) => {
  const turns = P => (HEADS * P.m + 1) / HEADS, A1 = LEAF.at + LEAF.len, B0 = DECO.at, B1 = DECO.at + DECO.len, c0 = Math.ceil(turns(LEAF)), at = (a, u, R) => { a = (a + j / HEADS) * TAU; return [cos(a) * R, Y0 + .06 + u * HT * .955, sin(a) * R]; };
  if (t < A1) { const x = clamp((t - LEAF.at) / LEAF.len), g = clamp(t / (LEAF.at + .03)); return at(x * turns(LEAF), x, (coneR(x) + .13 + .10 * (1 - x)) * (.12 + .88 * g * (2 - g))); }
  if (t < B0) { const x = smooth(0, 1, (t - A1) / (B0 - A1)); return at(lerp(turns(LEAF), c0, x), 1 + .035 * sin(x * PI), .17 + .30 * sin(x * PI)); }
  if (t < B1) { const x = clamp((t - B0) / DECO.len); return at(c0 + x * turns(DECO), 1 - x, coneR(1 - x) + .13 + .12 * x); }
  const x = clamp((t - B1) / (1.0 - B1)), e = x * x * (3 - 2 * x); return at(c0 + turns(DECO) + 1.9 * e, e * 1.075, (coneR(e) + .25 * (1 - e)) * (1 - e * e * .9));
};

function build(K) {
  const { T, Q, inst, draw, mesh, gridMesh, lin, phone, SC, ground, norm, add, mul, sub, cross, noise } = K, B = SC.B, W1 = [1, 1, 1], GOLD = [240, 192, 96], WHITE = [248, 250, 255]; sd = 2026;
  const parts = [], leafAt = (u, a) => when(LEAF, u, a), snowAt = u => .47 + .09 * (1 - u), decoAt = (u, a) => when(DECO, 1 - u, a);
  const blob = (b, c, r, col, o = {}) => b.grid((u, v) => { const a = -u * TAU, t = v * PI; return [c[0] + sin(t) * cos(a) * r[0], c[1] - cos(t) * r[1], c[2] + sin(t) * sin(a) * r[2]]; }, o.n || 12, o.m || 8, () => [col, o.r ?? .5, o.t ?? T.matte, 1]);
  /* 一根小枝：真实的针叶，每根都是模型。远处用针叶更少、更宽的一份 */
  for (const lo of [1, 0]) {
    const V = [], I = [], n = lo ? 30 : phone ? 40 : 56, fat = lo ? 1.45 : 1.05, leaf = (a, b, w) => { w *= fat; const d = sub(b, a), s = norm(cross(d, [rnd() - .5, rnd() - .5, rnd() - .5])), nn = norm(cross(s, d)), m = add(a, mul(d, .42)), k = V.length, N = norm(add(nn[1] < 0 ? mul(nn, -1) : nn, [d[0] * .8, .35, d[2] * .8])); V.push([a, N, W1, .5, T.needle, .45], [add(m, mul(s, w)), N, W1, .5, T.needle, .82], [add(m, mul(s, -w)), N, W1, .5, T.needle, .82], [b, N, W1, .5, T.needle, 1]); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
    for (let i = 0; i < n; i++) { const v = i / n, a = i * 2.39996, y = v * .95, l = (.31 - .12 * v) * (.82 + .36 * rnd()), up = .50 + .60 * v; leaf([0, y, 0], [cos(a) * l * .85, y + l * up, sin(a) * l * .85], .0120); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; leaf([0, .92, 0], [cos(a) * .085, 1.17, sin(a) * .085], .0120); }
    const k = V.length; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; V.push([[cos(a) * .012 * (1 - j * .7), j, sin(a) * .012 * (1 - j * .7)], [cos(a), 0, sin(a)], [52, 36, 24], .9, T.matte, .7]); } for (let i = 0; i < 3; i++) { const a = k + i, b = k + (i + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3); }
    mesh(lo ? 'twig~' : 'twig', V, I);
  }
  { const [V, I] = gridMesh((u, v) => { const r = .15 * (1 - v * .9), a = -u * TAU; return [cos(a) * r * (1 + .08 * sin(a * 7)), v * HT * .97, sin(a) * r * (1 + .08 * sin(a * 7))]; }, 18, 20, () => [[62, 42, 28], .95, T.wood, .6]); mesh('trunk', V, I); draw('tree', 'trunk', [inst([0, Y0 - .15, 0])], { grow: 2 }); parts.push(['trunk', [inst([0, Y0 - .15, 0])]]); }
  // 树心：很深的绿，挡住树后面的画面，枝条之间才会有深深的影子
  { const [V, I] = gridMesh((u, v) => { const y = .02 + v * .90, r = coneR(y) * .60 * (1 + .10 * sin(v * 61)) * (v > .999 ? 0 : 1), a = -u * TAU; return [cos(a) * r, y * HT + .10, sin(a) * r]; }, 20, 40, () => [[30, 74, 40], 1, T.matte, .75]); mesh('core', V, I); draw('tree', 'core', [inst([0, Y0, 0], 1, Q.id, W1, .5, [4.2, 2.5, .8], 1)], { grow: 2.5, shadow: false }); parts.push(['core', [inst([0, Y0, 0])]]); }

  /* 枝条的骨架：十几层，每一层像撑开的伞，尖端微微翘起来 */
  const L = [], slots = []; { const NB = phone ? 230 : 330; for (let i = 0; i < NB; i++) { const u = 1 - pow(1 - (i + .5) / NB, .57); if (u > .965) continue; L.push({ u, a: i * 2.39996 + (rnd() - .5) * .30, L: coneR(u) * (.93 + .15 * rnd()), fill: 0, hue: rnd() }); if (i % 5 < 4) { const uu = min(.95, u + .012); L.push({ u: uu, a: i * 2.39996 + 1.2, L: coneR(uu) * (.66 + .14 * rnd()), fill: 1, hue: rnd() * .6 }); } } }
  for (const b of L) { const rise = .10 + .46 * b.u * b.u + (b.fill ? .08 : 0) + (rnd() - .5) * .10, droop = .36 - .10 * b.u, tip = .17, y0 = b.y0 = Y0 + .10 + b.u * HT * .955, c = cos(b.a), s = sin(b.a), sw = (rnd() - .5) * .16; b.at = v => { const q = b.L * v, w = sw * v * v * b.L; return [c * q - s * w, y0 + b.L * (rise * v - droop * v * v + tip * v * v * v), s * q + c * w]; }; b.dir = v => norm(sub(b.at(min(1, v + .04)), b.at(max(0, v - .04)))); }
  const main = L.filter(b => !b.fill);
  // 雪积在哪里：一片一片的，靠外、朝上的地方多
  const flock = (p, v) => { const a = atan2(p[2], p[0]) * 1.3, n = noise(a * 2.2 + 7, p[1] * 1.9 + 3) * .62 + noise(a * 6.1 + 1, p[1] * 5.3 + 9) * .38; return .62 * smooth(.56, .84, n * .82 + v * .17) * (.15 + .85 * v * v) + .06 * v * v * v * v; };

  /* 小灯：大部分在枝头，一部分藏在枝条里面，光从树里透出来 */
  const bulbs = [], NB = phone ? 340 : 820; for (let i = 0; i < NB; i++) { const u = pow((i + .5) / NB, 1.22) * .965, a = i * 2.39996 + .5 * rnd(); let best = null, bd = 9e9; for (const b of L) { const da = abs(((b.a - a) / TAU + 1000.5) % 1 - .5) * TAU, d = pow((b.u - u) * HT * 1.25, 2) + pow(da * coneR(b.u), 2); if (d < bd) { bd = d; best = b; } } const v = i % 4 === 0 ? .50 + .25 * rnd() : .74 + .25 * rnd(), p = best.at(v), sd2 = norm(cross(best.dir(v), [0, 1, 0])), e = (rnd() - .5) * best.L * .52 * (1.06 - v); bulbs.push([p[0] + sd2[0] * e, p[1] + .048 + .034 * rnd(), p[2] + sd2[2] * e, atan2(p[2], p[0]), clamp((p[1] - Y0) / HT)]); }
  const cell = new Map(), CS = .42, ck = (x, y, z) => floor(x / CS) + ',' + floor(y / CS) + ',' + floor(z / CS); for (const b of bulbs) { const k = ck(...b); cell.has(k) ? cell.get(k).push(b) : cell.set(k, [b]); }
  const glow = p => { let g = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const b of cell.get(ck(p[0] + i * CS, p[1] + j * CS, p[2] + k * CS)) || []) { const d = (b[0] - p[0]) ** 2 + (b[1] - p[1]) ** 2 + (b[2] - p[2]) ** 2; if (d < .17) g += .0085 / (d + .009); } return min(g, 1.35); };

  /* 小枝：每根枝条是一片扁扁的扇子，两边的小枝越往外越短 */
  const tw = [], pads = [], put = (b, p, d, S, v, under) => { const a = atan2(p[2], p[0]), sn = under ? 0 : flock(p, v), ao = clamp(.42 + .58 * pow(v, 1.1)) * (under ? .75 : 1) * (b.fill ? .88 : 1); tw.push(inst(p, S, Q.up(d, rnd() * 6), [sn, b.hue * .7 + rnd() * .3, b.y0], rnd(), [glow(p), 0, v], pack(ao, leafAt(b.u, b.a) + .035 * v))); };
  for (const b of L) {
    const st = max(3, round(b.L / (phone ? .20 : .165) * (b.fill ? .66 : 1))); for (let j = 1; j <= st; j++) {
      const v = .17 + .83 * j / st, p = b.at(v), d = b.dir(v), side = norm(cross(d, [0, 1, 0])), ls = b.L * .36 * pow(1 - v, .8) + .055 + .03 * rnd(), S0 = (phone ? .30 : .265) * (.72 + .28 * min(1, b.L / 1.1));
      for (const e of [-1, 1]) { let q = p, w = norm(add(add(mul(d, .66), mul(side, e * (.86 + .16 * rnd()))), [0, .02 - .16 * rnd(), 0])); const n = max(1, round(ls / (S0 * .92))); for (let m = 0; m < n; m++) { put(b, q, w, S0 * (1.06 - .22 * m / n) * (.92 + .16 * rnd()), min(1, v + .16 * m / n), 0); q = add(q, mul(w, S0 * .84)); w = norm(add(add(w, mul(d, .16)), [0, -.10, 0])); } }
      if (j === st) { put(b, p, norm(add(d, [0, .16, 0])), S0 * 1.12, 1, 0); put(b, p, norm(add(add(d, mul(side, .35)), [0, .05, 0])), S0 * .92, 1, 0); put(b, p, norm(add(add(d, mul(side, -.35)), [0, .05, 0])), S0 * .92, 1, 0); }
      else { if (j % 2) put(b, p, norm(add(d, [0, .30, 0])), S0 * .92, v, 0); if (!b.fill && j % 2 === 0) put(b, p, norm(add(mul(d, .62), [0, -.80, 0])), S0 * .80, v, 1); }
    }
    // 枝头上一小堆一小堆的雪
    if (!b.fill) for (const v of b.L > 1.1 ? [.50, .72, .90] : [.62, .88]) { const p = b.at(v), f = flock(p, v); if (f > .42 && rnd() < .10 + .30 * f) { const d = b.dir(v); pads.push(inst([p[0], p[1] + .012, p[2]], (.15 + .11 * rnd()) * (.62 + .38 * min(1, b.L)) * (.6 + .5 * f), Q.mul(Q.y(PI / 2 - b.a + (rnd() - .5) * .5), Q.x(-Math.asin(clamp(d[1], -.8, .8)))), W1, rnd(), [0, 0, 0], pack(1, snowAt(b.u) + .02 * rnd()))); } }
  }
  // 树尖
  for (let i = 0; i < 16; i++) { const a = i * 2.39996, h = i / 16; tw.push(inst([0, Y0 + HT * (.915 + .055 * h), 0], .30 - .06 * h, Q.up([cos(a) * (.62 - .45 * h), 1, sin(a) * (.62 - .45 * h)]), [.45, rnd(), Y0 + HT * .9], rnd(), [.35, 0, .85], pack(.95, .47))); }
  parts.push(['twig', phone ? tw.filter((_, i) => i % 2) : tw]); const dTwig = draw('tree', 'twig', tw, { grow: 1 });
  { const b = new B(); b.grid((u, v) => { const a = -u * TAU, t = (1 - v) * PI * .60, k = 1 + .20 * sin(a * 3 + v * 5) + .13 * sin(a * 5 - v * 9); return [sin(t) * cos(a) * .32 * k, (cos(t) * .30 - .02) * k, sin(t) * sin(a) * .78 * k]; }, phone ? 10 : 14, phone ? 5 : 7, (p, i) => [[238, 244, 255], .9, T.snow, .55 + .45 * clamp(p[1] / .24)]); mesh('pad', b.V, b.I); draw('tree', 'pad', pads, { grow: 1.6, shadow: false }); parts.push(['pad', pads]); }

  /* 挂装饰的地方：每根枝条的尖端和两边，挂过的不再挂 */
  for (const b of main) { if (b.L < .16) continue; slots.push({ b, u: b.u, a: b.a, p: b.at(.955), used: 0 }); if (b.L > .5) for (const e of [-1, 1]) { const v = .74, p = b.at(v), s = norm(cross(b.dir(v), [0, 1, 0])), k = e * b.L * .155; const q = [p[0] + s[0] * k, p[1] - .015, p[2] + s[2] * k]; slots.push({ b, u: b.u, a: atan2(q[2], q[0]), p: q, used: 0, side: 1 }); } }
  const take = (u, a, tip) => { let best = null, bd = 9e9; for (const s of slots) { if (s.used || tip && s.side) continue; const da = abs(((s.a - a) / TAU + 1000.5) % 1 - .5) * TAU, d = pow((s.u - u) * HT, 2) + pow(da * coneR(s.u), 2); if (d < bd) { bd = d; best = s; } } if (!best) return null; best.used = 1; return best; };
  const spread = (n, u0, u1, s, pw = 1.2) => Array.from({ length: n }, (_, i) => [u0 + (u1 - u0) * pow((i + .5) / n, pw), i * 2.39996 + s]);
  const face = a => Q.y(PI / 2 - a), hang = (s, dy, out = 0) => [s.p[0] + cos(s.a) * out, s.p[1] - dy, s.p[2] + sin(s.a) * out];
  const deco = (name, list, o = {}) => draw('tree', name, list, { grow: 1.3, shadow: false, ...o }), born = (s, k = 0) => pack(1, decoAt(clamp((s.p[1] - Y0) / HT), s.a) + k + .018 * rnd());

  /* 小灯 */
  { const V = [], I = []; const [v, i] = gridMesh((x, y) => { const a = -x * TAU, t = y * PI; return [sin(t) * cos(a) * .72, -cos(t) * 1.15, sin(t) * sin(a) * .72]; }, 10, 8, () => [[255, 255, 255], .2, T.bulb]); mesh('bulb', v, i); const [v2, i2] = gridMesh((x, y) => { const a = -x * TAU, t = y * PI; return [sin(t) * cos(a) * .74, -cos(t) * 1.15, sin(t) * sin(a) * .74]; }, 6, 4, () => [[255, 255, 255], .2, T.bulb]); mesh('bulb~', v2, i2); }
  const bulbIdx = [], dBulb = draw('tree', 'bulb', bulbs.map((b, i) => { bulbIdx.push(i % 11 === 5 ? 9 : 2); return inst(b.slice(0, 3), .0225 + .0065 * (i % 4 === 0), Q.up([rnd() - .5, 1, rnd() - .5]), W1, rnd(), [0, 0, 0], pack(1, decoAt(b[4], b[3]) - .015)); }), { shadow: false, grow: 1.6 });
  parts.push(['bulb', bulbs.map((b, i) => inst(b.slice(0, 3), .024, Q.id, lin(i % 11 === 5 ? '#fff4e0' : '#ffc87a')))]);

  /* 玻璃彩球：大的在下面，小的三个一串 */
  { const prof = y => { const t = y * PI; return [sin(t), -cos(t)]; }; const [V, I] = gridMesh((x, y) => { const [r, h] = prof(y), a = -x * TAU; return [cos(a) * r, h, sin(a) * r]; }, 32, 20, () => [[255, 255, 255], .1, T.ball]); { const [a, b] = gridMesh((x, y) => { const [r, h] = prof(y), a = -x * TAU; return [cos(a) * r, h, sin(a) * r]; }, 14, 9, () => [[255, 255, 255], .1, T.ball]), n = a.length, [e, f] = gridMesh((x, y) => { const a = -x * TAU, q = [[.24, .94], [.22, 1.17], [.0, 1.30]][round(y * 2)]; return [cos(a) * q[0], q[1], sin(a) * q[0]]; }, 6, 2, () => [GOLD, .3, T.gold]); mesh('ball~', a.concat(e), b.concat(f.map(x => x + n))); } const k = V.length, [c, ci] = gridMesh((x, y) => { const a = -x * TAU, P = [[.24, .94], [.25, 1.14], [.20, 1.17], [.06, 1.18], [.05, 1.30], [.0, 1.32]], q = P[round(y * 5)]; return [cos(a) * q[0], q[1], sin(a) * q[0]]; }, 14, 5, () => [GOLD, .3, T.gold]); mesh('ball', V.concat(c), I.concat(ci.map(x => x + k))); }
  const balls = [], ballIdx = [], ball = (s, r, dy, idx, k = 0, off = 0) => { const p = hang(s, r * 1.05 + dy, r * .75); p[0] -= sin(s.a) * off; p[2] += cos(s.a) * off; balls.push(inst(p, r, Q.z((rnd() - .5) * .2), W1, rnd(), [0, 0, 0], born(s, k))); ballIdx.push(idx); };
  for (const [u, a] of spread(phone ? 26 : 42, .02, .74, .4, 1.15)) { const s = take(u, a, 1); if (s) ball(s, (.158 - .060 * s.u) * (.92 + .2 * rnd()), .012, [3, 2, 8, 3, 2][floor(rnd() * 5)]); }
  for (const [u, a] of spread(phone ? 46 : 84, .015, .90, 2.2, 1.18)) { const s = take(u, a); if (s) ball(s, (.100 - .036 * s.u) * (.9 + .25 * rnd()), .01, [2, 3, 8, 3, 2, 4][floor(rnd() * 6)], .01); }
  for (const [u, a] of spread(phone ? 12 : 26, .03, .80, 5.0, 1.12)) { const s = take(u, a); if (s) { const c = [2, 8, 3][floor(rnd() * 3)]; for (let j = 0; j < 3; j++) ball(s, .046 - .010 * s.u, .02 + j * .062, j === 1 ? 2 : c, .012 * j, (j - 1) * .045); } }
  { const C = ['#7a0614', '#c98a2e', '#e8e4dc'].map(lin); parts.push(['ball', balls.map((b, i) => { const q = b.slice(), c = { 3: 0, 2: 1, 4: 1, 8: 2 }[ballIdx[i]]; for (let a = 0; a < 3; a++) q[8 + a] = C[c][a]; return q; })]); }
  const dBall = draw('tree', 'ball', balls, { grow: 1.3 });

  /* 水晶雪花、切面吊坠、金色果枝、冰凌、丝绒蝴蝶结、铃铛 */
  { const b = new B(), ICE = [226, 240, 255]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, P = (r, e = 0, l = 0) => [cos(a) * r + cos(a + e) * l, sin(a) * r + sin(a + e) * l, 0], bar = (p, q, r) => b.tube(v => p.map((x, k) => x + (q[k] - x) * v), v => r * (1 - .55 * v), 2, ICE, .06, T.gloss, 4); bar([0, 0, 0], P(1), .060); for (const [r, l, w] of [[.38, .26, .042], [.62, .30, .046], [.82, .15, .034]]) for (const e of [-1.02, 1.02]) bar(P(r), P(r, e, l), w); blob(b, P(1.03), [.055, .055, .055], WHITE, { t: T.gloss, r: .08, n: 8, m: 6 }); const a2 = a + PI / 6; b.tube(v => [cos(a2) * .30 * v, sin(a2) * .30 * v, 0], v => .050 * (1 - .6 * v), 2, GOLD, .18, T.gold, 4); } blob(b, [0, 0, 0], [.115, .115, .085], GOLD, { t: T.gold, r: .15, n: 12, m: 8 }); blob(b, [0, 0, .07], [.055, .055, .045], WHITE, { t: T.gloss, r: .05, n: 10, m: 7 }); mesh('xflake', b.V, b.I);
    deco('xflake', spread(16, .06, .86, .5, 1.1).map(([u, a], i) => { const s = take(u, a); if (!s) return null; const r = .185 - .085 * s.u; return inst(hang(s, r + .03, .07), r, Q.mul(face(s.a), Q.z(i * .37)), W1, rnd(), [.16, .22, .30], born(s, .02)); }).filter(Boolean)); }
  { const N = 10, C = [[128, 6, 20], [244, 234, 218], [206, 146, 62]]; C.forEach((c, k) => { const b = new B(), prof = v => v < .24 ? .30 * sin(v / .24 * PI / 2) : .30 * pow(1 - (v - .24) / .76, 1.35), y = v => .34 - v * 1.25;
      for (let i = 0; i < N; i++) for (let j = 0; j < 7; j++) { const f = (q, w) => { const a = (q + (w % 2 ? .5 : 0)) / N * TAU, v = w / 7, r = prof(v) + .004; return [cos(a) * r, y(v), sin(a) * r]; }, o = j % 2 ? 1 : 0, tri = L => { const [p, q, r] = L, u = [0, 1, 2].map(n => q[n] - p[n]), w = [0, 1, 2].map(n => r[n] - p[n]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n) || 1; n = n.map(x => x / l); const flip = n[0] * p[0] + n[2] * p[2] + (abs(n[1]) > .9 ? n[1] * .1 : 0) < 0; if (flip) n = n.map(x => -x); const m = b.V.length; for (const e of flip ? [p, r, q] : [p, q, r]) b.V.push([e, n, c, .06, k === 2 ? T.gold : T.gloss, 1]); b.I.push(m, m + 1, m + 2); }; tri([f(i, j), f(i + 1, j), f(o ? i + 1 : i, j + 1)]); tri([f(o ? i + 1 : i, j + 1), f(o ? i + 2 : i + 1, j + 1), f(i + 1, j)]); }
      for (const [v, r] of [[.24, .022], [.52, .014]]) b.tube(w => [cos(w * TAU) * (prof(v) + .012), y(v), sin(w * TAU) * (prof(v) + .012)], r, 26, GOLD, .15, T.gold, 6); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; blob(b, [cos(a) * .325, y(.24), sin(a) * .325], [.024, .024, .024], k === 1 ? GOLD : WHITE, { t: k === 1 ? T.gold : T.gloss, r: .1, n: 7, m: 5 }); }
      b.lathe([[.13, .31], [.10, .36], [.05, .385], [.045, .43], [0, .43]], [0, 0, 0], GOLD, .16, T.gold, 16); b.tube(v => [cos(v * TAU) * .045, .47 + sin(v * TAU) * .050, 0], .012, 12, GOLD, .2, T.gold, 5); blob(b, [0, y(1) - .03, 0], [.034, .045, .034], GOLD, { t: T.gold, r: .15, n: 9, m: 7 }); mesh('drop' + k, b.V, b.I);
      deco('drop' + k, spread([7, 8, 6][k], .04, .78, k * 2.1 + .9, 1.15).map(([u, a]) => { const s = take(u, a); if (!s) return null; const r = .40 - .17 * s.u; return inst(hang(s, r * .50, .06), r, Q.y(-s.a), W1, rnd(), [[.10, .01, .02], [.26, .21, .15], [.10, .07, .02]][k], born(s, .015)); }).filter(Boolean)); }); }
  { const b = new B(); for (let i = 0; i < 7; i++) { const a = (i - 3) * .33, l = .95 - abs(i - 3) * .09, z = .10 * sin(i * 2.6); const at = v => [sin(a) * l * v, cos(a) * l * v - .06 * v * v, z * v + .10 * v * v]; b.tube(at, .011, 6, GOLD, .25, T.gold, 5); for (let j = 2; j < 7; j++) { const p = at(j / 6), e = j % 2 ? 1 : -1; blob(b, [p[0] + cos(a) * .035 * e, p[1], p[2]], [.030 + .003 * j, .030 + .003 * j, .030 + .003 * j], j % 3 === 2 ? [170, 12, 28] : GOLD, { t: j % 3 === 2 ? T.gloss : T.gold, r: .14, n: 8, m: 6 }); } } mesh('spray', b.V, b.I);
    deco('spray', spread(17, .06, .88, 4.1, 1.15).map(([u, a], i) => { const s = take(u, a); if (!s) return null; return inst([s.p[0] * .93, s.p[1] + .02, s.p[2] * .93], .44 - .18 * s.u, Q.mul(face(s.a), Q.mul(Q.x(.85), Q.z(.5 * sin(i * 3.1)))), W1, rnd(), [0, 0, 0], born(s)); }).filter(Boolean)); }
  { const b = new B(); b.grid((u, v) => { const a = -u * TAU + v * 9, r = .055 * (1 - v) * (1 + .28 * cos(u * TAU * 3)); return [cos(a) * r, -v, sin(a) * r]; }, 12, 26, () => [[222, 238, 255], .05, T.gloss, 1]); blob(b, [0, .02, 0], [.05, .035, .05], GOLD, { t: T.gold, r: .2, n: 9, m: 6 }); mesh('icicle', b.V, b.I);
    deco('icicle', spread(phone ? 20 : 34, .02, .90, 5.4, 1.1).map(([u, a], i) => { const s = take(u, a); if (!s) return null; return inst(hang(s, .03, .03), .30 - .10 * s.u + .05 * (i % 3), Q.id, W1, rnd(), [.10, .15, .22], born(s, .02)); }).filter(Boolean)); }
  deco('bow', spread(11, .04, .82, .7).map(([u, a]) => { const s = take(u, a, 1); return s && inst([s.p[0] * 1.02, s.p[1] + .035, s.p[2] * 1.02], .60 - .24 * s.u, face(s.a), [.62, .5, .5], rnd(), [0, 0, 0], born(s)); }).filter(Boolean));
  deco('bell', spread(10, .06, .80, 2.1).map(([u, a]) => { const s = take(u, a); return s && inst(hang(s, .26, .05), .66 - .1 * s.u, Q.z((rnd() - .5) * .3), W1, rnd(), [0, 0, 0], born(s)); }).filter(Boolean));
  deco('cane', spread(8, .05, .72, 3.7).map(([u, a]) => { const s = take(u, a); return s && inst(hang(s, .24, .05), .36, Q.mul(face(s.a), Q.z(.25 * (rnd() - .5))), W1, rnd(), [0, 0, 0], born(s)); }).filter(Boolean));
  deco('rosehead', spread(9, .05, .80, 5.1).map(([u, a], i) => { const s = take(u, a); return s && inst([s.p[0] * 1.01, s.p[1] + .03, s.p[2] * 1.01], .27 - .09 * s.u, Q.mul(face(s.a), Q.x(-.35)), lin(i % 3 ? '#f4ebe0' : '#8a0a1c'), rnd(), [0, 0, 0], born(s)); }).filter(Boolean));

  /* 金珠链：从这一枝的枝头，轻轻垂到下一枝 */
  { const b = new B(); blob(b, [0, 0, 0], [1, 1, 1], [246, 200, 112], { t: T.gold, r: .2, n: 6, m: 4 }); mesh('bead', b.V, b.I); const list = [], TB = 5, NN = phone ? 620 : 1150; for (let i = 0; i < NN; i++) { const q = sqrt((i + .5) / NN), u = .90 * (1 - q) + .06 * q, a = q * TAU * TB + 2.2 + PI, f = abs(sin(q * TB * 4.5 * PI)), r = coneR(u) * 1.02 + .05, y = Y0 + .10 + u * HT * .955 - (.06 + .13 * q) * f + .03; list.push(inst([cos(a) * r, y, sin(a) * r], i % 8 ? .0155 : .029, Q.id, i % 8 ? W1 : [1, .96, .92], rnd(), [.10, .07, .03], pack(1, decoAt(clamp((y - Y0) / HT), a) + .02))); } draw('tree', 'bead', list, { grow: 1.6, shadow: false }); }

  /* 丝绒缎带（从树顶往下展开）：一会儿鼓起来，一会儿藏进枝条里，不是一圈一圈的皮带 */
  { const TW = 5, NS = phone ? 420 : 760, NC = 8, W = q => .235 * (1 - .50 * (1 - q)), U = q => .915 * (1 - q) + .045 * q; const at = (x, q) => { // q：从树顶 0 到树底 1
      const u = U(q), a = q * TAU * TW + 2.2, f = q * TW * 4.5 * TAU, puff = .5 + .5 * sin(f), R = coneR(u) * 1.0 + .035 + .055 * puff * (.4 + .6 * q), th = .20 + .30 * cos(f), w = (x - .5) * W(q), wv = .010 * sin(x * 9 + q * 200), y = Y0 + .10 + u * HT * .955 - .045 * (1 - puff); return [cos(a) * (R - w * sin(th) + wv), y + w * cos(th) - .012 * sin(x * PI), sin(a) * (R - w * sin(th) + wv)]; };
    const [rv, ri] = gridMesh((x, y) => at(x, y), NC, NS, (p, k) => { const e = k % (NC + 1), y = floor(k / (NC + 1)) / NS, edge = e === 0 || e === NC; return [edge ? GOLD : [176, 10, 28], edge ? .28 : .95, edge ? T.gold : T.cloth, y]; }); mesh('ribbon', rv, ri); const d = draw('tree', 'ribbon', [inst([0, 0, 0], 1, Q.id, W1, .5, [.55, .28, .24], 1)], { grow: 3 }); parts.push(['ribbon', [inst([0, 0, 0])]]); d.rib = 1; }

  /* 红丝绒树裙，镶白色毛边和金线 */
  { const b = new B(), RED = [122, 8, 22], R = 1.66, y = (x, z) => ground(x, z) + 2.335; b.grid((u, v) => { const a = -u * TAU, r = .15 + v * (R - .06 * pow(abs(sin(a * 8)), 3)); const x = cos(a) * r, z = sin(a) * r; return [x, y(x, z) + .05 * (1 - v) + .022 * sin(a * 16) * v, z]; }, 160, 12, p => { const r = hypot(p[0], p[2]), a = atan2(p[2], p[0]); return [r > R * .93 ? WHITE : r > R * .89 ? GOLD : abs(r - R * .66) < .035 && floor((a + PI) * 9) % 2 ? GOLD : RED, .95, T.cloth, 1]; }); b.tube(v => { const a = v * TAU, r = R + .12 - .06 * pow(abs(sin(a * 8)), 3), x = cos(a) * r, z = sin(a) * r; return [x, y(x, z) + .03, z]; }, .055, 160, WHITE, .95, T.cloth, 8); mesh('skirt', b.V, b.I); draw('tree', 'skirt', [inst([0, -2.3, 0], 1, Q.id, W1, .5, [0, 0, 0], pack(1, .50))], { grow: 1.6, shadow: false }); }

  /* 树顶的星：切面的金星、水晶的心、一圈细细的金针 */
  { const b = new B(), N = 10, tri = (p, q, r, col, ro, t) => { let n = norm(cross(sub(q, p), sub(r, p))); if (n[2] * (p[2] + q[2] + r[2]) < 0) { [q, r] = [r, q]; n = mul(n, -1); } const m = b.V.length; for (const e of [p, q, r]) b.V.push([e, n, col, ro, t, 1]); b.I.push(m, m + 1, m + 2); };
    const star = (R, r, z, col, ro, t) => { for (let i = 0; i < N; i++) { const P = k => { const a = PI / 2 + k / N * TAU, l = k % 2 ? r : R; return [cos(a) * l, sin(a) * l, 0]; }; for (const e of [1, -1]) tri([0, 0, z * e], P(i), P(i + 1), col, ro, t); } }; star(.50, .215, .150, [255, 206, 112], .16, T.gold); star(.27, .116, .190, [255, 240, 205], .05, T.gloss);
    b.tube(v => [0, -.10 - .42 * v, 0], .022, 2, GOLD, .25, T.gold, 7); mesh('tstar', b.V, b.I); }
  return { parts, lights: bulbs.map((b, i) => [b[0], b[1], b[2], decoAt(b[4], b[3]) - .015, (i * .61803) % 1, i % 11 === 5 ? 1 : 0]), dBulb, bulbIdx, dBall, ballIdx, info: { twigs: tw.length, pads: pads.length, balls: balls.length, slots: slots.filter(s => s.used).length + '/' + slots.length } };
}
return { build, coneR, Y0, HT, TOP, LEAF, DECO, HEADS, pen };
})();
