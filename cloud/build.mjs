// 只把网站需要的文件放进 site 文件夹。旧版备份、gate 和密码永远不会被放进去
import { readdirSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pack } from './pack.mjs';
const HERE = dirname(fileURLToPath(import.meta.url)), FROM = join(HERE, '..'), TO = join(HERE, 'site'); let n = 0;
const { used, packs } = pack(FROM, TO, HERE); // 切成小块的文件，不用再放一份大的
for (const [d, ok] of [['', /^[\w-]+\.(js|css)$|^index\.html$/], ['photos', /^[\w-]+\.(jpg|png|webp|js)$/], ['door', /^[\w-]+\.(webp|css|js)$/], ['art', /^[\w-]+\.webp$/]]) {
  mkdirSync(join(TO, d), { recursive: true }); const now = readdirSync(join(FROM, d)).filter(f => ok.test(f) && f !== 'index.html' && !used.has(d ? d + '/' + f : f));
  for (const f of now) { copyFileSync(join(FROM, d, f), join(TO, d, f)); n++; }
  for (const f of readdirSync(join(TO, d))) if (ok.test(f) && f !== 'index.html' && !now.includes(f) && existsSync(join(TO, d, f))) rmSync(join(TO, d, f)); // 网站里删掉的，这里也删掉
}
const mb = k => (packs[k].chunks.reduce((s, c) => s + c[1], 0) / 1048576).toFixed(1); console.log(`准备好了 ${n} 个文件，还有切成小块的：代码 ${mb('code')} MB、小模型 ${mb('low')} MB、大模型 ${mb('high')} MB、照片 ${mb('photos')} MB（上传前会再压缩）`);
