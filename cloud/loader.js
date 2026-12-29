/* 一小块一小块地拿东西。断了只重试那一块，已经拿到的留在手机里；永远不会自己刷新整页 */
(() => {
'use strict';
const P = JSON.parse(document.getElementById('packs').textContent), sleep = ms => new Promise(r => setTimeout(r, ms)), queue = [], START = ['code', 'low'], all = START.reduce((s, k) => s + P[k].chunks.reduce((a, c) => a + c[1], 0), 0); let lanes = window.porch ? 0 : 5, run = 0, got = 0, dead = false;
const say = () => window.lamp && window.lamp(Math.min(99, Math.floor(got / all * 100)));
async function one([name, size], count) {
  for (let n = 0; !dead; n++) {
    const c = new AbortController(); let had = 0, dog = setTimeout(() => c.abort(), 20000);
    try {
      const r = await fetch('pack/' + name, { signal: c.signal, credentials: 'same-origin', ...(n > 1 ? { cache: 'reload' } : {}) }); if (r.status === 401) { dead = true; window.doorFail && window.doorFail('钥匙过期了，请再登录一次', 401); throw Error('401'); } if (r.status === 404 && n > 1) { dead = true; if (!document.body.classList.contains('loaded') && window.doorFail) window.doorFail('小屋刚刚升级了，请重新打开', 404); } if (!r.ok) throw Error(r.status);
      const b = new Uint8Array(size); let o = 0; if (r.body && r.body.getReader) { const g = r.body.getReader(); for (;;) { const { done, value } = await g.read(); if (done) break; clearTimeout(dog); dog = setTimeout(() => c.abort(), 20000); if (o + value.length > size) throw Error('size'); b.set(value, o); o += value.length; if (count) { had += value.length; got += value.length; say(); } } } else { const v = new Uint8Array(await r.arrayBuffer()); o = v.length; if (o === size) { b.set(v); if (count) { had = o; got += o; say(); } } }
      if (o !== size) throw Error('size'); clearTimeout(dog); return b;
    } catch (e) { clearTimeout(dog); got -= had; if (dead) throw e; if (n > 2) console.warn('再试一次', name, e.message); await sleep(Math.min(5000, 400 * 2 ** n)); }
  }
  throw Error('stop');
}
const pump = () => { while (run < lanes && queue.length) { const q = queue.shift(); run++; one(q.c, q.count).then(q.ok, q.no).finally(() => { run--; pump(); }); } };
const packs = {}, get = k => packs[k] = packs[k] || Promise.all(P[k].chunks.map(c => new Promise((ok, no) => queue.push({ c, count: START.includes(k), ok, no })))).then(L => { const files = {}, b = new Uint8Array(L.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of L) { b.set(x, o); o += x.length; } o = 0; for (const [n, l] of P[k].files) { files[n] = b.subarray(o, o + l); o += l; } return { files, list: P[k].list }; });
const script = (n, b) => new Promise(ok => { const s = document.createElement('script'), u = URL.createObjectURL(new Blob([b], { type: 'text/javascript' })); s.async = false; s.src = u; s.onload = s.onerror = () => { URL.revokeObjectURL(u); s.remove(); ok(); }; document.body.append(s); });
window.PACK = { get: k => { const p = get(k); pump(); return p; } }; const code = get('code'); get('low').catch(() => {}); pump(); say(); if (window.porch) Promise.race([porch.ready, sleep(6000)]).then(() => { lanes = 5; pump(); }); // 门的画先到，不会黑着等
let bad = ''; const note = e => { bad = bad || String(e.message || e.reason && e.reason.message || '').slice(0, 90); }; addEventListener('error', note);
window.photosReady = new Promise(ok => { window.photosGo = () => PACK.get('photos').then(async p => { await script('photos', p.files['photos.js']); ok(); }).catch(() => {}); });
code.then(async p => { await Promise.all(Object.entries(p.files).map(([n, b]) => script(n, b))); if (!window.appReady && window.doorFail) window.doorFail('这个手机打开时出了错', bad || 'start'); removeEventListener('error', note); }).catch(e => console.warn(e.message));
})();
