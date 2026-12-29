// 把网站切成小块：手机网络慢、会断，断了只补那一小块。开始时只拿必须的，大模型和大照片进门以后再拿
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const CHUNK = 192 * 1024;
export function pack(FROM, TO, HERE) {
  const read = f => readFileSync(join(FROM, f)), packs = {}, dir = join(TO, 'pack'), keep = new Set(); mkdirSync(dir, { recursive: true });
  const add = (name, parts, more = {}) => { const all = Buffer.concat(parts.map(p => p[1])), chunks = []; for (let o = 0; o < all.length; o += CHUNK) { const b = all.subarray(o, o + CHUNK), h = createHash('sha256').update(b).digest('hex').slice(0, 24) + '.js'; writeFileSync(join(dir, h), b); keep.add(h); chunks.push([h, b.length]); } packs[name] = { chunks, files: parts.map(([n, b]) => [n, b.length]), ...more }; };
  /* 模型：把一样的数字放在一起，再只记变化，压缩以后小三分之一。完全可以还原 */
  const src = read('models.js').toString('utf8'), M = new Function('window', src + ';return window.MODELS')({}), raw = gunzipSync(Buffer.from(M.data, 'base64')), low = [], high = []; let o = 0;
  const items = M.list.map(q => { if (q.big) throw Error('模型太大：' + q.name); const v = raw.subarray(o, o + q.n * 16), ix = raw.subarray(o + q.n * 16, o + q.n * 16 + q.c * 2); o += q.len + (4 - q.len % 4) % 4; let mk = 0; for (let i = 0; i < q.n; i++) mk |= 1 << v.readUInt16LE(i * 16 + 6); return { q: { ...q, mk }, b: squeeze(v, ix, q.n, q.c) }; });
  const has = new Set(M.list.map(q => q.name)); for (const x of items) (has.has(x.q.name + '~') ? high : low).push(x);
  /* 照片：小图和大图分开 */
  const ph = read('photos/photos.js').toString('utf8'), cut = ph.indexOf('window.PHOTOS'); if (cut < 0) throw Error('photos.js 里没有 PHOTOS');
  let html = read('index.html').toString('utf8'); const tags = [...html.matchAll(/<script src="([\w./-]+)"><\/script>\r?\n/g)], code = tags.map(t => t[1]).filter(f => f !== 'models.js');
  if (!code.includes('app.js') || !code.includes('world.js')) throw Error('index.html 里的脚本不对');
  add('code', code.map(f => [f, f === 'photos/photos.js' ? Buffer.from(ph.slice(0, cut)) : read(f)])); add('low', low.map(x => [x.q.name, x.b]), { list: low.map(x => x.q) }); add('high', high.map(x => [x.q.name, x.b]), { list: high.map(x => x.q) }); add('photos', [['photos.js', Buffer.from(ph.slice(cut))]]);
  for (const f of readdirSync(dir)) if (/^[0-9a-f]{24}\.js$/.test(f) && !keep.has(f)) rmSync(join(dir, f));
  for (const t of tags) html = html.replace(t[0], ''); const end = /<script>if \(!window\.appReady[^\n]*<\/script>/; if (!end.test(html)) throw Error('index.html 的结尾不对');
  html = html.replace(end, () => `<script id="packs" type="application/json">${JSON.stringify(packs)}</script>\n<script>${readFileSync(join(HERE, 'loader.js'), 'utf8')}</script>`); writeFileSync(join(TO, 'index.html'), html);
  return { used: new Set([...code, 'models.js']), packs };
}
export function squeeze(v, ix, n, c) {
  const out = Buffer.alloc(n * 16 + c * 2); let p = 0;
  for (let a = 0; a < 3; a++) { let was = 0; for (let i = 0; i < n; i++) { const x = v.readUInt16LE(i * 16 + a * 2), d = (x - was) << 16 >> 16, z = (d << 1 ^ d >> 15) & 65535; was = x; out[p + i] = z & 255; out[p + n + i] = z >> 8; } p += n * 2; }
  for (let a = 6; a < 16; a++) { let was = 0; for (let i = 0; i < n; i++) { const x = v[i * 16 + a]; out[p + i] = x - was; was = x; } p += n; }
  let was = 0; for (let i = 0; i < c; i++) { const x = ix.readUInt16LE(i * 2), d = (x - was) << 16 >> 16, z = (d << 1 ^ d >> 15) & 65535; was = x; out[p + i] = z & 255; out[p + c + i] = z >> 8; } return out;
}
