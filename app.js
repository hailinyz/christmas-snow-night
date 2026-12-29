(() => {
'use strict';
const C = window.CHRISTMAS || {}, $ = id => document.getElementById(id), E = window.Engine, M = window.Music, st = E.st, TAU = Math.PI * 2;
const notes = (C.ornaments || []).slice(0, 24), herName = (C.herName || '').trim(), yourName = (C.yourName || '').trim(), gentle = C.gentle === true;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), later = (f, ms) => setTimeout(f, ms), modal = () => document.querySelector('dialog[open]');
document.body.classList.toggle('gentle', gentle);

/* ---------- 文字 ---------- */
$('name').textContent = 'Merry Christmas'; $('script').textContent = [C.herEnglish || herName, C.yourEnglish || yourName].map(s => (s || '').trim()).filter(Boolean).join(' & '); $('subtitle').textContent = C.subtitle || ''; if (herName) document.title = `${herName}，圣诞快乐`;
$('invite').textContent = herName ? `${herName}，有一棵树在等你点亮` : '有一棵树在等你点亮';
const enName = [C.herEnglish || herName, C.yourEnglish || yourName].map(s => (s || '').trim().toUpperCase()).filter(Boolean).join(' & '); E.text(enName ? ['Merry Christmas', '♥', enName] : ['Merry Christmas']);
let Game = null;
function countdown() {
  const n = new Date(), d = n.getDate(); let t = '';
  if (n.getMonth() === 11 && d === 25) t = '今天就是圣诞节'; else if (!(n.getMonth() === 11 && d > 25)) { const m = Math.ceil((new Date(n.getFullYear(), 11, 25) - n) / 60000), D = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); t = '离圣诞节还有 ' + (D ? `${D} 天 ${h} 小时` : h ? `${h} 小时 ${m % 60} 分钟` : `${m} 分钟`); }
  $('countdown').textContent = t;
}
countdown(); setInterval(countdown, 15000);
let toastT; function toast(t, ms = 2600) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = later(() => $('toast').classList.remove('on'), ms); }

/* ---------- 形态 ---------- */
const forms = ['tree', 'lake', 'room', 'globe', 'galaxy', 'heart', 'rose', 'snow', 'text'], label = { lake: '冰湖', room: '小屋', rose: '玫瑰', globe: '水晶球', tree: '圣诞树', galaxy: '星河', heart: '爱心', text: herName ? '名字' : '祝福', snow: '雪花' };
const formEls = [...document.querySelectorAll('#forms button')]; formEls.forEach((b, i) => { UI.dress(b, forms[i], label[forms[i]]); b.onclick = () => go(forms[i]); });
let current = 'tree', showing = false, beatT = 0;
function mark(f) { current = f; title(); names(3200); document.body.dataset.form = f; formEls.forEach((b, i) => b.setAttribute('aria-pressed', forms[i] === f)); hint(); }
// 每种形状有几种不同的变法，轮流用
const STYLE = { lake: [''], room: [''], tree: ['vortex', 'nova', 'bloom'], galaxy: ['', 'nova', 'peel'], heart: ['nova', 'sweep'], rose: ['vortex', 'nova', 'peel'], globe: ['peel', 'nova', 'vortex'], snow: ['sweep', 'bloom', 'nova'], text: ['sweep', 'nova', 'peel'] }, turn = {};
function go(f, o = {}) {
  if (!st.started || st.growing || (Game && Game.on) || (showing && !o.force) || f === current) return false; endWalk(); if (current === 'room') later(() => { if (current !== 'room') hang(++wallN); }, 1500); World.ready && (World.xmas().S.fopen = World.cozy2().S.dopen = 0);
  if (o.style === undefined) { const n = turn[f] = (turn[f] ?? -1) + 1; o = { ...o, style: STYLE[f][n % STYLE[f].length] }; } if (gentle && o.style === 'nova') o.style = 'bloom';
  const to = f === 'lake' || f === 'room' ? f : 'world', travel = to !== st.place; if (travel) { E.cut(true); st.place = to; st.gust = gentle ? 0 : 4; o.style = to === 'world' && o.style === 'nova' ? 'bloom' : o.style; o.quiet = true; st.dense = 1.15; }
  const nova = o.style === 'nova'; if (nova) o.onBlast = () => { M.sfx('boom', 1); M.sfx('chime'); }; if (!E.morph(f, o)) return false; mark(f); penStart(f, travel ? .5 : nova ? .9 : .7); if (f === 'tree') later(() => { if (current === 'tree' && !st.growing) E.ripple([0, window.TREE.TOP, 0], 1.2, 2.8); }, nova ? 2900 : 1700); if (f === 'lake') Game.stamp('lake'); beatT = 0; freeT = 0; if (f !== 'lake') st.wish = -1; direct(f, 0, false); if (travel) E.place(aim(0)); M.duck(.95); if (travel) { M.sfx('whoosh', .8); later(() => M.sfx('chime', .8), 500); if (f === 'tree') later(() => { if (current === 'tree') E.wave(); }, 1700); return true; }
  if (nova) { M.sfx('suck', 1.5); if (f === 'tree') later(() => { if (current === 'tree') E.wave(); }, 2700); return true; }
  M.sfx(f === 'galaxy' ? 'boom' : f === 'tree' ? 'suck' : 'whoosh'); later(() => M.sfx('chime', f === 'galaxy' ? .7 : 1), f === 'tree' ? 700 : 260);
  if (f === 'tree') later(() => { if (current === 'tree') { E.wave(); st.flash = Math.max(st.flash, .25); } }, 1500);
  return true;
}
const need = Math.min(6, notes.length), found = new Set(); let finale = false;
let hintT, hintWas = ''; const hintSeen = new Set(), hintShow = () => { const h = $('hint'), t = h.textContent, k = current + t; if (!t || t === hintWas) return; hintWas = t; h.classList.remove('on'); clearTimeout(hintT); if (hintSeen.has(k)) return; hintSeen.add(k); hintT = later(() => { h.classList.add('on'); hintT = later(() => h.classList.remove('on'), 5200); }, 900); };
let titleT, namesT; const names = ms => { document.body.classList.add('names'); clearTimeout(namesT); if (ms) namesT = later(() => document.body.classList.remove('names'), ms); };
const title = () => { document.body.classList.remove('calm'); clearTimeout(titleT); titleT = later(() => document.body.classList.add('calm'), 9000); };
// 隐藏界面：只留下画面和一只小眼睛
function bare(on = !document.body.classList.contains('bare')) { if (Game.on || showing) return; document.body.classList.toggle('bare', on); const b = $('eye'), t = on ? '显示界面' : '隐藏界面'; b.setAttribute('aria-label', t); b.title = t + '（H）'; b.setAttribute('aria-pressed', on); UI.icon(b, on ? 'eyeOff' : 'eye'); $('more').hidden = true; $('moreBtn').setAttribute('aria-expanded', false); if (!on) names(2600); M.sfx('tick', on ? .9 : 1.1); }
function hint() {
  const n = found.size; $('hint').textContent = !st.started || st.growing ? '' : current === 'galaxy' && notes.length ? (n < need ? `点开星河里的照片${n ? `，还有 ${need - n} 张` : ''}` : '再看看我们的照片') : current === 'lake' ? '企鹅、篝火、冰屋都能点，点夜空放烟花' : current === 'room' ? matchMedia('(pointer: coarse)').matches ? '拖动看四周，两指拉开走近，双击地板走过去' : '拖动看四周，滚轮走近，双击地板走过去' : ({ tree: '和圣诞老人打招呼，拆开树下的礼物', globe: '拧紧发条，听八音盒，再摇一摇雪', heart: '点秋千，荡高一点，再放飞气球', rose: '闻闻玫瑰，干一杯，再下一场花瓣雨', snow: '让企鹅跳舞，敲敲水晶，点亮城堡', text: '点亮名字，拆开礼物，敲敲星星', galaxy: '点银河列车、月亮和爱心星座' })[current] || ''; if (st.started && !st.growing) hintShow();
}

/* ---------- 星河里的小照片：排成一圈，绕着小星球慢慢转 ---------- */
let ringA = -.35, ringV = 0, ringHot = false, orbDown = -1, flip = 1;
const orbs = notes.map((o, i) => {
  const b = document.createElement('button'), n = document.createElement('i'); b.type = 'button'; b.className = 'orb'; b.disabled = true; b.setAttribute('aria-label', o.title || `第 ${i + 1} 张照片`);
  b.append(n); b.onclick = () => openCard(i); b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); orbDown = i; cv.dispatchEvent(new PointerEvent('pointerdown', e)); }); b.onpointerenter = () => { ringHot = true; }; b.onpointerleave = () => { ringHot = false; }; $('orbs').append(b); const q = { b, o: 0, x: 0, y: 0, s: 1, asp: 0, r: ((i * 5) % 7 - 3) * 1.7 };
  if (o.photo) { const im = new Image(), t = (window.THUMBS || {})[o.photo]; im.alt = ''; im.draggable = false; im.onload = () => { if (!t) { q.asp = im.naturalWidth / im.naturalHeight; reel.refit(); } n.append(im); b.classList.add('photo'); const A = clamp(im.naturalWidth / im.naturalHeight, .62, 1.6), Z = 74; b.style.setProperty('--ow', Math.round(Z * Math.sqrt(A)) + 'px'); b.style.setProperty('--oh', Math.round(Z / Math.sqrt(A)) + 'px'); }; im.src = t || o.photo; }
  return q;
});
/* 四种队形轮流变：交叉双环 → 星系旋臂 → 双螺旋 → 爱心。都是真的 3D 位置，镜头怎么转都对 */
const SHAPE = { a: 0, b: 0, k: 1, t: 0, ya: 0, yb: 0 }, STAY = 15;
// 爱心的边，按长度平均分成 120 段，照片排得一样密
const HEART = (() => { const P = [], L = [0], o = []; for (let i = 0; i <= 600; i++) { const a = i / 600 * TAU; P.push([16 * Math.pow(Math.sin(a), 3), 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)]); if (i) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } for (let k = 0, j = 0; k <= 121; k++) { const d = Math.min(1, k / 120) * L[600]; while (j < 600 && L[j] < d) j++; o.push(P[j]); } return o; })();
function seat(f, i, N, R, yaw, tall) {
  const u = N > 1 ? i / (N - 1) : .5, arm = i % 2, n2 = arm ? N >> 1 : (N + 1) >> 1, j = i >> 1;
  if (f === 0) { const a = (arm ? -.86 : 1) * ringA + j / Math.max(1, n2) * TAU + arm * .5, r = R * (arm ? .78 : 1), w = (arm ? -1 : 1) * (tall ? .95 : .46), x = Math.cos(a) * r; return [x * Math.cos(w), x * Math.sin(w), Math.sin(a) * r]; }
  if (f === 1) { const a = ringA + arm * Math.PI + j / Math.max(1, n2) * 2.9, r = R * (.56 + .52 * (j + .5) / Math.max(1, n2)); return [Math.cos(a) * r, .42 * Math.sin(a * 2 + ringA) + (arm ? .25 : -.25), Math.sin(a) * r]; }
  if (f === 2) { const a = ringA * 1.25 + arm * Math.PI + u * Math.PI * 2.5, r = R * (tall ? 1 : .74); return [Math.cos(a) * r, (.5 - u) * (tall ? 5.4 : 4.3), Math.sin(a) * r]; }
  const e = ((i / N + ringA * .07) % 1 + 1) % 1 * 120, n = Math.floor(e), g = HEART[n], g1 = HEART[n + 1], h = R * (tall ? 1 : .94) / 16, x = (g[0] + (g1[0] - g[0]) * (e - n)) * h, y = (g[1] + (g1[1] - g[1]) * (e - n)) * h * (tall ? 1 : .80) + .45, z = .5; return [Math.cos(yaw) * x - Math.sin(yaw) * z, y, Math.sin(yaw) * x + Math.cos(yaw) * z];
}
function placeOrbs(dt) {
  const on = current === 'galaxy' && st.to === 1 && st.mix > .55 && !showing, W = innerWidth, H = innerHeight, tall = st.aspect < .8, N = orbs.length, R = Math.min(4.0, (tall ? .43 : .39) * st.base * st.aspect), open = $('card').open, still = ringHot && !st.held || aimed && aimed.classList.contains('orb') || open;
  ringV += ((still ? 0 : gentle ? .03 : .15) - ringV) * (1 - Math.exp(-dt * 5)); const S = SHAPE; if (on) ringA += ringV * dt; else if (orbs.every(q => q.o < .01)) { S.a = S.b = 0; S.k = 1; S.t = 0; }
  if (on && !still && !st.held) { S.t += dt; if (S.k < 1) S.k = Math.min(1, S.k + dt / 2.6); else if (S.t > STAY && !gentle) { S.t = 0; S.k = 0; S.a = S.b; S.ya = S.yb; S.b = (S.b + 1) % 4; S.yb = st.yaw; M.sfx('gliss', .3); } }
  if (!on && orbs.every(q => q.o < .004)) { if (!orbs.idle) { orbs.idle = true; for (const q of orbs) { q.b.disabled = true; q.b.style.visibility = 'hidden'; } } return; } orbs.idle = false;
  const sy = Math.sin(st.yaw), cy = Math.cos(st.yaw), sp = Math.sin(st.pitch), cp = Math.cos(st.pitch), pc = E.toScreen([0, .1, 0]), pr = 1.42 * pc[3] * .5 * H, D0 = st.base * .92;
  orbs.forEach((q, i) => {
    q.w0 = on ? (q.w0 || 0) + dt : 0; const go = on && q.w0 > i * .07; q.o += ((go ? 1 : 0) - q.o) * (1 - Math.exp(-dt * (on ? 2.0 : 8)));
    const kk = clamp(S.k * 1.5 - .5 * i / N), k = kk * kk * (3 - 2 * kk); let p = seat(S.b, i, N, R, S.yb, tall); if (k < 1) { const a = seat(S.a, i, N, R, S.ya, tall), h = Math.sin(k * Math.PI); p = p.map((v, n) => a[n] + (v - a[n]) * k); const w = h * .9, c = Math.cos(w), s = Math.sin(w); p = [(p[0] * c - p[2] * s) * (1 + h * .12), p[1] + h * .5 * Math.sin(i * 2.4), (p[0] * s + p[2] * c) * (1 + h * .12)]; }
    { const o = q.o, w = (1 - o) * 2.6, c = Math.cos(w), s = Math.sin(w); p = [(p[0] * c - p[2] * s) * o, p[1] * o + Math.sin(st.time * .8 + i * 1.7) * .06, (p[0] * s + p[2] * c) * o]; } // 从小星球里转着飞出来
    // 转到小星球前面的时候，往上或者往下让一让，不挡住中间的人
    { const z = -sy * p[0] + cy * p[2], vx = cy * p[0] + sy * p[2], vy = p[1] * cp - z * sp, vd = z * cp + p[1] * sp; if (Math.abs(vy) > .4 || !q.sg) q.sg = vy > .1 ? 1 : -1; const lim = Math.sqrt(Math.max(0, 1.95 * 1.95 - vx * vx * .8)), t = vd > 0 ? clamp(vd / 1.2) * (S.b === 3 ? 1 - k : S.a === 3 ? k : 1) * q.sg * Math.max(0, lim - vy * q.sg) : 0; q.pu = (q.pu || 0) + (t - (q.pu || 0)) * (1 - Math.exp(-dt * 4)); p[0] += sy * sp * q.pu; p[1] += cp * q.pu; p[2] -= cy * sp * q.pu; }
    const l = Math.hypot(...p) || 1, nx = (cy * p[0] + sy * p[2]) / l, front = (-sy * p[0] + cy * p[2]) * cp / l + p[1] * sp / l, ny = (p[1] * cp - (-sy * p[0] + cy * p[2]) * sp) / l; p[1] += .15;
    const s = E.toScreen(p), w = st.f / s[3], px = s[0] * W, py = s[1] * H, d = Math.hypot(px - pc[0] * W, py - pc[1] * H), hid = (s[2] < pc[2] ? clamp((d - pr * .86) / (pr * .3)) : 1) * clamp((w - 1.2) / 1.2);
    if (on && !gentle && !open && hid > .8 && q.o > .15 && Math.random() < dt * (S.k < 1 || q.o < .9 ? 34 : 15)) E.sparks(s[0] + (Math.random() - .5) * .012, s[1] + (Math.random() - .5) * .02, 1, { z: s[2], speed: .10, life: 1.7, size: .013, spread: .10, color: i % 3 ? i % 3 > 1 ? [1, .55, .70] : [1, .78, .42] : [.62, .80, 1] });
    q.x = px; q.y = py; q.s = clamp(Math.pow(D0 / w, 1.1), .42, 1.4) * (.35 + .65 * q.o); const vis = clamp(q.o * 1.3) * hid * (.72 + .28 * clamp(front * .8 + .6)), off = !on || hid < .5 || q.o < .6; if (q.b.disabled !== off) q.b.disabled = off; q.b.style.visibility = vis < .02 ? 'hidden' : 'visible'; q.b.style.opacity = vis.toFixed(3); q.b.style.zIndex = Math.round(clamp(s[2] + 8, 0, 20) * 10) + 1;
    const hot = q.b.matches(':hover') || aimed === q.b; q.h = (q.h || 0) + ((hot ? 1 : 0) - (q.h || 0)) * (1 - Math.exp(-dt * 9)); const f = 1 - q.h; q.s *= 1 + .22 * q.h;
    q.b.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%) perspective(520px) rotateY(${(nx * 46 * f).toFixed(1)}deg) rotateX(${(clamp(-ny, -1, 1) * -18 * f).toFixed(1)}deg) rotate(${((q.r + Math.sin(st.time * .5 + i) * 2) * f).toFixed(2)}deg) scale(${q.s.toFixed(3)})`;
  });
}
const raw = o => { const d = o.photo && (window.PHOTOS || {})[o.photo]; return d && d.naturalWidth ? d : null; };
const LOOK = [['#ffd27a', '#ff6a8a'], ['#9fdcff', '#b07aff'], ['#ffb0d0', '#ff4a7a'], ['#ffe08a', '#5fe0a0'], ['#a8f0ff', '#5f8cff'], ['#ffc0a0', '#ff5a5a']];
/* 打开照片：直接从小照片变成大照片，画面在 reel.js 里 */
const spotOf = i => { // 这张照片在画面上的位置
  if (current === 'galaxy' && orbs[i]) { const q = orbs[i]; return { x: q.x, y: q.y, w: Math.max(30, q.b.offsetWidth * q.s), r: q.r }; }
  if (current === 'room' && framePts.length) { const k = wall.findIndex(q => q[1] === i), f = framePts[Math.max(0, k)], P = f.map(p => [p[0] * innerWidth, p[1] * innerHeight]), w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]); return { x: (P[0][0] + P[2][0]) / 2, y: (P[0][1] + P[2][1]) / 2, w: k < 0 ? w * .5 : w, r: Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]) * 57.3 }; }
  return null;
};
const reel = window.REEL({ E, st, look: i => LOOK[i % 6], show: i => later(() => photoShow(i), 350), notes, M, $, gentle, raw, aspOf: i => { const o = notes[i], d = raw(o); return !o.photo ? 0 : d ? d.naturalWidth / d.naturalHeight : orbs[i] && orbs[i].asp || .75; }, onSee: i => { found.add(i); if (orbs[i]) orbs[i].b.classList.add('found'); hint(); }, onClose: i => { document.body.classList.remove('viewing'); M.sfx('fall', .5); return spotOf(i); } });
function openCard(i) {
  if (modal() || showing) return; document.body.classList.add('viewing'); M.sfx('lift'); M.duck(.5); reel.open(i, spotOf(i) || { x: innerWidth / 2, y: innerHeight / 2, w: 60, r: 0 });
}
later(() => { if (!st.started) reel.warm(); }, 700);
$('card').addEventListener('close', () => { M.duck(.95); if (found.size >= need) Game.stamp('stars'); if (finale || found.size < need || current !== 'galaxy') return; finale = true; later(() => go('heart'), 1300); later(() => { for (const [x, y, d] of [[.2, .26, 0], [.8, .24, .6], [.5, .15, 1.3]]) E.firework(x, y, { type: 3, delay: d, a: '#ff9ab4', b: '#ff2f5e', size: 1.7 }); }, 2400); later(openLetter, 9800); });
function openLetter() { if (!modal()) { M.sfx('chime'); $('letter').showModal(); } }
{ const add = (t, c) => { const p = document.createElement('p'); p.textContent = t; if (c) p.className = c; p.style.setProperty('--i', $('letterBody').children.length); $('letterBody').append(p); }; add(herName ? `${herName}：` : '亲爱的你：', 'to'); (C.letter || []).forEach(t => add(t)); if (yourName) add(yourName, 'from'); }
document.querySelectorAll('dialog').forEach(d => { d.querySelector('.close').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }); });

/* ---------- 烟花秀：3、2、1，然后满天烟花 ---------- */
E.onBoom = (k, s) => { const x = clamp(s.pan, -1, 1) * .8; if (k === 'up') M.sfx('up', 1, x); else { M.sfx('boom', .35 + s.size * .16, x); st.beat = 1; } };
let showTok = 0, spaceShow = false; const cap = (t = '') => { const c = $('cap'); c.classList.toggle('on', !!t); if (t) c.textContent = t; };
function endShow(done) { if (!showing) return; showTok++; showing = st.busy = false; cap(); if (E.ps.on) E.ps.close(1.4); if (done) Game.stamp('show'); document.body.classList.remove('show'); st.lanternTo = undefined; if (spaceShow) { spaceShow = false; direct('galaxy', 0); return; } current = ''; go('lake'); }
const sky = (x, y, type, delay = 0, o = {}) => { if (!gentle) E.firework(x, y, { type, delay, ...o }); }, PINK = { a: '#ff9ab4', b: '#ff2f5e', size: 1.5 };
/* 3D 粒子照片烟花：烟花炸开，光点聚成立体照片；照片再炸开，变成下一张。在星河里就在星河里放，别的地方去冰湖上空放 */
async function photoShow(first = 0) {
  if (showing || !st.started || st.growing || modal() || Game.on) return; let list = notes.map((o, i) => [raw(o), o.text, i]).filter(q => q[0]); if (!list.length) { toast('还没有照片，先看烟花秀'); return show(); } { const k = Math.max(0, list.findIndex(q => q[2] === first)); list = list.slice(k).concat(list.slice(0, k)); }
  showing = st.busy = true; const tok = ++showTok, live1 = () => tok === showTok, wait = s => new Promise(r => later(() => { if (live1()) r(); }, s * 1000)), P = E.ps, tall = st.aspect < .8, big = tall ? 1.62 : 2.35, space = spaceShow = current === 'galaxy' && st.place === 'world', where = space ? { screen: [.5, tall ? .42 : .43], h: tall ? .50 : .64, maxW: .86 } : { at: [0, tall ? 2.7 : 2.55, -2.5], big };
  st.wish = -1; stopAuto(); document.body.classList.add('show'); if (space) direct('galaxy', 0); else { if (st.place !== 'lake') { E.cut(true); st.place = 'lake'; } current = ''; E.morph('lake', { quiet: true, time: .6 }); mark('lake'); direct('photo', 0, true); st.dense = .85; st.lanternTo = 1; } M.sfx('whoosh', .6); P.warm(list.map(q => q[0]));
  await wait(1.3);
  for (let i = 0; i < list.length; i++) { const [im, text, n] = list[i], col = LOOK[n % 6];
    if (!i) { P.open({ ...where, form: 0, amp: gentle ? 0 : .34, colors: col }); M.sfx('up', 1); await wait(1.15); P.to(1, { dur: .12 }); M.sfx('boom', 1.1); M.sfx('chime'); st.beat = 1; await wait(.8); }
    else if (!gentle) { P.to(1, { dur: .5, colors: col }); M.sfx('boom', .7); st.beat = 1; sky(i % 2 ? .15 : .85, .24, i % 3 ? 5 : 3, .1, i % 3 ? {} : PINK); await wait(.95); }
    if (!P.to(2, { img: im, dur: gentle ? .8 : 1.6, colors: col })) { P.close(1); break; } M.sfx('gliss', .5); await wait(1.4); M.sfx('chime', .7); cap(text); sky(.13, .22, [5, 9, 6][i % 3], .1, { size: 1.3 }); sky(.87, .22, [5, 9, 6][i % 3], .5, { size: 1.3 }); await wait(2.9); cap(); }
  P.to(3, { dur: 1.4, colors: ['#ff9ab4', '#ff2f5e'] }); M.sfx('gliss'); await wait(1.7); M.sfx('heart', .8); st.beat = 1.2; for (let k = 0; k < 6; k++) sky(.1 + (k % 2) * .8 + (k > 3 ? (k % 2 ? -.1 : .1) : 0), .16 + .08 * (k % 3), 3, k * .28, PINK); await wait(2.3);
  P.close(2.4); M.sfx('boom', 1); if (!space) { current = ''; E.morph('text', { time: 1.5, turb: .5, swirl: 2 }); direct('finale', 0); st.dense = .85; } if (!gentle) { if (!space) E.blast([0, .3, 0], 11); for (let k = 0; k < 12; k++) sky(.12 + .76 * ((k * .382) % 1), .12 + .16 * ((k * .618) % 1), [5, 8, 3, 6, 10, 1][k % 6], .3 + k * .38, k % 6 === 2 ? PINK : {}); } await wait(gentle ? 4 : space ? 6 : 8.5); endShow(true);
}
function show() {
  if (showing || !st.started || st.growing || modal() || Game.on) return; showing = st.busy = true; const tok = ++showTok, L = (f, ms) => later(() => { if (tok === showTok) f(); }, ms); st.wish = -1; if (st.place !== 'lake') { E.cut(true); st.place = 'lake'; } stopAuto(); document.body.classList.add('show'); direct('count', 0, true);
  const ph = [], PT0 = 6.6, tall = st.aspect < 1, ex = ph.length ? ph.length * PT0 + 1.7 : 0; ph.forEach((im, i) => { const c = [['#ffd27a', '#ff6a8a'], ['#9fdcff', '#7a7dff'], ['#ffb0d0', '#ff4a7a']][i % 3]; L(() => { E.photo(im, { at: tall ? [0, 2.6, -2.5] : [0, 2.45, -2.5], size: tall ? 3.5 : 4.5, a: c[0], b: c[1], hold: 3 }); for (let k = 0; k < 4; k++) E.firework(.5 + (k % 2 ? 1 : -1) * (.32 + .10 * Math.random()), .14 + .16 * Math.random(), { delay: 1.5 + k * .9, type: [5, 0, 7, 6][(k + i) % 4], size: 1.1 }); }, 5400 + i * PT0 * 1000); }); if (ph.length) L(() => { current = ''; E.morph('lake', { quiet: true, time: .6 }); direct('photo', 0); st.dense = .85; st.lanternTo = 1; }, 4150);
  ['n3', 'n2', 'n1'].forEach((n, i) => L(() => { E.morph(n, { time: .45, turb: .08, swirl: .5, stiff: 4 }); M.sfx('tick'); st.beat = 1; }, i * 1350));
  L(() => { current = ''; E.morph('text', { time: 1.3, turb: .5, swirl: 2 }); E.blast([0, .3, 0], 13); st.dense = .85; st.flash = .3; st.ab = .2; direct('finale', 0); st.lanternTo = 1; M.sfx('boom', 1); M.sfx('chime'); mark('text'); }, 4150 + ex * 1000);
  const list = [[.16, .30, 0], [.84, .28, .25], [.32, .18, .9], [.68, .16, 1.1], [.10, .22, 1.9], [.90, .20, 2.0], [.5, .12, 2.7, 1], [.25, .25, 3.5], [.75, .25, 3.6], [.14, .18, 4.4, 2], [.86, .18, 4.5, 2], [.28, .26, 5.6, 3], [.72, .26, 5.8, 3], [.5, .14, 6.6, 3], [.08, .3, 7.5, 1], [.92, .3, 7.5, 1], [.35, .15, 7.8, 4], [.65, .15, 7.9, 4], [.2, .2, 8.8, 7], [.8, .2, 8.9, 7], [.5, .10, 9.7, 5], [.26, .14, 10.0, 5], [.74, .14, 10.1, 5], [.12, .24, 11.2, 6], [.88, .24, 11.3, 6], [.5, .16, 11.9, 6], [.3, .2, 12.8, 5], [.7, .2, 12.9, 5], [.5, .1, 13.3, 5]];
  if (!gentle) list.forEach(([x, y, d, t]) => L(() => E.firework(x, y, { type: t, ...(t === 3 ? { a: '#ff9ab4', b: '#ff2f5e', size: 1.5 } : {}) }), 4300 + (ex + d) * 1000));
  L(() => { endShow(true); }, gentle ? 9000 : 20500 + ex * 1000);
}

/* ---------- 镜头：像拍电影一样，一个镜头接一个镜头 ---------- */
// 每个镜头有起点 a 和终点 b，慢慢移动；t 秒数；close 表示特写（先藏起标题）
const K = (yaw, pitch, dist, look, x = {}) => ({ yaw, pitch, dist, look, ...x });
const SHOTS = {
  lake: [
    { t: 12, a: K(-.10, .16, 1.02, [0, .75, 0]), b: K(.06, .09, .86, [0, .1, 0]) },
    { t: 12, close: 1, follow: 'skate', a: K(.35, .10, .46, [0, 1.15, 0], { aper: 1.3 }), b: K(-.25, .07, .34, [0, 1.35, 0], { aper: 1.3 }) },
    { t: 11, close: 1, a: K(-.30, .05, .74, [-1.2, -.1, 0]), b: K(.10, .02, 1.0, [.3, 1.5, 0]) },
    { t: 11, close: 1, follow: 'skate', a: K(-.5, .32, .62, [0, .4, 0]), b: K(.15, .16, .50, [0, .8, 0]) },
    { t: 11, close: 1, a: K(.34, .10, .86, [-3.2, -.3, -3.5], { aper: 1.2 }), b: K(.02, .07, .98, [.6, .1, -2], { aper: 1 }) }
  ],
  wish: [{ t: 26, close: 1, follow: 'wish', a: K(-.10, .02, .38, [0, .25, 0], { aper: 1 }), b: K(.22, -.06, .74, [0, .3, 0], { aper: .6 }) }],
  room: [
    { t: 16, a: K(.13, .13, .90, [0, .06, -1]), b: K(-.07, .10, .76, [0, -.02, -1]) },
    { t: 11, close: 1, a: K(.40, .08, .36, [-2.4, -.75, .2], { aper: 1 }), b: K(.16, .06, .28, [-2.43, -.55, .2], { aper: 1 }) },
    { t: 10, close: 1, a: K(-.20, .22, .36, [.3, -1.6, .9], { aper: 1.1 }), b: K(.16, .16, .30, [.4, -1.65, .9], { aper: 1.1 }) },
    { t: 10, close: 1, a: K(.22, .05, .42, [2.3, -.3, -2.6], { aper: .9 }), b: K(-.10, .04, .30, [2.45, -.1, -2.6], { aper: .9 }) },
    { t: 9, close: 1, a: K(-.20, .04, .36, [3.9, .9, -3], { aper: 1 }), b: K(-.05, .06, .34, [3.6, .1, -2.4], { aper: 1 }) },
    { t: 10, close: 1, a: K(-.30, .08, .34, [2.2, -1.1, -.4], { aper: 1.4 }), b: K(-.10, .08, .46, [3.0, -.6, -1.2], { aper: 1.2 }) },
    { t: 10, close: 1, a: K(.32, .05, .44, [-3.4, .15, -3], { aper: 1.2 }), b: K(.05, .03, .50, [-.6, 1.35, -3], { aper: 1 }) }
  ],
  tree: [
    { t: 11, a: K(-.16, .05, 1.12, [0, .30, 0]), b: K(.10, .035, .98, [0, .22, 0]) },
    { t: 10, close: 1, a: K(.38, .03, .40, [0, -1.15, 0], { aper: 1.5 }), b: K(-.18, .05, .37, [0, 2.05, 0], { aper: 1.3 }) },
    { t: 9, close: 1, a: K(-.42, .07, .34, [-1.3, -1.55, 1.3], { aper: 2 }), b: K(.06, .05, .34, [1.3, -1.5, 1.3], { aper: 2 }) },
    { t: 13, close: 1, follow: 'train', a: K(.75, .07, .27, [0, .02, 0], { aper: 1.7 }), b: K(-.35, .16, .40, [0, .25, 0], { aper: 1.4 }) },
    { t: 11, sleigh: 1, a: K(.14, .02, 1.05, [0, .95, 0]), b: K(-.10, .02, .92, [0, .85, 0]) },
    { t: 8, close: 1, a: K(-.30, .06, .44, [4.0, -1.25, .9], { aper: 1.5 }), b: K(-.05, .04, .36, [4.1, -1.1, .9], { aper: 1.5 }) },
    { t: 9, close: 1, a: K(.32, .10, .25, [.55, -.55, 1.3], { aper: 2.2 }), b: K(-.12, .04, .27, [-.45, .25, 1.0], { aper: 2.2 }) },
    { t: 12, close: 1, a: K(.34, .46, 1.22, [0, -.1, 0]), b: K(0, .08, 1.0, [0, .25, 0]) }
  ],
  galaxy: [{ t: 17, a: K(-.30, .24, 1.12, [0, .15, 0]), b: K(.16, .12, .98, [0, .15, 0]) }, { t: 17, a: K(.50, .44, 1.14, [0, .05, 0]), b: K(.10, .18, 1.0, [0, .15, 0]) }],
  heart: [{ t: 10, a: K(-.26, .07, 1.06, [0, .0, 0]), b: K(.12, .04, .90, [0, .0, 0]) }, { t: 9, close: 1, a: K(.28, .06, .40, [0, -1.15, .7], { aper: 1.3 }), b: K(-.10, .04, .34, [0, -.95, .7], { aper: 1.3 }) }, { t: 9, close: 1, a: K(-.35, .04, .40, [-1.7, 1.2, 0], { aper: 1.6 }), b: K(.10, .03, .46, [.4, .8, 0], { aper: 1.3 }) }],
  rose: [{ t: 10, a: K(-.32, .22, .92, [0, -.35, 0]), b: K(.12, .16, .72, [0, -.30, 0]) }, { t: 10, close: 1, a: K(.42, .42, .32, [.2, .75, .5], { aper: 1.8 }), b: K(-.18, .28, .28, [-.15, .60, .7], { aper: 1.8 }) }, { t: 9, close: 1, a: K(-.30, .12, .40, [-.6, -1.4, .7], { aper: 1.5 }), b: K(.05, .16, .56, [0, -.7, .3], { aper: 1.2 }) }],
  globe: [
    { t: 9, a: K(-.26, .10, .96, [0, -.35, 0]), b: K(.05, .07, .58, [0, -.45, .1]) },
    { t: 10, close: 1, a: K(-.30, .07, .32, [.05, -.55, .7], { aper: 1.2 }), b: K(.16, .05, .24, [.12, -.32, .8], { aper: 1.2 }) },
    { t: 9, close: 1, a: K(.42, .12, .34, [-.75, -.80, .4], { aper: 1.4 }), b: K(-.10, .08, .36, [.65, -.70, .4], { aper: 1.4 }) },
    { t: 10, a: K(.30, .30, .66, [0, -.5, 0]), b: K(-.06, .10, .98, [0, -.30, 0]) }
  ],
  snow: [{ t: 9, a: K(-.34, .04, 1.0, [0, .25, 0]), b: K(.14, .03, .92, [0, .10, 0]) }, { t: 9, close: 1, a: K(.38, .06, .40, [.1, .3, 0], { aper: 1.4 }), b: K(-.05, .04, .52, [0, .15, 0], { aper: 1.2 }) }, { t: 9, close: 1, a: K(-.32, .02, .34, [-1.3, -1.2, .3], { aper: 1.6 }), b: K(.08, .04, .36, [.7, -1.6, .3], { aper: 1.6 }) }],
  text: [{ t: 10, a: K(-.30, .05, 1.10, [0, .1, 0]), b: K(.12, .03, .98, [0, .15, 0]) }, { t: 10, a: K(.32, .18, 1.0, [0, .1, 0]), b: K(-.06, .05, 1.04, [0, .15, 0]) }],
  g_catch: [{ t: 999, close: 1, a: K(0, .05, 1.0, [0, .35, 0], { aper: .25 }), b: K(0, .05, 1.0, [0, .35, 0], { aper: .25 }) }],
  g_snow: [{ t: 999, close: 1, a: K(0, .17, .95, [0, -.55, 0], { aper: .2 }), b: K(0, .17, .95, [0, -.55, 0], { aper: .2 }) }],
  g_deco: [{ t: 999, close: 1, a: K(0, .05, .93, [0, .02, 0], { aper: .3 }), b: K(0, .05, .93, [0, .02, 0], { aper: .3 }) }],
  count: [{ t: 99, a: K(0, .03, 1.02, [0, 1.15, 0]), b: K(0, .03, .92, [0, 1.2, 0]) }],
  photo: [{ t: 40, a: K(-.20, .03, 1.08, [0, 1.35, 0]), b: K(.20, -.02, .92, [0, 1.7, 0]) }],
  finale: [{ t: 9, a: K(-.12, .02, .98, [0, 1.15, 0]), b: K(.08, .01, 1.10, [0, 1.35, 0]) }, { t: 9, a: K(.14, .07, 1.16, [0, 1.3, 0]), b: K(-.06, .02, 1.02, [0, 1.15, 0]) }]
};
const cine = { f: 'tree', i: 0, t: 0, T: 1, w: 1 }; let freeT = 0, busyT = -1e9;
const lerp = (a, b, u) => a + (b - a) * u;
/* ---------- 小屋里：绕着屋子中间转，跟别的场景一样拖；镜头一直在屋里，不会穿墙 ---------- */
const RM = { on: false, keys: {}, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, px: 0, py: 0, pz: 0, D: 6, DT: 6, R: 6, vx: 0, vz: 0, spin: 0, goal: null, fly: null, pinch: 0 }, EYE = -.18, UP = { x: 0, y: 0 }, HOMEP = [0, -.62, 2.35]; window.Walk = RM;
const wrap = a => a - Math.round(a / TAU) * TAU, sm01 = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function startWalk() {
  if (RM.on) return; const d = st.dist * st.zoom, y = wrap(st.yaw), far = d > 6.4; Object.assign(RM, { on: true, yaw: y, pitch: st.pitch, pt: st.pitch, py0: st.pitch, px: st.look[0], py: st.look[1], pz: st.look[2], D: d, DT: far ? 6.4 : Math.max(1.6, d), R: d * Math.cos(st.pitch), vx: 0, vz: 0, spin: 0, goal: null, fly: null, home: far, pinch: 0, up: st.shift[1], f: st.f / 2.75, lift: 0 });
  st.free = true; st.pitchTo = st.pitch; st.yaw = y; st.yawV = 0; st.zoomTo = 1; document.body.classList.remove('closeup'); rigWalk(1);
}
function endWalk() { if (!RM.on) return; RM.on = false; RM.keys = {}; st.rig = null; }
// 从中心点往后退，退到墙边就停；快碰到圣诞树、沙发时抬高一点
function rigWalk(k) {
  const s = Math.sin(RM.yaw), c = Math.cos(RM.yaw), cp = Math.cos(RM.pitch); let R = RM.D * cp, far = 1e9; const dx = -s, dz = c, X = 4.25, Z0 = -1.75, Z1 = 7.75;
  if (Math.abs(dx) > 1e-4) far = Math.min(far, ((dx > 0 ? X : -X) - RM.px) / dx); if (Math.abs(dz) > 1e-4) far = Math.min(far, ((dz > 0 ? Z1 : Z0) - RM.pz) / dz); far = Math.max(.35, far);
  { const [tx, tz, tr] = [3.75, -1.75, 1.35], ax = RM.px - tx, az = RM.pz - tz, b = ax * dx + az * dz, q = b * b - (ax * ax + az * az - tr * tr); if (q > 0 && b < 0) far = Math.min(far, Math.max(.5, -b - Math.sqrt(q))); }
  if (RM.home && RM.R > far) far = RM.R + (far - RM.R) * k; const Rt = Math.min(R, far); RM.R = Rt < RM.R || k === 1 ? RM.R + (Rt - RM.R) * Math.max(k, Math.min(1, k * 1.5)) : RM.R + (Rt - RM.R) * k; R = RM.R;
  const x = RM.px + dx * R, z = RM.pz + dz * R; let y = RM.py + Math.tan(RM.pitch) * R, lo = -1.85; for (const [ox, oz, r, top] of [[-2.58, -.05, 1.35, .62], [3.28, .72, .9, -.2], [4.62, .72, .7, -.4], [.25, 1.05, .8, -1.3], [4.7, 2.5, .8, -1.0], [4.7, 4.1, .9, -1.0], [4.7, 5.7, .8, -1.0], [-4.7, 3.7, 1.2, -.3], [-3.75, 3.7, .6, -.6]]) lo = Math.max(lo, -1.85 + (top + 1.85) * (1 - sm01(r, r + 1.1, Math.hypot(x - ox, z - oz)))); y = clamp(Math.max(y, lo), -1.85, 2.35);
  RM.x = x; RM.y = y; RM.z = z; const g = st.rig || (st.rig = {}), dist = Math.max(.3, Math.hypot(R, y - RM.py)); g.yaw = RM.yaw; g.pitch = Math.atan2(y - RM.py, R); g.dist = dist; g.f = RM.f; g.aper = .26; g.focus = dist; g.up = RM.up; g.look = [RM.px, RM.py, RM.pz];
}
const poseOf = g => { if (g.px !== undefined) return g; const D = g.D || 3.3, cp = Math.cos(g.pitch); return { px: g.x + Math.sin(g.yaw) * cp * D, py: g.y - Math.sin(g.pitch) * D, pz: g.z - Math.cos(g.yaw) * cp * D, D, yaw: g.yaw, pitch: g.pitch }; };
const pivot = () => { RM.px = clamp(RM.px, -4.4, 4.4); RM.py = clamp(RM.py, -2.0, 1.9); RM.pz = clamp(RM.pz, -3.0, 7.6); };
function walkStep(dt) {
  if (!RM.on) return; if (current !== 'room' || Game.on || showing) return endWalk(); dt = Math.min(dt, .05); const ease = k => 1 - Math.exp(-dt * k), K = RM.keys, G = st.rig;
  const vy = G.v || 0, zt = G.z || 1, dy = wrap((G.dy || 0) - (st.held ? 0 : vy) * dt); G.dy = G.v = 0; G.z = 1; if (Math.abs(dy) > 1e-5) { RM.fly = null; RM.yaw += dy * .85; } if (Math.abs(vy) > .01 && !ptrs.size) RM.spin = vy * .7; if (ptrs.size) { st.yawV = vy; RM.spin = 0; } RM.yaw += RM.spin * dt; RM.spin *= Math.exp(-dt * 3.2);
  const dp = st.pitchTo - RM.py0; if (Math.abs(dp) > 1e-5) { RM.fly = null; RM.pt = clamp(RM.pt + dp * .8, -.16, 1.05); } st.pitchTo = RM.py0 = .2;
  // 滚轮、双指：对着鼠标指的地方走近，或者退远
  const two = ptrs.size === 2 || !!zoomD; let zk = 1; if (two) { const l = Math.log(zt); if (zt !== 1) { zk = Math.exp(l - RM.pinch); RM.pinch = l; } } else { RM.pinch = 0; if (Math.abs(zt - 1) > 1e-4) zk = zt; } st.zoomTo = st.zoom = 1;
  if (zk !== 1) { RM.fly = RM.goal = null; const D0 = RM.DT; RM.DT = clamp(D0 * zk, .9, 8); if (RM.DT < D0) { const p = two ? null : E.toWorld(E.toView((UP.x + 1) / 2, UP.y, 0)); if (p) { const m = 1 - RM.DT / D0; RM.goal = [clamp(RM.px + (p[0] - RM.px) * m, -4.4, 4.4), clamp(RM.pz + (p[2] - RM.pz) * m, -3, 7.6), 0, clamp(RM.py + (p[1] - RM.py) * m, -2, 1.9)]; } } else if (RM.DT > 5.4) RM.home = true; if (D0 * zk < .9) { RM.px += Math.sin(RM.yaw) * .10; RM.pz -= Math.cos(RM.yaw) * .10; } freeT = REST; }
  const f = (K.w ? 1 : 0) - (K.s ? 1 : 0), r = (K.d ? 1 : 0) - (K.a ? 1 : 0), q = (K.e ? 1 : 0) - (K.q ? 1 : 0); let tx = 0, tz = 0; if (f || r) { RM.fly = RM.goal = null; RM.home = false; if (RM.DT > 4) RM.DT = 4; const n = (K.shift ? 5.2 : 3.2) / Math.hypot(f, r), s = Math.sin(RM.yaw), c = Math.cos(RM.yaw); tx = (s * f + c * r) * n; tz = (-c * f + s * r) * n; freeT = REST; } if (q) { RM.fly = null; RM.home = false; RM.py += q * 1.6 * dt; freeT = REST; }
  RM.vx += (tx - RM.vx) * ease(7); RM.vz += (tz - RM.vz) * ease(7); RM.px += RM.vx * dt; RM.pz += RM.vz * dt;
  if (RM.fly) { const g = RM.fly, k = ease(2.8); RM.home = false; for (const n of ['px', 'py', 'pz', 'yaw']) RM[n] += (g[n] - RM[n]) * k; RM.DT = g.D; RM.pt = g.pitch; RM.vx = RM.vz = 0; if (Math.hypot(g.px - RM.px, g.pz - RM.pz) + Math.abs(g.yaw - RM.yaw) < .02) RM.fly = null; }
  else if (RM.goal) { const g = RM.goal, k = ease(5); RM.home = false; RM.px += (g[0] - RM.px) * k; RM.pz += (g[1] - RM.pz) * k; RM.py += ((g[3] ?? -.9) - RM.py) * k; if (Math.hypot(g[0] - RM.px, g[1] - RM.pz) < .01) RM.goal = null; }
  else if (RM.home) { const k = ease(2.2); RM.px += (HOMEP[0] - RM.px) * k; RM.py += (HOMEP[1] - RM.py) * k; RM.pz += (HOMEP[2] - RM.pz) * k; if (Math.hypot(RM.px - HOMEP[0], RM.pz - HOMEP[2]) < .01) RM.home = false; }
  pivot(); RM.D += (RM.DT - RM.D) * ease(6); RM.pitch += (RM.pt - RM.pitch) * ease(14); RM.up += -RM.up * ease(2.4); RM.f += (.80 - RM.f) * ease(2.4); rigWalk(ease(9)); st.yaw = RM.yaw;
}
// 双击地板：走到那里
function walkTo(x, y) { takeOver(); if (!RM.on) return; const p = E.toWorld(E.toView(x, y, 0)), d = [p[0] - RM.x, p[1] - RM.y, p[2] - RM.z], t = d[1] < -.01 ? (-2.32 - RM.y) / d[1] : 1e9, m = Math.min(t, 9 / Math.max(.01, Math.hypot(d[0], d[2]))); RM.fly = null; RM.goal = [clamp(RM.x + d[0] * m, -4.2, 4.2), clamp(RM.z + d[2] * m, -2.4, 7.2), 0, -.9]; RM.DT = Math.min(RM.DT, 3.6); M.sfx('step', .7); E.sparks(x, y, 30, { speed: .7, life: 1, size: .012, color: [1, .82, .45] }); }
// 所有场景：右键（或两指）拖动平移，W A S D 走，Q E 升降，滚轮远近
const REST = 180, camKey = k => k.length === 1 && 'wasdqe'.includes(k), reach = () => current === 'globe' ? [2.4, 5.6] : [7, 3.4];
const zoomLim = v => { const n = reach()[1]; return clamp(v, Math.min(1, n / st.dist), Math.max(1.15, 25 / st.dist)); };
function slide(mx, my, mz) { const R = reach()[0], p = st.panTo, L = st.look.map((v, i) => v - st.pan[i]); p[0] += mx; p[1] += my; p[2] += mz; const X = L[0] + p[0], Z = L[2] + p[2], d = Math.hypot(X, Z), k = d > R ? Math.max(R, Math.hypot(L[0], L[2])) / d : 1; if (k < 1) { p[0] = X * k - L[0]; p[2] = Z * k - L[2]; } p[1] = clamp(L[1] + p[1], -1.6, 5) - L[1]; }
function panBy(dx, dy) { // 抓着画面拖：手指到哪，画面到哪
  if (!st.free) return; freeT = REST; const room = RM.on, D = room ? Math.max(1.6, RM.R) : st.dist * st.zoom, k = 2 * D / (st.f * innerHeight), a = st.yaw, c = Math.cos(a), s = Math.sin(a), p = Math.sin(st.pitch), X = -dx * k, Y = dy * k;
  if (room) { RM.fly = RM.goal = null; RM.home = false; RM.px += c * X; RM.pz += s * X; RM.py += Y; return; } slide(c * X + p * s * Y, Math.cos(st.pitch) * Y, s * X - p * c * Y);
}
const KV = [0, 0, 0];
function flyStep(dt) {
  if (!st.free || RM.on || Game.on || showing || !st.started) { KV[0] = KV[1] = KV[2] = 0; st.floorY = null; if (!RM.on && (Game.on || showing)) RM.keys = {}; return; } dt = Math.min(dt, .05); const K = RM.keys, sp = (K.shift ? 1.9 : 1) * clamp(st.dist * st.zoom * .42, 1.8, 5), e = 1 - Math.exp(-dt * 7), T = [(K.d ? 1 : 0) - (K.a ? 1 : 0), (K.e ? 1 : 0) - (K.q ? 1 : 0), (K.w ? 1 : 0) - (K.s ? 1 : 0)];
  for (let i = 0; i < 3; i++) KV[i] += (T[i] * sp - KV[i]) * e; if (Math.hypot(...KV) > .02) { freeT = REST; const c = Math.cos(st.yaw), s = Math.sin(st.yaw); slide((c * KV[0] + s * KV[2]) * dt, KV[1] * dt, (s * KV[0] - c * KV[2]) * dt); }
  const d = st.dist * st.zoom * Math.cos(st.pitch); st.floorY = current === 'galaxy' ? -99 : World.floorAt(st.look[0] - Math.sin(st.yaw) * d, st.look[2] + Math.cos(st.yaw) * d) + .55;
}
// 回到最好看的角度
function homeView() { if (!st.started || st.growing || showing || Game.on) return; freeT = 0; busyT = -1e9; st.zoomTo = 1; st.yawV = 0; direct(current, 0); M.sfx('tick', .7); }

const WIDE = { lake: 1.24, rose: 1.12, snow: 1.13, heart: 1.04 }; // 竖屏时站远一点，两个人不会被切到外面
function aim(u) { // 两个机位之间匀速移动，起停很轻
  const s = SHOTS[cine.f][cine.i], e = lerp(u, u * u * (3 - 2 * u), .6), a = s.a, b = s.b, tall = st.aspect < 1, g = (k, d) => lerp(a[k] ?? d, b[k] ?? d, e);
  let dist = g('dist', 1), look = a.look.map((x, i) => lerp(x, b.look[i], e)); if (cine.f[1] === '_') { if (tall) { dist = cine.f === 'g_deco' ? .88 : .9; look = [0, cine.f === 'g_deco' ? .2 : cine.f === 'g_catch' ? .35 : -.3, 0]; } } else if (tall && s.close) dist *= .82; else if (tall && WIDE[cine.f]) { dist *= WIDE[cine.f]; } else if (tall && cine.f === 'tree') { dist *= 1.12; look[1] -= .50; } else if (tall && (cine.f === 'text' || cine.f === 'finale')) dist = Math.max(1, dist);
  let yaw = g('yaw', 0); if (s.follow) { const G = World.groups(), p = s.follow === 'skate' ? G.skate.p : s.follow === 'wish' ? World.wishAt() : World.train().at; if (p) { look = look.map((x, i) => x + p[i]); if (s.follow === 'train') yaw += Math.atan2(-p[0], p[2]); } }
  if (tall && cine.f === 'room' && !cine.i) { look[0] -= 1.15; dist *= 1.12; }
  return { yaw, pitch: g('pitch', .06), dist, look, aper: g('aper', .8), f: g('f', 1) };
}
function direct(f, i, cut) { // cut：剪辑到新镜头（画面淡入淡出）；否则镜头自己移动过去
  if (!SHOTS[f]) return; endWalk(); E.unwind(); const n = SHOTS[f].length; cine.f = f; cine.i = i % n; const s = SHOTS[f][cine.i]; cine.t = 0; cine.T = s.t; st.free = false; cine.w = cut ? 9 : .5;
  if (cut) { E.cut(); E.place(aim(0)); } document.body.classList.toggle('closeup', !!s.close); if (s.sleigh) flySleigh(); if (s.follow === 'train') later(() => M.sfx('train'), 900);
}
// 用户自己转动画面时，镜头听用户的；停手一会儿再继续
// 星河在太空里，上下左右都能转一整圈；别的场景有地面，不能钻到地下
const plim = v => current === 'galaxy' && !Game.on ? v : clamp(v, -.3, 1.3);
function takeOver() { if (Game.on && Game.on !== 'deco') return; freeT = REST; if (st.free || !st.started || st.growing || showing) return; st.free = true; st.pitchTo = clamp(st.pitch, -.3, 1.3); if (current === 'room' && !Game.on) return startWalk(); if (Game.on) E.camera({ dist: st.aspect < 1 ? .88 : .93, pitch: st.pitch, look: [0, st.aspect < 1 ? .2 : .1, 0], aper: .7, w: 1.6 }); else E.camera({ dist: clamp(st.dist / st.base, { rose: .85, text: 1 }[current] || .66, 1.25), pitch: st.pitch, look: st.look.map((v, i) => clamp(v, i === 1 ? -1.4 : -6, i === 1 ? 3 : 6)), f: clamp(st.f / 2.75, .85, 1.2), aper: .6, w: 2.6 }); document.body.classList.remove('closeup'); }
/* 开场的镜头：跟着光飞进来 → 低头看雪地上的光阵 → 跟着枝条往上 → 退后看装饰转着飞下来 → 跟着光冲上树顶。前面的数字是时刻：0–1 是光在飞，1–2 是树在长 */
const INTRO = [[0, K(-1.10, .10, 1.18, [0, .45, 0])], [.30, K(-1.09, .10, 1.12, [0, .15, 0])], [1, K(-.98, .30, .68, [0, -1.55, 0])], [1.07, K(-.88, .16, .86, [0, -.85, 0])], [1.18, K(-.62, -.03, 1.02, [0, .62, 0])], [1.28, K(-.36, .00, .96, [0, .45, 0])], [1.345, K(-.12, .17, .54, [0, -1.35, 0])], [1.45, K(.20, .11, .54, [0, .40, 0])], [1.54, K(.46, .04, .66, [0, 1.75, 0])], [1.62, K(.50, .04, .92, [0, .70, 0])], [1.72, K(.30, .05, .90, [0, .35, 0])], [1.84, K(-.02, .10, .66, [0, -.35, 0])], [1.93, K(-.18, .03, .66, [0, 1.00, 0])], [2, K(-.20, -.03, .74, [0, 1.80, 0])]], TALL = [[0, K(-1.10, .12, 1.24, [0, .45, 0])], [.30, K(-1.09, .20, 1.34, [0, -.25, 0])], [.62, K(-1.05, .40, 1.42, [0, -1.25, 0])], [1, K(-.98, .50, 1.22, [0, -1.75, 0])], [1.07, K(-.88, .30, 1.20, [0, -1.0, 0])], [1.18, K(-.62, .02, 1.22, [0, .35, 0])], ...INTRO.slice(6)]; st.yaw0 = 0; // 竖着的手机：先站高一点、远一点，看得到整个圆
function introAt(t) { // 经过每个机位的光滑曲线，中间不会停
  const L = st.aspect < 1 ? TALL : INTRO; let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, p] = L[i], [b, q] = L[i + 1], h = b - a, x = clamp((t - a) / h), m = (k, f) => k <= 0 || k >= L.length - 1 ? 0 : (f(L[k + 1][1]) - f(L[k - 1][1])) / (L[k + 1][0] - L[k - 1][0]), H = f => { const x2 = x * x, x3 = x2 * x; return f(p) * (2 * x3 - 3 * x2 + 1) + m(i, f) * h * (x3 - 2 * x2 + x) + f(q) * (3 * x2 - 2 * x3) + m(i + 1, f) * h * (x3 - x2); };
  return { yaw: H(s => s.yaw), pitch: H(s => s.pitch), dist: H(s => s.dist), look: [0, H(s => s.look[1]), 0] };
}
function directorStep(dt) {
  if (!st.started || st.adv || Game.on === 'adv' || modal()) return; // 冒险有自己的镜头，主页的自动运镜要停下，不然走着走着会切镜头
  if (st.growing) { const c = introAt(st.hold ? clamp(birth.t / LAND) : 1 + clamp(st.growT)), f = st.hold && birth.t > 0 ? smooth01(birth.t / 1.4) * (1 - smooth01(birth.t / LAND * 1.6 - .6)) : 0; E.camera({ yaw: gentle ? 0 : st.yaw0 + c.yaw, pitch: c.pitch, dist: c.dist, look: [st.orb[0] * .16 * f, c.look[1], st.orb[2] * .16 * f], aper: st.hold ? 1.5 : .9, w: 2.3 }); return; }
  if (usStep()) return;
  if (freeT > 0) { if (!ptrs.size && !live.length) freeT -= dt; if (freeT <= 0) { st.zoomTo = 1; if (Game.on) freeT = .5; else direct(SHOTS[current] ? current : 'tree', 0); } return; }
  cine.t += dt; cine.w = Math.min(9, cine.w * Math.exp(dt * .55)); if (cine.t >= cine.T && cine.f !== 'count') { if (cine.f === 'wish') { document.body.classList.remove('wishing'); direct('lake', 0, true); } else if (gentle || Game.on || showing) cine.t = cine.T; else if (performance.now() - busyT < 9000) cine.t = cine.T; else direct(cine.f, cine.i + 1, true); }
  E.camera({ ...aim(clamp(cine.t / cine.T)), w: cine.w });
}
let sleighT = -99; function flySleigh() { if (st.sleigh >= 0 || st.time - sleighT < 30) return; sleighT = st.time; st.sleigh = 0; later(() => M.sfx('bells'), 1200); }

/* ---------- 自动演出 ---------- */
const PLAY = [['tree', 55], ['lake', 44], ['room', 42], ['globe', 28], ['heart', 14], ['rose', 18], ['galaxy', 16], ['snow', 12], ['text', 16]];
const auto = { on: false, i: 0, t: 0, fire: 0, since: 0, move: 0, idle: 0 };
function startAuto() { if (auto.on || Game.on || showing || !st.started || st.growing || modal()) return; auto.on = true; auto.since = performance.now(); auto.move = 0; auto.i = Math.max(0, PLAY.findIndex(p => p[0] === current)); auto.t = 2.5; auto.fire = 6; auto.theme = theme; document.body.classList.add('auto'); if (document.activeElement) document.activeElement.blur(); }
function stopAuto() { auto.idle = 0; if (!auto.on) return; auto.on = false; document.body.classList.remove('auto'); E.theme(E.names[theme]); wake(); }
function autoStep(dt) {
  if (!auto.on) { if (Game.on) auto.idle = 0; else if (st.started && !st.growing && !showing && !modal() && !live.length && !ptrs.size && !st.free && !document.hidden) { if ((auto.idle += dt) > 75) startAuto(); } else auto.idle = 0; return; }
  if (modal() || live.length) return stopAuto();
  if ((auto.t -= dt) <= 0) { auto.i = (auto.i + 1) % PLAY.length; const [f, t] = PLAY[auto.i]; if (f !== current) go(f); auto.t = t; if (auto.i === 0) { auto.theme = (auto.theme + 1) % E.names.length; E.theme(E.names[auto.theme]); } }
  if (!gentle && (auto.fire -= dt) <= 0 && ['heart', 'text', 'tree', 'lake'].includes(current)) { auto.fire = current === 'text' ? 1.5 : current === 'lake' ? 2.6 : 4.5; E.firework(Math.random() < .5 ? .1 + Math.random() * .2 : .7 + Math.random() * .2, .14 + Math.random() * .18, current === 'heart' ? { type: 3, a: '#ff9ab4', b: '#ff2f5e' } : {}); }
}
for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { if (performance.now() - auto.since > 400) stopAuto(); }, { capture: true, passive: true });
for (const e of ['pointermove', 'pointerdown', 'wheel']) addEventListener(e, () => busyT = performance.now(), { capture: true, passive: true });
addEventListener('pointermove', e => { auto.idle = 0; if (auto.on && performance.now() - auto.since > 1500 && (auto.move += Math.hypot(e.movementX, e.movementY)) > 60) stopAuto(); });

/* ---------- 工具栏 ---------- */
let theme = Math.max(0, E.names.indexOf(C.theme)); E.theme(E.names[theme]);
const setTheme = i => { theme = (i + E.names.length) % E.names.length; E.theme(E.names[theme]); swatches.forEach((b, k) => b.setAttribute('aria-pressed', k === theme)); st.flash = Math.max(st.flash, .2); M.sfx('fall'); toast(E.names[theme]); };
const swatches = [['#7dffb0', '#ffce7a'], ['#ffb0d2', '#ff4a94'], ['#a4f0ff', '#2f6cff'], ['#dcb0ff', '#6a48ff']].map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch'; b.setAttribute('aria-label', `配色：${E.names[i]}`); b.setAttribute('aria-pressed', i === theme); b.style.setProperty('--a', c[0]); b.style.setProperty('--b', c[1]); b.onclick = () => setTheme(i); $('swatches').append(b); return b; });
const musicLabel = () => { UI.label($('music'), M.on ? '静音' : '播放音乐'); UI.icon($('music'), M.on ? 'sound' : 'mute'); $('music').setAttribute('aria-pressed', !M.on); UI.label($('song'), M.name); };
const QN = { auto: '画质：自动', fast: '画质：流畅', high: '画质：高清' }; let qual = 'auto'; try { qual = localStorage.getItem('christmas-quality') || 'auto'; } catch (e) {} if (!QN[qual]) qual = 'auto'; const setQ = () => { UI.label($('quality'), QN[qual]); E.setQuality(qual); }; setQ(); $('quality').onclick = () => { qual = { auto: 'fast', fast: 'high', high: 'auto' }[qual]; try { localStorage.setItem('christmas-quality', qual); } catch (e) {} setQ(); };
M.onSong = musicLabel; $('music').onclick = () => { M.toggle(); musicLabel(); }; $('song').onclick = () => { M.next(); musicLabel(); toast(M.name); };
$('fire').onclick = show; $('photoFire').onclick = () => photoShow(0); $('showEnd').onclick = () => endShow(); $('auto').onclick = startAuto; $('openLetter').onclick = openLetter; $('gesture').onclick = $('advCam').onclick = e => { e?.currentTarget?.blur(); Hands.running ? stopHands() : startHands(); }; $('help').onclick = () => $('guide').showModal();
$('full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }; if (!document.documentElement.requestFullscreen) $('full').remove();
let idleT; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = later(() => { if (!modal() && Game.on !== 'adv') document.body.classList.add('idle'); }, 14000); }; for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, wake);

/* ---------- 开场 ---------- */
let going = false; $('begin').onclick = async () => {
  if (porch && !document.body.classList.contains('loaded')) { knock(); return; } // 里面还没准备好：先开锁，等一下门会自己打开
  if (st.started || going || porch && porch.busy) return; going = true; $('begin').blur(); if (porch) { $('intro').classList.add('go'); if (gentle) { porch.root.style.transition = 'opacity .8s'; porch.root.style.opacity = 0; later(() => porch.root.remove(), 900); } else { M.prepare(); if (!keyed) { await knock(); $('intro').classList.add('go'); } porch.open(cv, light, true); return; } } light();
};
/* ---------- 手机：刚登录过就不用再开一次锁；玩的时候屏幕不会自己变暗；接到东西时轻轻震一下；画面丢了会自己回来 ---------- */
const mob = matchMedia('(pointer: coarse)').matches; let keyed = false; if (mob) {
  keyed = !!window.keyed; { M.shy = keyed; const on = () => M.wake(); for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, on, { passive: true }); }
  let lock = null; const awake = async () => { if (!navigator.wakeLock || document.hidden || !st.started || lock) return; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } catch (e) { lock = null; } }; document.addEventListener('visibilitychange', awake); addEventListener('pointerup', awake);
  if (navigator.vibrate && !gentle) { const V = { tick: 6, catch: 9, stamp: 16, kiss: 18, heart: 12, splat: 9, star: 14 }, sfx = M.sfx; let last = 0; M.sfx = function (k, ...a) { const n = performance.now(); if (V[k] && n - last > 70 && st.started && navigator.userActivation && navigator.userActivation.hasBeenActive) { last = n; navigator.vibrate(V[k]); } return sfx.call(this, k, ...a); }; }
  try { if (window.DeviceOrientationEvent && !gentle) { let g0 = null; const tilt = e => { if (e.gamma === null || e.beta === null) return; const o = (screen.orientation && screen.orientation.angle || 0) * Math.PI / 180, c = Math.cos(o), s = Math.sin(o), x = e.gamma * c + e.beta * s, y = e.beta * c - e.gamma * s; if (!g0) g0 = [x, y]; let dx = x - g0[0], dy = y - g0[1]; if (Math.abs(dx) > 60 || Math.abs(dy) > 60) { g0 = [x, y]; dx = dy = 0; } g0[0] += dx * .012; g0[1] += dy * .012; st.tilt = [clamp(dx / 26, -1, 1) * .15, clamp(dy / 26, -1, 1) * .06]; };
    addEventListener('deviceorientation', tilt); addEventListener('deviceorientation', function f(e) { if (e.gamma === null) return; removeEventListener('deviceorientation', f); const b = $('tiltBtn'); if (b) b.hidden = true; }); if (typeof DeviceOrientationEvent.requestPermission === 'function') { const b = document.createElement('button'); b.type = 'button'; b.id = 'tiltBtn'; b.innerHTML = `<i class="ic"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v18H8zM3 8c-1 2.500-1 5.500 0 8M21 8c1 2.500 1 5.500 0 8"/></svg></i><span class="lb">歪手机看画面</span>`; ($('full') || $('help')).after(b); b.onclick = async () => { try { if (await DeviceOrientationEvent.requestPermission() === 'granted') b.hidden = true; } catch (e) { console.warn(e); } }; } } } catch (e) { console.error(e); } // 歪手机只是多一点好玩，出了错也不能挡住大门
  for (const e of ['gesturestart', 'dblclick']) document.addEventListener(e, q => q.preventDefault(), { passive: false });
  /* 手机撑不住的时候：浏览器会关掉画面。记下来，下次用轻一点的画面；给一个按钮，不自己刷新 */
  const mark1 = v => { try { v ? localStorage.setItem('christmas-run', '1') : localStorage.removeItem('christmas-run'); } catch (e) {} }; mark1(1); addEventListener('pagehide', () => mark1(0)); document.addEventListener('visibilitychange', () => mark1(document.hidden ? 0 : performance.now() < 90000)); setTimeout(() => mark1(0), 90000);
  $('scene').addEventListener('webglcontextlost', () => { const lost = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', lost); mark1(0); try { if (!away) localStorage.setItem('christmas-lite', '1'); if (st.started) sessionStorage.setItem('christmas-key', '1'); } catch (e) {} if (porch && porch.root.isConnected) { doorFail('画面停了一下，再打开就好', 'gl'); return; } const b = document.createElement('button'); b.type = 'button'; b.id = 'reopen'; b.textContent = '重新打开'; b.onclick = () => location.reload(); document.body.append(b); }, away = document.hidden; document.addEventListener('visibilitychange', lost); lost(); });
}
/* 圣诞树的诞生：门后面，一束光在等着。它带着镜头飞进沉睡的小镇，落在雪地上，画出一片金色的雪花；
   三缕光往上绕，枝条一圈一圈打开；雪落下来；光再往下绕，挂满装饰；最后冲上树顶，点亮星星，叫醒整个小镇 */
const birth = { on: false, t: 0, note: 0, first: true, A: null, cue: 0, from: [.5, .47] }, HOVER = 1.35, LAND = 5.0, TREE = window.TREE;
const GOLD = E.hex('#ffd27a'), SILK = [['#ffd884', '#ffcf6b'], ['#ffe9b0', '#ff6f6f'], ['#ffc97a', '#cfe4ff']].map(p => p.map(E.hex)), LIGHT = E.hex('#fff0c4');
function newborn(first, delay) { Object.assign(birth, { on: true, first, t: -delay, note: 0, A: null, cue: 0 }); st.rehearse = false; st.fly = true; st.yaw0 = Math.round(st.yaw / TAU) * TAU; }
/* 光飞行的路：在门口停一下 → 笔直飞进来，贴着雪地 → 绕一整圈，在雪上画出一个金色的圆 → 越转越小，落在正中间 */
const RING = 2.88, WS = 16.6, turnTo = s => { const x = clamp((s - .08) / .34), y = Math.max(0, s - .42); return WS * (.34 * (x * x * x - x * x * x * x / 2) + y); };
function flight(t) {
  const A = birth.A, s = clamp((t - HOVER) / (LAND - HOVER)), e = lerp(s, s * s * (3 - 2 * s), .18), q = Math.max(0, 1 - e / .42), z = clamp((e - .80) / .20), r = (RING + (A.r - RING) * q * q) * (1 - z * z * (1.7 - .7 * z)), a = A.a + turnTo(e), bob = Math.min(1, t * 2) * q, d = clamp(e / .40);
  return [Math.cos(a) * r, lerp(A.y, -2.02, d * d * (3 - 2 * d)) + .10 * Math.sin(t * 2.7) * bob - .12 * z, Math.sin(a) * r];
}
const trail = (n, T, at) => Array.from({ length: n }, (_, i) => at(T * Math.pow(i / (n - 1), 1.25)));
function birthStep(dt) {
  if (!birth.on) return; const b = birth, few = mob || gentle ? .5 : 1; b.t += dt; if (b.t < 0) return;
  if (st.hold) {
    if (!b.A) { const p = E.toWorld(E.toView(b.from[0], b.from[1], st.dist * st.zoom - (st.aspect < 1 ? 6.6 : 5.6))); b.A = { r: Math.hypot(p[0], p[2]), a: Math.atan2(p[2], p[0]), y: p[1] }; }
    const u = clamp(b.t / LAND), p = flight(b.t), go = smooth01((b.t - HOVER) / .8); if (b.t > HOVER * .8 && !b.cue) { b.cue = 1; M.sfx('falling'); }
    st.orb = [...p, (.35 + .65 * clamp(b.t * 2.2)) * (1 + .10 * Math.sin(b.t * 5))]; st.seed = [...p, .20 + .10 * u]; { const s0 = clamp((b.t - HOVER) / (LAND - HOVER)), e = lerp(s0, s0 * s0 * (3 - 2 * s0), .18), w = turnTo(e) - turnTo(.42); st.emb = [smooth01(w * 3), 0, 0, clamp(w, 0, TAU)]; st.embA = b.A.a + turnTo(.42); } E.silk(b.t < .12 ? [] : [{ p: trail(56, Math.min(1.25, b.t), l => flight(b.t - l)), c: GOLD, k: .9 * go, w: .30 }]);
    const n = dt * (30 + 130 * go) * few; for (let i = n + Math.random() | 0; i > 0; i--) E.burst(flight(b.t - dt * Math.random()), 1, { speed: .16, life: 1.7, size: i % 4 ? .016 : .034, power: 1.7, color: GOLD, shape: Math.random() < .08 ? 3 : 0 });
    if (p[1] < -1.6 && Math.random() < dt * 60 * few) E.burst([p[0], -2.28, p[2]], 2, { speed: .5, life: 1.1, size: .022, power: .8, color: [.75, .86, 1], v: [0, .7, 0] }); // 贴着雪飞的时候，带起一点雪
    if (u >= 1) { E.gene(0); M.sfx('whoosh', .5); st.hold = st.fly = false; st.emb = [1, 0, 0, 9]; st.seed = [0, -1.2, 0, .24]; E.wave(); M.sfx('star', .9); E.burst([0, -2.2, 0], Math.round(150 * few), { speed: 2.6, life: 1.9, size: .020, power: 1.7, color: GOLD, v: [0, .9, 0] }); E.burst([0, -2.25, 0], Math.round(110 * few), { speed: 3.2, life: 1.5, size: .026, power: .8, color: [.75, .86, 1], v: [0, .5, 0] }); }
    return;
  }
  // 三缕光：走到哪里，树就长到哪里
  const g = st.growT, SPLIT = .30, dream = g < SPLIT, face = x => x < SPLIT ? .465 * smooth01((x - .025) / .25) : E.pace(x), now = dream ? face(g) : st.born, late = i => face(Math.max(dream ? 0 : SPLIT, g - i / E.GROW)), deco = smooth01((now - .47) / .06), rush = smooth01((now - .90) / .04), H = [0, 1, 2].map(j => TREE.pen(now, j)), k0 = clamp(g / .05) * (1 - smooth01((g - .255) / .035) * (1 - smooth01((g - .305) / .035))), out = clamp((1 - g) / .035);
  if (st.growing) { const L = Math.min(1.5, (dream ? g : g - SPLIT) * E.GROW + .05), T = 60, tm = Array.from({ length: T }, (_, i) => late(L * Math.pow(i / (T - 1), 1.2)));
    E.silk(SILK.map(([c1, c2], j) => ({ p: tm.map(t => TREE.pen(t, j)), c: c1.map((v, i) => lerp(lerp(v, c2[i], deco), LIGHT[i], rush)), k: .95 * k0 * out, w: .36 + .06 * deco })));
    H.forEach((p, j) => { const n = dt * 46 * few; for (let i = n + Math.random() | 0; i > 0; i--) E.burst(TREE.pen(now - .012 * Math.random(), j), 1, { speed: .30, life: 1.7, size: i % 3 ? .015 : .032, power: 1.7, color: deco > .5 ? SILK[j][1] : GOLD, shape: deco > .5 && Math.random() < .16 ? [2, 1, 3][j] : 0 }); });
    const y = H[0][1], h = clamp(now / .465), top = now > .885; st.seed = [0, clamp(dream ? y * .6 - .6 : y - .12, -1.35, 2.7), 0, dream ? .10 + .34 * smooth01(g / .2) : .08 + .24 * (1 - .3 * g) + .12 * (1 - smooth01((g - SPLIT) / .1))]; { const m = [0, 1, 2].map(i => (H[0][i] + H[1][i] + H[2][i]) / 3); st.orb = [m[0], m[1], m[2], Math.max(.9 * (1 - smooth01(g / .06)), .75 * smooth01((now - .955) / .06), .42 * Math.sin(Math.PI * clamp((now - .44) / .10)) * (1 - smooth01((g - .25) / .04) * (g < SPLIT + .1 ? 1 : 0)))]; }
    if (!dream && now > .47 && now < .56) { const n = dt * 60 * few; for (let i = n + Math.random() | 0; i > 0; i--) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()), r = 1.9 * q; E.burst([Math.cos(a) * r, 3.4 - 2.4 * q, Math.sin(a) * r], 1, { speed: .12, life: 2.6, size: i % 2 ? .05 : .024, power: .9, color: [.80, .90, 1], shape: i % 2 ? 3 : 0, v: [0, -.75, 0] }); } } // 树顶停一口气，雪落下来
    if (top && b.cue < 2) { b.cue = 2; E.ripple([0, -2.4, 0], 1.25, 5.6); M.sfx('whoosh', .6); } if (!dream && b.cue < 1.2) { b.cue = 1.2; E.wave(); M.sfx('star', .6); E.burst([0, -2.2, 0], Math.round(160 * few), { speed: 3, life: 1.8, size: .020, power: 1.6, color: GOLD, v: [0, 1.2, 0] }); } if (!dream && now > .468 && b.cue < 1.5) { b.cue = 1.5; E.gene(1); M.sfx('chime', .5); } }
  const k = Math.floor(g * 17.99); if (st.growing && k >= b.note) { b.note = k + 1; M.sfx('grow', k, Math.sin(b.t * 2) * .5); st.beat = Math.max(st.beat, .4); }
  if (!st.growing) { b.on = false; E.silk([]); born(b.first); }
}
const smooth01 = x => (x = clamp(x), x * x * (3 - 2 * x));
function born(first) { // 星星亮了：光从树顶流到雪地，再一圈一圈走出去，小镇的灯跟着醒过来
  const top = [0, TREE.TOP, 0], here = () => current === 'tree' && !Game.on, wakeAt = gentle ? 500 : 1150; st.orb = [...top, .9]; { const t0 = performance.now(), dim = () => { const k = 1 - (performance.now() - t0) / 900; st.orb = [...top, Math.max(0, k * .9)]; if (k > 0 && !st.growing) requestAnimationFrame(dim); }; dim(); }
  E.gene(2); st.beamK = .8; M.sfx('chime'); M.sfx('star', .8); E.ripple(top, 1.5, 4.4); E.burst(top, gentle ? 60 : 150, { speed: 2.6, life: 2.2, size: .018, power: 1.7, color: GOLD });
  later(() => { E.wake(); if (!here()) return; M.sfx('boom', .4); M.sfx('bells', .5); E.wave(); E.burst([0, -2.2, 0], Math.round((mob ? 90 : 220)), { speed: 4.2, life: 1.7, size: .020, power: 1.4, color: GOLD, v: [0, .4, 0] }); }, wakeAt);
  later(() => { if (here()) direct('tree', 0); }, gentle ? 0 : 750);
  later(() => { document.body.dataset.stage = 'ready'; document.body.classList.remove('born'); if (first) { later(() => Game.stamp('light'), 2400); mark('tree'); sleighT = -99; } later(() => { if (current === 'tree' && !showing) flySleigh(); }, 3600); }, gentle ? 700 : 2900);
  if (!gentle) [[.18, .3], [.82, .26], [.3, .16], [.7, .2]].forEach(([x, y], i) => later(() => { if (here()) E.firework(x, y, { delay: .1 }); }, 2500 + i * 520));
}
const TINT = { heart: ['#ff6f91', '#ffd0dc', 1], rose: ['#ff4d6d', '#ffb3c1', 1], snow: ['#bfe6ff', '#ffffff', 3], lake: ['#9fdcff', '#ffffff', 3], globe: ['#ffd27a', '#dff1ff', 3], galaxy: ['#ffd27a', '#c9b0ff', 2], text: ['#ffcf6b', '#fff0c8', 2], tree: ['#ffd27a', '#ff6a70', 2], room: ['#ffb45a', '#ffe2a8', 2] };
for (const k in TINT) TINT[k] = [E.hex(TINT[k][0]), E.hex(TINT[k][1]), TINT[k][2]];
/* 光笔的路：u 从 0 到 1，返回空间里的点。最后一项是收尾时光从哪里散开 */
const PATHS = {
  heart: [2, 2.3, (u, j) => { const a = u * Math.PI * (j ? -1 : 1), k = .158; return [16 * Math.sin(a) ** 3 * k, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k + .36, .34]; }, [0, .5, .3]],
  snow: [6, 1.9, (u, j) => { const b = j * TAU / 6 + Math.PI / 2; if (u < .5) { const r = 2 * u * 2.02; return [Math.cos(b) * r, .15 + Math.sin(b) * r, .3]; } const a = b + (u - .5) * 2 * TAU / 6; return [Math.cos(a) * 2.02, .15 + Math.sin(a) * 2.02, .3]; }, [0, .15, .3]],
  globe: [2, 2.4, (u, j) => { const y = -1.35 + 3.5 * u, r = Math.sqrt(Math.max(0, 2.2 ** 2 - (y - .15) ** 2)) + .08, a = u * TAU * 1.6 + j * Math.PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, [0, 2.2, 0]],
  rose: [3, 2.2, (u, j) => { const a = u * TAU * 1.5 + j * TAU / 3, r = .35 + 1.5 * Math.sin(u * Math.PI * .62); return [Math.cos(a) * r, -1.8 + 3.1 * u, Math.sin(a) * r]; }, [0, 1.1, .3]],
  text: [2, 2.2, (u, j) => { const w = Math.min(3.9, st.base / 2.75 * st.aspect * .86), x = (u * 2 - 1) * w * (j ? -1 : 1); return [x, (j ? -.35 : 1.15) + .16 * Math.sin(u * 13), .45]; }, [0, .6, .4]],
  galaxy: [4, 2.6, (u, j) => { const r = 1.7 + 5.2 * u, a = j * TAU / 4 + Math.log(r) * 2.55 - st.time * .075, x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(-.62), s = Math.sin(-.62); return [x, .2 - s * z, c * z]; }, [0, .2, 0]],
  lake: [2, 2.8, (u, j) => { const a = (u + j * .5) * TAU; return [2.7 * Math.sin(a), World.ICE + .10, 1.2 * Math.sin(2 * a) - 1.1]; }, null]
};
const pen = { f: '', t: 0, tok: 0 };
function penStart(f, delay) { pen.f = PATHS[f] && !Game.on && !showing ? f : ''; pen.t = -delay; }
function penStep(dt) {
  if (!pen.f) return; if (current !== pen.f || Game.on || showing || modal()) { pen.f = ''; return; } const [n, T, at, end] = PATHS[pen.f], [c1, c2, shape] = TINT[pen.f], t0 = pen.t; pen.t += dt; if (pen.t < 0 || st.pre) { if (st.pre) pen.t = Math.min(pen.t, -.25); return; }
  const E1 = t => { const u = clamp(t / T); return u * u * (3 - 2 * u); }, a = E1(t0), b = E1(pen.t), m = Math.max(1, Math.round((mob || gentle ? 170 : 380) * dt * (n > 3 ? .6 : 1)));
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const big = i === 0; E.burst(at(a + (b - a) * (i + 1) / m, j), 1, { speed: big ? .3 : .12, life: big ? 2.8 : 2.4, size: big ? .055 : .026, power: big ? 1.5 : 2.4, color: i % 3 ? c1 : c2, shape: big && Math.random() < .4 ? shape : 0, spread: .04 }); }
  if (pen.t >= T) { if (end) { E.burst(end, mob ? 60 : 140, { speed: 3, life: 2, size: .022, power: 1.8, color: c1 }); E.burst(end, mob ? 16 : 34, { speed: 2.4, life: 2.8, size: .06, power: 1.3, color: c2, shape }); M.sfx('chime', .45); } pen.f = ''; }
}
/* 菜单里：再看一次圣诞树长大 */
function growAgain() {
  if (!st.started || st.growing || showing || modal() || Game.on || st.pre) return; stopAuto(); if (current !== 'tree' && !go('tree', { style: 'vortex' })) return;
  later(() => { if (current !== 'tree' || st.growing || Game.on || showing) return; st.free = false; freeT = 0; st.yawV = 0; st.zoomTo = 1; E.cut(true); document.body.dataset.stage = 'lit'; document.body.classList.add('born'); E.start(true); E.place({ ...INTRO[0][1], yaw: st.yaw }); newborn(false, .7); }, 60);
}
$('regrow').onclick = growAgain;
const light = () => {
  document.body.dataset.stage = 'lit'; M.start(.25); M.sfx('whoosh'); E.start(true); st.rehearse = !gentle; { let n = 0; const off = () => { if (++n < 24 || !st.rehearse) { if (st.rehearse) requestAnimationFrame(off); return; } st.rehearse = false; }; requestAnimationFrame(off); } if (gentle) st.auto = false; wake(); // 树先在关着的门后面画几次，正式长的时候就不会卡；门开了再从头开始
  let went = false; const arrive = (fly, from) => { if (went) return; went = true; newborn(true, fly ? 0 : .3); birth.from = from || [.5, .47]; if (gentle || !fly) return; const t0 = performance.now(), go = n => { const u = (n - t0) / 5200; if (u >= 1 || ptrs.size) { st.zoomTo = 1; return; } st.zoom = st.zoomTo = 1 + .34 * (1 - u) ** 2 * (1 + u * .6); requestAnimationFrame(go); }; requestAnimationFrame(go); }; // 穿过门以后，镜头继续慢慢往前走，不会突然停下
  if (!gentle) st.zoom = st.zoomTo = 1.34; addEventListener('christmas-arrive', e => arrive(true, e.detail), { once: true }); later(() => { if (gentle || !porch && !window.inside) arrive(false); }, 200); later(() => arrive(false), 8000);
};

/* ---------- 鼠标和触屏 ---------- */
const cv = $('scene'), ptrs = new Map(); let panning = false, midX = 0, midY = 0, px = 0, py = 0, pt = 0, moved = 0, sx = 0, sy = 0, slop = 10, treeTap = -1e9, holdT, sucking = false, trailD = 0, pinch0 = 0, zoom0 = 1, mouse = null;
const at = e => [e.clientX / innerWidth, e.clientY / innerHeight];
function suck(x, y) { sucking = true; st.hands[0] = { x, y, vx: 0, vy: 0, force: 1, r: .6 }; M.sfx('suck'); }
function release(x, y) { sucking = false; st.hands[0] = null; E.blast(E.toWorld(E.toView(x, y)), 11); E.sparks(x, y, 260, { speed: 5, life: 1.6 }); st.ab = .15; M.sfx('boom', .7, x * 2 - 1); }
cv.addEventListener('pointerdown', e => { if (!st.started) return; cv.setPointerCapture(e.pointerId); st.held = true; ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = st.zoomTo; midX = (a[0] + b[0]) / 2; midY = (a[1] + b[1]) / 2; clearTimeout(holdT); moved = 99; return; } [px, py] = [e.clientX, e.clientY]; pt = e.timeStamp; moved = 0; sx = px; sy = py; panning = e.button === 2 || e.button === 1 || e.shiftKey; if (e.button === 1) e.preventDefault(); slop = e.pointerType === 'mouse' ? 6 : 11; flip = current === 'galaxy' && Math.cos(st.pitch) < 0 ? -1 : 1; st.yawV = 0; const p = at(e); if (Game.on) { Game.move(p[0]); return; } if (panning) { moved = 99; return; } holdT = later(() => { if (moved < 5 && current !== 'room' && !st.growing && !modal()) suck(...p); }, 700); });
cv.addEventListener('pointermove', e => {
  const [x, y] = at(e), dt = Math.max((e.timeStamp - pt) / 1000, .004); if (Game.on) Game.move(x);
  if (!ptrs.size) { if (e.pointerType === 'mouse' && st.started && !Hands.running) { const m = mouse || { x, y, vx: 0, vy: 0 }; m.vx = m.vx * .6 + clamp((x - m.x) / dt, -3, 3) * .4; m.vy = m.vy * .6 + clamp((y - m.y) / dt, -3, 3) * .4; m.x = x; m.y = y; m.t = performance.now(); mouse = m; if (Math.hypot(m.vx, m.vy) > .5) E.sparks(x, y, 1, { speed: .5, life: .9, size: .014 }); } pt = e.timeStamp; return; }
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { takeOver(); const [a, b] = [...ptrs.values()], v = zoom0 * pinch0 / Math.max(30, Math.hypot(a[0] - b[0], a[1] - b[1])), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; st.zoomTo = RM.on ? clamp(v, .2, 5) : zoomLim(v); panBy(mx - midX, my - midY); midX = mx; midY = my; return; }
  if (sucking) { const h = st.hands[0]; if (h) { h.vx = (x - h.x) / dt * .5; h.vy = (y - h.y) / dt * .5; h.x = x; h.y = y; } pt = e.timeStamp; return; }
  const dx = e.clientX - px, dy = e.clientY - py; moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy)); if (moved <= slop) return; clearTimeout(holdT); takeOver(); if (!gentle && current !== 'room' && (trailD += Math.hypot(e.clientX - px, e.clientY - py)) > 22) { trailD = 0; const q = TINT[current] || TINT.tree; E.sparks(x, y, 2, { speed: .35, life: 1.4, size: .02, color: q[0], power: 1.8 }); if (Math.random() < .35) E.sparks(x, y, 1, { speed: .4, life: 1.9, size: .045, color: q[1], shape: q[2], power: 1.2 }); } if (panning) { panBy(dx, dy); px = e.clientX; py = e.clientY; pt = e.timeStamp; return; } const d = dx * (e.pointerType === 'touch' ? .0085 : .0046); const D = d * flip; st.yaw += D; st.yawV = clamp(st.yawV * .6 + D / dt * .4, -2.8, 2.8); st.pitchTo = plim(st.pitchTo + dy * (e.pointerType === 'touch' ? .006 : .0042)); px = e.clientX; py = e.clientY; pt = e.timeStamp;
});
const up = e => { if (e.timeStamp - pt > 90) st.yawV = 0; later(() => st.held = ptrs.size > 0, 0); clearTimeout(holdT); const two = ptrs.size === 2, had = ptrs.delete(e.pointerId); if (two && ptrs.size === 1) [px, py] = [...ptrs.values()][0]; const [x, y] = at(e); if (sucking) return release(x, y); const od = orbDown; orbDown = -1; if (!had || moved > slop || e.type === 'pointercancel') return; if (st.growing) { if (birth.on && birth.t > 0) { E.sparks(x, y, 70, { speed: 2.2, shape: 2, size: .05, life: 1.6 }); M.sfx('tick', .4); } return; } if (od >= 0) return openCard(od); tap(x, y); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); takeOver(); UP.x = e.clientX / innerWidth * 2 - 1; UP.y = e.clientY / innerHeight; const d = clamp(e.deltaY * (e.deltaMode ? 33 : 1), -260, 260); st.zoomTo = RM.on ? clamp(st.zoomTo * Math.exp(d * .0013), .5, 1.6) : zoomLim(st.zoomTo * Math.exp(d * .0013)); }, { passive: false });
function tap(x, y) {
  if (Game.tap(x, y)) return;
  if (current !== 'room') { const h = hotAt(x, y); if (h >= 0) return roomAct(sceneHots()[h][0]); }
  if (current === 'globe') { const c = E.toScreen([0, .15, 0]), q = E.toScreen([0, 2.4, 0]); if (Math.hypot((x - c[0]) * st.aspect, y - c[1]) < Math.abs(q[1] - c[1]) * 1.05) { st.globeShake = 1; M.sfx('whoosh', .7); M.sfx('squeak', .6); for (let k = 0; k < 4; k++) later(() => E.sparks(c[0], c[1], 150, { z: c[2], spread: 2.9, speed: .55, life: 3.2, size: .017, color: [.9, .95, 1], power: 1 }), k * 160); return; } }
  if (current === 'room') { const h = pick(x, y), now = performance.now(), twice = now - lastTap.t < 420 && Math.hypot((x - lastTap.x) * st.aspect, y - lastTap.y) < .06; lastTap = { t: h === -1 && !twice ? now : -1e9, x, y }; if (h === -2) return openCard(frameHit(x, y)); if (h >= 0) roomAct(sceneHots()[h][0]); else if (twice) walkTo(x, y); return; }
  E.sparks(x, y, 70, { speed: 3 }); { const q = TINT[current] || TINT.tree; E.sparks(x, y, 22, { speed: 2.4, life: 2.2, size: .055, power: 1.3, color: q[0], shape: q[2] }); } const top = E.toScreen([0, 2.8, 0]), bot = E.toScreen([2.3, -2.2, 0]), w = Math.abs(E.toScreen([0, -2.2, 0])[0] - bot[0]) || .15, h = clamp((y - top[1]) / (bot[1] - top[1]));
  if (current === 'tree' && y > top[1] && y < bot[1] + .03 && Math.abs(x - top[0]) < Math.max(.03, .75 * .4 * h * (E.st.aspect < 1 ? 1.8 : 1))) { if (performance.now() - treeTap < 3500) { treeTap = -1e9; go('galaxy'); } else { treeTap = performance.now(); { const R = 2.2 * h * .8, q = E.toWorld(E.toView(x, y, R)); E.ripple(q, 1.4); E.burst(q, 26, { speed: 1.6, life: 1.8, size: .05, shape: 2, power: 1.3 }); } E.wave(); M.sfx('chime', .7); toast('再点一下树，变成星河', 3200); } } else { if (!gentle) E.firework(x, Math.min(y, .5)); if (y > .5) E.wave(); }
}
addEventListener('keydown', e => {
  if (modal() || !st.started) return; const k = e.key.toLowerCase(); if (showing) { if (k === 'escape') endShow(); return; } if (Game.on) { if (Game.on === 'adv') { if (e.target.closest && e.target.closest('button') && k === 'enter') return; if (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); } if (!e.repeat || Game.on !== 'adv') Game.key(k, true); return; } if (e.target.closest && e.target.closest('button') && (k === ' ' || k === 'enter')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return; RM.keys.shift = e.shiftKey ? 1 : 0; if (camKey(k)) { stopAuto(); takeOver(); RM.keys[k] = 1; return; } if (k === 'h') return bare(); if (k === 'escape' && document.body.classList.contains('bare')) return bare(false);
  if (k >= '1' && k <= '9') go(forms[k - 1]); else if (k === 'l') $('wish').click(); else if (k === ' ') { e.preventDefault(); if (!gentle && !e.repeat) [[.24, .28], [.5, .18], [.76, .26]].forEach(([x, y], i) => E.firework(x, y, { delay: i * .35 })); } else if (k === 'r' || k === 'escape') homeView(); else if (k === '0') show(); else if (k === 'p') photoShow(0); else if (k === 'o') startAuto(); else if (k === 'c') setTheme(theme + 1); else if (k === 'n') $('song').click(); else if (k === 'm') $('music').click(); else if (k === 'g') $('gesture').click(); else if (k === 'f' && $('full')) $('full').click(); else if (k === 'arrowleft' || k === 'arrowright') step(k === 'arrowleft' ? -1 : 1); else if (k === 'arrowup' || k === 'arrowdown') { e.preventDefault(); takeOver(); st.zoomTo = RM.on ? (k === 'arrowup' ? .9 : 1.1) : zoomLim(st.zoomTo * (k === 'arrowup' ? .9 : 1.1)); }
});

const step = d => go(forms[(forms.indexOf(current) + d + forms.length) % forms.length]); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('home').onclick = homeView; $('eye').onclick = () => bare(); $('bareBtn').onclick = () => bare(true); for (const q of ['tools', 'dock', 'player']) { $(q).addEventListener('pointerover', e => { if (e.pointerType === 'mouse') names(0); }); $(q).addEventListener('pointerleave', () => names(700)); $(q).addEventListener('pointerdown', () => names(3500)); }
addEventListener('blur', () => RM.keys = {});
addEventListener('keyup', e => { delete RM.keys[e.key.toLowerCase()]; RM.keys.shift = e.shiftKey ? 1 : 0; if (Game.on) Game.key(e.key.toLowerCase(), false); });

/* ---------- 手势 ---------- */
// 一个手势只做一件事：张开手转画面，握拳回圣诞树（在树前握拳再张开是星河），食指选、捏一下点，剪刀手照片烟花，竖拇指下一个场景，双手缩放，比心变爱心
const rings = [0, 1].map(() => { const r = document.createElement('div'); r.className = 'cursor'; r.innerHTML = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25"/><circle class="p" cx="30" cy="30" r="25" pathLength="1"/><circle class="dot" cx="30" cy="30" r="5"/></svg>'; $('cursors').append(r); return r; });
const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
HandFX.init($('cursors'), gentle);
let said = '', live = [], heartAdv = 0, heartHold = 0, heartFired = false, lastGo = 0, actT = 0, lastHands = 0, zoomD = 0, zoomZ = 1, zoomM = null, gone = null, aimed = null, topBox = null;
const HOLD = { fist: .30, victory: .42, thumb: .5 }, visible = e => e.inert ? false : e.checkVisibility ? e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) : e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
// 光圈附近最近的按钮。靠近就会吸住，不用对得很准
const spots = { t: 0, box: null, list: [] };
function targetAt(x, y) {
  const X = x * innerWidth, Y = y * innerHeight, now = performance.now(), box = modal(); let b = null, bd = 1e9;
  if (now - spots.t > 220 || spots.box !== box) { spots.t = now; spots.box = box; spots.list = []; for (const e of (box || document).querySelectorAll('button, a[href]')) { if (e.disabled || e.id === 'begin' || e.closest('#coach') && !coach.on) continue; const r = e.getBoundingClientRect(); if (r.width && r.height) spots.list.push([e, r, e.closest('#orbs') ? 34 : 48]); } }
  for (const [e, r, near] of spots.list) { const d = Math.hypot(Math.max(r.left - X, 0, X - r.right), Math.max(r.top - Y, 0, Y - r.bottom)); if (d > near || !e.isConnected) continue; const k = d * 4 + Math.hypot(X - r.left - r.width / 2, Y - r.top - r.height / 2); if (k < bd && visible(e)) { bd = k; b = e; } }
  return b;
}
const aimAt = e => { if (e === aimed) return; if (aimed) aimed.classList.remove('aim'); aimed = e; if (e) e.classList.add('aim'); };
// 弹窗在最上层，光圈也要跟到最上层
function raise() { const m = modal(), c = $('cursors'); if (m === topBox && (!live.length || !c.showPopover || c.matches(':popover-open'))) return; topBox = m; if (!c.showPopover) return; try { if (c.matches(':popover-open')) c.hidePopover(); if (live.length) c.showPopover(); } catch (e) {} }

/* 第一次开启时，一步一步教 */
const coach = { on: false, i: 0, sum: 0, STEPS: [['🖐️', '张开手，左右移动', '画面会跟着手掌转'], ['☝️', '伸出食指，指着一个按钮', '停一下就是点击，捏一下更快'], ['✊', '握拳，等光聚起来，再张开', '圣诞树会散开，变成星河'], ['✊', '再握拳，停一下', '回到圣诞树'], ['🎉', '学会了', '剪刀手看照片烟花，竖起拇指换场景，双手比心变爱心']],
  start(force) { let done = false; try { done = localStorage.getItem('christmas-hand') === '1'; } catch (e) {} if (done && !force) return; this.on = true; this.show(0); },
  show(i) { this.i = i; this.sum = 0; const q = this.STEPS[i], c = $('coach'); c.hidden = false; c.querySelector('b').textContent = q[0]; c.querySelector('strong').textContent = q[1]; c.querySelector('span').textContent = q[2]; c.querySelector('i').textContent = i < 4 ? `${i + 1} / 4` : ''; $('coachSkip').textContent = i < 4 ? '跳过' : '好'; if (i === 4) { try { localStorage.setItem('christmas-hand', '1'); } catch (e) {} later(() => { if (this.on && this.i === 4) this.end(); }, 8000); } },
  did(i, v = 1, need = 1) { if (!this.on || this.i !== i) return; this.sum += v; if (this.sum >= need) { M.sfx('chime', .5); this.show(i + 1); } },
  end() { this.on = false; $('coach').hidden = true; } };
$('coachSkip').onclick = () => { try { localStorage.setItem('christmas-hand', '1'); } catch (e) {} coach.end(); };

function press(d) { // 点击：先看按钮，再看画面
  coach.did(1); actT = performance.now(); if (d.el && d.el.isConnected && visible(d.el)) { d.el.classList.add('hit'); later(() => d.el.classList.remove('hit'), 260); M.sfx('tick', .5); d.el.click(); if (document.activeElement) document.activeElement.blur(); return; } if (!modal()) tap(d.x, d.y);
}
const midHands = l => [(l[0].x + l[1].x) / 2, (l[0].y + l[1].y) / 2];
function onHands(list, heart) {
  const now = performance.now(), dt = clamp((now - lastHands) / 1000, .01, .3); lastHands = now; live = list; if (list.length) wake(); drawHands(list); raise(); let say = ''; const box = modal(), game = Game.on, free = !box && !game && !showing, duo = list.length === 2 && list.every(h => h.g === 'pinch' || h.g === 'open') && !heart;
  st.hands = [null, null]; if (!st.started || st.growing) { said = ''; if (birth.on && birth.t > 0) list.forEach((h, i) => { if (h.g === 'none') return; st.hands[i] = { x: h.x, y: h.y, vx: clamp(h.vx, -1.6, 1.6), vy: clamp(h.vy, -1.6, 1.6), force: .30, r: .5 }; if (Math.hypot(h.vx, h.vy) > .15) E.sparks(h.x, h.y, 5, { speed: .8, life: 1.6, shape: 2, size: .04 }); }); $('sayGesture').textContent = list.length ? '圣诞树正在长出来' : '把手举到镜头前'; return; }
  heartHold = heart && free ? heartHold + dt : 0; if (!heart) heartFired = false; else if (free) { say = '双手比心：变成爱心'; if (heartHold > .4 && !heartFired) { heartFired = true; actT = now; HandFX.hit('heart', ...midHands(list)); M.sfx('chime'); go('heart'); } }
  // 两只手：拉开放大，合拢缩小
  if (duo && free) { const d = Math.max(.15, Math.hypot((list[0].x - list[1].x) * st.aspect, list[0].y - list[1].y)); if (!zoomD) { zoomD = d; zoomZ = st.zoomTo; zoomM = null; } freeT = Math.max(freeT, 3); list.forEach(h => { if (h.down) h.down.used = true; }); say = '拉开放大，合拢缩小，一起移动转画面'; } else zoomD = 0;
  let hover = null; if (game === 'adv' && !box) { const q = Game.quest(), h = list[0]; if (heart) { if ((heartAdv += dt) > .4 && heartAdv < 9) { heartAdv = 9; HandFX.hit('heart', ...midHands(list)); q.test.emote('hug'); } } else heartAdv = 0; say = heart ? '双手比心：抱抱' : q.hand(h, heart); }
  list.forEach((h, i) => {
    const speed = Math.hypot(h.vx, h.vy), aged = now - h.born > 180, d0 = h.down, solo = list.length === 1 && aged && !heart, was = h.last; h.last = h.g; h.hold = h.hold || 0; h.ring = 0; if (was !== h.g && h.g !== 'none') h.gT = now;
    const hd = { x: h.x, y: h.y, vx: clamp(h.vx, -1.6, 1.6), vy: clamp(h.vy, -1.6, 1.6), force: 0, r: .3 }, aim = h.g === 'point' || h.g === 'pinch', el = aim && (i === 0 || h.g === 'pinch') ? targetAt(h.x, h.y) : null; if (el && !hover) hover = h.down ? h.down.el : el;
    if (game === 'catch') Game.move(h.x);
    // 捏一下：点击。在信里捏住移动是上下翻
    if (h.g === 'pinch' && aged && !heart) {
      if (!d0) { HandFX.hit('pinch', h.rx ?? h.x, h.ry ?? h.y); h.down = { x: h.x, y: h.y, t: now, el, py: h.y, drag: false, used: duo }; if (game === 'snow' && !el) { h.down.used = true; Game.tap(h.x, h.y); } if (game === 'adv' && !box) { h.down.used = true; if (el && !el.closest('#advBtns')) press(h.down); else if (!heart) Game.quest().pinch(); } }
      else if (!d0.used) { if (!d0.drag && Math.hypot((h.x - d0.x) * st.aspect, h.y - d0.y) > (d0.el ? .09 : .05)) d0.drag = true; if (d0.drag && box) box.scrollTop -= (h.y - d0.py) * innerHeight * 1.6; d0.py = h.y; if (d0.drag && !d0.el && free && solo && !h.grab) h.grab = { x: h.rx ?? h.x, y: h.ry ?? h.y }; if (h.grab) say = '捏住拖动画面'; }
    } else if (d0 && h.g !== 'pinch') { if (h.grab && free && Math.abs(h.vx) > .5) st.yawV = clamp(h.vx * 2.4, -3, 3) * flip; h.grab = null; h.down = null; HandFX.hit('free', h.rx ?? h.x, h.ry ?? h.y); if (!d0.used && !d0.drag && (d0.el || now - d0.t < 900)) press(d0); }
    // 食指停在按钮上：转满一圈就是点击
    if (h.g === 'point' && aged && el && el === h.dwell && game !== 'adv') { if (!h.dwelt) { h.dwellT += dt; h.ring = clamp((h.dwellT - .10) / .60); if (h.dwellT > .70) { h.dwelt = true; HandFX.hit('pinch', h.x, h.y); press({ x: h.x, y: h.y, el }); } } } else if (h.g !== 'pinch' || el !== h.dwell) { h.dwell = el; h.dwellT = 0; h.dwelt = false; }
    // 张开手：画面跟着手掌转。手一换动作就停，不会带着画面乱跑
    if (solo && h.g === 'open' && (free || game === 'deco' && !box) && now - h.gT > 60) { if (!h.palm) h.palm = { x: h.rx ?? h.x, y: h.ry ?? h.y, on: false }; if (h.palm.on) { takeOver(); freeT = 20; coach.did(0, speed * dt, .8); say = '画面跟着手掌转'; } } else if (h.palm) { if (h.palm.on && free && h.g !== 'fist' && Math.abs(h.vx) > .5) st.yawV = clamp(h.vx * 3, -4, 4); h.palm = null; }
    if (box === $('card') && list.length === 1 && h.g === 'open' && aged && reel.palm(h)) HandFX.hit('swipe', h.x, h.y, { dir: Math.sign(h.vx) });
    // 握拳：别的场景回圣诞树；在树前先聚光，张开手就变成星河。握一次只做一件事
    if (solo && h.g === 'fist' && speed < .8) {
      if (box || showing) { if (!h.fired) { h.hold += dt; say = box ? '握住：关闭' : '握住：结束'; if (h.hold > HOLD.fist) { h.fired = 'fist'; actT = now; HandFX.hit('fist', h.x, h.y); if (box) box.close(); else endShow(); } } }
      else if (free && !h.fired && !h.charge && current !== 'tree') { h.hold += dt; say = '握住：回到圣诞树'; if (h.hold > HOLD.fist) { h.fired = 'fist'; actT = now; HandFX.hit('fist', h.x, h.y); M.sfx('chime', .8); if (go('tree')) coach.did(3); } }
      else if (free && !h.fired && current === 'tree' && st.mix > .9) { h.charge = Math.min(1, (h.charge || 0) + dt / .6); if (!h.sucked) { h.sucked = true; M.sfx('suck', .8); } hd.force = .75 * h.charge; hd.r = .5; say = h.charge > .6 ? '张开手，星河展开' : '光正在聚到手里'; }
      else if (free && h.fired) say = '张开手，再做下一个动作';
      h.ring = h.charge ? h.charge : clamp(h.hold / HOLD.fist);
    } else if (h.g !== 'fist' && h.g !== 'none') {
      if (h.charge) { const c = h.charge; h.charge = 0; h.sucked = false; if (h.g === 'open' && c > .55 && free && current === 'tree') { h.gT = now + 900; actT = now; HandFX.hit('open', h.x, h.y); M.sfx('chime'); if (go('galaxy', { style: 'nova' })) coach.did(2); } }
      if (h.fired && h.g !== h.fired) h.fired = '';
    }
    if (game === 'adv') { h.vic = !box && !heart && h.g === 'victory' && aged ? (h.vic || 0) + dt : 0; if (h.vic > .5 && h.vic < 99) { h.vic = 99; HandFX.hit('victory', h.x, h.y); Game.quest().test.emote('hand'); } }
    // 剪刀手：照片烟花；竖起拇指：下一个场景
    if (h.g === 'victory' || h.g === 'thumb') { if (solo && free && !h.fired && speed < .6 && now - actT > 450 && !(coach.on && coach.i < 4)) { h.hold += dt; say = h.g === 'victory' ? '停住：照片烟花' : '停住：下一个场景'; if (h.hold > HOLD[h.g]) { h.fired = h.g; actT = now; HandFX.hit(h.g === 'thumb' ? 'swipe' : 'victory', h.x, h.y, { dir: 1 }); M.sfx('chime', .8); if (h.g === 'victory') photoShow(0); else go(forms[(forms.indexOf(current) + 1) % forms.length]); h.hold = 0; } } h.ring = clamp(h.hold / HOLD[h.g]); } else if (h.g !== 'fist') h.hold = Math.max(0, h.hold - dt * 3);
    if (game === 'snow' && h.g === 'fist' && !h.shot) { h.shot = true; Game.tap(h.x, h.y); } if (h.g !== 'fist' && h.g !== 'none') h.shot = false;
    if (h.g === 'point' && free && !el) { E.sparks(h.x, h.y, speed > .08 ? 5 : 1, { speed: .7, life: 1.5, spread: .1, vx: h.vx * .8, vy: -h.vy * .8 }); say = say || '指着按钮停一下，就是点击'; }
    if (free) st.hands[i] = hd;
  });
  aimAt(hover); const name = hover && (hover.getAttribute('aria-label') || hover.textContent || '').trim().slice(0, 12);
  const words = !list.length ? '把手举到镜头前' : name ? `停一下或捏一下：${name}` : say || (game === 'catch' ? '左右移动手来接礼物' : game === 'snow' ? '捏一下或握拳，扔雪球' : box === $('card') ? '张开手挥一下，看下一张；握拳收起来' : box ? '食指选按钮，握拳关闭' : showing ? '握拳停住，结束表演' : current === 'tree' ? '握拳再张开，变成星河' : '张开手转画面，握拳回圣诞树'); if (words !== said) $('sayGesture').textContent = said = words;
}
// 每一帧画面都跟着手转，不等摄像头
function handStep(dt) {
  if (!Hands.running && !live.length) return; Hands.frame(dt); const free = !modal() && (!Game.on || Game.on === 'deco');
  if (zoomD && live.length === 2 && free) { const [a, b] = live, d1 = Math.hypot((a.rx - b.rx) * st.aspect, a.ry - b.ry); if (Math.abs(d1 - zoomD) > .05) takeOver(); const d = d1; st.zoomTo = RM.on ? clamp(zoomZ * zoomD / Math.max(d, .1), .2, 5) : zoomLim(zoomZ * zoomD / Math.max(d, .1)); st.zoom += (st.zoomTo - st.zoom) * (1 - Math.exp(-dt * 9)); }
  if (zoomD && live.length === 2 && free && !showing) { const m = [(live[0].rx + live[1].rx) / 2, (live[0].ry + live[1].ry) / 2]; if (!zoomM) zoomM = { x: m[0], y: m[1], on: false }; const dx = m[0] - zoomM.x, dy = m[1] - zoomM.y; if (!zoomM.on) { if (Math.hypot(dx * st.aspect, dy) > .05) { zoomM = { x: m[0], y: m[1], on: true }; takeOver(); } } else { const k = 1 - Math.exp(-dt * 16), x = dx * k, y = dy * k; zoomM.x += x; zoomM.y += y; st.yaw += x * 4.6 * flip; st.yawV = 0; st.pitchTo = plim(st.pitchTo + y * 1.8); } }
  // 手挥出镜头时，画面顺着再转一会儿，不会一下子停住
  { const h = live.find(h => h.palm && h.palm.on); if (h) gone = { h, v: h.vx }; else if (gone) { if (!live.includes(gone.h) && free && !showing && Math.abs(gone.v) > .45) st.yawV = clamp(gone.v * 2.6, -3.2, 3.2) * flip; gone = null; } }
  live.forEach((h, i) => { const p = h.palm; if (p && free && !showing && !zoomD) { const dx = h.rx - p.x, dy = h.ry - p.y; if (!p.on && Math.hypot(dx * st.aspect, dy) > .014) { p.on = true; p.x = h.rx; p.y = h.ry; takeOver(); st.yawV = 0; } else if (p.on) { p.x = h.rx; p.y = h.ry; const v = .72 + Math.min(1.15, Math.hypot(h.vx, h.vy) * .85); p.gx = (p.gx || 0) + dx * 5.6 * v; p.gy = (p.gy || 0) + dy * (current === 'galaxy' ? 4.2 : 2.1) * Math.min(v, 1.3); if (!gentle && (p.dust = (p.dust || 0) + Math.hypot(dx * st.aspect, dy)) > .035) { p.dust = 0; E.sparks(h.rx, h.ry, 3, { speed: .5, life: 1.9, size: .05, spread: .25, color: (TINT[current] || TINT.tree)[Math.random() < .5 ? 0 : 1], shape: (TINT[current] || TINT.tree)[2], power: 1.1, vx: h.vx * .9, vy: -h.vy * .9 }); } const k = 1 - Math.exp(-dt * 30), x = p.gx * k, y = p.gy * k; p.gx -= x; p.gy -= y; st.yaw += x * flip; st.yawV = 0; st.pitchTo = plim(st.pitchTo + y); } } const c = h.grab; if (c && free && !showing && !zoomD && h.g === 'pinch') { if (!c.on) { c.on = true; takeOver(); st.yawV = 0; } freeT = 20; const k = 1 - Math.exp(-dt * 26), x = (h.rx - c.x) * k, y = (h.ry - c.y) * k; c.x += x; c.y += y; st.yaw += x * 5 * flip; st.yawV = 0; st.pitchTo = plim(st.pitchTo + y * (current === 'galaxy' ? 4 : 2)); } const q = st.hands[i]; if (q) { q.x = h.rx; q.y = h.ry; } });
}
function moveRings(dt) { handStep(dt); rings.forEach((r, i) => { const h = live[i]; r.classList.toggle('on', !!h); if (!h) { r.at = null; return; } const a = r.at = [h.rx ?? h.x, h.ry ?? h.y]; r.style.transform = `translate(${a[0] * innerWidth}px,${a[1] * innerHeight}px)`; r.style.setProperty('--p', 1 - (h.ring || 0)); r.dataset.g = h.g; r.classList.toggle('lock', !!aimed && i === 0); });
  HandFX.step(dt, live, { lock: !!aimed, adv: Game.on === 'adv' && !modal(), mid: Game.on === 'adv' ? Game.quest().mid0 : null, heart: Game.on === 'adv' ? clamp(heartAdv / .4) : clamp(heartHold / .4) }); }
const hc = $('bones'), hx = hc.getContext('2d');
function drawHands(list) {
  hx.clearRect(0, 0, hc.width, hc.height); hx.lineWidth = 2.5; hx.lineCap = hx.lineJoin = 'round';
  for (const h of list) { const P = h.p.map(q => [q[0] / h.aspect * hc.width, q[1] * hc.height]); hx.strokeStyle = '#ffd68a'; hx.beginPath(); for (const b of BONES) b.forEach((k, i) => i ? hx.lineTo(...P[k]) : hx.moveTo(...P[k])); hx.stroke(); hx.fillStyle = '#fff'; for (const q of P) { hx.beginPath(); hx.arc(q[0], q[1], 2.6, 0, TAU); hx.fill(); } }
}
window.HP = () => hotPts; window.directTest = (f, i, u) => { direct(f, i, true); cine.t = cine.T * (u || 0); };
window.handTest = c => { document.body.classList.add('hands'); if (c) coach.start(true); return Hands.test({ onHands }); };
let opening = false;
const setG = (t, on) => [$('gesture'), $('advCam')].forEach(b => { UI.label(b, t); b.setAttribute('aria-pressed', on); });
async function startHands() {
  if (opening) return; opening = true; HandFX.warm(); setG('正在开启', false); $('cam').hidden = false;
  try { await Hands.start({ video: $('video'), onHands, onStatus: s => { $('sayGesture').textContent = s === 'camera' ? '请允许使用摄像头' : s === 'model' ? '正在准备手势识别' : '把手举到镜头前'; } }); setG('关闭手势', true); document.body.classList.add('hands'); E.light = true; if (Game.on === 'adv') toast('先把手举好，再往哪边移，小雪就往哪边走；捏一下互动或扔雪球；握拳停下', 7000); else coach.start(); }
  catch (e) { console.warn(e); stopHands(); const n = e && e.name; toast(n === 'NotAllowedError' ? '没有摄像头权限。请在浏览器里允许后再试' : n === 'NotFoundError' || e.message === 'nocamera' ? '没有找到摄像头，可以用鼠标或手指玩' : '手势没有开启成功，请刷新后再试', 5200); }
  opening = false;
}
function stopHands() { Hands.stop(); E.light = false; $('cam').hidden = true; setG('手势操作', false); st.hands = [null, null]; st.zoomTo = 1; live = []; aimAt(null); coach.end(); document.body.classList.remove('hands'); rings.forEach(r => r.classList.remove('on')); }
$('camClose').onclick = stopHands; $('relearn').onclick = () => { $('guide').close(); if (Hands.running) coach.start(true); else { try { localStorage.removeItem('christmas-hand'); } catch (e) {} startHands(); } };

/* ---------- 天灯：写一个愿望，让它飞上天 ---------- */
const box = { get: () => { try { const v = JSON.parse(localStorage.getItem('christmas-wishes') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }, add: t => { try { localStorage.setItem('christmas-wishes', JSON.stringify([...box.get(), t].slice(-99))); } catch (e) {} } };
$('wish').onclick = () => { if (!st.started || st.growing || showing || modal()) return; const n = box.get().length; $('wishCount').textContent = n ? `这里已经飞出 ${n} 盏天灯` : ''; $('wishText').value = ''; $('wishBox').showModal(); $('wishText').focus(); };
$('wishForm').onsubmit = e => { e.preventDefault(); const t = $('wishText').value.trim() || $('wishText').placeholder; $('wishBox').close(); box.add(t); launch(t); later(() => Game.stamp('wish'), 4500); };
function launch(t) { const far = current !== 'lake'; if (far) go('lake'); later(() => { if (current !== 'lake') return; World.art(t); st.wish = 0; st.lanternTo = 1; freeT = 0; document.body.classList.add('wishing'); direct('wish', 0, !far); if (far) { E.cut(true); E.place(aim(0)); } M.sfx('lift'); later(() => { if (!gentle && current === 'lake' && st.wish > 0) [[.2, .22, 5], [.8, .22, 5], [.5, .14, 3]].forEach(([x, y, k], i) => E.firework(x, y, { type: k, delay: i * .7, ...(k === 3 ? { a: '#ff9ab4', b: '#ff2f5e', size: 1.5 } : {}) })); }, 11000); }, far ? 1500 : 60); }

/* ---------- 小屋冰箱：贴三张照片，每次离开小屋就换三张 ---------- */
const withPic = notes.map((o, i) => [o, i]).filter(q => q[0].photo), pics = []; let wall = [], wallN = 0, framePts = [];
function hang(n, ok) {
  if (window.PACK && !ok) { photosReady.then(() => hang(n, true)); return; } // 网上的版本：照片晚一点到
  const L = withPic.length; if (!L) return; const pickd = []; for (let k = 0; k < Math.min(3, L); k++) pickd.push(withPic[(n * 3 + k) % L]);
  const wide = pickd.findIndex(q => { const d = raw(q[0]); return d && d.naturalWidth > d.naturalHeight; }); if (wide > 0) pickd.unshift(...pickd.splice(wide, 1)); // 横的照片放在最上面
  let left = pickd.length; const got = [], put = () => { if (--left) return; const f = () => { if (!World.ready) return later(f, 300); wall = pickd; for (let k = 0; k < 3; k++) pics[k] = got[k]; if (!World.photos(got.slice(), pickd.map(q => q[0].title || ''))) got.forEach(p => { if (p && !p.isConnected) $('frames').append(p); }); }; f(); };
  pickd.forEach(([o], k) => { const d = raw(o); if (d) { got[k] = d; put(); return; } const im = new Image(); im.alt = ''; im.onload = () => { got[k] = im; put(); }; im.onerror = put; const q = (window.PHOTOS || {})[o.photo]; im.src = q && q.src || o.photo; });
}
hang(0);
const frameHit = (x, y) => { let r = -1; framePts.forEach((q, k) => { const X = q.map(p => p[0]), Y = q.map(p => p[1]); if (wall[k] && x > Math.min(...X) && x < Math.max(...X) && y > Math.min(...Y) && y < Math.max(...Y)) r = wall[k][1]; }); return r; };
/* ---------- 小屋里可以点的东西 ---------- */
let hotPts = [], hotMade = false, hotI = -1, hotPop = 0, turnN = 0;
const hotAt = (x, y) => { let L = []; hotPts.forEach((p, i) => { const h = p[4], a = Math.abs(x - h[0]) / h[2], b = Math.abs(y - h[1]) / h[3], k = h[4] ? Math.max(a, b) : Math.hypot(a, b); if (k < 1 && h[6]) L.push([k, i, h[5], p[5]]); }); if (L.some(q => !q[3])) L = L.filter(q => !q[3]); if (!L.length) return -1; const f = L.filter(q => q[0] < .88), z = Math.max(...(f.length ? f : L).map(q => q[2])); L = L.filter(q => q[2] > z - .9); return L.reduce((a, b) => b[0] < a[0] ? b : a)[1]; };
// 前面的人挡住照片时，点到的是人；-2 是照片
const pick = (x, y) => { const h = hotAt(x, y); return current === 'room' && frameHit(x, y) >= 0 && !(h >= 0 && sceneHots()[h][0] === 'couple') ? -2 : h; };
let onCv = false; addEventListener('pointermove', e => { onCv = e.target === cv && e.pointerType === 'mouse'; }, true);
let lastTap = { t: -1e9, x: 0, y: 0 }, cuNow = '', roomHots = null; const sceneHots = () => current === 'room' ? roomHots ||= World.cozy().HOT.concat(World.cozy2().HOT, World.xmas().HOT, World.modern().HOT) : World.scenery().HOT[current] || [];
function placeHots() { const on = World.ready && st.started && !st.growing && !Game.on && !showing && !document.body.classList.contains('wishing') && (current === 'room') === (st.place === 'room') && (current === 'lake') === (st.place === 'lake') && !st.pre && st.mix > .7; if (!on) { if (hotPts.length) { hotPts = []; UI.moveHots(false); UI.nearHot(-1); } st.hotK = 0; return; } const H = sceneHots(); if (hotMade !== current) { hotMade = current; UI.hots(H, roomAct); } const D0 = st.dist * st.zoom, least = matchMedia('(pointer: coarse)').matches ? .036 : .026; hotPts = H.map(([, , p, r, o = {}]) => { if (typeof p === 'function') p = p(); const a = E.toScreen(p), h = Math.max(least, Math.abs(E.toScreen([p[0], p[1] + r, p[2]])[1] - a[1])), w = o.ax ? Math.max(least / st.aspect, Math.abs(E.toScreen(p.map((v, i) => v + o.ax[i]))[0] - E.toScreen(p.map((v, i) => v - o.ax[i]))[0]) / 2) : h * (o.w || r) / r / st.aspect, d = o.dot ? E.toScreen(o.dot) : a, seen = D0 - a[2] > 1; return [seen ? d[0] : -9, d[1], a[2], h, [a[0], a[1], w, h, !!o.box, a[2], seen], !!o.bg]; }); UI.moveHots(!modal() && st.cross < .2, hotPts); const over = mouse && !Hands.running && !modal() && onCv, nh = over && !(ptrs.size && moved > slop) ? pick(mouse.x, mouse.y) : -1; UI.nearHot(nh); UI.hotText(H); { const aim = nh >= 0 ? nh : Hands.running && aimed && aimed.classList.contains('hot') ? [...$('hots').children].indexOf(aimed) : -1; hotPop = Math.max(0, hotPop - 1 / 30); if (aim >= 0 && !Hands.busy && hotI !== aim && hotPop <= 0) { if ((st.hotK || 0) < .06) hotI = aim; } const want = hotPop > 0 ? 1.5 : aim >= 0 && aim === hotI ? 1 : 0; st.hotK = (st.hotK || 0) + (want - (st.hotK || 0)) * .16; if (H[hotI] && st.hotK > .01) { const q = H[hotI], o = q[4] || {}, r = q[3]; st.hotP = typeof q[2] === 'function' ? q[2]() : q[2]; st.hotS = o.ax ? o.ax.map((v, i) => Math.max(r * (i === 1 ? 1.25 : .8), Math.abs(v) * 1.3)) : [r * 1.3, r * 1.3, r * 1.3]; } } const cu = (nh >= 0 || nh === -2) && !ptrs.size ? 'pointer' : ''; if (cu !== cuNow) cv.style.cursor = cuNow = cu; }
let hooked = false; const hookPlay = () => { if (hooked || !World.PL()) return; hooked = true; World.PL().hook = { sfx: (...q) => M.sfx(...q), note: n => M.bellNote(n), hearts: UI.hearts }; };
function roomAct(k) {
  hookPlay();
  const Z = World.cozy(), i = sceneHots().findIndex(h => h[0] === k), [x, y, z] = hotPts[i] || [.5, .5, 0], glow = (n, c, o = {}) => E.sparks(x, y, n, { z, speed: .8, life: 1.5, size: .012, color: c, ...o }); if (i >= 0) { UI.tapped(i); hotI = i; hotPop = .5; } const H = sceneHots()[i], src = H ? (typeof H[2] === 'function' ? H[2]() : H[2]) : [0, 0, 0], P = World.PL(), play = (n, o = {}) => { const ok = P.start(n, { src, ...o }); if (ok) seeUs(n); return ok; }; P.notice(src); if (current !== 'room' && k !== 'couple') return sceneAct(k, x, y, z, glow, play, src);
  if (k === 'couple') { if (P.busy()) return; const n = turnN++ % 3; if (n === 1) return void play('touch'); World.AC().cuddle(); UI.hearts(x, y - .10, 9); M.sfx('kiss'); later(() => M.sfx('chime', .6), 300); }
  else if (k === 'throw') { if (Z.S.up) { play('warm'); return; } play('blanket', { open: P.S.open ? 0 : 1 }); }
  else if (k === 'cat') { if (!play('hug', { item: 'cat', s: 1.25, a: -.2 })) return; M.sfx('purr'); }
  else if (k === 'lamp') { Z.S.lamp = Z.S.lamp ? 0 : 1; M.sfx('tick', 1.4); }
  else if (k === 'gram') { $('song').click(); glow(22, [1, .75, .35]); play('groove'); }
  else if (k === 'cocoa') play('drink', { src: P.S.pot });
  else if (k === 'cookie') { if (play('eat', { item: 'cookie' })) M.sfx('pop', .5); }
  else if (k === 'train') { Z.S.train = 1; M.sfx('train'); }
  else if (k === 'teddy') { if (play('hug', { item: 'teddy', s: .82, a: -.55, src: [3.28, -2.32 + .70, .72] })) M.sfx('squeak'); }
  else if (k === 'sock') { M.sfx('chime', .7); glow(40, [1, .8, .4]); turnN++ % 2 ? play('eat', { item: 'cane' }) : play('gift'); }
  else if (k === 'tree') { setTheme(theme + 1); glow(70, [1, .85, .5], { speed: 1.3 }); play('cheer'); }
  else if (k === 'dog') { World.cozy2().S.dog = 1; play('wave'); UI.hearts(x, y - .05, 4); M.sfx('woof'); later(() => M.sfx('woof', .8), 260); }
  else if (k === 'fridge') openFridge();
  else if (k === 'door') { const Z2 = World.cozy2().S; if (Z2.dopen) { Z2.dopen = 0; M.sfx('squeak', .5); later(() => M.sfx('thud', 1.2), 700); return; } Z2.dopen = 1; M.sfx('thud', 1.4); later(() => M.sfx('thud', 1.4), 220); later(() => { M.sfx('bells'); const f = [-4.9, -.6, -.1]; for (let n = 0; n < 6; n++) later(() => { if (!Z2.dopen || current !== 'room') return; const s = E.toScreen([f[0], f[1] + Math.random() * 1.6, f[2]]); E.sparks(s[0], s[1], 26, { z: s[2], speed: 1.0, life: 2.6, size: .012, color: [.85, .93, 1], vy: -.2 }); }, n * 260); if (Z2.dopen && current === 'room') play('wave', { src: [-4.8, -.9, -.1] }); }, 700); }
  else if (k === 'clock') { World.cozy2().S.clock = 1; for (let n = 0; n < 4; n++) later(() => { M.bellNote(n); glow(16, [1, .8, .42]); }, n * 520); play('cheer'); }
  else if (k === 'adv') { M.sfx('chime'); glow(60, [1, .82, .45], { speed: 1.1 }); play('eat', { item: ['cane', 'cookie', 'marsh'][turnN++ % 3] }); }
  else if (k === 'horse') { World.cozy2().S.horse = 1; M.sfx('step'); later(() => M.sfx('chime', .6), 200); glow(22, [1, .85, .6]); }
  else if (modern(k, glow, play)) return;
  else if (k === 'window') $('wish').click();
  else if (k === 'rbell') { [0, 4, 2, 7].forEach((n, i) => later(() => { M.bellNote(n); glow(20, [1, .82, .42], { speed: 1 }); }, i * 220)); M.sfx('bells', .7); play('cheer'); }
  else if (k === 'books') { M.sfx('paper'); glow(30, [1, .85, .55]); play('read'); }
  else if (k === 'scarf') { P.S.sw = 1; UI.hearts(x, y, 5); M.sfx('chime', .6); M.sfx('whoosh', .3); if (!P.busy()) World.AC().cuddle(); }
  else if (k === 'fire') { P.S.log = 1; play('warm'); later(() => { Z.S.fire = 1; M.sfx('thud', .6); }, 850); Game.stamp('fire'); for (let n = 0; n < 5; n++) later(() => { E.sparks(x + (Math.random() - .5) * .05, y, 14, { z, speed: 1.1, life: 1.5, size: .010, color: [1, .5, .12], vy: 1.5 }); M.sfx('crackle', 1.6); }, 850 + n * 130); }
}
/* 现代家具：开了就能关 */
function modern(k, glow, play) {
  const X = World.modern().S, on = q => { X[q] = X[q] ? 0 : 1; M.sfx('tick', X[q] ? 1.3 : .9); return X[q]; }, here = f => () => { if (current === 'room') f(); };
  if (k === 'tv') { if (X.tv || X.game) { X.tv = X.game = 0; M.sfx('tick', .8); } else { X.ch = (X.tn || 0) % 3; X.tn = (X.tn || 0) + 1; X.tv = 1; M.sfx('tick', 1.3); M.sfx('chime', .5); } }
  else if (k === 'console') { if (X.game) { X.game = 0; M.sfx('tick', .8); return true; } X.game = 1; [0, 4, 7, 12].forEach((n, i) => later(() => M.bellNote(n), i * 90)); later(here(() => play('game')), 1100); }
  else if (k === 'speaker') { X.spk = 1; $('song').click(); play('groove'); }
  else if (k === 'oven') { if (on('oven')) { M.sfx('squeak', .4); later(here(() => { M.sfx('chime', .6); play('eat', { item: 'cookie' }); }), 900); } else later(() => M.sfx('thud', .5), 420); }
  else if (k === 'stove') { if (on('stove')) { M.sfx('crackle', 1); play('warm'); } }
  else if (k === 'tap') { if (on('tap')) M.sfx('pop', .4); }
  else if (k === 'wash') { if (on('wash')) M.sfx('chime', .4); }
  else if (k === 'coffee') { if (X.brew > 0) return true; X.brew = 1; M.sfx('tick', 1.2); M.sfx('purr', .6); later(here(() => { M.sfx('chime', .7); play('drink', { cup: 'mug', src: null }); }), 3300); }
  else if (k === 'micro') { if (X.micro > 0) return true; X.pop = 1; X.micro = 1; M.sfx('tick', 1.2); for (let i = 0; i < 9; i++) later(here(() => M.sfx('pop', .3 + .2 * Math.random())), 900 + i * 300 + Math.random() * 160); later(here(() => { M.bellNote(9); play('eat', { item: 'pop' }); later(() => { X.pop = 0; }, 700); }), 4000); }
  else if (k === 'pc') { if (on('pc')) M.sfx('chime', .5); }
  else if (k === 'chair') { X.chair = 1; M.sfx('whoosh', .4); }
  else if (k === 'air') { if (on('air')) M.sfx('whoosh', .25); }
  else if (k === 'robot') { X.hop = X.robot ? .8 : 0; on('robot'); M.sfx('squeak', .6); UI.hearts(...E.toScreen(World.modern().HOT.find(h => h[0] === 'robot')[2]()).slice(0, 2), 3); }
  else return false; return true;
}
/* 冰箱：镜头推近，门打开，小精灵在偷吃 */
function openFridge() { const X = World.xmas(), F = X.F; if (X.S.fopen) { X.S.fopen = 0; M.sfx('squeak', .4); later(() => { M.sfx('thud', 1.1); M.sfx('tick', 1.1); }, 620); return; } stopAuto(); takeOver(); X.S.fopen = 1; X.S.fridge = 1; const tk = X.S.tk = (X.S.tk || 0) + 1, still = () => X.S.fopen && X.S.tk === tk && current === 'room'; M.sfx('tick', 1.2); M.sfx('chime', .7); if (Math.hypot(RM.x - F.x, RM.z + 2.6) > 5.2 || Math.abs(RM.x - F.x) > 2.2) RM.fly = poseOf({ x: F.x - .3, y: EYE, z: st.aspect < 1 ? 3.4 : 1.7, yaw: Math.round(RM.yaw / TAU) * TAU, pitch: .10 }); const at = () => E.toScreen([F.x - .2, -.55, -2.3]); later(() => { if (!still()) return; const s = at(); E.sparks(s[0], s[1], 60, { z: s[2], speed: .9, life: 2, size: .012, color: [1, .86, .55] }); }, 1700); later(() => { if (!still()) return; M.sfx('squeak'); const s = at(); UI.hearts(s[0], s[1] - .08, 3); }, 3600); }
/* 每个场景里的小互动 */
// 小屋里：吃东西、拆礼物的时候，镜头走近一点，演完再退回来
let backV = null; const NEAR = /^(eat|drink|feed|gift|hug|read|rose|touch|blanket|game)$/;
let zoomUs = false; // 别的场景：表演时镜头推近两个人
let usV = null, usL = null, usT = -1e9; function usStep() { const P = World.ready && World.PL(); if (!zoomUs) { usV = null; return false; } if (!usV) { usV = performance.now() - usT < 4500 && !st.panTo.some(v => v) && usL ? usL : { look: st.look.slice(), dist: st.dist / st.base, pitch: st.pitch, f: st.f / 2.75 }; st.panTo = [0, 0, 0]; } if (!P || !P.busy() || Game.on || showing || modal()) { zoomUs = false; if (!Game.on && !showing && SHOTS[current] && current !== 'room') { if (st.free) { if (usV) { E.camera({ ...usV, aper: .6, w: 1.6 }); st.panTo = [0, 0, 0]; usL = usV; usT = performance.now(); } } else { direct(current, 0); cine.w = .9; } } return false; } const A = World.AC(), S = A.me.S, o = { look: [0, 1, 2].map(i => (A.me.p[i] + A.he.p[i]) / 2 + (i === 1 ? S * (current === 'galaxy' ? .2 : .48) : 0)), dist: clamp(S * (st.aspect < 1 ? 4.4 : 3.5) / st.base, .26, .9), pitch: .07, aper: .7, w: 1.7 }; E.camera(o); return true; }
function seeUs(n) { if (!NEAR.test(n) && !(current !== 'room' && /^(pray|warm)$/.test(n)) || Hands.running && live.length === 2) return; if (current !== 'room') { stopAuto(); zoomUs = true; return; } const A = World.AC(), P = World.PL(), a = P.seated() ? World.cozy().SOFA.a : 0, D = st.aspect < 1 ? 6.2 : 3.75, mx = (A.me.p[0] + A.he.p[0]) / 2, mz = (A.me.p[2] + A.he.p[2]) / 2, t = { x: clamp(mx + Math.sin(a) * D, -3.5, 3.5), y: EYE, z: mz + Math.cos(a) * D, yaw: Math.round((RM.yaw + a) / TAU) * TAU - a, pitch: P.seated() ? .17 : .22 }, tp = poseOf(t), at = () => RM.on && Math.hypot(RM.px - tp.px, RM.pz - tp.pz) < .3 && Math.abs(RM.yaw - tp.yaw) < .08; stopAuto(); takeOver(); if (!RM.on) return; if (!at()) { backV = { px: RM.px, py: RM.py, pz: RM.pz, D: RM.DT, yaw: RM.yaw, pitch: RM.pt }; RM.fly = tp; } const back = () => { if (current !== 'room') { backV = null; return; } if (P.busy()) return void later(back, 200); if (backV && at() && !ptrs.size) RM.fly = backV; backV = null; }; later(back, 900); }
window.orbShape = n => { SHAPE.a = SHAPE.b = n; SHAPE.k = 1; SHAPE.t = 0; };
function sceneAct(k, x, y, z, glow, play, src) {
  const N = World.scenery(), Z = N.S, go1 = (n, v = 1) => { Z[n] = v; };
  if (k === 'santa') { World.xmas().S.santa = 1; M.sfx('bells'); later(() => M.sfx('chime', .7), 350); for (let i = 0; i < 5; i++) later(() => glow(34, i % 2 ? [1, .82, .42] : [1, .4, .42], { speed: 1.5, life: 2, size: .014, vy: .5 }), i * 200); turnN++ % 2 ? play('gift') : play('wave'); }
  else if (k === 'elf') { World.xmas().S.elf = 1; M.sfx('bells', .8); play('groove'); for (let i = 0; i < 8; i++) later(() => { M.bellNote(i); glow(16, [[1, .8, .4], [1, .4, .45], [.5, .95, .6]][i % 3], { speed: 1.1 }); }, i * 330); }
  else if (k === 'bell') { go1('bell'); play('cheer'); for (let i = 0; i < 6; i++) later(() => { M.bellNote(i); glow(26, [1, .8, .42], { speed: 1.0 }); }, i * 480); }
  else if (k === 'air') { go1('air'); play('wave'); M.sfx('lift'); glow(90, [1, .78, .4], { speed: 1.2, life: 2.2, vy: -.5 }); }
  else if (k === 'post') { M.sfx('paper'); glow(20, [1, .85, .6]); later(() => $('openLetter').click(), 260); }
  else if (k === 'snowman') { M.sfx('pop'); glow(70, [.85, .93, 1], { speed: 1.2 }); play('wave'); }
  else if (k === 'bunny') { go1('bun'); M.sfx('squeak'); UI.hearts(x, y - .04, 3); }
  else if (k === 'tfire' || k === 'camp') { go1('fire'); play(turnN++ % 2 ? 'warm' : 'eat', { item: 'marsh' }); for (let n = 0; n < 5; n++) later(() => { E.sparks(x + (Math.random() - .5) * .02, y, 12, { z, speed: 1, life: 1.5, size: .010, color: [1, .5, .12], vy: 1.5 }); M.sfx('crackle', 1.6); }, n * 130); }
  else if (k === 'wheel' || k === 'caro') { M.sfx('gliss'); play('cheer'); for (let i = 0; i < 12; i++) later(() => E.sparks(x + Math.cos(i * .53) * .05 / st.aspect * 2, y + Math.sin(i * .53) * .09, 16, { z, speed: .7, life: 1.6, size: .014, color: i % 3 ? [1, .8, .45] : [1, .45, .5] }), i * 55); }
  else if (k === 'peng') { go1('peng'); M.sfx('sled', .6); M.sfx('squeak', .7); glow(40, [.7, .88, 1]); }
  else if (k === 'igloo') { M.sfx('thud', .6); later(() => { World.PL().S.peng = 3.2; M.sfx('squeak'); UI.hearts(x, y, 4); play('wave'); }, 350); }
  else if (k === 'lantern') $('wish').click();
  else if (k === 'cab') { M.sfx('tick'); go('room'); }
  else if (k === 'shake') { st.globeShake = 1; play('petals'); M.sfx('whoosh', .7); M.sfx('squeak', .6); const c = E.toScreen([0, .15, 0]); for (let q = 0; q < 4; q++) later(() => E.sparks(c[0], c[1], 150, { z: c[2], spread: 2.9, speed: .55, life: 3.2, size: .017, color: [.9, .95, 1], power: 1 }), q * 160); }
  else if (k === 'key') { go1('key'); play('groove'); for (let i = 0; i < 11; i++) later(() => M.bellNote(i), 150 + i * 260); glow(30, [1, .82, .45]); }
  else if (k === 'gsleigh') { go1('sleigh'); play('wave'); M.sfx('bells'); glow(40, [1, .85, .5]); }
  else if (k === 'plate') { M.sfx('chime'); play('touch'); UI.hearts(x, y - .04, 7); }
  else if (k === 'gtrain') { go1('train'); play('wave'); M.sfx('train'); glow(50, [1, .8, .45]); }
  else if (k === 'moon') { go1('moon'); play('wave'); M.sfx('squeak'); glow(50, [1, .88, .55], { speed: 1 }); flySleigh(); }
  else if (k === 'cst') { go1('cst'); play('cheer'); M.sfx('gliss'); later(() => UI.hearts(x, y, 7), 700); }
  else if (k === 'ptree') { M.sfx('chime'); E.sparks(x, y, 160, { z, speed: 2.2, life: 2, size: .014, color: [1, .85, .5] }); play('pray'); }
  else if (k === 'swing') { go1('swing'); M.sfx('whoosh', .5); UI.hearts(x, y - .2, 5); }
  else if (k === 'hb') { go1('hb'); play('cheer'); M.sfx('lift'); UI.hearts(x, y, 8); }
  else if (k === 'hteddy') { if (play('hug', { item: 'teddy', s: .80, a: -.5, src: World.scenery().D.tb.at })) M.sfx('squeak'); }
  else if (k === 'cake') { if (play('feed')) M.sfx('pop'); glow(26, [1, .6, .7], { speed: .5 }); }
  else if (k === 'hglass') { st.beat = 1.4; play('touch'); M.sfx('heart'); later(() => { st.beat = 1.4; M.sfx('heart'); }, 620); UI.hearts(x, y, 6); }
  else if (k === 'bouquet') { M.sfx('chime', .6); glow(60, [1, .35, .45], { speed: .9 }); play('rose'); }
  else if (k === 'cheers') play('drink', { cup: 'flute', src: [2.15, -2.32 + .83, 1.31] });
  else if (k === 'petals') { go1('petal'); play('petals'); M.sfx('gliss', .7); }
  else if (k === 'flake') { M.sfx('gliss'); play('petals'); E.sparks(x, y, 150, { z, speed: 1.6, life: 2, size: .02, color: [.7, .88, 1], shape: 3 }); const t0 = st.time, f = () => { const u = Math.min(1, (st.time - t0) / 2.4); st.flakeA = TAU * (1 - (1 - u) ** 3); if (u < 1 && current === 'snow') requestAnimationFrame(f); else st.flakeA = 0; }; f(); }
  else if (k === 'speng') { go1('peng'); play('groove'); M.sfx('squeak'); M.sfx('bells', .7); }
  else if (k === 'castle') { M.sfx('chime'); play('cheer'); for (let i = 0; i < 5; i++) later(() => E.firework(.3 + i * .1, .16 + .05 * (i % 2), { a: '#cfe8ff', b: '#6f9dff', size: 1.3 }), i * 260); }
  else if (k === 'xtal') { [0, 1, 2, 3].forEach(i => later(() => M.bellNote(i * 3 % 11), i * 140)); glow(50, [.7, .9, 1]); }
  else if (k === 'bellw') { M.sfx('bells'); play('groove'); glow(36, [1, .85, .5]); }
  else if (k === 'name') { st.stage = 1; play('cheer'); later(() => { st.stage = 0; }, 5000); M.sfx('gliss'); for (let i = 0; i < 9; i++) later(() => E.sparks(.26 + i * .06, y + (i % 2 ? .06 : -.06), 40, { speed: 1.1, life: 1.7, size: .013, color: [1, .82, .45] }), i * 80); }
  else if (k === 'tstar') { [0, 2, 4, 7, 9].forEach((n, i) => later(() => { M.bellNote(n); E.sparks(.2 + i * .15, y + .03 * Math.sin(i * 2), 30, { z, speed: .9, life: 1.8, size: .012, color: i % 2 ? [1, .85, .5] : [.8, .92, 1] }); }, i * 170)); }
  else if (k === 'tgift') { M.sfx('pop'); M.sfx('chime', .7); glow(110, [1, .8, .4], { speed: 1.8 }); play('gift'); }
  else if (k === 'tcandle') { M.sfx('crackle', 1.2); [0, 4, 7].forEach((n, i) => later(() => { M.bellNote(n); glow(26, [1, .72, .3], { speed: .7, vy: 1 }); }, i * 180)); play('pray'); }
}
function placeFrames() { // 直接双击打开网页时，照片用四个角贴到相框里
  if (st.place !== 'room' || !World.ready) { if (framePts.length) { framePts = []; pics.forEach(p => { p.style.opacity = 0; }); } return; }
  framePts = World.frames().map(c => c.map(p => E.toScreen(p))); pics.forEach((im, k) => { if (!im.isConnected) return; const q = framePts[k].map(p => [p[0] * innerWidth, p[1] * innerHeight]), [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, W = 300, H = 300, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d;
    im.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / W, (y1 - y0 + g * y1) / W, 0, g / W, (x3 - x0 + h * x3) / H, (y3 - y0 + h * y3) / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(7)).join(',')})`; im.style.transition = st.cross > .15 ? 'none' : ''; im.style.opacity = st.cross > .15 ? 0 : 1; });
}
/* ---------- 环境声：壁炉和冰刀 ---------- */
let ambT = 0, fireT = 0;
function ambience(dt) { if (!st.started || document.hidden) return; if (st.place === 'room') { if ((ambT -= dt) < 0) { ambT = .08 + Math.random() * .5; M.sfx('crackle', .8); if (Math.random() < .12) { const f = [(.5 - Math.random()) * .8, -1.95, -2.75], s = E.toScreen(f); E.sparks(s[0], s[1], 3, { z: s[2], speed: .35, life: 2, size: .011, color: [1, .5, .12], vy: 1.1 }); } } if ((fireT -= dt) < 0) { fireT = 2.2; M.sfx('fire'); } } else if (current === 'lake' && !showing && (ambT -= dt) < 0) { ambT = 1.15; M.sfx('skate', .8, Math.sin(st.time * .24) * .5); } }

/* ---------- 小游戏和「更多」菜单 ---------- */
const photoList = () => notes.map(o => o.photo && (window.PHOTOS || {})[o.photo]).filter(d => d && d.naturalWidth).sort(() => Math.random() - .5).slice(0, 4);
Game = window.GAMES({ her: herName, his: yourName, photos: photoList, light: () => {}, E, M, st, C, $, toast, later, go, direct, modal, stopAuto, gentle, current: () => current, names: [herName, yourName].filter(Boolean).join(' ♥ '), pics: (g, w, h) => framePts.forEach((q, k) => { let im = pics[k]; if (!im || !im.isConnected) return; const d = (window.PHOTOS || {})[im.getAttribute('src')]; if (d && d.naturalWidth) im = d; const p = q.map(a => [a[0] * w, a[1] * h]), A = 1, iw = im.naturalWidth, ih = im.naturalHeight, s = Math.min(iw / A, ih); g.save(); g.transform((p[1][0] - p[0][0]) / 300, (p[1][1] - p[0][1]) / 300, (p[3][0] - p[0][0]) / 300, (p[3][1] - p[0][1]) / 300, p[0][0], p[0][1]); g.drawImage(im, (iw - s * A) / 2, (ih - s) * .5, s * A, s, 0, 0, 300, 300); g.restore(); }) });
window.Game = Game; const more = on => { $('more').hidden = !on; $('moreBtn').setAttribute('aria-expanded', on); }; $('moreBtn').onclick = () => more($('more').hidden); addEventListener('pointerdown', e => { if (!$('more').hidden && !e.target.closest('#more, #moreBtn')) more(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') more(false); }); for (const k of ['gesture', 'auto', 'regrow', 'help', 'full']) if ($(k)) $(k).addEventListener('click', () => more(false));

/* ---------- 每帧：画面跟着音乐 ---------- */
let homeOn = false;
E.each = dt => {

  const [h, b] = M.poll(); if (h) st.hit = 1; if (b) st.beat = Math.max(st.beat, .55);
  if (current === 'heart' && !showing) { beatT -= dt; if (beatT <= 0) { beatT = 1.05; st.beat = 1.25; M.sfx('heart', .55); } }
  if (!Hands.running && !sucking) { if (mouse && performance.now() - mouse.t < 160) st.hands[0] = { x: mouse.x, y: mouse.y, vx: mouse.vx, vy: mouse.vy, force: 0, r: .3 }; else st.hands[0] = null; }
  st.lanterns += (((current === 'lake' || showing) ? st.lanternTo ?? .7 : .3) - st.lanterns) * (1 - Math.exp(-dt * .35)); ambience(dt); placeFrames(); placeHots();
  birthStep(dt); penStep(dt); directorStep(dt); walkStep(dt); flyStep(dt); { const h = !!st.free && st.started && !st.growing && !Game.on && !showing; if (h !== homeOn) $('home').classList.toggle('on', homeOn = h), $('home').inert = !h, document.body.classList.toggle('free', h); } Game.step(dt); autoStep(dt);
  placeOrbs(dt); moveRings(dt);
};
function layout() { const tall = innerWidth / innerHeight < .8; st.shiftTo = tall ? [0, -.17] : [0, .0]; }
/* ---------- 开场：雪夜的正门。从登录页进来时（?inside），门在外面那一页 ---------- */
const porch = window.porch || null; document.body.classList.toggle('inside', !porch);
if (porch) { porch.hole.onclick = () => { if (!$('begin').disabled && !$('begin').hidden) $('begin').click(); }; }
layout(); addEventListener('resize', layout); new ResizeObserver(() => document.body.style.setProperty('--tools', $('tools').offsetHeight + 'px')).observe($('tools')); musicLabel();
if (!E.init(cv)) { document.body.classList.add('nogl'); document.body.classList.remove('keyed'); $('invite').textContent = '这个浏览器不能显示粒子画面，请换最新版的 Chrome、Edge 或 Safari'; $('begin').hidden = true; $('intro').classList.remove('go', 'soon'); if (porch) porch.waiting(false); }
else { E.place(INTRO[0][1]); E.camera({ ...INTRO[0][1], w: .5 }); $('begin').disabled = !porch; (porch ? Promise.race([porch.ready, new Promise(r => later(r, 1500))]) : Promise.resolve()).then(() => E.load({ names: [herName, yourName].filter(Boolean).join(' ♥ '), cfg: C.couple || {} })).then(() => { try { Game.warm(); } catch (e) { console.error(e); } $('begin').disabled = false; document.body.classList.add('loaded'); { const go = () => { if (!st.started || st.growing) return later(go, 500); photosGo(); }; if (window.photosGo) go(); } if (porch && !keyed) porch.light(.55); if (!porch || keyed) later(() => E.prepare(), 16000); else E.prepare(); if (porch && !keyed && knocked && mob) M.shy = true; if (keyed || porch && knocked) $('begin').click(); }).catch(e => { console.error(e); if (porch) doorFail('画面没有准备好，请再试一次', String(e && e.message || e).slice(0, 90)); else { $('invite').textContent = '画面没有准备好，请刷新网页再试一次'; $('begin').hidden = true; } }); }
later(() => M.prepare(), 300);
/* ---------- 来访记录（只在网上的版本）：门开了才开始算，切到别的地方就停。小松看列表，小雪看得到有这个记录 ---------- */
if (window.PACK || window.inside) {
  const root = '/door/', tell = how => fetch(root + 'play', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ how }), credentials: 'same-origin', keepalive: true }).catch(() => {}); let on = false;
  const begin = () => { if (on || document.hidden || !st.started) return; on = true; tell('in'); }, end = () => { if (!on) return; on = false; tell('out'); };
  { const w = () => st.started ? begin() : later(w, 1000); w(); } setInterval(() => { if (on) tell('on'); }, 60000); document.addEventListener('visibilitychange', () => document.hidden ? end() : begin()); addEventListener('pagehide', end); addEventListener('pageshow', begin);
  const ask = () => fetch(root + 'plays', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null), two = n => String(n).padStart(2, '0'), clock = d => two(d.getHours()) + ':' + two(d.getMinutes()), long = ms => { const m = Math.round(ms / 60000); return m < 1 ? '不到 1 分钟' : m < 60 ? m + ' 分钟' : Math.floor(m / 60) + ' 小时' + (m % 60 ? ' ' + m % 60 + ' 分' : ''); };
  const look = (n = 0) => ask().then(a => { if (!a) { if (n < 5) later(() => look(n + 1), 8000); return; } $('seen').hidden = !a.seen; $('playsBtn').hidden = !a.list; }); { const w = () => st.started && !st.growing ? look() : later(w, 1500); w(); }
  $('playsBtn').onclick = async () => { more(false); $('playsList').textContent = ''; $('playsSum').textContent = '正在打开…'; if (!$('plays').open) $('plays').showModal(); const a = await ask(); if (!a || !a.list) { $('playsSum').textContent = '没有拿到记录，请再打开一次'; return; }
    $('playsSum').textContent = a.list.length ? `来过 ${a.list.length} 次，一共玩了 ${long(a.list.reduce((s, q) => s + q.ms, 0))}` : '还没有来过'; for (const q of a.list) { const li = document.createElement('li'), d = document.createElement('b'), t = document.createElement('span'), l = document.createElement('em'), A = new Date(q.a), B = new Date(q.b); d.textContent = `${A.getMonth() + 1} 月 ${A.getDate()} 日 周${'日一二三四五六'[A.getDay()]}`; t.textContent = `${clock(A)} – ${a.now - q.b < 90000 ? '正在玩' : clock(B)}`; l.textContent = long(q.ms); li.append(d, t, l); $('playsList').append(li); } };
}
window.appReady = true;
})();
