/* 看照片：照片直接从小照片里飞出来，变成一张大照片。左右拖动、滚轮、方向键都能翻，点照片外面就收起来 */
window.REEL = ({ E, st, look, show, notes, M, $, gentle, raw, aspOf, onSee, onClose }) => {
const box = $('card'), reel = $('reel'), strip = $('strip'), say = $('message'), N = notes.length, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => 1 - Math.pow(1 - t, 4);
const wrap = d => N > 2 ? ((d + N / 2) % N + N) % N - N / 2 : d, idx = i => ((i % N) + N) % N;
const HOLLY = '<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M29 24C22 26 20 33 12 31 13 27 8 27 5 22c5-1 5-5 9-8 2 4 6 3 9 2 0 4 4 4 6 8z" fill="#2f6b46"/><path d="M31 24c7 2 9 9 17 7-1-4 4-4 7-9-5-1-5-5-9-8-2 4-6 3-9 2 0 4-4 4-6 8z" fill="#3b7d53"/><path d="M8 22c8-1 14 0 20 3M52 22c-8-1-14 0-20 3" stroke="#dfeed8" stroke-opacity=".5" fill="none"/><g fill="#c7283a"><circle cx="26" cy="25" r="4.600"/><circle cx="34.500" cy="25.500" r="4.600"/><circle cx="30" cy="18.500" r="4.600"/></g><g fill="#fff" fill-opacity=".75"><circle cx="24.700" cy="23.400" r="1.200"/><circle cx="33.200" cy="24" r="1.200"/><circle cx="28.700" cy="17" r="1.200"/></g></svg>';
let solid = false, mt = 9, mistI = -1; const P = E.ps;
let at = 0, pos = 0, vel = 0, intro = 1, from = null, drag = null, moved = 0, raf = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0, W = 0, H = 0, wheelT = 0, palmT = -1e9, palmD = 0, auraN = 0, sized = [];
const prints = notes.map((o, i) => ({ o, i, tilt: ((i * 7) % 5 - 2) * .55, el: null, w: 0, h: 0, hi: 0 }));

/* 每张照片的大小：照片和字都要放得下，字在照片下面的白边上，不挡脸 */
function size(p) {
  const low = H < 520 && W > H, phone = W < 700 || low, pad = phone ? 10 : 14, top = low ? 14 : phone ? 58 : 30, bar = low ? 76 : phone ? 84 : 96, maxH = H - top - bar, maxW = phone ? W * .84 : Math.min(W * .60, 1180), fs = phone ? 17 : clamp(H * .025, 17, 23), text = p.o.text || '', a = p.bad ? 0 : aspOf(p.i);
  p.words = a === 0; if (p.words) { p.w = Math.min(maxW, 520); p.h = Math.min(maxH, p.w * .8); p.ph = 0; p.pad = pad; p.fs = fs * 1.35; p.y = top + maxH / 2; return; }
  p.side = low; if (low) { const c = clamp(W * .22, 130, 200); let h = maxH - pad * 2, w = h * a; if (w > maxW - c) { w = maxW - c; h = w / a; } p.pw = Math.round(w); p.ph = Math.round(h); p.w = Math.round(w + c + pad * 2); p.h = p.ph + pad * 2; p.pad = pad; p.fs = 16; p.y = top + maxH / 2; return; } // 横着拿手机：字放在照片旁边
  let w = maxW, h = 0, cap = 0; for (let k = 0; k < 7; k++) { const t = p.o.title ? fs * 1.75 : 0; cap = text ? Math.ceil(text.length * fs * 1.03 / (w - pad * 2 - 12)) * fs * 1.5 + t + pad * 1.7 : t + pad * 1.5; h = (w - pad * 2) / a; const over = h + pad + cap - maxH; if (over <= 0) break; w = Math.max(phone ? 200 : 260, (maxH - pad - cap) * a + pad * 2); h = (w - pad * 2) / a; }
  if (h + pad + cap > maxH) h = maxH - pad - cap; p.w = Math.round(w); p.ph = Math.round(h); p.h = Math.round(h + pad + cap); p.pad = pad; p.fs = fs; p.y = top + maxH / 2;
}
function dress(p) { const s = p.el.style; s.width = p.w + 'px'; s.height = p.words ? p.h + 'px' : ''; s.setProperty('--pad', p.pad + 'px'); s.setProperty('--fs', p.fs.toFixed(1) + 'px'); if (p.pic) { p.pic.style.height = p.ph + 'px'; p.pic.style.width = p.side ? p.pw + 'px' : ''; } p.el.classList.toggle('words', p.words); p.el.classList.toggle('side', !!p.side && !p.words); if (!p.words) p.h = p.el.offsetHeight || p.h; }
function fit() { W = innerWidth; H = innerHeight; prints.forEach(p => { size(p); if (p.el) dress(p); }); }
function make(p) {
  if (p.el) return; const f = p.el = document.createElement('figure'), c = document.createElement('figcaption'); f.className = 'print'; f.dataset.i = p.i;
  if (p.o.photo) { p.pic = document.createElement('div'); p.pic.className = 'pic'; const im = p.img = new Image(); im.alt = p.o.title || '我们的照片'; im.draggable = false; im.decoding = 'async'; const d = raw(p.o); im.src = d ? d.src : p.o.photo; im.onerror = () => { p.bad = true; p.pic.remove(); p.pic = null; size(p); dress(p); }; p.pic.append(im); f.append(p.pic); }
  if (p.o.title) { const b = document.createElement('b'); b.textContent = p.o.title; c.append(b); } if (p.o.text) { const s = document.createElement('span'); s.textContent = p.o.text; c.append(s); } f.append(c); c.insertAdjacentHTML('beforeend', HOLLY);
  p.dim = document.createElement('i'); f.append(p.dim); reel.append(f); size(p); dress(p); p.born = performance.now();
}
// 先放小图，马上能看到；清楚的原图准备好了再换上，不会闪
function sharp(p) { if (p.hi || !p.img || !raw(p.o)) return; p.hi = 1; const h = new Image(); h.src = p.o.photo; (h.decode ? h.decode() : new Promise((a, b) => { h.onload = a; h.onerror = b; })).then(() => { if (p.img) { p.img.src = h.src; p.keep = h; } }, () => {}); }

const chips = notes.map((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', o.title || `第 ${i + 1} 张`); const t = (window.THUMBS || {})[o.photo] || o.photo; if (t) { const im = new Image(); im.alt = ''; im.draggable = false; im.src = t; im.onerror = () => im.remove(); b.append(im); } b.onclick = () => to(i); strip.append(b); return b; });
function aura(p) { const t = (window.THUMBS || {})[p.o.photo] || p.o.photo, a = $('aura').children, e = a[auraN ^= 1], o = a[auraN ^ 1]; e.style.backgroundImage = t ? `url("${t}")` : 'none'; e.classList.add('on'); o.classList.remove('on'); }
/* 光点从小照片里飞出来，直接聚成立体的照片，然后变成清楚的大照片；照片外面留一圈星光 */
const picAt = p => [(p.side ? W / 2 - p.w / 2 + p.pad + p.pw / 2 : W / 2) / W, (p.y - p.h / 2 + p.pad + p.ph / 2) / H];
function gather(p, x, y) {
  const im = raw(p.o); solid = false; $('card3d').setAttribute('aria-pressed', 'false'); box.classList.remove('solid'); mistI = -1; mt = 9; if (gentle || !im || p.words || !p.ph) { box.classList.remove('mist'); box.classList.add('flat'); P.kill(); return false; }
  box.classList.add('mist'); box.classList.remove('flat'); const dim = P.dim, c = look(p.i); P.open({ screen: picAt(p), h: p.ph / H, maxW: 9, from: [x / W, y / H], form: 6, amp: .5, colors: c, dim: Math.max(.25, dim) }); if (!P.to(2, { img: im, dur: 1.05, colors: c })) { P.kill(); box.classList.remove('mist'); return false; } mistI = p.i; mt = 0; M.sfx('gliss', .35); return true;
}
// 点一下照片：变成立体的粒子照片，跟着鼠标转；再点一下变回来
function cube() { const p = prints[idx(at)]; if (!P.on || box.classList.contains('flat')) return; solid = !solid; $('card3d').setAttribute('aria-pressed', solid); box.classList.toggle('solid', solid); M.sfx(solid ? 'whoosh' : 'chime', .5); if (solid) P.set({ raw: true, quad: 0, h: Math.min(.74, p.ph / H * 1.06), screen: [.5, .45], maxW: .8 }); else { P.set({ raw: false, h: p.ph / H, screen: picAt(p), maxW: 9 }); mistI = p.i; mt = .75; } }
function settle(quiet) {
  const p = prints[idx(at)]; make(p); const now = at; if (!quiet) for (const d of [1, -1]) make(prints[idx(at + d)]); // 旁边的照片一张一张准备，打开的时候才不会卡
  [1, -1, 2, -2].forEach((d, k) => setTimeout(() => { if (box.open && at === now) make(prints[idx(at + d)]); }, (quiet ? 420 : 200) + k * 60)); [0, 1, -1].forEach((d, k) => setTimeout(() => { if (box.open && at === now) sharp(prints[idx(at + d)]); }, 720 + k * 260));
  aura(p); chips.forEach((c, k) => { c.classList.toggle('on', k === p.i); if (k === p.i) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); }); const c = chips[p.i]; strip.scrollTo({ left: c.offsetLeft - strip.clientWidth / 2 + c.offsetWidth / 2, behavior: quiet ? 'auto' : 'smooth' }); say.textContent = [p.o.title, p.o.text].filter(Boolean).join('。'); onSee(p.i);
}
function turn(d, slid) { if (!box.open || N < 2) return; at += d; M.sfx('whoosh', .4); settle(); const p = prints[idx(at)], g = Math.sign(d); if (!slid) gather(p, W / 2 + g * W * .34, p.y); else { gather(p, W / 2, p.y); mistI = -1; mt = 9; } }
function to(i) { const d = Math.round(wrap(i - at)); if (d) turn(d); }

function draw(now) {
  if (!box.open) { raf = 0; return; } raf = requestAnimationFrame(draw); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (!drag) { const n = Math.ceil(dt / .009), h = dt / n; for (let k = 0; k < n; k++) { vel += ((at - pos) * 130 - vel * 21) * h; pos += vel * h; } if (Math.abs(at - pos) < .0005 && Math.abs(vel) < .001) { pos = at; vel = 0; } }
  intro = Math.min(1, intro + dt / (gentle ? .01 : .62)); const E1 = ease(intro); tx += (mx - tx) * (1 - Math.exp(-dt * 7)); ty += (my - ty) * (1 - Math.exp(-dt * 7));
  mt += dt; const p0 = prints[idx(at)], q0 = P.now; if (q0 && q0.screen && box.classList.contains('mist')) { q0.amp = solid ? .5 : .5 * (1 - clamp((mt - .55) / .5)); q0.yaw += ((solid ? tx * .75 : 0) - q0.yaw) * (1 - Math.exp(-dt * 6)); } p0.mist = mistI === p0.i ? (mt < .14 && intro === 1 ? 1 - mt / .14 : clamp((mt - 1.0) / .42)) : 1; p0.sol = clamp((p0.sol || 0) + (solid ? dt : -dt) * 3.4);
  const a = prints[idx(Math.floor(pos))], b = prints[idx(Math.floor(pos) + 1)], w0 = mix(a.w, b.w, pos - Math.floor(pos)), phone = W < 700 && W < H, step = phone ? w0 / 2 + W * .27 : Math.min(w0 / 2 + 190, W * .47);
  for (const p of prints) { if (!p.el) continue; const d = wrap(p.i - pos), m = Math.abs(d), s = p.el.style; if (m > 2.4 || N < 3 && m > 1.6) { if (p.vis !== 0) { s.visibility = 'hidden'; p.vis = 0; } continue; } if (p.vis !== 1) { s.visibility = 'visible'; p.vis = 1; }
    const n = Math.min(m, 1), f = Math.max(0, m - 1), g = Math.sign(d), k = 1 - n, side = (phone ? .74 : Math.min(.60, 330 / p.w));
    let x = W / 2 + g * step * (n + f * .52), y = p.y + n * 6 + f * 10, z = mix(1, side, n * n * (3 - 2 * n)) * (1 - f * .22), r = p.tilt * (1 - k * .55) + g * (n * 3.6 + f * 3), o = clamp(2.35 - m);
    if (p.i === idx(at) && intro < 1 && from && !box.classList.contains('mist')) { const z0 = from.w / p.w; x = mix(from.x, x, E1); y = mix(from.y, y, E1) - Math.sin(E1 * Math.PI) * 26; z = mix(z0, z, E1); r = mix(from.r, r, E1); } else o *= clamp((now - p.born) / 350);
    s.transform = `translate3d(${(x - p.w / 2).toFixed(2)}px,${(y - p.h / 2).toFixed(2)}px,0) perspective(1500px) rotateY(${(tx * 5 * k - g * n * 9).toFixed(3)}deg) rotateX(${(-ty * 4 * k).toFixed(3)}deg) rotate(${r.toFixed(3)}deg) scale(${z.toFixed(4)})`;
    if (p === p0) o *= p.mist * (1 - p.sol); else { p.sol = 0; if (solid) o *= .5; } s.opacity = o.toFixed(3); p.dim.style.opacity = (n * .30 + f * .2).toFixed(3); const q = 100 - Math.round(m * 20); if (p.z !== q) s.zIndex = p.z = q; }
}
function open(i, o) { if (box.open || !N) return; fit(); at = i; pos = i; vel = 0; from = o; intro = o && !gentle ? 0 : 1; mx = my = tx = ty = 0; drag = null; moved = 0; box.classList.remove('in'); box.showModal(); box.focus(); settle(true); { const p = prints[idx(i)], m = o && gather(p, o.x, o.y); if (m) intro = Math.max(intro, .0); } void box.offsetWidth; box.classList.add('in'); last = performance.now(); if (!raf) raf = requestAnimationFrame(draw); }

/* 收起来：照片飞回原来的地方 */
box.addEventListener('close', () => { const p = prints[idx(at)], q = onClose(p.i), was = solid; drag = null; if (P.on) P.close(1.1); solid = false; mistI = -1; box.classList.remove('mist', 'solid'); if (was || p.mist < .5) return; if (gentle || !p.el || !q) return; const c = p.el.cloneNode(true), t = p.el.style.transform; c.classList.add('fly'); c.style.transform = t; document.body.append(c); const z = q.w / p.w, a = c.animate([{ transform: t, opacity: 1 }, { transform: `translate3d(${q.x - p.w / 2}px,${q.y - p.h / 2}px,0) perspective(1500px) rotateY(0deg) rotateX(0deg) rotate(${q.r}deg) scale(${z})`, opacity: 1, offset: .86 }, { transform: `translate3d(${q.x - p.w / 2}px,${q.y - p.h / 2}px,0) perspective(1500px) rotateY(0deg) rotateX(0deg) rotate(${q.r}deg) scale(${z})`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.45,.05,.25,1)' }); a.onfinish = a.oncancel = () => c.remove(); });

box.addEventListener('pointerdown', e => { moved = 0; if (e.button || e.target.closest('button, #strip') || N < 2) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p: pos, vx: 0, lx: e.clientX, t: performance.now() }; });
addEventListener('pointermove', e => { if (!box.open) return; if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, now = performance.now(); if (Math.abs(dx) > 6) moved = 1; if (moved) { pos = drag.p - dx / Math.max(260, W * .42); vel = 0; } const q = Math.max(8, now - drag.t); drag.vx = drag.vx * .6 + (e.clientX - drag.lx) / q * .4; drag.lx = e.clientX; drag.t = now; });
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; if (!moved || !box.open) return; const v = performance.now() - g.t > 90 ? 0 : g.vx; const far = Math.max(1, Math.round(Math.abs(pos - at))); let n = Math.round(pos - v * .4); n = clamp(n, at - far, at + far); if (n !== at) turn(n - at, Math.abs(pos - at) > .45); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
box.addEventListener('click', e => { if (moved) { moved = 0; e.stopPropagation(); return; } if (e.target.closest('button, #strip')) return; const f = e.target.closest('.print'); if (!f) { box.close(); return; } const d = Math.round(wrap(+f.dataset.i - at)); if (d) turn(d); else cube(); });
box.addEventListener('wheel', e => { e.preventDefault(); const now = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) < 8 || now - wheelT < 300) return; wheelT = now; turn(d > 0 ? 1 : -1); }, { passive: false });
box.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (k) { e.preventDefault(); turn(k); } });
addEventListener('resize', () => { if (!box.open) return; fit(); const p = prints[idx(at)]; if (P.on && p.ph && !solid) P.set({ h: p.ph / H, screen: picAt(p) }); });
$('card3d').onclick = cube; $('cardShow').onclick = () => { const i = idx(at); box.close(); show(i); }; $('cardPrev').onclick = () => turn(-1); $('cardNext').onclick = () => turn(1); box.classList.toggle('one', N < 2);
/* 手势：张开手左右挥一下就翻一张；手收回来的时候不会翻回去 */
const palm = h => { const now = performance.now(); d = h.vx < 0 ? 1 : -1; if (Math.abs(h.vx) < .75 || Math.abs(h.vx) < Math.abs(h.vy) * 1.6 || now - palmT < (d === palmD ? 500 : 1500)) return false; palmT = now; palmD = d; turn(d); return true; };
// 开始之前先悄悄画一遍，第一次打开就不会卡
function warm() { if (!N || box.open) return; fit(); const p = prints[0]; make(p); const c = p.el.cloneNode(true), a = $('aura').cloneNode(true); a.removeAttribute('id'); c.classList.add('fly'); for (const e of [c, a]) { e.setAttribute('aria-hidden', 'true'); e.style.cssText += ';position:fixed;left:0;top:0;opacity:.004;pointer-events:none;z-index:0'; document.body.append(e); setTimeout(() => e.remove(), 1500); } const e = a.children[0]; e.style.cssText = `position:absolute;left:0;top:0;width:12.5vw;height:12.5vh;transform-origin:0 0;transform:scale(8);filter:blur(9px) saturate(1.25) brightness(.62);background:center/cover url("${(window.THUMBS || {})[p.o.photo] || ''}")`; }
return { open, warm, turn, to, palm, bad: i => prints[i].bad, refit: () => { if (box.open) fit(); }, get at() { return idx(at); }, get settled() { return intro === 1 && pos === at; } };
};
