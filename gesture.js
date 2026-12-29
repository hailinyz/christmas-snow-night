/* 手势识别：画面只在这台设备上处理，不上传，也不保存。 */
window.Hands = (() => {
'use strict';
let direct = false, cost = 0, worker, video, stream, busy = false, running = false, raf, cb = {}, slots = [null, null], lastT = 0;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] - b[2]) * .6);
/* 识别线程：hub 从摄像头拿画面，两个识别线程轮流看，第三个只负责找第二只手，所以主要的手不会顿一下 */
const DISP = `const disp=send=>{ const idle=[0,0,0],have=[0,0,0]; let turn=0,two=0,look=0; const seek=now=>!two&&now-look>300; return {
 add(i){ have[i]=idle[i]=1; }, idle(i,c,n){ idle[i]=1; if(n===2){ if(c>1) two=16; else if(i===2||!have[2]) two=Math.max(0,two-(i===2?4:1)); } },
 want(now){ return !!(idle[0]||idle[1]||idle[2]&&(two||seek(now))); },
 give(make,now,cap){ const k=idle[turn]?turn:idle[1-turn]?1-turn:-1; if(k>=0){ idle[k]=0; turn=1-k; const n=two||!have[2]&&seek(now)?2:1; if(n===2&&!two) look=now; send(k,make(),cap,n); } if(idle[2]&&(two&&k<0||seek(now))){ look=now; idle[2]=0; send(2,make(),cap,2); } } }; };`;
const HUB = DISP + `
 let hush=false,off=null,ox=null; const ports=[],D=disp((k,img,cap,n)=>ports[k].postMessage({img,cap,n,k},[img]));
 self.onmessage=async e=>{ const m=e.data; if('hush' in m){ hush=m.hush; return; } if(m.port){ ports[m.i]=m.port; m.port.onmessage=q=>D.idle(m.i,q.data.c,q.data.n); D.add(m.i); return; }
  try{ const rd=m.stream.getReader(); for(;;){ const {value:f,done}=await rd.read(); if(done)break; const now=performance.now(); if(hush||!D.want(now)){ f.close(); continue; } const W=320,H=Math.round(320*f.displayHeight/f.displayWidth); if(!off||off.height!==H){ off=new OffscreenCanvas(W,H); ox=off.getContext('2d'); }
   const cap=performance.timeOrigin+now; D.give(()=>{ ox.drawImage(f,0,0,W,H); return off.transferToImageBitmap(); },now,cap); f.close(); } }catch(x){ postMessage({broken:String(x)}); } };`;
const WORK = `
(()=>{ let lm={},port=null,off=null,ox=null; const U=(d,type)=>URL.createObjectURL(new Blob([d],{type}));
 const run=async (m,tell)=>{ const W=m.img.width,H=m.img.height,t=performance.now(); let out=[],bad; try{ if(!off||off.height!==H){ off=new OffscreenCanvas(W,H); ox=off.getContext('2d',{willReadFrequently:true}); } ox.drawImage(m.img,0,0); const r=(lm[m.n]||lm[2]||lm[1]).detectForVideo(off,t),a=W/H; out=r.landmarks.map((h,i)=>({side:((r.handedness||r.handednesses)[i][0]||{}).categoryName,p:h.map(q=>[1-q.x,q.y,q.z,a])})); }catch(x){ bad=String(x&&x.message||x); } m.img.close(); postMessage(bad?{error:bad,k:m.k,c:0,n:m.n}:{hands:out,cap:m.cap,ms:performance.now()-t,k:m.k,c:out.length,n:m.n}); tell&&tell({c:out.length,n:m.n}); };
 self.onmessage=async e=>{ const m=e.data; if(m.port){ port=m.port; port.onmessage=q=>run(q.data,o=>port.postMessage(o)); return; }
  if(m.init){ try{ const F={wasmLoaderPath:U(m.loader,'text/javascript'),wasmBinaryPath:U(m.wasm,'application/wasm')},HL=module.exports.HandLandmarker; for(const n of m.nums) lm[n]=await HL.createFromOptions(F,{baseOptions:{modelAssetBuffer:new Uint8Array(m.model.slice(0)),delegate:'CPU'},runningMode:'VIDEO',numHands:n,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5}); const z=new OffscreenCanvas(320,240); z.getContext('2d',{willReadFrequently:true}).fillRect(0,0,320,240); for(const n of m.nums) for(let i=0;i<3;i++){ lm[n].detectForVideo(z,performance.now()); await new Promise(r=>setTimeout(r,4)); } postMessage({ready:1}); }catch(x){ postMessage({error:String(x&&x.message||x)}); } return; }
  run(m); }; })();`;
async function unzip(b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
function script(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); }); }
async function model() {
  if (worker) return; if (!window.HAND_DATA) await script('hand-data.js');
  const D = window.HAND_DATA, [bundle, loader, wasm, task] = await Promise.all([unzip(D.bundle), unzip(D.loader), unzip(D.wasm), unzip(D.model)]); window.HAND_DATA = null;
  const url = URL.createObjectURL(new Blob(['var module={exports:{}},exports=module.exports;\n', bundle, '\n;', WORK], { type: 'text/javascript' })), few = (navigator.hardwareConcurrency || 4) < 6;
  const mk = async nums => { const w = new Worker(url), c = [loader, wasm, task].map(b => b.slice(0)); await new Promise((ok, no) => { w.onmessage = e => e.data.ready ? ok() : no(Error(e.data.error)); w.onerror = e => no(Error(e.message)); w.postMessage({ init: 1, nums, loader: c[0], wasm: c[1], model: c[2] }, c); }); w.onmessage = e => got(e.data); return w; };
  worker = await mk([1, 2]); dets[0] = worker; // 第一个好了就能用，另外两个在后面慢慢准备
  (few ? [[2, [2]]] : [[1, [1, 2]], [2, [2]]]).reduce((p, [i, n]) => p.then(() => mk(n)).then(w => { dets[i] = w; if (running) join(i); }), Promise.resolve()).catch(e => console.warn(e));
}
const dets = [null, null, null]; let hub = null, D = null, lastCap = 0, twoT = -1e4;
const mkDisp = new Function(DISP + 'return disp;')();
const send = (k, img, cap, n) => dets[k].postMessage({ img, cap, n, k }, [img]);
function join(i) { if (!dets[i]) return; if (hub) { const c = new MessageChannel(); dets[i].postMessage({ port: c.port1 }, [c.port1]); hub.postMessage({ port: c.port2, i }, [c.port2]); } else D.add(i); }
function wire() { D = mkDisp(send); lastCap = 0; for (const i of [0, 1, 2]) join(i); }
function unhub() { if (hub) hub.terminate(); hub = null; direct = false; }
function got(m) {
  if (D && !hub && m.k !== undefined) D.idle(m.k, m.c, m.n); if (!running || !m.hands) return; if (m.ms && m.k !== 2) cost += (m.ms - cost) * .1;
  const now = performance.now(); if (m.c > 1) twoT = now; else if (m.k === 2 || now - twoT < 260) return; if (m.cap <= lastCap) return; // 有一个线程看到两只手，就先相信它
  lastCap = m.cap; result(m.hands, 0, m.cap - performance.timeOrigin); // 迟到的旧画面不要
}
// 手指伸直时接近 1，弯起来时变小甚至为负
const bend = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * .6], v = [c[0] - b[0], c[1] - b[1], (c[2] - b[2]) * .6]; return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1); };
/* 根据 21 个关节点判断手势 */
function classify(p, was, prev) {
  const s = Math.max(dist(p[0], p[9]), dist(p[5], p[17]) * 1.25, .001), fing = [8, 12, 16, 20].map(t => [bend(p[t - 3], p[t - 2], p[t]), dist(p[t], p[0]) / dist(p[t - 2], p[0])]), E = prev === 'open' ? [.12, .98] : prev === 'fist' ? [.42, 1.07] : [.3, 1.02], ext = fing.map(([b, r]) => b > E[0] && r > E[1]), curl = fing.map(([b, r]) => b < .15 || r < 1);
  const n = ext.filter(Boolean).length, pinch = dist(p[4], p[8]) / s, thumb = dist(p[4], p[17]) > dist(p[2], p[17]) * 1.18 && dist(p[4], p[5]) > s * .48;
  let g = 'none';
  if (pinch < (was ? .72 : .50) && dist(p[8], p[5]) > s * (was ? .20 : .36) && dist(p[8], p[0]) > s * (was ? .9 : 1.08)) g = 'pinch'; // 捏住后放宽一点，不会断断续续
  else if (n >= 4 || n === 3 && prev === 'open') g = 'open';
  else if (n === 0) g = thumb && p[4][1] < p[3][1] && p[4][1] < p[5][1] - s * .3 ? 'thumb' : 'fist';
  else if (ext[0] && ext[1] && ext[2] && curl[3]) g = 'three';
  else if (ext[0] && ext[1] && curl[2] && curl[3]) g = 'victory';
  else if (ext[0] && ext[3] && curl[1] && curl[2]) g = thumb ? 'love' : 'rock';
  else if (thumb && ext[3] && curl[0] && curl[1] && curl[2]) g = 'call';
  else if (ext[0] && curl[1] && curl[2] && curl[3]) g = 'point';
  return { g, size: s, pinch };
}
function result(list, t, cap) {
  const now = performance.now(), at = cap || now, used = new Set(), next = [null, null];
  list = list.filter(h => h.p.length === 21).map(h => { const q = h.p.map(a => [a[0] * a[3], a[1], a[2] * a[3]]); return { ...h, big: Math.max(dist(q[0], q[9]), dist(q[5], q[17]) * 1.25) }; }).filter(h => h.big > .07).sort((a, b) => b.big - a.big); // 太远的手（比如身后的人）不理会
  for (const h of list.slice(0, 2)) { // 用上一帧的位置认出是哪只手
    h.p = h.p.map(q => [q[0] * q[3], q[1], q[2] * q[3], q[3]]); const c = [0, 5, 9, 13, 17].reduce((a, i) => [a[0] + h.p[i][0] / 5, a[1] + h.p[i][1] / 5], [0, 0]); let k = -1, best = .45;
    for (const i of [0, 1]) if (slots[i] && !used.has(i)) { const d = Math.hypot(slots[i].cx - c[0], slots[i].cy - c[1]); if (d < best) { best = d; k = i; } }
    if (k < 0) k = !used.has(0) && !slots[0] ? 0 : !used.has(1) ? 1 : 0; used.add(k);
    const a = h.p[0][3], o = slots[k], cl = classify(h.p, o && (o.raw === 'pinch' || o.g === 'pinch'), o && o.g), tip = c;
    if (cl.g === 'pinch') h.pt = now; else if (o && o.g === 'pinch') { h.pt = o.pt; if (cl.g !== 'open' && cl.pinch < 1 && now - o.pt < 170) cl.g = 'pinch'; } // 动得快时偶尔看不清，不要马上松开 // 始终跟着手掌，捏手指时光圈不会跳
    // 边缘留白，让手不用伸到画面边上
    const X = Math.min(1, Math.max(0, (tip[0] / a - .5) * 1.75 + .5)), Y = Math.min(1, Math.max(0, (tip[1] - .57) * 1.9 + .5)), s = o || { x: X, y: Y, vx: 0, vy: 0, size: cl.size, g: 'none', raw: 'none', since: now, born: now, hold: 0, fired: '' };
    const dt = Math.max((at - (o ? o.t : at - 33)) / 1000, .008), sp = Math.hypot(X - s.x, Y - s.y) / dt, f = 1 - Math.exp(-dt * (9 + sp * 60)), nx = s.x + (X - s.x) * f, ny = s.y + (Y - s.y) * f, jump = s.lastG !== cl.g;
    if (!jump) { s.vx += ((nx - s.x) / dt - s.vx) * .55; s.vy += ((ny - s.y) / dt - s.vy) * .55; } else { s.vx *= .5; s.vy *= .5; }
    s.x = nx; s.y = ny; s.size += (cl.size - s.size) * .25; s.lastG = cl.g; if (cl.g !== s.raw) { s.raw = cl.g; s.since = now; } if (now - s.since >= (s.raw === 'pinch' ? (cl.pinch < .40 ? 0 : 20) : s.g === 'pinch' ? (s.raw === 'open' ? 0 : 30) : 62)) s.g = s.raw; s.pt = h.pt; s.strength = 1 - Math.min(1, Math.max(0, (cl.pinch - .3) / .7)); s.t = at; s.cap = !!cap; s.seen = now; s.cx = c[0]; s.cy = c[1]; s.p = h.p; s.aspect = a; next[k] = s;
  }
  for (const i of [0, 1]) if (!next[i] && slots[i] && now - slots[i].seen < 300) next[i] = slots[i];
  slots = next;
  // 双手比心：两只食指尖相碰，两只拇指尖也相碰
  let heart = false; const [A, B] = slots; if (A && B) { const s = (A.size + B.size) / 2, i = dist(A.p[8], B.p[8]) / s, th = dist(A.p[4], B.p[4]) / s; heart = i < .6 && th < .75 && Math.abs(A.p[8][1] - A.p[4][1]) > s * .35; }
  cb.onHands && cb.onHands(slots.filter(Boolean), heart);
}
// 每一帧画面都算一次手的位置：按速度往前推一点，补上识别的时间，所以又快又顺
function frame(dt) {
  const now = performance.now(); for (const s of slots) { if (!s) continue; const late = now - s.t + (s.cap ? 26 : Math.min(cost, 62) * .8 + 14), age = .2 * (1 - Math.exp(-late / 200)), calm = now - s.seen > 160 ? 0 : 1, X = Math.min(1, Math.max(0, s.x + s.vx * age * calm * .9)), Y = Math.min(1, Math.max(0, s.y + s.vy * age * calm * .9));
    if (s.rx === undefined) { s.rx = s.ax = X; s.ry = s.ay = Y; } const v = Math.min(1, Math.hypot(s.vx, s.vy) / .5), a = 1 - Math.exp(-dt * (34 + 34 * v)), b = 1 - Math.exp(-dt * (46 + 40 * v)); s.ax += (X - s.ax) * a; s.ay += (Y - s.ay) * a; s.rx += (s.ax - s.rx) * b; s.ry += (s.ay - s.ry) * b; } // 慢慢移时更稳，快移时更跟手
}
function loop() {
  if (!running || direct) return; raf = setTimeout(loop, document.hidden ? 300 : 8); if (busy || !video || video.readyState < 2 || document.hidden || video.currentTime === lastT) return; const now = performance.now(); if (!D.want(now)) return; lastT = video.currentTime; busy = true; const cap = performance.timeOrigin + now;
  const shot = () => createImageBitmap(video, { resizeWidth: 320, resizeHeight: Math.round(320 * video.videoHeight / video.videoWidth), resizeQuality: 'low' }); Promise.all([shot(), shot()]).then(L => { let u = 0; D.give(() => L[u++], now, cap); while (u < 2) L[u++].close(); }).catch(() => {}).finally(() => { busy = false; });
}
document.addEventListener('visibilitychange', () => { if (hub) hub.postMessage({ hush: document.hidden }); });
return {
  frame, get direct() { return direct; }, get running() { return running; }, get cost() { return cost; }, get video() { return video; },
  test(o) { cb = o; running = true; return result; }, // 仅供测试：直接送入关节点
  async start(o) {
    cb = o; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Error('nocamera'); o.onStatus('camera');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false });
    video = o.video; video.srcObject = stream; await video.play(); o.onStatus('model');
    try { await model(); } catch (e) { this.stop(); throw e; } if (!stream) return; running = true; unhub(); try { if (window.MediaStreamTrackProcessor && !window.NODIRECT) { const rs = new MediaStreamTrackProcessor({ track: stream.getVideoTracks()[0], maxBufferSize: 1 }).readable; hub = new Worker(URL.createObjectURL(new Blob([HUB], { type: 'text/javascript' }))); hub.onmessage = e => { if (e.data.broken && running) { unhub(); wire(); loop(); } }; hub.postMessage({ stream: rs }, [rs]); direct = true; } } catch (e) { unhub(); } wire(); loop(); o.onStatus('ready');
  },
  stop() { running = false; clearTimeout(raf); unhub(); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (video) video.srcObject = null; slots = [null, null]; busy = false; cb.onHands && cb.onHands([], false); }
};
})();
