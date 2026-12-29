// 小雪的圣诞大门，Cloudflare 版。每个文件都先经过这里检查，才会送出去
import { DurableObject } from 'cloudflare:workers';
import { randomBytes } from 'node:crypto';
import { Gate, RULES } from '../gate/gate.mjs';
import { letter, arrived } from '../gate/letter.mjs';
import { sendMail } from './post.mjs';
import door from '../gate/door.html';
import picture from '../gate/letter.jpg';

// 只有这两个邮箱能进来。写在代码里，别的设置改不了
const GUESTS = Object.freeze({ 'you@example.com': '小松', 'her@example.com': '小雪' }), SENDER = 'you@example.com';
const TESTS = Object.freeze({ 'test@qq.com': '小雪', 'test2@qq.com': '小松' }), REST = 10 * 60e3; // 试用时的假客人
// 试用只在自己电脑的 localhost 上有效，上线以后打不开
const trying = (url, env) => env.TRY === '1' && url.hostname === 'localhost';

/* 每次改动都马上写进数据库的清单。Cloudflare 重新启动后也不会忘记 */
class Kept extends Map {
  constructor(sql, kind) { super(); this.kind = kind; for (const { k, v } of sql.exec('SELECT k, v FROM kept WHERE kind = ?', kind)) super.set(k, JSON.parse(v)); this.sql = sql; }
  set(k, v) { super.set(k, v); this.sql?.exec('INSERT OR REPLACE INTO kept (kind, k, v) VALUES (?, ?, ?)', this.kind, k, JSON.stringify(v)); return this; }
  delete(k) { const had = super.delete(k); if (had) this.sql.exec('DELETE FROM kept WHERE kind = ? AND k = ?', this.kind, k); return had; }
}
/* 看门人只有一个，所以验证码只能用一次，次数也不会数错 */
export class Doorkeeper extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const sql = ctx.storage.sql; sql.exec('CREATE TABLE IF NOT EXISTS kept (kind TEXT, k TEXT, v TEXT, PRIMARY KEY (kind, k))');
    const own = new Kept(sql, 'own'); if (!own.has('secret')) own.set('secret', randomBytes(48).toString('base64url'));
    this.make = guests => { const g = new Gate({ guests, secret: own.get('secret') }); g.asks = this.asks; g.hits = this.hits; g.sessions = this.sessions; return g; };
    this.asks = new Kept(sql, 'asks'); this.hits = new Kept(sql, 'hits'); this.sessions = new Kept(sql, 'sessions');
    // 改了 LOGOUT 的数字，所有人都要重新登录
    if (own.get('logout') !== env.LOGOUT) { for (const k of [...this.sessions.keys()]) this.sessions.delete(k); own.set('logout', env.LOGOUT); }
    this.real = this.make(Object.keys(GUESTS)); this.test = this.make(Object.keys(TESTS));
    sql.exec('CREATE TABLE IF NOT EXISTS plays (id INTEGER PRIMARY KEY, t INTEGER, a INTEGER, b INTEGER, ms INTEGER)'); this.sql = sql;
  }
  ask(t, mail, ip) { return (t ? this.test : this.real).ask(mail, ip); }
  open(t, ticket, code, ip) { return (t ? this.test : this.real).open(ticket, code, ip); }
  inside(t, key) { return (t ? this.test : this.real).inside(key); }
  leave(key) { this.real.leave(key); }
  /* 小雪玩的时间：从 a 到 b，ms 是真的在看的时间。只记时间，60 天后删掉。时间用服务器的，网页改不了 */
  play(t, key, how) {
    const who = (t ? TESTS : GUESTS)[(t ? this.test : this.real).whose(key)]; if (who !== '小雪') return !!who;
    const now = Date.now(), T = t ? 1 : 0, l = this.sql.exec('SELECT id, b FROM plays WHERE t = ? ORDER BY b DESC LIMIT 1', T).toArray()[0], gap = l ? now - l.b : 1e12;
    if (gap > REST) { if (how === 'out') return true; this.sql.exec('DELETE FROM plays WHERE b < ?', now - 60 * 864e5); this.sql.exec('INSERT INTO plays (t, a, b, ms) VALUES (?, ?, ?, 0)', T, now, now); } // 离开超过 10 分钟再来，算新的一次
    else if (how === 'in' || gap > 2000) this.sql.exec('UPDATE plays SET b = ?, ms = ms + ? WHERE id = ?', now, how === 'in' || gap > 150e3 ? 0 : gap, l.id);
    return true;
  }
  plays(t, key) {
    const who = (t ? TESTS : GUESTS)[(t ? this.test : this.real).whose(key)]; if (!who) return null; if (who !== '小松') return { seen: 1 };
    return { list: this.sql.exec('SELECT a, b, ms FROM plays WHERE t = ? ORDER BY a DESC LIMIT 300', t ? 1 : 0).toArray(), now: Date.now() };
  }
}

const OPEN = /^\/door\/[\w-]+\.(webp|css|js)$/; // 大门的画，没登录也能看；里面没有名字、照片和信
const PACKED = /^\/pack\/[0-9a-f]{24}\.js$/; // 名字跟着内容变，所以手机可以一直留着，不用每次再问
const SAFE = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex', 'Cross-Origin-Resource-Policy': 'same-origin', 'Cross-Origin-Opener-Policy': 'same-origin', 'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()', 'Strict-Transport-Security': 'max-age=31536000' };
const SITE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const HTML = 'text/html; charset=utf-8', cookie = (n, v, age) => `__Host-${n}=${v}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax; Secure`;
const json = (status, o, cookies = []) => { const h = new Headers({ ...SAFE, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); for (const c of cookies) h.append('Set-Cookie', c); return new Response(JSON.stringify(o), { status, headers: h }); };
const read = (q, n) => { for (const c of (q.headers.get('cookie') || '').split(';')) { const i = c.indexOf('='); if (c.slice(0, i).trim() === '__Host-' + n) return c.slice(i + 1).trim().slice(0, 100); } return ''; };
// IPv6 的一家人有很多地址，只看前一半
const from = q => { const a = q.headers.get('cf-connecting-ip') || '?'; if (!a.includes(':')) return a; const [l, r] = a.split('::'), x = l ? l.split(':') : []; if (r !== undefined) { const y = r ? r.split(':') : []; while (x.length + y.length < 8) x.push('0'); x.push(...y); } return x.slice(0, 4).join(':'); };
async function body(q) { if (+q.headers.get('content-length') > 1000 || !q.body) throw Error('big'); let b = '', n = 0; const d = new TextDecoder(); for await (const c of q.body) { n += c.length; if (n > 1000) throw Error('big'); b += d.decode(c, { stream: true }); } const o = JSON.parse(b); if (!o || typeof o !== 'object') throw Error('json'); return o; }

async function serve(q, env, ctx) {
  const url = new URL(q.url), path = url.pathname, home = path === '/' || path === '/index.html', t = trying(url, env), keeper = env.KEEPER.get(env.KEEPER.idFromName('door'));
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') { url.protocol = 'https:'; return new Response(null, { status: 308, headers: { Location: url.href } }); }
  if (q.method === 'POST') {
    // 只接受自己网页发来的请求
    if (q.headers.get('origin') !== url.origin || !/^application\/json\b/.test(q.headers.get('content-type') || '')) return json(403, { error: 'origin' });
    let b; try { b = await body(q); } catch { return json(400, { error: 'body' }); }
    if (path === '/door/ask') {
      const a = await keeper.ask(t, typeof b.mail === 'string' ? b.mail.slice(0, 200) : '', from(q)); if (a.status !== 200) return json(a.status, { error: a.error });
      if (a.letter) { if (t) console.log('验证码（只在试用时显示）：' + a.letter.code); else ctx.waitUntil((async () => sendMail({ user: SENDER, pass: (env.MAIL_CODE || '').replace(/\s/g, '') }, a.letter.to, letter(a.letter.code, GUESTS[a.letter.to], Buffer.from(picture))))().then(() => console.log('已寄出一封验证码'), e => console.error('验证码没有寄出：' + (env.MAIL_CODE ? e.message : '还没有设置 MAIL_CODE')))); }
      return json(200, { ok: 1, wait: RULES.wait / 1000 }, [cookie('ticket', a.ticket, RULES.codeLife / 1000)]);
    }
    if (path === '/door/open') { const a = await keeper.open(t, read(q, 'ticket'), typeof b.code === 'string' ? b.code.slice(0, 20) : null, from(q));
      // 小雪登录成功：告诉小松。寄信失败也不影响小雪进门
      if (a.status === 200 && ((t ? TESTS : GUESTS)[a.who] === '小雪')) { if (t) console.log('通知信（试用时不寄）：' + arrived('小雪', null).subject); else ctx.waitUntil((async () => sendMail({ user: SENDER, pass: (env.MAIL_CODE || '').replace(/\s/g, '') }, SENDER, arrived('小雪', Buffer.from(picture))))().then(() => console.log('已寄出一封通知信'), e => console.error('通知信没有寄出：' + e.message))); }
      return a.status === 200 ? json(200, { ok: 1 }, [cookie('key', a.key, RULES.stay / 1000), cookie('ticket', '', 0)]) : json(a.status, { error: a.error, left: a.left }); }
    if (path === '/door/play') return json(await keeper.play(t, read(q, 'key'), ['in', 'on', 'out'].includes(b.how) ? b.how : 'on') ? 200 : 401, {});
    if (path === '/door/leave') { await keeper.leave(read(q, 'key')); return json(200, { ok: 1 }, [cookie('key', '', 0)]); }
    return json(404, {});
  }
  if (q.method !== 'GET' && q.method !== 'HEAD') return json(405, {});
  if (path === '/door/plays') { const a = await keeper.plays(t, read(q, 'key')); return json(a ? 200 : 401, a || {}); }
  const free = OPEN.test(path), key = read(q, 'key');
  if (!free && !(key && await keeper.inside(t, key))) {
    if (!home) return json(401, {}); // 文件存在不存在，回答都一样
    const nonce = randomBytes(18).toString('base64'); return new Response(q.method === 'HEAD' ? null : door.replaceAll('%NONCE%', nonce), { headers: { ...SAFE, 'Content-Type': HTML, 'Cache-Control': 'no-store', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; worker-src blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` } });
  }
  const ask = new Headers(), tag = q.headers.get('if-none-match'); if (tag) ask.set('if-none-match', tag);
  const f = await env.ASSETS.fetch(new Request(new URL(home ? '/index.html' : path, url), { method: q.method, headers: ask })); if (f.status !== 200 && f.status !== 304) return json(free ? 401 : 404, {});
  const h = new Headers(f.headers); for (const [k, v] of Object.entries({ ...SAFE, 'Cache-Control': free ? 'public, max-age=86400' : PACKED.test(path) && f.status === 200 ? 'private, max-age=31536000, immutable' : 'private, no-cache', Vary: 'Cookie, Accept-Encoding' })) h.set(k, v);
  if (home) { h.set('Content-Type', HTML); h.set('Content-Security-Policy', SITE_CSP); h.set('X-Frame-Options', 'SAMEORIGIN'); }
  return new Response(f.body, { status: f.status, headers: h });
}
// 出了任何错，都不开门
export default { fetch: (q, env, ctx) => serve(q, env, ctx).catch(e => { console.error('出错：' + e.message); return json(500, {}); }) };
