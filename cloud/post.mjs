// 在 Cloudflare 上用 QQ 邮箱寄信。secureTransport: 'on' = 全程加密，并检查对方证书
import { connect } from 'cloudflare:sockets';
import { talk } from '../gate/letter.mjs';
export async function sendMail({ user, pass, host = 'smtp.qq.com', port = 465, secureTransport = 'on' }, to, mail) {
  const hear = talk({ user, pass }, to, mail), s = connect({ hostname: host, port }, { secureTransport, allowHalfOpen: false }); s.closed.catch(() => {}); let clock;
  const late = new Promise((_, no) => { clock = setTimeout(() => no(Error('寄信超时')), 20000); });
  const work = async () => {
    const r = s.readable.getReader(), w = s.writable.getWriter(), d = new TextDecoder(), e = new TextEncoder();
    for (;;) { const { value, done } = await r.read(); if (done) throw Error('邮箱服务器断开了'); const out = [], end = hear(d.decode(value, { stream: true }), t => out.push(t)); for (const t of out) await w.write(e.encode(t)); if (end) return; }
  };
  const job = work(); job.catch(() => {});
  try { await Promise.race([job, late]); } finally { clearTimeout(clock); s.close().catch(() => {}); }
}
