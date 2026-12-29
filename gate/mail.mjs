// 用 QQ 邮箱寄信（SMTP，全程加密，并检查对方证书）
import tls from 'node:tls';
import { readFileSync } from 'node:fs';
import { letter as write, talk } from './letter.mjs';
const picture = readFileSync(new URL('./letter.jpg', import.meta.url));
export const letter = (code, name) => write(code, name, picture);
export function sendMail({ user, pass, host = 'smtp.qq.com', port = 465, ca }, to, mail) {
  return new Promise((ok, no) => {
    const hear = talk({ user, pass }, to, mail), s = tls.connect({ host, port, servername: host, ca, minVersion: 'TLSv1.2', rejectUnauthorized: true }); let done = false;
    const end = e => { if (done) return; done = true; clearTimeout(clock); s.destroy(); e ? no(e) : ok(); }, clock = setTimeout(() => end(Error('寄信超时')), 20000);
    s.setEncoding('utf8'); s.on('error', end); s.on('close', () => end(Error('邮箱服务器断开了')));
    s.on('data', d => { if (done) return; try { if (hear(d, t => s.write(t))) end(); } catch (e) { end(e); } });
  });
}
