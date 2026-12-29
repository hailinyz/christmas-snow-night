// 看门人的规则：谁能进、验证码怎么发、怎么查。不联网，不读文件，所以容易测试。
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const RULES = {
  codeLife: 5 * MIN,       // 验证码 5 分钟有效
  tries: 5,                // 一个验证码最多试 5 次
  wait: MIN,               // 同一个邮箱，60 秒后才能再发
  mailHour: 6, mailDay: 15, // 同一个邮箱，每小时、每天最多发几封
  ipHour: 20, ipTries: 60, // 同一个网络，每小时最多要几次、试几次
  stay: 30 * DAY,          // 登录一次，30 天不用再输
};
const sha = s => createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
export const cleanMail = s => typeof s === 'string' ? s.normalize('NFKC').trim().toLowerCase().slice(0, 100) : '';

export class Gate {
  /* guests: 可以进来的邮箱；secret: 只有服务器知道的密钥；saved: 上次保存的登录记录 */
  constructor({ guests, secret, saved, now = Date.now, save = () => {} }) {
    if (!guests.length) throw Error('没有填写可以进来的邮箱');
    if (!secret || secret.length < 32) throw Error('密钥太短');
    this.guests = new Set(guests.map(cleanMail)); this.secret = secret; this.now = now; this.save = save;
    this.sessions = new Map(saved?.sessions || []); this.hits = new Map(saved?.hits || []); this.asks = new Map();
  }
  mac(...a) { return createHmac('sha256', this.secret).update(a.join('\n')).digest('hex'); }
  dump() { return { sessions: [...this.sessions], hits: [...this.hits].filter(([k]) => k.startsWith('m')) }; }
  // 数一数最近来了几次。邮箱和网络地址只存加密后的样子
  count(kind, who, span) { const t = this.now(), l = (this.hits.get(kind + this.mac('hit', who)) || []).filter(x => t - x < DAY); return l.filter(x => t - x < span).length; }
  hit(kind, who) { const k = kind + this.mac('hit', who), t = this.now(); this.hits.set(k, [...(this.hits.get(k) || []).filter(x => t - x < DAY), t].slice(-100)); }
  sweep() {
    const t = this.now(); for (const [k, a] of this.asks) if (a.end <= t) this.asks.delete(k); for (const [k, s] of this.sessions) if (s.end <= t) this.sessions.delete(k);
    for (const [k, l] of this.hits) if (!l.length || t - l[l.length - 1] > DAY) this.hits.delete(k);
    for (const m of [this.asks, this.hits]) while (m.size > 20000) m.delete(m.keys().next().value);
  }
  /* 要一个验证码。邮箱对不对，回答都一样，所以别人猜不出小雪的邮箱 */
  ask(mail, ip) {
    this.sweep(); mail = cleanMail(mail); if (!/^[^\s@<>"',;:\\]{1,64}@[a-z0-9.-]{3,60}$/.test(mail)) return { status: 400, error: 'mail' };
    if (this.count('i', ip, HOUR) >= RULES.ipHour) return { status: 429, error: 'busy' };
    if (this.count('m', mail, RULES.wait)) return { status: 429, error: 'wait' };
    if (this.count('m', mail, HOUR) >= RULES.mailHour || this.count('m', mail, DAY) >= RULES.mailDay) return { status: 429, error: 'busy' };
    this.hit('i', ip); this.hit('m', mail);
    const ticket = randomBytes(32).toString('base64url'), code = String(randomInt(0, 1e6)).padStart(6, '0'), real = this.guests.has(mail);
    // 验证码只认发起请求的那个浏览器（ticket），别处拿到也没有用
    this.asks.set(sha(ticket), { code: this.mac('code', ticket, code), real, mail, left: RULES.tries, end: this.now() + RULES.codeLife });
    this.save(); return { status: 200, ticket, letter: real ? { to: mail, code } : null };
  }
  /* 检查验证码。先扣一次机会，再比较；对了马上作废 */
  open(ticket, code, ip) {
    this.sweep(); if (this.count('t', ip, HOUR) >= RULES.ipTries) return { status: 429, error: 'busy' }; this.hit('t', ip);
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return { status: 400, error: 'code' };
    const k = sha(String(ticket || '')), a = this.asks.get(k); if (!a) return { status: 401, error: 'old' };
    a.left--; this.asks.set(k, a); const ok = same(a.code, this.mac('code', ticket, code)) && a.real; if (ok || a.left <= 0) this.asks.delete(k);
    if (!ok) return { status: 401, error: a.left > 0 ? 'code' : 'old', left: Math.max(0, a.left) };
    const key = randomBytes(32).toString('base64url'); this.sessions.set(sha(key), { who: this.mac('who', a.mail), end: this.now() + RULES.stay }); this.save(); return { status: 200, key, who: a.mail }; // who 只给服务器自己看，不会送到网页
  }
  // 每次拿文件都查。从名单里删掉的人，马上就进不来
  inside(key) { if (!key) return false; const s = this.sessions.get(sha(key)); return !!s && s.end > this.now() && [...this.guests].some(g => same(this.mac('who', g), s.who)); }
  // 这把钥匙是谁的（只给服务器自己用）
  whose(key) { if (!this.inside(key)) return ''; const s = this.sessions.get(sha(key)); return [...this.guests].find(g => same(this.mac('who', g), s.who)) || ''; }
  leave(key) { this.sessions.delete(sha(String(key || ''))); this.save(); }
}
