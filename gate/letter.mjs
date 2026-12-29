// 圣诞信的样子，和寄信时要说的话。电脑版和 Cloudflare 版都用这一份
import { randomUUID } from 'node:crypto';
import { Buffer } from 'node:buffer';
const b64 = s => Buffer.from(s, 'utf8').toString('base64'), head = s => `=?UTF-8?B?${b64(s)}?=`, wrap = s => s.replace(/.{76}/g, '$&\r\n');
// 圣诞信。图片放在信里面，不连别的网站；布局只用表格，QQ 邮箱和手机都能正常显示
export function letter(code, name = '', picture) {
  const C = [['#a81d35', '#e2566c', '#6d0e20'], ['#1f6a48', '#58ab82', '#0c3a26'], ['#bd8a35', '#f0cf85', '#7a5414']], serif = "Georgia,'Songti SC','Noto Serif SC',SimSun,serif", sans = "-apple-system,'PingFang SC','Microsoft YaHei',sans-serif";
  const balls = [...code].map((d, i) => { const [m, l, k] = C[i % 3], drop = [6, 13, 18, 18, 13, 6][i]; return `<td align="center" valign="top" style="padding:0 3px"><div style="width:2px;height:${drop}px;background:#c79a4c;font-size:0;line-height:0;margin:0 auto">&nbsp;</div><div style="width:12px;height:7px;background:#d9ae5c;border-radius:2px 2px 0 0;font-size:0;line-height:0;margin:0 auto">&nbsp;</div><div style="width:42px;height:42px;line-height:42px;border-radius:21px;background-color:${m};background-image:radial-gradient(circle at 34% 26%,${l},${m} 46%,${k});color:#fffaf0;font-family:Georgia,serif;font-size:23px;font-weight:bold;text-align:center">${d}</div></td>`; }).join('');
  const html = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background-color:#101a33"><div style="display:none;max-height:0;overflow:hidden;font-size:0;line-height:0;color:#101a33">雪已经下好了，灯也亮着，门在等你。</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#101a33" style="background-color:#101a33;background-image:linear-gradient(180deg,#0c1430,#1d2b4f)"><tr><td align="center" style="padding:28px 10px 34px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#fbf4e6;border-radius:10px;border:1px solid #c79a4c">
<tr><td style="padding:0;font-size:0;line-height:0"><img src="cid:door" width="520" alt="雪夜的小屋，门口亮着灯" style="display:block;width:100%;height:auto;border:0;border-radius:9px 9px 0 0"></td></tr>
<tr><td align="center" style="padding:2px 16px 0;font-family:${serif};color:#2b3a33"><div style="font-family:'Snell Roundhand','Segoe Script','Apple Chancery',Georgia,serif;font-size:28px;line-height:1.4;font-style:italic;color:#8c1a31">A little key for you</div>
<div style="font-size:16px;line-height:1.9;padding:12px 0 18px">${name ? name + '，' : ''}雪已经下好了，灯也亮着。<br>把这六颗圣诞球挂上去，门就会打开。</div></td></tr>
<tr><td align="center" style="padding:0 6px"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-top:2px solid #c79a4c"><tr>${balls}</tr></table></td></tr>
<tr><td align="center" style="padding:24px 16px 0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="border:1px solid #d8bd86;border-radius:6px;background-color:#fffdf7;padding:10px 20px 10px 26px;font-family:Georgia,serif;font-size:26px;line-height:1.2;letter-spacing:7px;color:#8c1a31">${code}</td></tr></table></td></tr>
<tr><td align="center" style="padding:20px 22px 30px;font-family:${sans};font-size:13px;line-height:1.9;color:#5d6b62">5 分钟内有效，只能用一次，也只能在刚才的页面使用。<br>如果不是你要的，不用管这封信。不要把数字告诉别人。</td></tr>
</table><div style="font-family:Georgia,serif;font-style:italic;font-size:15px;color:#d9c79c;padding-top:20px">Merry Christmas</div></td></tr></table></body></html>`;
  return { subject: '你的圣诞钥匙到了', text: `${name ? name + '，' : ''}你的圣诞钥匙：${code}\n\n5 分钟内有效，只能用一次，也只能在刚才的页面使用。\n如果不是你要的，不用管这封信。不要把数字告诉别人。`, html, images: [{ cid: 'door', type: 'image/jpeg', name: 'christmas.jpg', data: picture }] };
}
// 小雪进门时，寄给小松的小信。只说来了，不写在哪里、用什么手机
export function arrived(name, picture) {
  const serif = "Georgia,'Songti SC','Noto Serif SC',SimSun,serif", html = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background-color:#101a33"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#101a33"><tr><td align="center" style="padding:28px 10px 34px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#fbf4e6;border-radius:10px;border:1px solid #c79a4c"><tr><td style="padding:0;font-size:0;line-height:0"><img src="cid:door" width="520" alt="雪夜的小屋，门口亮着灯" style="display:block;width:100%;height:auto;border:0;border-radius:9px 9px 0 0"></td></tr><tr><td align="center" style="padding:10px 18px 30px;font-family:${serif};color:#2b3a33"><div style="font-family:'Snell Roundhand','Segoe Script','Apple Chancery',Georgia,serif;font-size:28px;line-height:1.5;font-style:italic;color:#8c1a31">Someone is at the door</div><div style="font-size:18px;line-height:1.9;padding-top:8px">${name}用钥匙打开了门，<br>正在走进圣诞小屋。</div><div style="font-size:13px;line-height:1.8;padding-top:14px;color:#5d6b62">收到这封信的时间，就是${name}登录的时间。</div></td></tr></table></td></tr></table></body></html>`;
  return { subject: `${name}来圣诞小屋了`, text: `${name}用钥匙打开了门，正在走进圣诞小屋。\n\n收到这封信的时间，就是${name}登录的时间。`, html, images: [{ cid: 'door', type: 'image/jpeg', name: 'christmas.jpg', data: picture }] };
}
/* 和邮箱服务器对话：把收到的字交给它，它用 say 回答；寄好了返回 true，出错会 throw */
export function talk({ user, pass }, to, { subject, text, html, images = [] }) {
  if ([user, to].some(a => !a || /[\r\n<>]/.test(a))) throw Error('邮箱格式不对');
  const cut = '=_' + randomUUID(), cut2 = '=_' + randomUUID(); let buf = '', i = 0;
  const body = [`From: ${head('圣诞小屋')} <${user}>`, `To: <${to}>`, `Subject: ${head(subject)}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${randomUUID()}@${user.split('@')[1]}>`, 'MIME-Version: 1.0', 'Auto-Submitted: auto-generated', `Content-Type: multipart/alternative; boundary="${cut}"`, '',
      `--${cut}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(text)),
      `--${cut}`, `Content-Type: multipart/related; type="text/html"; boundary="${cut2}"`, '', `--${cut2}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', wrap(b64(html)),
      ...images.flatMap(p => [`--${cut2}`, `Content-Type: ${p.type}; name="${p.name}"`, 'Content-Transfer-Encoding: base64', `Content-ID: <${p.cid}>`, `Content-Disposition: inline; filename="${p.name}"`, '', wrap(p.data.toString('base64'))]), `--${cut2}--`, `--${cut}--`, ''].join('\r\n');
  const steps = [[220, 'EHLO christmas'], [250, 'AUTH LOGIN'], [334, b64(user)], [334, b64(pass)], [235, `MAIL FROM:<${user}>`], [250, `RCPT TO:<${to}>`], [250, 'DATA'], [354, body + '\r\n.'], [250, 'QUIT']];
  return (d, say) => { buf += d; let m; while (i < steps.length && (m = /^(?:\d{3}-[^\n]*\n)*(\d{3}) [^\n]*\n/.exec(buf))) { buf = buf.slice(m[0].length); const [want, line] = steps[i++]; if (+m[1] !== want) throw Error(`邮箱服务器回答 ${m[1]}（第 ${i} 步）${i === 5 ? '：授权码不对，或没有开启 SMTP' : ''}`); say(line + '\r\n'); } if (buf.length > 1e4) throw Error('回答太长'); return i === steps.length; };
}
