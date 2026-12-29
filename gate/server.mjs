// 圣诞小屋的看门人。启动：node gate/server.mjs    在自己电脑上试：node gate/server.mjs --try
import http from 'node:http';
import { readFileSync, writeFileSync, renameSync, existsSync, readdirSync, chmodSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { Gate, RULES, cleanMail } from './gate.mjs';
import { letter, sendMail } from './mail.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), SITE = join(HERE, '..'), TRY = process.argv.includes('--try'), stop = m => { console.error('\n没有启动：' + m + '\n'); process.exit(1); };
const env = { ...process.env }, file = join(HERE, 'secret.env');
if (!TRY && existsSync(file)) for (const l of readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(l); if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2'); }
const port = +(env.PORT || 8080), store = join(HERE, TRY ? 'try-data.json' : 'data.json');
let saved = {}; try { saved = JSON.parse(readFileSync(store, 'utf8')); } catch { }
if (process.argv.includes('--logout-all')) { writeFileSync(store, JSON.stringify({ ...saved, sessions: [] })); console.log('所有人都已退出。请重新启动看门人。'); process.exit(0); }
// 只有这两个邮箱能进来。写在代码里，设置文件也改不了
const GUESTS = Object.freeze({ 'you@example.com': '小松', 'her@example.com': '小雪' }), guests = TRY ? ['test@qq.com'] : Object.keys(GUESTS), user = cleanMail(env.MAIL_USER), pass = (env.MAIL_CODE || '').replace(/\s/g, ''), origin = TRY ? null : (env.SITE_URL || '').replace(/\/+$/, '');
if (!TRY) { if (!user || !pass) stop('secret.env 里没有 MAIL_USER 或 MAIL_CODE'); if (!/^https:\/\/[^/]+$/.test(origin)) stop('SITE_URL 必须是 https:// 开头的网址，后面不要加路径'); }
saved.secret ||= randomBytes(48).toString('base64url');
const save = () => { const t = store + '.tmp'; writeFileSync(t, JSON.stringify({ secret: saved.secret, ...gate.dump() }), { mode: 0o600 }); renameSync(t, store); try { chmodSync(store, 0o600); } catch { } };
const gate = new Gate({ guests, secret: saved.secret, saved, save: () => save() }); save();

/* 只有这张清单里的文件能拿到。gate 文件夹、旧版备份、密码都不在里面 */
const TYPE = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }, files = new Map(), zip = promisify(gzip);
const OPEN = /^\/door\/[\w-]+\.(webp|css|js)$/; // 大门的画，没登录也能看；里面没有名字、照片和信
for (const [d, ok] of [['', /^[\w-]+\.(js|css)$|^index\.html$/], ['photos/', /^[\w-]+\.(jpg|png|webp|js)$/], ['door/', /^[\w-]+\.(webp|css|js)$/], ['art/', /^[\w-]+\.webp$/]]) for (const n of readdirSync(join(SITE, d))) if (ok.test(n)) { const body = readFileSync(join(SITE, d, n)); files.set('/' + d + n, { body, type: TYPE[extname(n)], tag: '"' + createHash('sha256').update(body).digest('base64url').slice(0, 22) + '"' }); }
for (const f of files.values()) if (/^text/.test(f.type)) zip(f.body, { level: 6 }).then(z => { f.gz = z; });
const door = readFileSync(join(HERE, 'door.html'), 'utf8');

const COOK = TRY ? '' : '__Host-', cookie = (n, v, age) => `${COOK}${n}=${v}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${TRY ? '' : '; Secure'}`;
const read = (q, n) => { for (const c of (q.headers.cookie || '').split(';')) { const i = c.indexOf('='); if (c.slice(0, i).trim() === COOK + n) return c.slice(i + 1).trim(); } return ''; };
// 前面有 Caddy 或 Nginx 时，才相信它写的来访地址（最后一个）
const from = q => env.BEHIND_PROXY === '1' && (q.headers['x-forwarded-for'] || '').split(',').pop().trim() || q.socket.remoteAddress || '?';
const SAFE = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex', 'Cross-Origin-Resource-Policy': 'same-origin', 'Cross-Origin-Opener-Policy': 'same-origin', 'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()', ...(TRY ? {} : { 'Strict-Transport-Security': 'max-age=31536000' }) };
const SITE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const json = (r, status, o, cookies = []) => { r.writeHead(status, { ...SAFE, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(cookies.length ? { 'Set-Cookie': cookies } : {}) }); r.end(JSON.stringify(o)); };
const body = q => new Promise((ok, no) => { let b = ''; q.setEncoding('utf8'); q.on('data', d => { b += d; if (b.length > 1000) { no(Error('big')); q.destroy(); } }); q.on('end', () => { try { const o = JSON.parse(b); o && typeof o === 'object' ? ok(o) : no(Error('json')); } catch (e) { no(e); } }); q.on('error', no); });

async function serve(q, r) {
  const path = (q.url || '/').split('?')[0], home = path === '/' || path === '/index.html';
  if (q.method === 'POST') {
    // 只接受自己网页发来的请求
    const o = q.headers.origin; if (o !== (origin || `http://${q.headers.host}`) || !/^application\/json\b/.test(q.headers['content-type'] || '')) return json(r, 403, { error: 'origin' });
    let b; try { b = await body(q); } catch { return r.destroyed || json(r, 400, { error: 'body' }); }
    if (path === '/door/ask') { const a = gate.ask(b.mail, from(q)); if (a.status !== 200) return json(r, a.status, { error: a.error }); json(r, 200, { ok: 1, wait: RULES.wait / 1000 }, [cookie('ticket', a.ticket, RULES.codeLife / 1000)]);
      if (a.letter) { if (TRY) console.log('验证码（只在试用时显示）：' + a.letter.code); else sendMail({ user, pass }, a.letter.to, letter(a.letter.code, GUESTS[a.letter.to])).then(() => console.log('已寄出一封验证码'), e => console.error('验证码没有寄出：' + e.message)); } return; }
    if (path === '/door/open') { const a = gate.open(read(q, 'ticket'), b.code, from(q)); return a.status === 200 ? json(r, 200, { ok: 1 }, [cookie('key', a.key, RULES.stay / 1000), cookie('ticket', '', 0)]) : json(r, a.status, { error: a.error, left: a.left }); }
    if (path === '/door/leave') { gate.leave(read(q, 'key')); return json(r, 200, { ok: 1 }, [cookie('key', '', 0)]); }
    return json(r, 404, {});
  }
  if (q.method !== 'GET' && q.method !== 'HEAD') return json(r, 405, {});
  if (!gate.inside(read(q, 'key')) && !(OPEN.test(path) && files.has(path))) {
    if (!home) return json(r, 401, {}); // 文件存在不存在，回答都一样
    const nonce = randomBytes(18).toString('base64'); r.writeHead(200, { ...SAFE, 'Content-Type': TYPE['.html'], 'Cache-Control': 'no-store', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; worker-src blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` }); return r.end(q.method === 'HEAD' ? '' : door.replaceAll('%NONCE%', nonce));
  }
  const f = files.get(home ? '/index.html' : path); if (!f) return json(r, 404, {});
  const h = { ...SAFE, 'Content-Type': f.type, 'Cache-Control': 'private, no-cache', ETag: f.tag, Vary: 'Cookie, Accept-Encoding', ...(f.type === TYPE['.html'] ? { 'Content-Security-Policy': SITE_CSP, 'X-Frame-Options': 'SAMEORIGIN' } : {}) };
  if (q.headers['if-none-match'] === f.tag) { r.writeHead(304, h); return r.end(); }
  const z = f.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), out = z ? f.gz : f.body; r.writeHead(200, { ...h, 'Content-Length': out.length, ...(z ? { 'Content-Encoding': 'gzip' } : {}) }); r.end(q.method === 'HEAD' ? undefined : out);
}
const app = http.createServer({ maxHeaderSize: 8192, headersTimeout: 10000, requestTimeout: 15000 }, (q, r) => serve(q, r).catch(e => { console.error('出错：' + e.message); if (!r.headersSent) json(r, 500, {}); else r.destroy(); }));
app.on('error', e => stop(e.code === 'EADDRINUSE' ? `端口 ${port} 已经被别的程序使用` : e.message));
// 只在本机听；外面的人要经过 Caddy 的 https 才能进来
app.listen(port, '127.0.0.1', () => console.log(TRY ? `试用：打开 http://localhost:${port} ，邮箱写 test@qq.com ，验证码会显示在这里` : `看门人已经上班（${guests.length} 位客人）`));
