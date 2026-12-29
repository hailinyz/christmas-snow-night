/* 粒子引擎：每颗粒子都在显卡里做物理模拟（弹簧、惯性、涡流、吸引、冲击波）。
   画面构想受 zwxll/galaxy-christmas-tree 启发，代码为重新编写。 */
window.Engine = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let seed = 20261225; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(TAU * rnd());
const FORMS = { tree: 0, galaxy: 1, heart: 2, text: 3, snow: 4, n3: 5, n2: 6, n1: 7, rose: 8, globe: 9, lake: 10, room: 11 };
const FOV = 2.75; // 1 / tan(视角 / 2)
const phone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 900;
const TW = 512, TH = phone ? 128 : 512, N = TW * TH;
const hex = s => [1, 3, 5].map(i => Math.pow(parseInt(s.slice(i, i + 2), 16) / 255, 2.2));
// 深叶、亮叶、光带、彩球甲、彩球乙、星盘内、星盘外、星云
const themes = {
  '经典绿金': ['#0a6a3a', '#7dffb0', '#ffce7a', '#ff2f4e', '#ffb03a', '#ffdf9a', '#2fb39a', '#0b3a3a'],
  '粉金星河': ['#8f1f58', '#ffb0d2', '#ffd29c', '#ff4a94', '#ffe0b8', '#ffd6be', '#c04ad0', '#4a1440'],
  '冰蓝极光': ['#0d56a8', '#a4f0ff', '#e6f4ff', '#3a9aff', '#c0a8ff', '#d4f4ff', '#2f6cff', '#0c2c66'],
  '紫罗兰夜': ['#5320b8', '#dcb0ff', '#ffc8ee', '#ff4ccc', '#6fa4ff', '#f4d0ff', '#6a48ff', '#2c1466']
};
const names = Object.keys(themes);

/* ================= 形状 ================= */
const { Y0, HT, TOP } = window.TREE, coneR = u => window.TREE.coneR(u) * 1.03;
const kindOf = i => { const k = i % 100; return k < 46 ? 0 : k < 67 ? 1 : k < 68 ? 2 : k < 88 ? 3 : k < 97 ? 4 : 5; };
function treeData() {
  const d = new Float32Array(N * 4), T = 12;
  for (let i = 0; i < N; i++) {
    const kind = kindOf(i); let x, y, z, w;
    if (kind === 2) { // 彩灯挂在枝头
      const tier = Math.floor((1 - Math.sqrt(1 - rnd() * .97)) * T), u0 = tier / T, R = coneR(u0) * (.8 + .26 * rnd()), a = rnd() * TAU;
      x = Math.cos(a) * R; z = Math.sin(a) * R; y = Y0 + u0 * HT + .1 - rnd() * .16; w = rnd();
    } else {
      const tier = Math.floor((1 - Math.sqrt(rnd())) * T), u0 = tier / T, R = coneR(u0) * 1.1, n = Math.round(9 + R * 13);
      const s = Math.floor(rnd() * n), v = Math.pow(rnd(), .62), twig = rnd() < .62, side = twig ? (Math.floor(rnd() * 7) / 7 - .5) : 0;
      const long = .84 + .16 * Math.sin(s * 12.9 + tier * 4.1);
      let a = (s + .5 * (tier % 2)) / n * TAU + gauss() * .012, r = R * v * long;
      // 主枝两侧长出小枝，像真正的冷杉
      const off = side * (1.15 - v) * R * .42 * rnd();
      a += off / Math.max(r, .16); r += Math.abs(off) * .5;
      x = Math.cos(a) * r + gauss() * .014; z = Math.sin(a) * r + gauss() * .014;
      y = Y0 + u0 * HT + (1 - v) * HT / T * 1.5 - v * v * .22 * (.4 + R * .4) + Math.pow(v, 6) * .13 + gauss() * .02;
      w = clamp(v * .8 + Math.abs(off) * .6 + rnd() * .14);
    }
    d.set([x, y, z, w], i * 4);
  }
  return d;
}
const heartF = (x, y, z) => { const q = x * x + 2.25 * z * z + y * y - 1, c = y * y * y; return q * q * q - x * x * c - .1125 * z * z * c; };
function heartData() { // 心形花门，中间挂着一颗小小的玻璃心
  const d = new Float32Array(N * 4);
  for (let i = 0; i < N;) {
    if (rnd() < .72) { const a = rnd() * TAU, k = .158, r = .24 * Math.sqrt(rnd()), q = rnd() * TAU; if (rnd() > .35 + .65 * Math.abs(Math.sin(a))) continue; d.set([16 * Math.sin(a) ** 3 * k + Math.cos(q) * r, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k + .36 + Math.sin(q) * r, gauss() * .12, 1.2 + rnd() * .7], i * 4); i++; continue; }
    const u = rnd() * 2 - 1, a = rnd() * TAU, m = Math.sqrt(1 - u * u), x = m * Math.cos(a), y = u, z = m * Math.sin(a);
    let lo = .3, hi = 1.6; while (hi > .3 && heartF(x * hi, y * hi, z * hi) > 0) hi -= .08; lo = hi; hi += .08; for (let k = 0; k < 7; k++) { const r = (lo + hi) / 2; heartF(x * r, y * r, z * r) > 0 ? hi = r : lo = r; }
    const k = .49; d.set([x * lo * k, y * lo * k + .34, z * lo * k, .5 + .5 * rnd()], i * 4); i++;
  }
  return d;
}
function snowData() { // 松枝花环，中间是水晶雪花
  const d = new Float32Array(N * 4), seg = [], add = (x, y, a, l, w) => seg.push([x, y, a, l, w]); add(0, 0, 0, 1.42, 1);
  for (const [p, l] of [[.30, .18], [.48, .35], [.66, .52], [.85, .43], [1.03, .31], [1.2, .19]]) for (const s of [-1, 1]) add(p, 0, s * 1.047, l, .8);
  const total = seg.reduce((s, q) => s + q[3], 0);
  for (let i = 0; i < N; i++) {
    if (rnd() < .60) { const a = rnd() * TAU, r = .30 * Math.sqrt(rnd()), q = rnd() * TAU, R = 2.02 + Math.cos(q) * r; d.set([Math.cos(a) * R, Math.sin(a) * R + .15, Math.sin(q) * r, 1.2 + rnd() * .7], i * 4); continue; }
    let t = rnd() * total, q = 0; while (t > seg[q][3] && q < seg.length - 1) t -= seg[q++][3];
    const [sx, sy, a, , w] = seg[q], X = sx + Math.cos(a) * t + gauss() * .02, Y = sy + Math.sin(a) * t + gauss() * .02, k = Math.floor(rnd() * 6) * Math.PI / 3 + Math.PI / 6, c = Math.cos(k), s = Math.sin(k);
    d.set([X * c - Y * s, X * s + Y * c + .15, gauss() * .05, clamp(w * .7 + rnd() * .3)], i * 4);
  }
  return d;
}
function roseData() { // 花束：上面是一朵朵玫瑰，下面是包花纸。w 的整数部分：0 花瓣，1 枝叶
  const d = new Float32Array(N * 4), R = Array.from({ length: 27 }, (_, i) => { const y = 1 - (i + .5) / 27 * .86, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  for (let i = 0; i < N; i++) {
    if (rnd() < .76) { const n = R[Math.floor(rnd() * 27)], u = Math.sqrt(rnd()), a = rnd() * TAU * 3, s = .36 * u, up = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], e = [n[1] * up[2] - n[2] * up[1], n[2] * up[0] - n[0] * up[2], n[0] * up[1] - n[1] * up[0]], l = Math.hypot(...e), f = e.map(x => x / l), g = [n[1] * f[2] - n[2] * f[1], n[2] * f[0] - n[0] * f[2], n[0] * f[1] - n[1] * f[0]], h = .30 - .20 * u * u + .03 * Math.sin(a * 5 + u * 20); d.set([0, 1, 2].map(k => n[k] * ([1.22, .92, 1.22][k] + h) + (f[k] * Math.cos(a) + g[k] * Math.sin(a)) * s + (k === 1 ? .10 : 0)).concat(clamp(.25 + .7 * u * rnd(), 0, .98)), i * 4); }
    else { const v = Math.pow(rnd(), .7), a = rnd() * TAU, r = .16 + 1.24 * Math.pow(v, 1.15) + Math.sin(a * 9) * .05 * v; d.set([Math.cos(a) * r, -1.42 + 1.6 * v, Math.sin(a) * r, 1.15 + .7 * rnd()], i * 4); }
  }
  return d;
}
function globeData() { // 水晶球：0 玻璃，1 金色底座，2 球里的小树，3 飘雪，4 雪地
  const d = new Float32Array(N * 4), R = 2.25;
  for (let i = 0; i < N; i++) {
    const q = rnd(); let x, y, z, w;
    if (q < .16) { const u = rnd() * 2 - 1, a = rnd() * TAU, m = Math.sqrt(1 - u * u); x = Math.cos(a) * m * R; y = u * R; z = Math.sin(a) * m * R; w = rnd() * .95; if (y < -1.55) y = -1.55 - rnd() * .06; }
    else if (q < .36) { const a = rnd() * TAU, t = rnd(), ring = Math.floor(rnd() * 7) / 6, r = 1.62 + .34 * t * t + (rnd() < .3 ? .05 : 0), e = rnd() < .5; x = Math.cos(a) * r; z = Math.sin(a) * r; y = -1.62 - (e ? ring : t) * .72; w = 1 + (e ? .6 + .35 * rnd() : .3 * rnd()); }
    else if (q < .74) { const T = 7, k = Math.floor((1 - Math.sqrt(rnd())) * T), u0 = k / T, r0 = 1.05 * (1 - u0) + .05, v = Math.pow(rnd(), .6), n = Math.round(8 + r0 * 9), a = (Math.floor(rnd() * n) + .5 * (k % 2)) / n * TAU + gauss() * .10 * (1.2 - v), r = r0 * v; x = Math.cos(a) * r; z = Math.sin(a) * r; y = -1.35 + u0 * 2.5 + (1 - v) * .42 - v * v * .1; w = 2 + clamp(v * .8 + rnd() * .15, 0, .97); }
    else if (q < .86) { const u = rnd() * 2 - 1, a = rnd() * TAU, m = Math.sqrt(1 - u * u), r = R * .93 * Math.cbrt(rnd()); x = Math.cos(a) * m * r; y = u * r; z = Math.sin(a) * m * r; w = 3 + rnd() * .97; }
    else { const a = rnd() * TAU, r = 1.62 * Math.sqrt(rnd()); x = Math.cos(a) * r; z = Math.sin(a) * r; y = -1.42 + .16 * Math.cos(r * 1.7) + gauss() * .015; w = 4 + rnd() * .97; }
    d.set([x, y + .15, z, w], i * 4);
  }
  return d;
}
function dustData(k) { const d = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 5.5, u = rnd(); d.set(k === 'lake' ? [Math.cos(a) * r, -2.2 + u * u * u * 4, Math.sin(a) * r, rnd()] : [(rnd() - .5) * 9, -2.2 + u * 4.6, -3 + rnd() * 6, rnd()], i * 4); } return d; }
function sleighData() { // 剪影：四对驯鹿和雪橇。x、y、哪一只、腿的编号
  const S = 13000, d = new Float32Array(S * 4), c = document.createElement('canvas'); c.width = 420; c.height = 300; const g = c.getContext('2d', { willReadFrequently: true });
  const sample = (draw, n, off, sc, ox, oy, id, part) => { g.clearRect(0, 0, 420, 300); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; draw(); const im = g.getImageData(0, 0, 420, 300).data, h = []; for (let y = 0; y < 300; y++) for (let x = 0; x < 420; x++) if (im[(y * 420 + x) * 4 + 3] > 128) h.push(x, y); for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * h.length / 2) * 2; d.set([(h[k] + rnd() - 210) * sc + ox, (150 - h[k + 1] - rnd()) * sc + oy, id, part], (off + i) * 4); } };
  const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
  const body = () => { g.beginPath(); g.ellipse(200, 150, 64, 27, -.05, 0, TAU); g.fill(); g.beginPath(); g.ellipse(148, 150, 26, 28, 0, 0, TAU); g.fill(); line(26, [246, 142], [282, 92]); g.beginPath(); g.ellipse(299, 84, 25, 12, .38, 0, TAU); g.fill(); line(6, [276, 78], [262, 66]); line(9, [128, 138], [116, 128]);
    line(5, [284, 74], [272, 40], [286, 12]); line(5, [275, 50], [252, 34]); line(5, [277, 30], [262, 12]); line(5, [292, 74], [298, 42], [316, 18]); line(5, [297, 50], [318, 46]); };
  const leg = (x, y, f) => () => line(9, [x, y], [x + 14 * f, y + 40], [x + 40 * f, y + 74]);
  let o = 0; for (let k = 0; k < 4; k++) { const ox = 2.1 + k * 1.28, oy = .12 * k; sample(body, 1500, o, .0052, ox, oy, k, 0); o += 1500; sample(leg(238, 166, 1), 260, o, .0052, ox, oy, k, 1); o += 260; sample(leg(150, 166, -1), 260, o, .0052, ox, oy, k, 2); o += 260; }
  sample(() => { g.beginPath(); g.moveTo(70, 110); g.quadraticCurveTo(60, 210, 130, 214); g.lineTo(270, 214); g.quadraticCurveTo(330, 210, 340, 150); g.quadraticCurveTo(316, 178, 270, 172); g.lineTo(190, 168); g.quadraticCurveTo(120, 160, 104, 96); g.fill(); line(7, [70, 240], [300, 240], [352, 226], [362, 200]); line(6, [130, 214], [124, 240]); line(6, [260, 214], [266, 240]);
    g.beginPath(); g.ellipse(212, 132, 34, 44, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(222, 76, 20, 0, TAU); g.fill(); g.beginPath(); g.moveTo(204, 64); g.lineTo(240, 62); g.lineTo(190, 28); g.fill(); g.beginPath(); g.arc(188, 30, 8, 0, TAU); g.fill(); line(13, [226, 116], [272, 120]); g.beginPath(); g.ellipse(132, 104, 42, 46, -.2, 0, TAU); g.fill(); }, 3400, o, .0066, 0, .05, 5, 0); o += 3400;
  for (; o < S; o++) { const t = rnd(); d.set([.75 + t * 5.6, .02 + t * .30 - Math.sin((t * 4 % 1) * Math.PI) * .06, 6, 0], o * 4); }
  return d;
}
function textData(lines, width, height) {
  if (lines.some(l => l.length > 1)) { const c = window.TITLE(lines, 190), im = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, hit = [], k = Math.min(width / c.width, height / c.height), d = new Float32Array(N * 4); for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (im[(y * c.width + x) * 4 + 3] > 128) hit.push(x, y); const n = hit.length / 2 || 1; for (let i = 0; i < N; i++) { const q = Math.floor(rnd() * n) * 2; d.set([(hit[q] + rnd() - c.width / 2) * k, (c.height / 2 - hit[q + 1] - rnd()) * k + 1.0, (rnd() - .5) * .2, rnd() * .9], i * 4); } return d; }
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), fs = 150;
  const font = `${lines.length === 1 && lines[0].length === 1 ? 400 : 700} ${fs}px "Songti SC", STZhongsong, "Noto Serif SC", "Source Han Serif SC", SimSun, serif`;
  g.font = font; const w = Math.max(...lines.map(l => g.measureText(l).width));
  c.width = Math.ceil(w + 40); c.height = Math.ceil(lines.length * fs * 1.2 + 30);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  lines.forEach((l, i) => g.fillText(l, c.width / 2, 15 + (i + .5) * fs * 1.2));
  const im = g.getImageData(0, 0, c.width, c.height).data, hit = [], on = (x, y) => im[(y * c.width + x) * 4 + 3] > 128;
  for (let y = 2; y < c.height - 2; y++) for (let x = 2; x < c.width - 2; x++) if (on(x, y)) { const edge = !(on(x - 2, y) && on(x + 2, y) && on(x, y - 2) && on(x, y + 2)); hit.push(x, y, edge ? 1 : 0); if (edge) hit.push(x, y, 1); }
  const k = Math.min(width / c.width, height / c.height), d = new Float32Array(N * 4), n = hit.length / 3 || 1;
  for (let i = 0; i < N; i++) { const q = Math.floor(rnd() * n) * 3; d.set([(hit[q] + rnd() - c.width / 2) * k, (c.height / 2 - hit[q + 1] - rnd()) * k + .25, (rnd() - .5) * .26, hit[q + 2] ? .75 + rnd() * .25 : rnd() * .45], i * 4); }
  return d;
}

/* ================= 着色器 ================= */
const HEAD = `#version 300 es
precision highp float; precision highp int;
#define TAU 6.2831853
`;
const LIB = `
uniform float uTime,uGrow,uMix,uSpin; uniform int uFrom,uTo;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float H(int id,uint k){ return float(pcg(uint(id)*8u+k)>>8u)/16777216.; }
int kindOf(int id){ int k=id%100; return k<46?0:k<67?1:k<68?2:k<88?3:k<97?4:5; }
float coneR(float u){ return 2.12*pow(max(0.,1.-u),1.06)+.04; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
`;
const TARGET = LIB + `
uniform sampler2D uShape; uniform sampler2D uShape2; uniform float uBeat; uniform vec4 uBreath;
vec3 discPos(float a,float b,float c,float d,float wide){
  float r=.25+8.6*wide*pow(a,.78); bool arm=c<.8;
  float g=(fract(c*37.)+fract(c*91.)+fract(c*173.)-1.5);
  float an=arm? floor(b*4.)*TAU/4.+log(r+.7)*2.35+g*(1.25/(.6+r*.34)) : b*TAU;
  an-=uTime*.07; float wave=sin(r*2.1-uTime*1.3+an*2.)*.07*smoothstep(.5,3.,r);
  return vec3(cos(an)*r,-2.42+wave+(d-.5)*(d-.5)*(d-.5)*(1.2+r*.35),sin(an)*r);
}
vec3 ribbonPos(float a,float b,float c,out float u){
  u=1.-pow(1.-fract(a+uTime*.012),.60); float strand=(floor(b*30.)+.5)/30.-.5, v=strand+(c-.5)*.012;
  float w=.40*(1.-u*.66), an=-u*TAU*6.5+1.2, R=coneR(u)*1.1+.13;
  float fold=sin(an*1.5+uTime*.6)*.35; R+=v*w*fold; an+=(fract(b*30.)-.5)*.004;
  return vec3(cos(an)*R,-2.12+u*5.12+v*w+sin(u*60.+b*30.)*.008,sin(an)*R);
}
vec3 cometPos(float a,float b,float c,float d,out float q){
  float k=floor(a*3.); q=pow(b,1.35); float t=uTime-q*1.5, an=t*(1.15+.12*k)+k*TAU/3., R=2.75+.45*sin(t*.5+k*2.);
  vec3 p=vec3(cos(an)*R,sin(t*.62+k*2.1)*2.1+.1,sin(an)*R);
  return p+(vec3(c,d,fract(c*57.))-.5)*(.018+q*.5);
}
vec3 galaxyPos(int kind,float a,float b,float c,float d){
  vec3 p;
  if(kind!=3&&kind!=4&&c<.2){ float r=1.62+1.0*a*a; p=vec3(cos(d*TAU)*r,(b-.5)*.22*(1.+a),sin(d*TAU)*r); }
  else { float r=1.75+(kind==3?7.8:5.4)*pow(a,.78), g=fract(c*37.)+fract(c*91.)+fract(c*173.)-1.5;
    float an=floor(b*4.)*TAU/4.+log(r+.35)*2.55+g*(.95/(.55+r*.3)); if(c>.88) an=b*97.;
    p=vec3(cos(an)*r,(d-.5)*(d-.5)*(d-.5)*(2.2+r*.55),sin(an)*r); }
  p.xz*=rot(uTime*.075); p.yz*=rot(-.62); p.xy*=rot(.24); return p+vec3(0,.2,0);
}
// 粒子在某个形态里应该待的位置；w 是附加信息
vec4 target(int form,int id){
  int kind=kindOf(id); float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u);
  if(kind==4){ float r=3.6+9.*pow(a,.6),z=b*2.-1.,m=sqrt(1.-z*z),t=c*TAU+uTime*.02*(d+.4); return vec4(cos(t)*m*r,z*r*.55+.6+sin(uTime*.3+d*20.)*.12,sin(t)*m*r,d); }
  if(kind==5){ float q; vec3 p=cometPos(a,b,c,d,q); return vec4(p,q); }
  if(form==1) return vec4(galaxyPos(kind,a,b,c,d),a);
  if(kind==3){ if(form==0&&uGrow>=1.&&c>.90){ float u=fract(d+uTime*(.035+.03*a)), an=b*TAU+u*(5.+3.*a)-uTime*.35, R=mix(4.2,.5,pow(u,.7))+.18*sin(u*20.+b*30.); return vec4(cos(an)*R,-2.4+u*5.6,sin(an)*R,2.+u); } return vec4(discPos(a,b,c,d,1.),a); }
  ivec2 tx=ivec2(id%${TW},id/${TW}); vec4 s; if(form==uTo) s=texelFetch(uShape2,tx,0); else s=texelFetch(uShape,tx,0);
  if(form==0){
    float u; vec3 p=s.xyz;
    if(kind==1){ p=ribbonPos(a,b,c,u); s.w=u; } else u=(p.y+2.15)/5.15;
    if(u>uGrow*1.12-.04){ vec3 q=discPos(a*.35,b,c,d,1.); q.y+=.15*c; return vec4(q,-1.); }
    p.x+=sin(uTime*.9+p.y*1.4)*.012*u; return vec4(p,s.w);
  }
  if(form==2){ vec3 p=s.xyz; p*=1.+uBeat*.085; return vec4(p,s.w); }
  if(form==8){ vec3 p=s.xyz; float open=1.+uBeat*.03+.03*sin(uTime*.8); p.xz*=open; p.xz*=rot(uTime*.05); return vec4(p,s.w); }
  if(form==9){ vec3 p=s.xyz; if(s.w>=3.&&s.w<4.){ float R=length(p.xz); p.xz*=rot(uTime*(.5+.5*a)); p.y=mod(p.y-uTime*(.16+.2*b)+1.4,3.4)-1.4; float m=2.05*2.05-(p.y-.15)*(p.y-.15); float l=length(p.xz); p.xz*=min(1.,sqrt(max(m,.01))/(l+.01)); } else if(s.w<1.) p.xz*=rot(uTime*.12); else p.xz*=rot(uTime*.18); return vec4(p,s.w); }
  if(form==4){ vec3 p=s.xyz; p.xy-=vec2(0,.15); p.xy*=rot(uTime*.1); p.y+=.15; return vec4(p,s.w); }
  return s;
}
uniform int uStag;
float stagger(int id,vec3 p){ float h=H(id,4u);
  if(uStag==1) return clamp((p.y+2.6)/5.6,0.,1.)*.62+h*.10;       // 从下往上
  if(uStag==2) return clamp(length(p)/5.,0.,1.)*.60+h*.10;          // 从中心向外
  if(uStag==3) return clamp((p.x+3.2)/6.4,0.,1.)*.66+h*.06;         // 从左扫到右
  if(uStag==4) return fract(atan(p.z,p.x)/TAU+p.y*.18+.5)*.60+h*.08; // 螺旋剥落
  return h*.55; }
`;
const SIM_V = HEAD + TARGET + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aV; out vec4 oP; out vec4 oV;
uniform float uDt,uStiff,uTurb,uSwirl,uGust; uniform vec4 uBlast[3]; uniform vec4 uHand[2]; uniform vec4 uHandV[2]; uniform vec3 uRay; uniform vec4 uWave; uniform float uCore,uLift;
vec3 flow(vec3 p,float t){ return vec3(sin(p.y*1.7+t)+cos(p.z*2.1-t*.8),sin(p.z*1.4+t*.9)+cos(p.x*1.9+t),sin(p.x*1.5-t)+cos(p.y*2.+t*.7)); }
void main(){
  int id=gl_VertexID, kind=kindOf(id); vec3 p=aP.xyz,v=aV.xyz; float r5=H(id,5u), r6=H(id,6u);
  int form=uMix>stagger(id,p)?uTo:uFrom; vec4 T=target(form,id);
  float k=kind==5?60.:mix(9.,26.,r5)*uStiff, c=kind==5?13.:mix(4.2,7.,r6)*sqrt(uStiff);
  vec3 a=(T.xyz-p)*k*(1.-uTurb*.88); float far=length(T.xyz-p); a*=min(1.,4.*uStiff/(far+.01));
  a+=flow(p*.8+r5,uTime*.7)*(.10+uTurb*7.+min(far,2.)*1.6);
  a+=cross(vec3(0,1,0),p)*(uSwirl+uGust*(.4+r6))*(1.+far*.4);
  for(int i=0;i<2;i++){ vec4 h=uHand[i]; if(h.w==0.) continue; vec3 d=h.xyz-p;
    if(h.w>0.){ float l=length(d)+.05; float g=h.w*30./(l*l*.55+.55); a+=d/l*g*step(.0,3.8+r5*3.-l); a+=cross(uRay,d)/l*g*.95; c+=1.2*h.w; a-=(T.xyz-p)*k*.75*h.w*smoothstep(5.5,1.,l); }
    vec3 e=d-uRay*dot(d,uRay); float w=exp(-dot(e,e)/uHandV[i].w); a+=(uHandV[i].xyz*1.5-v*.5)*w*9.; if(h.w<0.) a-=e/(length(e)+.08)*w*22.*-h.w; }
  if(uCore>0.&&kind!=4){ vec3 d=vec3(0,.2,0)-p; float l=length(d)+.08; a=a*(1.-uCore)+d/l*uCore*(26.+20.*r5)*min(1.,l*1.5)+cross(vec3(.2,1,.1),d)*uCore*7.; c+=uCore*1.5; }
  if(uLift>0.) a+=vec3(-p.x,0,-p.z)*uLift*1.4+vec3(0,uLift*(6.+9.*r6),0);
  for(int i=0;i<3;i++) if(uBlast[i].w!=0.){ vec3 d=p-uBlast[i].xyz; float l=length(d)+.12; v+=d/l*uBlast[i].w*(.35+r5)/(.55+l*.38)+(vec3(r5,r6,fract(r5*61.))-.5)*uBlast[i].w*.55; }
  if(uWave.w>0.){ float l=length(p.xz-uWave.xz), w=exp(-pow((l-uWave.w)*2.2,2.)); a.y+=w*26.*(.4+r6)*exp(-uWave.w*.16); }
  v+=a*uDt; v*=exp(-c*uDt); float s=length(v); if(s>16.) v*=16./s; p+=v*uDt;
  if(!(dot(p,p)<9000.)) { p=T.xyz; v=vec3(0); }
  oP=vec4(p,mix(aP.w,T.w,1.-exp(-uDt*5.))); oV=vec4(v,far); gl_Position=vec4(2,2,2,1);
}`;
const CAM = `uniform float uYaw,uPitch,uDist,uAspect,uPx,uF,uRoll,uFocus,uAper; uniform vec2 uShift; uniform vec3 uLook;
vec3 turn(vec3 p){ float c=cos(uYaw),s=sin(uYaw); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); c=cos(uPitch); s=sin(uPitch); p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); c=cos(uRoll); s=sin(uRoll); return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z); }
vec3 view(vec3 p){ return turn(p-uLook); }
vec4 proj(vec3 p){ float z=uDist-p.z; return vec4((p.x*uF/uAspect+uShift.x*z),(p.y*uF+uShift.y*z),(z-1.)*.9,z); }
`;
const DRAW_V = HEAD + LIB + CAM + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aV;
uniform vec3 uC[8]; uniform float uSolid,uFlash,uBeat,uHit,uStar,uPass,uGain; uniform vec3 uFlashC; uniform vec4 uHand[2]; uniform int uLight; uniform float uLightW;
vec3 hue(float x){ return .5+.5*cos(TAU*(x+vec3(0.,.33,.67))); }
out vec3 vC; out vec4 vS; // 速度方向、长度、星芒
void main(){
  int id=gl_VertexID, kind=kindOf(id); float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u),e=H(id,6u),f=H(id,7u);
  vec3 q=view(aP.xyz), qv=turn(aV.xyz); vec4 cp=proj(q); float z=cp.w; int form=uMix>.45?uTo:uFrom; float w=aP.w;
  vec3 col; float sz=.0078*(.6+e*.8), lum, spark=0.;
  float pw=pow(f,9.), tw=.55+.45*sin(uTime*(1.3+c*4.)+d*90.);
  float body=smoothstep(-2.6,2.4,q.z); // 背面暗，正面亮，才有体积
  if(kind==0){ col=mix(uC[0],uC[1],smoothstep(.35,1.,w)*(.35+.65*c)); lum=.46+3.*pw*tw+.75*smoothstep(.75,1.,w); if(d>.93){ col=mix(uC[2],uC[4],c); lum=1.1*tw; } }
  else if(kind==1){ float fade=smoothstep(0.,.03,a+uTime*0.); float u=w; col=mix(uC[2],vec3(1.,.93,.8),pw*.7); lum=(.95+4.6*pow(f,6.)*tw)*smoothstep(0.,.05,u)*smoothstep(1.,.93,u)*(1.-.55*u); if(form==0&&uGrow>=1.&&uMix>=1.) lum*=smoothstep(1.6,.5,aV.w); lum*=1.+1.6*exp(-pow((fract(u-uTime*.11)-.5)*9.,2.)); }
  else if(kind==2){ col=c<.36?uC[3]:c<.66?uC[4]:c<.84?uC[1]:vec3(1.,.86,.66); bool big1=e>.62; sz=big1?.026*(.6+.9*fract(e*17.)):.012; float pulse=pow(.5+.5*sin(uTime*(.9+d*1.3)+a*40.),2.); lum=1.1+2.*pulse+uHit*3.*step(.6,d); spark=big1?1.:0.; }
  else if(kind==3){ col=mix(uC[5],uC[6],smoothstep(.12,.75,a+(c-.5)*.25)); if(d>.94) col=uC[3]; lum=(.30+2.6*pw*tw)*(1.7-1.25*a); lum*=1.+2.*exp(-pow(a*6.-uBeat*1.5,2.)); }
  else if(kind==4){ col=mix(vec3(.8,.88,1.),uC[2],step(.6,c)); lum=(.12+1.9*pw)*tw; sz*=.9; }
  else { col=mix(vec3(1.,.95,.85),uC[int(floor(a*3.))==1?1:2],smoothstep(0.,.35,w)); lum=(.75*pow(1.-w,2.2)+.04+1.8*pw*tw)*(form==0?smoothstep(.985,1.,uGrow):1.); sz*=1.2; }
  if(form==1&&kind!=4&&kind!=5){ float r=length(aP.xyz-vec3(0,.2,0)); float am=floor(b*4.); vec3 ar=am<1.?mix(uC[2],vec3(1.,.16,.14),smoothstep(2.2,5.,r+(e-.5)*2.)):am<2.?mix(vec3(1.,.92,.80),vec3(.36,.54,1.),smoothstep(2.4,6.,r+(e-.5)*2.)):am<3.?mix(uC[2],uC[3],smoothstep(2.,4.6,r+(e-.5)*2.)):mix(vec3(1.,.95,.7),uC[1]*vec3(.5,1.,.7),smoothstep(2.2,5.,r+(e-.5)*2.)); col=mix(vec3(1.,.80,.55),ar,smoothstep(1.7,3.2,r)); if(c>.55&&c<.66) col=uC[1]; if(d>.975) col=uC[3]; lum=.30+3.4*pw*tw; lum*=.62+.9*exp(-max(r-1.7,0.)*.9); sz*=.92; if(kind==2){ lum=2.6*tw; } body=1.; }
  else if(form>=2&&kind<3){
    if(form>=8){} else if(form==2){ col=w>1.?(c<.45?uC[0]*2.2:c<.75?uC[2]:uC[3]):mix(vec3(.62,.006,.045),vec3(1.,.10,.20),w*c); if(d>.95) col=vec3(1.,.55,.5); lum=.62+3.4*pw*tw+uBeat*.5; body=smoothstep(-1.2,1.3,q.z); }
    else if(form==4){ col=w>1.?(c<.5?uC[0]*2.2:c<.78?uC[2]:uC[3]):mix(vec3(.25,.55,1.),vec3(.85,.96,1.),w); lum=.34+2.8*pw*tw; body=1.; }
    else { col=mix(uC[2]*vec3(1.,.72,.45),vec3(1.,.90,.66),w*w); lum=(.17+.5*w*w+2.6*pw*tw)*(form>4&&form<8?.55:1.); body=1.; }
    if(kind==2&&form<8){ sz=.022*(.6+e); lum=1.6*tw+uHit; }
  }
  if(form==8&&kind<3){ if(w<1.){ col=mix(vec3(.30,.0,.03),vec3(1.,.05,.13),w); col=mix(col,vec3(1.,.50,.42),pow(w,4.)*.75); lum=.16+2.1*w*w*w+3.*pw*tw*w; } else { col=mix(vec3(.01,.16,.05),vec3(.25,.85,.35),clamp(w-1.,0.,1.)); lum=.2+.65*(w-1.)+1.8*pw*tw; } body=smoothstep(-1.4,1.5,q.z)*.8+.2; }
  if(form==9&&kind<3){ float g=fract(w); if(w<1.){ float rim=1.-abs(normalize(q-view(vec3(0,.15,0))).z); col=mix(vec3(.45,.75,1.),vec3(1.),g*.4); lum=.05+1.5*pow(rim,3.)+2.*pw*tw; body=1.; } else if(w<2.){ col=mix(uC[2]*vec3(1.,.7,.4),vec3(1.,.9,.62),g); lum=.35+1.2*g+2.6*pw*tw; } else if(w<3.){ col=mix(uC[0]*.7,uC[1],g*.8); lum=.35+.8*g+2.8*pw*tw; if(c>.90){ col=c>.97?uC[3]:c>.94?uC[4]:uC[2]; lum=4.2*tw; spark=1.; } } else if(w<4.){ col=vec3(.9,.95,1.); lum=.9+2.*pw; body=1.; } else { col=vec3(.72,.85,1.); lum=.5+.8*g*g+1.8*pw*tw; } }
  if(kind==3&&form==0&&w>=2.){ float u=w-2.; col=mix(uC[2],vec3(1.,.95,.85),e*.5); lum=(1.3+2.2*pw)*sin(u*3.1416)*(.6+.4*tw)*smoothstep(1.4,.3,aV.w); sz*=1.1; }
  // 灯光节奏：一段时间换一种，树不会一直是同一个样子
  if(kind<3&&form==0&&uLightW>.001){ float u=clamp((aP.y+2.15)/5.15,0.,1.), an=atan(aP.z,aP.x)/TAU; vec3 lc=col; float lm=1.;
    if(uLight==1){ float x=fract(u*1.2-uTime*.32); lm=.45+3.2*exp(-((x-.5)*(x-.5)*49.)); lc=mix(col,uC[2],.45*exp(-((x-.5)*(x-.5)*49.))); }
    else if(uLight==2){ float x=fract(an*3.+u*2.6-uTime*.38); lm=.40+2.6*pow(.5+.5*cos(TAU*x),5.); }
    else if(uLight==3){ lc=mix(col,hue(u*.7+an-uTime*.16)*1.25,.78); lm=1.25; }
    else if(uLight==4){ float cell=floor(u*9.)+floor((an+.5)*14.)*17.; lm=.35+3.4*step(.72,fract(sin(cell*91.7+floor(uTime*3.2)*7.3)*4375.5)); }
    else if(uLight==5){ float x=fract(u*2.-uTime*.55+floor((an+.5)*22.)*.37); lm=.42+4.2*pow(x,9.); lc=mix(col,vec3(.9,.95,1.),.6*pow(x,9.)); }
    lum*=mix(1.,lm,uLightW); col=mix(col,lc,uLightW); }
  if(kind==4&&d>.984&&form<5){ sz=.075*(.5+e); lum=.045*(.6+.4*tw); col=mix(uC[int(floor(c*3.))+2],vec3(1.,.9,.7),.25); pw=0.; }
  if(kind<3) lum*=mix(.28,1.12,body);
  if(kind<3&&!(form==9&&w>=3.&&w<4.)) lum*=1.-uSolid; else if(kind<3) { lum*=w>3.55?0.:.34; sz*=.8; } else if(kind==3) lum*=form==0&&w>=2.?1.-.75*uSolid:1.-.93*uSolid; else if(kind==5) lum*=1.-.9*uSolid;
  float sp=form==9?0.:length(qv); lum*=1.+min(max(sp-1.,0.)*.12,.9); col=mix(col,vec3(1.,.9,.75),min(sp*.03,.3));
  col+=uFlashC*uFlash*.35; lum*=1.+uFlash*.6;
  for(int i=0;i<2;i++) if(uHand[i].w>0.){ float l=length(aP.xyz-uHand[i].xyz); float g=exp(-l*1.7)*uHand[i].w; lum*=1.+g*.5; col=mix(col,vec3(1.,.72,.42),g*.6); }
  if(kind==4&&form>=5&&form<8) lum*=.5;
  // 景深：离焦点越远，光斑越大越淡
  float fz=abs(z-uFocus); float coc=fz*.00052*uAper*max(0.,fz-2.4/uAper); coc=min(coc,.05);
  float px=sz*uF/z*uPx*1.9, big=px+coc*uPx; if(spark>0.||pw>.80){ spark=1.; big*=2.6; }
  float len=min(max(sp-.9,0.)*.017*uF/z*uPx,38.); vec2 dir=qv.xy+1e-4; dir=normalize(dir);
  float ps=max(big,1.7)+len; float en=px*px/(max(big,1.7)*(max(big,1.7)+len*.6)); if(spark>0.) en*=5.;
  vC=col*lum*en*uGain*smoothstep(.7,2.4,z); vS=vec4(dir.x,-dir.y,len/ps,spark);
  gl_Position=cp; gl_PointSize=min(ps,90.); if(z<.6||dot(vC,vec3(1.))<.002) gl_Position=vec4(2,2,2,1);
}`;
const DRAW_F = HEAD + `in vec3 vC; in vec4 vS; out vec4 o;
void main(){ vec2 p=gl_PointCoord*2.-1.; float L=vS.z, r=1.-L; float t=clamp(dot(p,vS.xy),-L,L); vec2 q=(p-vS.xy*t)/r; float d=dot(q,q); if(d>1.) discard;
  float a; if(vS.w>.5){ a=exp(-d*34.)*2.+.10*exp(-d*7.)+.55*exp(-abs(q.x)*26.)*exp(-abs(q.y)*4.2)+.55*exp(-abs(q.y)*26.)*exp(-abs(q.x)*4.2); a*=1.-d; } else { a=exp(-d*3.6)*(1.-d)*1.5; }
  o=vec4(vC*a,1.); }`;
// 星空
const STAR_V = HEAD + LIB + CAM + `out vec3 vC; out vec4 vS;
void main(){ int id=gl_VertexID; float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u); float y=b*2.-1.,m=sqrt(1.-y*y); vec3 p=vec3(cos(a*TAU)*m,y,sin(a*TAU)*m)*40.;
  float cy=cos(uYaw*.35+uTime*.006),sy=sin(uYaw*.35+uTime*.006); p=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z); float cp=cos(uPitch*.6),sp=sin(uPitch*.6); p=vec3(p.x,cp*p.y-sp*p.z,sp*p.y+cp*p.z);
  { float r=cos(uRoll),q=sin(uRoll); p.xy=vec2(r*p.x-q*p.y,q*p.x+r*p.y); } gl_Position=vec4(p.x*uF*.73/uAspect,p.y*uF*.73,0,-p.z); if(p.z>-4.) gl_Position=vec4(2,2,2,1); float g=pow(c,16.); vS=vec4(1,0,0,g>.5?1.:0.); float tw=.65+.35*sin(uTime*(1.+d*3.)+c*80.);
  vC=mix(vec3(.65,.78,1.),vec3(1.,.82,.62),step(.72,d))*(.10+.75*c*c*c+2.2*g)*tw; gl_PointSize=max(1.6,uPx*(.0022+.005*c*c*c))*(g>.5?3.6:1.); }`;
// 雪花（六角冰晶 + 虚焦光斑）
const SNOW_V = HEAD + LIB + CAM + `uniform vec2 uWind; uniform vec3 uE; uniform mat4 uLa,uLb; uniform float uSpc,uFlr; out vec3 vC; out vec4 vS;
void main(){ int id=gl_VertexID; float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u),e=H(id,4u); bool near=id%9==0; vec3 B=near?vec3(9.,7.,9.):vec3(26.,15.,26.); float t=uTime;
  vec3 v=vec3((c-.4)*.35,-(.42+.55*c),(d-.5)*.3)*(near?.75:1.); vec3 p=vec3(a,b,d)*B+v*t+vec3(uWind.x*(.6+c)*1.6,0,0)+vec3(sin(t*.9+e*40.),sin(t*.7+c*30.)*.3,cos(t*.8+a*40.))*.22;
  vec3 z0=turn(vec3(0)); vec3 ce=uE; { float cy=cos(uYaw),sy=sin(uYaw); ce-=vec3(-sy,0.,cy)*B.x*.42; } p=ce+mod(p-ce,B)-B*.5; vec3 q=(p-ce)/B*2.; float edge=(1.-smoothstep(.8,1.,max(abs(q.x),max(abs(q.y),abs(q.z)))))*smoothstep(uFlr,uFlr+.14,p.y);
  vec4 cp=proj(view(p)); gl_Position=cp; float z=cp.w; if(z<.7||edge<.01){ gl_Position=vec4(2,2,2,1); return; }
  float r=.0105+.014*e*e; float coc=abs(1./z-1./uFocus)*uAper*.055*uF; float s=r*uF/z*uPx, S=min(s+coc*uPx*.42,30.); float dim=min(1.,(s*s+1.6)/(S*S+1.6)); bool flake=s>8.&&coc*uPx<6.;
  vec3 L=vec3(.30,.40,.62); for(int i=0;i<4;i++){ vec3 w=uLa[i].xyz-p; L+=uLb[i].rgb*.55/(.35+dot(w,w)); }
  vC=L*edge*smoothstep(.7,1.8,z)*exp(-z*.035)*max(dim,.035)*mix(1.,.35,uSpc)*1.15; gl_PointSize=clamp(S*1.5,1.6,64.); if(S*1.5<1.6) vC*=S*1.5/1.6;
  vS=vec4(uTime*(d-.5)*1.6+c*9.,flake?1.:0.,smoothstep(1.,6.,coc*uPx),0.); }`;
const SNOW_F = HEAD + `in vec3 vC; in vec4 vS; out vec4 o; float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
void main(){ vec2 p=gl_PointCoord*2.-1.; float d=length(p); if(d>1.) discard; float a;
  if(vS.y>.5&&vS.z<.6){ float c=cos(vS.x),s=sin(vS.x); p=mat2(c,s,-s,c)*p; float an=atan(p.y,p.x); an=abs(mod(an+TAU/12.,TAU/6.)-TAU/12.); vec2 q=vec2(cos(an),sin(an))*d;
    float l=min(seg(q,vec2(0),vec2(.88,0)),min(seg(q,vec2(.34,0),vec2(.50,.26)),seg(q,vec2(.58,0),vec2(.72,.21)))); a=smoothstep(.075,.015,l)+.10*exp(-d*4.); }
  else a=mix(exp(-d*d*4.)*(1.-d),smoothstep(1.,.62,d)*(.62+.25*smoothstep(.4,.9,d)),vS.z);
  o=vec4(vC*a,1.); }`;
// 指尖与点击迸出的火花
const SPARK_V = HEAD + CAM + `uniform float uTime; layout(location=0) in vec4 aP; layout(location=1) in vec4 aV; layout(location=2) in vec4 aC; out vec3 vC; out vec4 vS; flat out int vK;
void main(){ int kd=int(floor(aC.w)); float sz=fract(aC.w); vK=kd; float t=(uTime-aP.w)/aV.w; if(aP.w<=0.||t<0.||t>1.){ gl_Position=vec4(2,2,2,1); gl_PointSize=1.; return; }
  float s=uTime-aP.w; float gr=kd==0?.42:kd==3?.06:-.05; vec3 p=aP.xyz+aV.xyz*(1.-exp(-s*1.9))/1.9+vec3(0,-gr*s*s,0); if(kd>0) p.xz+=.10*vec2(sin(s*3.+aP.x*50.),cos(s*2.6+aP.z*50.))*min(s,1.); vec3 v=turn(aV.xyz*exp(-s*1.9)+vec3(0,-2.*gr*s,0)); vec4 c=proj(view(p)); gl_Position=c;
  float px=sz*(kd>0?1.-t*.25:1.-t*.6)*uF/c.w*uPx, l=kd>0?0.:min(length(v)*.022*uF/c.w*uPx,min(px*1.6,30.)); vec2 d=normalize(v.xy+1e-4); float ps=px*3.+l; bool k=sz>.03;
  if(kd>0){ float a=sin(s*2.2+aP.x*40.)*.45; d=vec2(cos(a),sin(a)); vC=aC.rgb*smoothstep(0.,.12,t)*(1.-t*t); vS=vec4(d.x,d.y,0.,0.); gl_PointSize=clamp(ps,3.,160.); return; }
  vC=aC.rgb*(1.-t)*(1.-t)*(.6+.4*sin(uTime*30.+aP.x*90.)); vS=vec4(d.x,-d.y,l/ps,k?1.:0.); gl_PointSize=clamp(ps,2.,100.); }`;
const SPARK_F = HEAD + `in vec3 vC; in vec4 vS; flat in int vK; out vec4 o; float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
void main(){ vec2 p=gl_PointCoord*2.-1.; if(vK==0){ float L=vS.z, r=1.-L; float t=clamp(dot(p,vS.xy),-L,L); vec2 q=(p-vS.xy*t)/r; float d=dot(q,q); if(d>1.) discard; float a; if(vS.w>.5){ a=exp(-d*34.)*2.+.10*exp(-d*7.)+.55*exp(-abs(q.x)*26.)*exp(-abs(q.y)*4.2)+.55*exp(-abs(q.y)*26.)*exp(-abs(q.x)*4.2); a*=1.-d; } else a=exp(-d*3.6)*(1.-d)*1.5; o=vec4(vC*a,1.); return; }
  p=mat2(vS.x,-vS.y,vS.y,vS.x)*p; float a=0., g=exp(-dot(p,p)*3.)*.16*(1.-dot(p,p));
  if(vK==1){ vec2 q=vec2(p.x,-p.y)*1.55; q.y+=.12; float h=q.x*q.x+pow(q.y-.62*sqrt(abs(q.x)+.02),2.)-.62; a=smoothstep(.10,-.10,h)*(.75+.5*smoothstep(-.1,-.7,h))+smoothstep(.16,.0,length(q-vec2(-.38,.60)))*.8; }
  else if(vK==2){ float an=atan(p.x,-p.y), r=length(p); float m=cos(floor(.5+an/1.25664)*1.25664-an)*r; float s=.50+.0; float k=mix(.42,.92,pow(abs(cos(an*2.5)),2.2)); a=smoothstep(k,k-.16,r)*(1.4-r); }
  else { float d=length(p),an=atan(p.y,p.x); an=abs(mod(an+TAU/12.,TAU/6.)-TAU/12.); vec2 q=vec2(cos(an),sin(an))*d; float l=min(seg(q,vec2(0),vec2(.88,0)),min(seg(q,vec2(.34,0),vec2(.50,.26)),seg(q,vec2(.58,0),vec2(.72,.21)))); a=smoothstep(.09,.02,l); }
  if(dot(p,p)>1.) discard; o=vec4(vC*(a+max(g,0.)),1.); }`;
// 地上的光圈、光柱、光晕：每个 12 个数（位置3 种类 大小 参数 转角 亮度 颜色3 备用）
const FX_V = HEAD + CAM + `uniform float uTime; layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; layout(location=2) in vec4 aC; out vec2 vU; flat out vec4 vA; flat out vec4 vC;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; int k=int(aP.w+.5); vU=q; vA=vec4(aP.w,aQ.y,aQ.z,aQ.x); vC=vec4(aC.rgb*aQ.w,aC.w); vec4 c;
  if(k==0){ vec4 a=proj(view(aP.xyz)); vec3 r=vec3(cos(uYaw),0.,sin(uYaw)); c=proj(view(aP.xyz+r*q.x*aQ.x+vec3(0,(q.y*.5+.5)*aQ.y,0))); vU.y=q.y*.5+.5; }
  else if(k==1||k==3||k==4){ float s=sin(aQ.z),co=cos(aQ.z); vec2 g=mat2(co,s,-s,co)*q*aQ.x; c=proj(view(aP.xyz+vec3(g.x,0.,g.y))); }
  else { c=proj(view(aP.xyz)); c.xy+=q*vec2(uF/uAspect,uF)*aQ.x; }
  gl_Position=c; }`;
const FX_F = HEAD + `uniform float uTime; in vec2 vU; flat in vec4 vA; flat in vec4 vC; out vec4 o; void main(){ int k=int(vA.x+.5); float a=0., d=length(vU);
  if(k==0){ float x=abs(vU.x),y=vU.y; float w=exp(-x*x*9.)*.5+exp(-x*x*90.)*.7; a=w*pow(1.-y,1.6)*(.75+.25*sin(y*26.-uTime*3.5+vU.x*3.)); a+=step(.985,fract(sin(floor(vU.x*14.)*91.7+floor(y*46.-uTime*5.)*17.3)*4375.))*exp(-x*x*5.)*(1.-y)*1.6; }
  else if(k==1){ float w=.035; a=exp(-pow((d-.86)/w,2.))*.9+exp(-pow((d-.86)/.13,2.))*.22+smoothstep(.86,.2,d)*.05; float an=atan(vU.y,vU.x); a+=exp(-pow((d-.68)/.018,2.))*step(.45,fract(an*1.9099+uTime*.15))*.7; vec2 s=vec2(mod(an,1.0472)-.5236,d-.68); a+=exp(-abs(s.x*d)*30.)*exp(-abs(s.y)*18.)*.6; a*=1.-smoothstep(.96,1.,d); }
  else if(k==2){ if(d>1.) discard; a=exp(-d*d*9.)*.7+exp(-d*d*70.)*1.8+.35*exp(-abs(vU.x)*30.)*exp(-abs(vU.y)*3.6)+.35*exp(-abs(vU.y)*30.)*exp(-abs(vU.x)*3.6); a*=1.-d; }
  else if(k==3){ vec2 q=vec2(vU.x,-vU.y)*1.32; q.y+=.10; float h=q.x*q.x+pow(q.y-.62*sqrt(abs(q.x)+.0004),2.)-1.; a=exp(-h*h*90.)*1.1+exp(-h*h*9.)*.22+smoothstep(.05,-1.,h)*.10*vA.y; a*=1.-smoothstep(.93,1.,max(abs(vU.x),abs(vU.y))); }
  else { float t=vA.y; a=exp(-pow((d-t)/.05,2.))*(1.-t)*1.4*(1.-smoothstep(.95,1.,d)); }
  o=vec4(vC.rgb*a,1.); }`;
/* 粒子照片烟花：一枚烟花升空炸开，成千上万颗光点飞出去，再聚成一张立体的照片，最后化成金粉落下 */
const PHO_V = HEAD + LIB + CAM + `uniform sampler2D uT; uniform ivec2 uG; uniform vec3 uO,uX,uY,uZ,uA,uB; uniform vec2 uSz; uniform float uAge,uHold,uSeed,uMir; out vec3 vC; out vec4 vS;
vec3 inv(vec3 c){ c=pow(c,vec3(2.2)); float m=max(max(c.r,c.g),max(c.b,.001)); c*=(m>.42?.42+(1.-exp(-(m-.42)*2.2))*.30:m)/m; vec3 a=2.51-2.43*c,b=.03-.59*c; return (-b+sqrt(b*b+.56*c*a))/(2.*a); }
void main(){ int id=gl_VertexID, n=uG.x*uG.y; float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u); float big=uSz.y*.5; vec3 p; vec3 col; float al=1.,op=0.,sz=.02;
  if(uAge<1.){ if(id>1500){ gl_Position=vec4(2,2,2,1); return; } float lag=pow(a,1.5), t=clamp(uAge-lag*.30,0.,1.), r=1.-pow(1.-t,2.2); p=uO+uY*(r-1.)*(big+4.2)+(uX*(b-.5)+uY*(c-.5)*.6+uZ*(d-.5))*(.03+.26*lag); col=mix(vec3(1.,.93,.75),uA,lag)*2.4; al=(1.-lag)*step(lag*.30,uAge); sz=.018*(1.6-lag); }
  else { float t=uAge-1.; bool edge=id>=n; vec2 uv; if(edge){ float u=fract(float(id-n)/2600.+(a-.5)*.02+uAge*.012)*4.; int s=int(u); float f=fract(u); uv=s==0?vec2(f,0.):s==1?vec2(1.,f):s==2?vec2(1.-f,1.):vec2(0.,1.-f); uv=(uv-.5)*(1.03+.05*b*b)+.5; col=mix(uA,vec3(1.,.86,.52),.6); } else { uv=(vec2(id%uG.x,id/uG.x)+.5)/vec2(uG); vec4 x=textureLod(uT,uv,0.); if(x.a<.35){ gl_Position=vec4(2,2,2,1); return; } col=x.rgb; op=1.; }
    vec2 q=uv-.5; float lum=dot(col,vec3(.3,.59,.11)); float zc=b*2.-1.,m=sqrt(1.-zc*zc),an=a*TAU; vec3 dir=vec3(cos(an)*m,sin(an)*m,zc);
    float e=1.-exp(-3.4*t), spd=.55+.75*c*c; vec3 bu=dir*big*1.35*spd*e-vec3(0,.10*t*t,0); // 炸开
    float dl=.35*d+.55*length(q); float k=smoothstep(.50+dl,1.75+dl,t); float sw=(1.-k)*2.6*(1.-smoothstep(0.,1.,length(bu.xy)/big*.35)); bu.xy*=rot(sw*k*1.4);
    vec3 tg=vec3(q.x*uSz.x,-q.y*uSz.y,(edge?0.:(lum-.45)*big*.30)+sin(q.x*7.-uTime*1.7)*cos(q.y*5.+uTime*1.1)*big*.035);
    float R0=uHold+2.7; float rel=clamp((t-R0-d*.9-(.5+q.y)*.5)/2.4,0.,1.); vec3 L=mix(bu,tg,k)+vec3(0,0,sin(k*3.1416)*(c-.5)*big*.9);
    L+=(dir*vec3(.55,.45,.8)*big*(1.-pow(1.-rel,2.))*.75+vec3(sin(t*2.+a*9.)*.12,-1.15*rel*rel,0.)*big)*step(.0001,rel);
    p=uO+uX*L.x+uY*L.y+uZ*L.z; vec3 hot=mix(vec3(1.,.95,.86),mix(uA,uB,c),smoothstep(0.,.35,t)); vec3 im=inv(col); float gl=pow(max(0.,sin(uTime*(2.+c*3.)+a*60.)),22.)*(edge?1.:.55);
    float tw=.55+.45*sin(uTime*(8.+8.*c)+a*70.); vec3 gold=mix(vec3(1.,.74,.34),col*1.6,.35)*tw*1.7; float g=edge?1.:0.;
    col=mix(hot*(1.4+3.*exp(-t*5.)),edge?col*(.7+1.1*tw):im,k); col=mix(col,gold,smoothstep(0.,.25,rel)); col+=vec3(1.,.92,.75)*gl*k*(1.-rel)*.9; op*=k*(1.-smoothstep(0.,.22,rel)); al=(1.-smoothstep(.55,1.,rel))*mix(.75,1.,k); if(k<.5&&c<.35) al*=.4;
    float cell=uSz.x/float(uG.x); sz=mix(.011+.012*c*c,edge?.012+.014*c*c:cell*.80,k); sz=mix(sz,.010+.012*c*c,smoothstep(0.,.3,rel)); }
  if(uMir<50.){ if(p.y<uMir) al=0.; p.y=2.*uMir-p.y; p.x+=sin(p.y*9.+uTime*1.5+a*3.)*.03; al*=.30; op=0.; }
  vec4 cp=proj(view(p)); gl_Position=cp; float s=sz*uF/cp.w*uPx; float k2=op>.5?2.:3.; vC=col*al; vS=vec4(op*al,op,0.,0.); gl_PointSize=clamp(s*k2,1.5,40.); if(s*k2<1.5) vC*=s*k2/1.5; if(al<.004||cp.w<.8) gl_Position=vec4(2,2,2,1); }`;
const PHO_F = HEAD + `in vec3 vC; in vec4 vS; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(vS.y>.5){ float m=max(abs(p.x),abs(p.y)); float a=mix(1.-smoothstep(.5,1.,d),1.-smoothstep(.86,1.,m),smoothstep(.6,1.,vS.y)); o=vec4(vC*a,vS.x*a); } else { if(d>1.) discard; float a=exp(-d*3.4)*(1.-d)*1.5; o=vec4(vC*a,0.); } }`;
const PHQ_V = HEAD + CAM + `uniform vec3 uO,uX,uY; uniform vec2 uSz; out vec2 vU; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vU=q; q-=.5; gl_Position=proj(view(uO+uX*q.x*uSz.x-uY*q.y*uSz.y)); }`;
const PHQ_F = HEAD + `uniform sampler2D uT; uniform float uK; in vec2 vU; out vec4 o; vec3 inv(vec3 c){ c=pow(c,vec3(2.2)); float m=max(max(c.r,c.g),max(c.b,.001)); c*=(m>.42?.42+(1.-exp(-(m-.42)*2.2))*.30:m)/m; vec3 a=2.51-2.43*c,b=.03-.59*c; return (-b+sqrt(b*b+.56*c*a))/(2.*a); } void main(){ vec4 x=texture(uT,vU); vec2 p=abs(vU*2.-1.); float e=1.-smoothstep(.80,1.,max(p.x,p.y)+.05*min(p.x,p.y)); float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); float a=x.a*uK*e*(.86+.14*n); o=vec4(inv(x.rgb)*a,a); }`;
// 烟花
const SHELL = phone ? 460 : 820, TAIL = 11;
const FIRE_V = HEAD + LIB + CAM + `uniform vec3 uO,uA,uB; uniform float uAge,uSize,uSeed,uFace,uMir; uniform int uType; out vec3 vC; out vec4 vS;
void main(){ int id=gl_VertexID, n=id/${TAIL}, k=id%${TAIL}; float lag=float(k)/${TAIL}.; int q=n+int(uSeed*9000.); float a=H(q,0u),b=H(q,1u),c=H(q,2u),d=H(q,3u);
  vec3 p; float I; vec3 col; float px=.021; bool wil=uType==1||uType==5; float life=uType==5?4.4:uType==9||uType==8||uType==10?3.0:wil?3.6:uType==6?2.9:2.4;
  if(uAge<1.){ if(n>18){ gl_Position=vec4(2,2,2,1); return; } float t=uAge-lag*.16-c*.02; float r=1.-pow(1.-clamp(t,0.,1.),2.4); p=uO+vec3(sin(t*22.+a*6.)*.03+(b-.5)*.05,(r-1.)*6.2,0); I=(1.-lag)*(1.-uAge*.75)*1.6; col=vec3(1.,.72,.38); }
  else { float t=uAge-1.-lag*(uType==5?.95:uType==6?.62:wil?.55:.26); if(t<0.){ gl_Position=vec4(2,2,2,1); return; }
    float zc=b*2.-1.,m=sqrt(1.-zc*zc),an=a*TAU; vec3 dir=vec3(cos(an)*m,sin(an)*m,zc); float sp=1.;
    if(uType==0){ sp=n%5==0?.55:1.; } else if(uType==1){ sp=.55+.45*c; } else if(uType==2){ if(n%3!=0){ dir=vec3(cos(an),sin(an)*.32,sin(an)); dir.xy*=rot(uSeed*3.); sp=1.25; } else sp=.62; }
    else if(uType==3){ float h=a*TAU; dir=vec3(16.*pow(sin(h),3.),13.*cos(h)-5.*cos(2.*h)-2.*cos(3.*h)-cos(4.*h)+2.,(b-.5)*3.)/15.; if(n%4==0) dir*=.6+.3*c; }
    else if(uType==5){ sp=.35+.65*sqrt(c); dir=normalize(dir+vec3(0,.35,0)); }
    else if(uType==6){ int g=n%13; float ga=float(g)*2.39996, gz=1.-1.5*float(g)/13.; float gm=sqrt(max(1.-gz*gz,0.)); dir=normalize(vec3(cos(ga)*gm,gz,sin(ga)*gm)+(vec3(a,b,c)-.5)*.10); sp=.9+.22*c; px*=1.35; }
    else if(uType==7){ if(n%2==0) sp=.98+.04*c; else sp=.50+.03*c; }
    else { dir=normalize(dir+vec3(0,.2,0)); sp=n%26==0?1.:.0; int g=n/26; float ga=H(g+int(uSeed*900.),0u)*TAU, gz=H(g+int(uSeed*900.),1u)*2.-1.; float gm=sqrt(1.-gz*gz); dir=normalize(vec3(cos(ga)*gm,sin(ga)*gm,gz)+(vec3(a,b,c)-.5)*.16); sp=.75+.35*c; }
    if(uType==8){ float g=float(n%6)*1.0472; float r=.12+.88*c; vec2 q=vec2(r,0.); if(n%5>1){ float bs=n%2==0?.42:.70; q=vec2(bs,0.)+vec2(.5,(n%4<2?.866:-.866))*a*(bs<.5?.34:.26); } q*=rot(g); dir=vec3(q*1.15,(b-.5)*.12); sp=1.; } else if(uType==10){ float u=a*10., f=fract(u); int s=int(u); float r0=s%2==0?1.:.42, r1=s%2==0?.42:1.; float a0=float(s)*.62832+1.5708, a1=a0+.62832; dir=vec3(mix(vec2(cos(a0),sin(a0))*r0,vec2(cos(a1),sin(a1))*r1,f)*1.15,(b-.5)*.15); sp=n%4==0?c:1.; } else if(uType==9){ int g=n/24+int(uSeed*700.); float ga=H(g,0u)*TAU,gz=H(g,1u)*2.-1.,gm=sqrt(1.-gz*gz); dir=vec3(cos(ga)*gm,sin(ga)*gm,gz); sp=.95; }
    vec3 sd=vec3(cos(an)*m,sin(an)*m,zc); sd.xz*=rot(uFace); dir.xz*=rot(uFace); float drag=wil?1.5:2.3; float e=1.-exp(-drag*t); p=uO+dir*sp*uSize*e*1.15-vec3(0,(uType==5?.30:uType==6?.30:wil?.34:.16)*t*t,0);
    if(uType==9){ float t2=max(t-.62,0.); p+=sd*uSize*.52*(1.-exp(-3.2*t2)); }
    float f=clamp(1.-t/life,0.,1.); if(uType==9) px*=t<.62?1.5:1.; I=pow(f,1.6)*pow(1.-lag,1.7)*(1.+5.*exp(-t*7.)); if(t>life*.45) I*=.35+1.3*step(.55,fract(sin(float(n)*7.7+floor(uTime*22.)*3.1)*437.)); if(uType==7&&n%2==1) I*=1.2;
    col=mix(vec3(1.,.95,.85),mix(uA,uB,smoothstep(.12,.55,t/life+(uType==0&&n%5==0?.5:uType==7&&n%2==1?.9:0.))),smoothstep(0.,.12,t)); if(wil) col=mix(vec3(1.,.85,.55),vec3(1.,.48,.12),t/life); px*=1.-lag*.5; if(uType==9&&t>.62) I*=1.+2.5*exp(-(t-.62)*7.);
    if(id==0){ p=uO; col=mix(vec3(1.,.9,.75),uA,.7); float t0=uAge-1.; I=.10*exp(-t0*2.4)*smoothstep(0.,.05,t0); px=uSize*.95; } }
  if(uMir<50.){ if(p.y<uMir) I=0.; p.y=2.*uMir-p.y; p.x+=sin(p.y*9.+uTime*1.5+a*3.)*.03; I*=.42; }
  vec4 cp=proj(view(p)); gl_Position=cp; float s=px*uF/cp.w*uPx; vC=col*I*1.7; bool ha=id==0&&uAge>1.; vS=vec4(1,0,0,k==0&&d>.6&&!ha?1.:0.); gl_PointSize=clamp(s*(vS.w>.5?3.4:1.7),1.8,ha?1000.:60.); }`;
// 驯鹿雪橇：剪影粒子 + 洒落的金粉
const SLEIGH_V = HEAD + LIB + CAM + `layout(location=0) in vec4 aP; uniform float uAge; uniform vec3 uGold; out vec3 vC; out vec4 vS;
vec3 path(float t){ return vec3(-15.+t*2.7,3.05+1.0*sin(t*.42+.2),-4.6+1.3*sin(t*.3)); }
void main(){ int id=gl_VertexID; float e=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u); vec3 p; float I,s=.012;
  if(id<13000){ vec2 q=aP.xy; if(aP.w>0.){ vec2 h=vec2(2.1+aP.z*1.28+(aP.w<1.5?.146:-.312),.12*aP.z-.083); float an=sin(uTime*7.5+aP.z*1.3+(aP.w-1.)*2.4)*.75; q=h+(q-h)*rot(an); }
    float x=q.x; q.y+=sin(uTime*7.5+aP.z*1.3)*.045*step(aP.z,4.5); vec3 o=path(uAge+x*.392); p=vec3(path(uAge).x+x*.95,o.y+q.y-(aP.z>5.5?0.:0.),o.z+(d-.5)*.10); I=(1.5+3.*pow(c,8.))*(.75+.25*sin(uTime*5.+e*50.)); vC=mix(uGold,vec3(1.,.90,.70),.15+.4*c)*I; if(aP.z==3.&&aP.w==0.&&q.x-(2.1+3.84)>.50&&q.y-.36>.27&&q.y-.36<.40&&q.x-5.94>.55) vC=vec3(6.,.25,.2); }
  else { float lag=pow(e,1.4)*4.2; vec3 o=path(uAge-lag); p=o+vec3((b-.5)*.5,-.35-lag*lag*.10+(c-.5)*(.18+lag*.32),(d-.5)*(.3+lag*.4)); float f=1.-lag/4.2; I=f*f*(.35+2.6*pow(b,6.))*(.5+.5*sin(uTime*(6.+c*9.)+d*60.)); vC=mix(uGold,vec3(1.,.95,.85),c*.4)*I; s=.013; }
  vec3 v=p-vec3(0,0,0); vec4 cp=proj(v); gl_Position=cp; vS=vec4(1,0,0,id>=13000&&b>.93?1.:0.); gl_PointSize=clamp(s*uF/cp.w*uPx*(vS.w>.5?3.6:1.5),1.7,40.); }`;
// 树顶星
const TOP_V = HEAD + CAM + `uniform float uStar; uniform vec3 uAt; out vec2 vP; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vP=q; vec4 c=proj(view(uAt)); c.xy+=q*vec2(uF/uAspect,uF)*1.7*uStar; gl_Position=c; }`;
const TOP_F = HEAD + `in vec2 vP; uniform float uTime,uStar,uBeat,uFade; uniform vec3 uTint; out vec4 o;
float star(vec2 p,float r,float rf){ const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-k1.x,k1.y); p.x=abs(p.x); p-=2.*max(dot(k1,p),0.)*k1; p-=2.*max(dot(k2,p),0.)*k2; p.x=abs(p.x); p.y-=r; vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1); float h=clamp(dot(p,ba)/dot(ba,ba),0.,r); return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y); }
void main(){ vec2 p=vP*1.7; float tn=cos(uTime*.8)*.28+.9; vec2 q=vec2(p.x/tn,p.y); float d=star(q,.27,.46), l=length(p);
  float an=atan(q.x,q.y), sec=fract(an/TAU*5.+.5)-.5; float facet=.45+.55*step(0.,sec); float body=smoothstep(.006,-.006,d);
  vec3 gold=mix(vec3(1.,.62,.20),vec3(1.,.93,.70),facet)*(1.15+.6*exp(-l*7.)); float rim=exp(-abs(d)*70.);
  float ray=exp(-abs(p.x)*46.)*exp(-abs(p.y)*2.1)+exp(-abs(p.y)*46.)*exp(-abs(p.x)*2.1); vec2 r=mat2(.7071,.7071,-.7071,.7071)*p; ray+=.45*(exp(-abs(r.x)*60.)*exp(-abs(r.y)*4.2)+exp(-abs(r.y)*60.)*exp(-abs(r.x)*4.2));
  float edge=smoothstep(1.7,1.,l); vec3 c=uTint*(ray*.62*(1.+uBeat*.8)+.12*exp(-l*5.))*edge; o=vec4(c*uFade,1.); }`;
// 树上的小灯：每一盏都有自己的光晕，会轻轻地一明一暗；生长的时候一盏一盏被点亮
const HALO_V = HEAD + CAM + `uniform float uTime,uBornE,uShowE,uLightW,uBeat,uBigE; uniform int uLight; uniform vec3 uCa; uniform vec4 uGpE; layout(location=0) in vec4 aP; layout(location=1) in vec2 aS; out vec3 vC; out float vB;
void main(){ float ph=aS.x, age=uBornE-aP.w; vec3 q=view(aP.xyz*uGpE.w+uGpE.xyz); q.z+=.05*uGpE.w; vec4 cp=proj(q); float y=clamp((aP.y+2.15)/5.15,0.,1.), an=atan(aP.z,aP.x)/TAU, k=.70+.30*sin(uTime*(.7+1.7*ph)+ph*70.);
  float m=1.; if(uLight==1) m=.35+1.9*exp(-pow(abs(fract(y*1.2-uTime*.22)-.5)*6.,2.)); else if(uLight==2) m=.35+1.7*pow(.5+.5*cos(TAU*(an*3.+y*2.6-uTime*.25)),4.); else if(uLight==3) m=.55+.9*pow(.5+.5*sin(uTime*1.1+ph*40.),3.); else if(uLight==4) m=.4+1.5*step(.6,fract(ph*17.+floor(uTime*1.6+ph*4.)*.377)); else if(uLight==5) m=.45+2.6*pow(fract(ph*7.-uTime*.21),7.); k*=mix(1.,m,uLightW);
  float on=smoothstep(0.,.010,age)*(1.+2.6*exp(-max(age,0.)*34.)); vB=step(.80,fract(ph*37.3)); float s=(.135+.095*vB)*uGpE.w*uBigE; vC=mix(uCa*vec3(1.,.92,.80),vec3(1.,.90,.74),aS.y)*k*on*uShowE*(1.+uBeat*.4); float px=s*uF/cp.w*uPx*2.; gl_PointSize=clamp(px,3.,150.); gl_Position=cp; if(on*uShowE<.004||cp.w<.7) gl_Position=vec4(2,2,2,1); }`;
const HALO_F = HEAD + `in vec3 vC; in float vB; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float l=sqrt(d), a=.95*exp(-d*70.)+.16*exp(-l*5.5); if(vB>.5) a+=.42*exp(-abs(p.x)*46.)*exp(-abs(p.y)*5.)+.42*exp(-abs(p.y)*46.)*exp(-abs(p.x)*5.); a*=1.-smoothstep(.55,1.,l); o=vec4(vC*a,0.); }`;
// 飞着的那束光：明亮的心、六道细细的光芒、一圈淡淡的冰晕
const ORB_V = HEAD + CAM + `uniform vec4 uOrb; uniform float uTime; out vec2 vP; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vP=q; vec4 c=proj(view(uOrb.xyz)); c.xy+=q*vec2(uF/uAspect,uF)*1.9; gl_Position=c.w<.4||uOrb.w<.01?vec4(2,2,2,1):c; }`;
const ORB_F = HEAD + `in vec2 vP; uniform float uTime; uniform vec4 uOrb; out vec4 o; void main(){ vec2 p=vP*1.9; float l=length(p), an=atan(p.y,p.x)+uTime*.22; if(l>1.9) discard;
  float s6=abs(sin(an*3.))*l, s12=abs(sin(an*3.+1.5708))*l, ray=exp(-s6*46.)*exp(-l*2.7)+.35*exp(-s12*70.)*exp(-l*5.), core=3.4*exp(-l*l*330.)+.95*exp(-l*17.), halo=.030*exp(-pow((l-.72)*9.,2.))*(.7+.3*sin(an*6.));
  vec3 c=vec3(1.,.94,.82)*(core+ray*.85)+vec3(1.,.70,.32)*(.26*exp(-l*3.1))+mix(vec3(1.,.55,.25),vec3(.45,.70,1.),smoothstep(.66,.80,l))*halo; o=vec4(c*uOrb.w*(1.-smoothstep(1.2,1.9,l)),0.); }`;
// 光的丝带：跟在光的后面，一缕一缕，越往后越宽、越淡
const SILK_V = HEAD + CAM + `layout(location=0) in vec4 aP; layout(location=1) in vec4 aS; out vec2 vU; out vec3 vC; void main(){ vU=vec2(aP.w,aS.x); vC=aS.yzw; vec4 c=proj(view(aP.xyz)); gl_Position=c.w<.3?vec4(2,2,2,1):c; }`;
const SILK_F = HEAD + `in vec2 vU; in vec3 vC; uniform float uTime; out vec4 o; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ float u=vU.x, v=vU.y, q=1.-u, e=1.-smoothstep(.70,1.,abs(v)), w=v+.16*sin(u*10.-uTime*2.1); float fil=exp(-v*v*mix(6.,150.,u))*q*q*q*1.7, th=pow(.5+.5*cos(w*17.),7.)*(.5+.5*sin(u*7.+v*3.-uTime*1.7)), veil=(.14+.90*th)*exp(-v*v*2.2)*pow(q,1.25)*1.05; vec2 g0=vec2(u*300.-uTime*9.,v*9.), g=floor(g0), g1=fract(g0)-.5; float gl=step(.972,h(g))*smoothstep(.25,.0,dot(g1,g1))*1.6*(.5+.5*sin(uTime*13.+h(g+3.)*40.))*q*1.6;
  o=vec4((mix(vC,vec3(1.,.95,.84),clamp(fil*.5,0.,.85))*fil+vC*(veil+gl*exp(-v*v*3.)))*e,0.); }`;
/* 诞生的粒子（不用存任何东西，位置全由时间算出来）：
   0 雪地上的光点醒过来，绕成漩涡，沿着树的样子往上爬，织成一棵光的树；真的枝条长到哪里，那里的光就散开
   1 从树顶倾泻下来的雪瀑，贴着枝条流到地上
   2 星星点亮：金色的光雨从树顶撑开，像一把大伞慢慢落下 */
const GENE_V = HEAD + CAM + `uniform float uTime,uA,uBornE,uSizeE; uniform int uM; out vec4 vC;
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float H(uint k){ return float(pcg(uint(gl_VertexID)*8u+k)>>8u)/16777216.; }
float cR(float u){ return 2.10*pow(max(0.,1.-u),1.02)+.03; }
vec3 cyl(float r,float y,float a){ return vec3(cos(a)*r,y,sin(a)*r); }
void main(){ float a=H(0u),b=H(1u),c=H(2u),d=H(3u),e=H(4u),f=H(5u), tw=.5+.5*sin(uTime*(2.+5.*c)+d*90.), lum=0., sz=.011+.010*e*e; vec3 p=vec3(0), col=vec3(1.,.72,.34), J=vec3(b,c,d)-.5; float star=step(.965,f);
  if(uM==0){
    float u=1.-sqrt(1.-a*.995), r0=2.2+10.5*pow(b,.8), arm=floor(c*5.)*TAU/5., y0=-2.30+.05*e, th, R=cR(u), k; vec3 h;
    if(d<.34){ k=floor(e*7.); th=k/7.*TAU+u*TAU*1.25; R*=1.+.05*(f-.5); th+=(fract(e*7.)-.5)*(.05+.34*b*b*b); h=cyl(R,-2.15+u*5.15+.03*(c-.5),th); }              // 一条条往上绕的光丝
    else if(d<.95){ k=floor(a*150.); u=1.-sqrt(1.-(k+.5)/150.); th=k*2.39996; float v=sqrt(e); R=cR(u)*v; th+=(f-.5)*.34*(1.-v*.55); h=cyl(R,-2.05+u*5.05+cR(u)*(.10*v-.30*v*v+.16*v*v*v)+.05*(c-.5),th); } // 一根根枝条
    else { th=e*TAU; h=cyl(.05+.10*f*f,-2.15+u*5.3,th); }                                                                               // 树心的光柱
    float wake=(r0-1.5)*.10, t0=.35+u*1.75+(r0-2.)*.055+.30*f, x=clamp((uA-t0)/1.75,0.,1.), s1=smoothstep(0.,.66,x), s2=smoothstep(.40,1.,x), e1=1.-pow(1.-x,2.);
    float an0=arm+log(r0)*2.2+(f-.5)*.9-uTime*.05, turn=(1.-e1)*(2.4+1.6*c), r=mix(r0,.32+.62*R,s1), y=mix(y0+.10*sin(r0*3.-uA*4.)*exp(-r0*.2),h.y,s2*s2*(3.-2.*s2)); r=mix(r,length(h.xz),smoothstep(.62,1.,x));
    float th1=atan(h.z,h.x), dA=mod(an0-th1+3.14159,TAU)-3.14159; p=cyl(r,y,th1+dA*(1.-smoothstep(0.,.8,x))-turn*step(.001,x)*smoothstep(0.,.10,x)-0.*TAU);
    float on=smoothstep(0.,.35,uA-wake), rest=smoothstep(.96,1.,x); lum=on*(x<=0.?.55*tw*(1.-.05*r0):mix(.42,.16+.62*tw*tw,rest))*(1.+.5*sin(x*3.1416));
    float run=fract(u*1.6-uTime*.55+k*.13); lum*=1.+rest*2.4*exp(-run*run*70.); col=mix(vec3(1.,.50,.13),vec3(1.,.80,.46),e*e); if(d>=.34&&d<.95) col=mix(vec3(1.,.70,.28),vec3(.40,1.,.36),.65*rest*f);
    float q=(uBornE-(.004+.45*clamp(u+.5*(d>=.34&&d<.95?(1.-e)*.1:0.),0.,1.)))/(.085+.10*c); if(q>0.){ q=min(q,1.); vec3 o=normalize(vec3(h.x,.35,h.z)+1e-4); p+=o*(1.1*q*(.3+c))*(1.-.35*q)+J*1.3*q+vec3(-h.z,0.,h.x)*.45*q+vec3(0.,.55*q-.9*q*q,0.); lum=(3.2*exp(-q*9.)+.9*tw)*(1.-q)*(1.-q); col=mix(col,vec3(1.,.86,.56),.6); if(uBornE>=.70) lum=0.; }
  } else if(uM==1){
    float T=(uA-1.35*f*f-.12*c)/(2.1+.5*e), x=clamp(T,0.,1.), u=1.-x*x*.55-x*.45, th=b*TAU+.9*x+.22*sin(x*9.+b*61.)+.10*(d-.5); float R=cR(u)*(.92+.30*d*d)+.04+.12*c*sin(x*3.1416); p=cyl(R,-2.2+u*5.4+.05*sin(b*80.+x*20.),th)+J*.10; float out_=smoothstep(.9,1.,x); p.xz*=1.+out_*.35*c;
    lum=(T<=0.||T>=1.15)?0.:(.16+.95*tw*tw)*smoothstep(0.,.10,x)*(1.-smoothstep(.9,1.15,T)); col=mix(vec3(.62,.80,1.),vec3(1.),e*.7); sz*=1.15; if(c>.93){ star=1.; sz*=1.4; }
  } else {
    float g=floor(c*3.), T=(uA-.04*g)/(3.4+1.6*e), t=min(max(uA-.35*g*g*.5,0.),6.), v=(1.5+.75*g)*(.86+.28*d), k=floor(b*28.)/28.*TAU+g*.11+(fract(b*28.)-.5)*.05, lag=a*a*.55; t=max(t-lag,0.); float dr=(1.-exp(-t*1.5))/1.5; p=vec3(0.,3.27,0.)+cyl(v*dr*1.75,(1.05+.42*g)*dr-.50*t*t/(1.+.22*t),k)+J*.05*t; if(p.y<-2.28){ p.y=-2.28; }
    lum=uA<=.01?0.:(1.15*exp(-a*2.2)*(.35+.65*tw)+2.*step(.93,f)*tw)*exp(-t*.30)*(1.-smoothstep(3.6,5.4,uA)); col=mix(mix(vec3(1.,.60,.20),vec3(1.,.92,.70),exp(-t*1.1)),g>1.?vec3(1.,.42,.38):vec3(1.,.80,.45),.35*smoothstep(.6,2.5,t)); sz*=1.05;
  }
  vec4 cp=proj(view(p)); float s=sz*(1.+1.2*star)*uSizeE, px=s*uF/cp.w*uPx*2.; vC=vec4(col*lum*min(1.,px*px/6.),star); gl_PointSize=clamp(px,2.2,46.); gl_Position=cp; if(lum<.004||cp.w<.5) gl_Position=vec4(2,2,2,1); }`;
const GENE_F = HEAD + `in vec4 vC; out vec4 o; void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float g=exp(-d*4.5)*(1.-d); if(vC.w>.5) g=.8*exp(-d*22.)+.75*exp(-abs(p.x)*16.)*exp(-abs(p.y)*3.2)*(1.-d)+.75*exp(-abs(p.y)*16.)*exp(-abs(p.x)*3.2)*(1.-d); o=vec4(vC.rgb*g,0.); }`;
// 光柱：从雪地一直伸到夜空
const BEAM_V = HEAD + CAM + `uniform vec4 uBeam; out vec2 vP; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); float y=mix(-2.3,uBeam.y,q.y); vec4 c=proj(view(vec3(0.,y,0.))); vP=vec2(q.x*2.-1.,y); c.x+=(q.x*2.-1.)*uBeam.z*uF/uAspect; gl_Position=uBeam.x<.004?vec4(2,2,2,1):c; }`;
const BEAM_F = HEAD + `in vec2 vP; uniform float uTime; uniform vec4 uBeam; out vec4 o; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ float x=vP.x, y=vP.y+2.3, l=uBeam.y+2.3, w=1.+.5*exp(-y*1.4), s=.5+.5*sin(x*21.+3.*sin(y*.5-uTime*1.3))*sin(x*9.-uTime*.8); float c=.50*exp(-x*x*260./w)+.30*exp(-x*x*30./w)*(.35+.65*s*s)+.10*exp(-x*x*6.); c*=pow(1.-clamp(y/l,0.,1.),1.4)*smoothstep(1.,.75,abs(x)); o=vec4(mix(vec3(1.,.66,.28),vec3(1.,.95,.82),exp(-x*x*200.))*c*uBeam.x,0.); }`;
const QUAD = HEAD + `out vec2 vUv; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); vUv=p; gl_Position=vec4(p*2.-1.,0,1); }`;
const NEB_F = HEAD + `in vec2 vUv; out vec4 o; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
void main(){ vec2 p=vUv*vec2(5.,3.); vec2 w=vec2(fbm(p),fbm(p+7.3)); float a=fbm(p+w*2.2), b=fbm(p*1.4-w*1.6+11.), dust=smoothstep(.42,.72,fbm(p*2.1+w*1.5+5.)); float band=exp(-pow((vUv.y-.5-.32*(vUv.x-.5))*3.,2.));
  o=vec4(pow(a,2.6)*2.4*(1.-dust*.75)*(.25+band),pow(b,3.2)*2.6*(1.-dust*.6)*(.3+band*.8),dust,1.); }`;
const DOWN_F = HEAD + `in vec2 vUv; uniform sampler2D uT; uniform vec2 uE; uniform float uFirst; out vec4 o; vec3 t(float x,float y){ vec3 c=texture(uT,vUv+vec2(x,y)*uE).rgb; float m=max(c.r,max(c.g,c.b)); return uFirst>.5? c/(1.+m*.10)*(.10+.90*smoothstep(.55,1.9,m)):c; }
void main(){ ${phone ? 'vec3 a=t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.); o=vec4(a*.125+t(0.,0.)*.5,1.);' : 'vec3 a=t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.); vec3 b=t(0.,0.); vec3 c=t(-2.,0.)+t(2.,0.)+t(0.,2.)+t(0.,-2.); vec3 d=t(-2.,-2.)+t(2.,-2.)+t(-2.,2.)+t(2.,2.); o=vec4(a*.125+b*.125+c*.0625+d*.03125,1.);'} }`;
const UP_F = HEAD + `in vec2 vUv; uniform sampler2D uT; uniform vec2 uE; uniform float uK; out vec4 o; void main(){ ${phone ? 'vec3 s=texture(uT,vUv+vec2(-uE.x,-uE.y)).rgb+texture(uT,vUv+vec2(uE.x,-uE.y)).rgb+texture(uT,vUv+vec2(-uE.x,uE.y)).rgb+texture(uT,vUv+vec2(uE.x,uE.y)).rgb; o=vec4(s*.25*uK,1.);' : 'vec3 s=vec3(0); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture(uT,vUv+vec2(x,y)*uE).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(s/16.*uK,1.);'} }`;
// 体积光：从树顶星向外拉出光束
const RAY_F = HEAD + `in vec2 vUv; uniform sampler2D uT; uniform vec2 uSun; uniform float uK; out vec4 o; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 d=(uSun-vUv)/${phone ? 18 : 34}.*.92; vec2 p=vUv+d*h(gl_FragCoord.xy); vec3 s=vec3(0); float w=1.; for(int i=0;i<${phone ? 18 : 34};i++){ s+=max(texture(uT,p).rgb-.35,0.)*w*exp(-dot(p-uSun,p-uSun)*26.); w*=${phone ? '.915' : '.955'}; p+=d; } o=vec4(s/${phone ? 18 : 34}.*uK,1.); }`;
const STREAK_F = HEAD + `in vec2 vUv; uniform sampler2D uT; out vec4 o; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-${phone ? 8 : 14};i<=${phone ? 8 : 14};i++){ float x=float(i), k=exp(-abs(x)*${phone ? '.48' : '.30'})-.015; s+=clamp(texture(uT,vUv+vec2(x*${phone ? '.021' : '.0125'},0)).rgb-.55,0.,2.5)*k; w+=k; } o=vec4(s/w,1.); }`;
const TRAIL_F = HEAD + `in vec2 vUv; uniform sampler2D uT,uB; uniform float uK; out vec4 o; void main(){ vec3 h=texture(uB,(vUv-.5)*.9965+.5).rgb*uK; vec3 n=texture(uT,vUv).rgb; if(any(isnan(h))||any(isinf(h))) h=vec3(0); if(any(isnan(n))||any(isinf(n))) n=vec3(0); o=vec4(max(n,h-.004),1.); }`;
const WIPE_F = HEAD + `in vec2 vUv; uniform sampler2D uT,uN; uniform float uK,uAspect,uTime; out vec4 o; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec2 p=(vUv-.5)*vec2(uAspect,1.); float r=length(p)/length(vec2(uAspect,1.)*.5), a=atan(p.y,p.x); vec2 q=p*7.+vec2(n(p*5.),n(p*5.+9.))*1.6; float f=abs(n(q)-.5)*2.*.5+abs(n(q*2.3+3.)-.5)*2.*.3+n(p*42.)*.2; float e=r*.72+(1.-f)*.30-.02; float k=(1.-uK)*1.28-.12; float m=smoothstep(k-.015,k+.06,e); float g=smoothstep(.17,0.,abs(e-k-.02)); vec2 d=normalize(p+1e-4)*g*.03; vec3 c=texture(uT,vUv+d*(f-.4)).rgb; float ic=g*(.25+.9*pow(1.-f,3.)); float tw=step(.985,h(floor(vUv*vec2(uAspect,1.)*260.)))*g*2.5; o=vec4(c*m+vec3(.62,.80,1.)*(ic*.55+tw)*smoothstep(0.,.12,uK)*smoothstep(1.,.9,uK),clamp(m+g*.25,0.,1.)); }`;
const FINAL_F = HEAD + `in vec2 vUv; uniform sampler2D uT,uB,uN,uR,uS; uniform vec3 uSun; uniform float uAur,uRoll,uBeat; uniform float uTime,uAspect,uYaw,uPitch,uFlash,uAb,uFadeIn; uniform vec3 uTint,uTint2,uFlashC; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 c=vUv-.5; float r=length(c*vec2(uAspect,1.)); vec2 ab=c*r*uAb;
  vec3 s=${phone ? 'uAb>.003?vec3(texture(uT,vUv+ab).r,texture(uT,vUv).g,texture(uT,vUv-ab).b):texture(uT,vUv).rgb' : 'vec3(texture(uT,vUv+ab).r,texture(uT,vUv).g,texture(uT,vUv-ab).b); { vec2 e=1./vec2(textureSize(uT,0)); vec3 n1=texture(uT,vUv+vec2(e.x,0)).rgb,n2=texture(uT,vUv-vec2(e.x,0)).rgb,n3=texture(uT,vUv+vec2(0,e.y)).rgb,n4=texture(uT,vUv-vec2(0,e.y)).rgb; vec3 lo=min(s,min(min(n1,n2),min(n3,n4))), hi=max(s,max(max(n1,n2),max(n3,n4))); s=clamp(s+(s-(n1+n2+n3+n4)*.25)*.65/(1.+(n1+n2+n3+n4)*.25),lo*.85,hi*1.12); }'}; vec3 b=texture(uB,vUv).rgb, ray=texture(uR,vUv).rgb;
  vec3 x=s+b*.085+ray*.22+texture(uS,vUv).rgb*vec3(1.,.9,.8)*.10;
  // 镜头光晕
  if(uSun.z>.01){ vec2 sp=(uSun.xy-.5), a2=vec2(uAspect,1.); for(int i=0;i<4;i++){ float k=float(i); vec2 q=(c+sp*(.35+.42*k))*a2; float R=.030+.022*mod(k*1.7,2.3), l=length(q); x+=mix(vec3(1.,.72,.38),vec3(.35,.65,1.),k/3.)*(smoothstep(R,R*.86,l)*.010+.022*exp(-((l-R)*(l-R)/(R*R*.01)))*.5)*uSun.z; } } x*=1.-.42*smoothstep(.35,1.15,r); x*=uFadeIn;
  // 保留颜色的电影感曲线
  x*=1.10; x*=mix(vec3(.86,.93,1.10),vec3(1.05,1.0,.94),smoothstep(.02,.55,max(x.r,max(x.g,x.b)))); float m=max(x.r,max(x.g,x.b)); vec3 t=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); float mt=clamp((m*(2.51*m+.03))/(m*(2.43*m+.59)+.14),0.,1.); x=mix(t,x*mt/max(m,1e-4),.45);
  x=pow(x,vec3(1./2.2)); x=mix(x,x*x*(3.-2.*x),.42); { float g=dot(x,vec3(.3,.59,.11)), mx=max(x.r,max(x.g,x.b))-min(x.r,min(x.g,x.b)); x=max(mix(vec3(g),x,1.+.16*(1.-mx)),0.); } x+=(h(gl_FragCoord.xy+fract(uTime)*61.)-.5)/200.; o=vec4(x,1.); }`;

/* ================= 初始化 ================= */
let genes = [], haloVao = null, silkVao = null, silkBuf, silks = [], canvas, gl, P = {}, A, buf, tex = {}, shapes = {}, sparkBuf, sparkVao, emptyVao, sleighVao, quality = 1, slow = 0, drawN = N, onLost;
const st = {
  hold: false, rehearse: false, fly: false, growT: 0, born: 0, seed: [0, 0, 0, 0], orb: [0, 0, 0, 0], beam: [0, 0, 1, 0], beamK: 0, emb: [0, 0, 0, 0], wake: 99, waking: -1, nap: 0, aurK: 0, rip: [0, 0, 0, 0], ripK: [0, 0, 0], ripS: 3.4, tilt: [0, 0], tl: [0, 0],
  time: 0, from: 0, to: 0, mix: 1, grow: 0, growing: false, intro: 0, yaw: .5, yawV: 0, pitch: .16, pitchTo: .16, dist: 15, distTo: 11.4, base: 11.4, zoom: 1, pan: [0, 0, 0], panTo: [0, 0, 0], floorY: null, shift: [0, 0], shiftTo: [0, 0], turb: 0, swirl: 0, gust: 0, wind: 0,
  flash: 0, flashC: [1, .8, .5], beat: 0, hit: 0, star: 0, wave: -1, aspect: 1, fade: 0, started: false, auto: true, hands: [null, null], blasts: [], mixT: 1.7, stiff: 1, zoomTo: 1, ab: 0, spin: .13, f: FOV, roll: 0, look: [0, 0, 0], free: false, trail: 0, stag: 0, core: 0, lift: 0, dense: 0, pre: null, light: 0, lightW: 0, cross: 0, wipe: 0, wantCut: false, place: 'world', lanterns: .3, wish: -1, focus: 11, aper: 1, sleigh: -1, rings: []
};
let palette = themes[names[0]].map(hex), paletteTo = palette.map(c => c.slice()), textLines = ['圣诞快乐'], themeName = names[0];
// 所有着色器同时编译，加载更快，也不会卡住开场画面
const wait = [];
function program(name, vs, fs, tf) {
  const p = gl.createProgram(); p.__n = name; const sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs || HEAD + 'out vec4 o; void main(){ o=vec4(0); }']].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; });
  if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); wait.push([name, p, sh]);
}
function link() { for (const [name, p, sh] of wait.splice(0)) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ': ' + sh.map(h => gl.getShaderInfoLog(h)).join(' ') + gl.getProgramInfoLog(p));
  const u = {}, ul = [], n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''), q = { t: a.type, l: gl.getUniformLocation(p, a.name) }; u[k] = q; ul.push([k, q.t, q.l]); } P[name] = { p, u, ul };
} }
async function ready() { const x = gl.getExtension('KHR_parallel_shader_compile'); if (x) while (!gl.isContextLost() && wait.some(w => !gl.getProgramParameter(w[1], x.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 30)); link(); }
function use(name, o) {
  const { p, ul } = P[name]; gl.useProgram(p);
  for (let i = 0; i < ul.length; i++) { const [k, t, l] = ul[i], v = o && o[k] !== undefined ? o[k] : common[k]; if (v === undefined) continue;
    if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (t === gl.INT || t === gl.SAMPLER_2D || t === gl.SAMPLER_CUBE || t === gl.SAMPLER_2D_SHADOW) gl.uniform1i(l, v); else if (t === gl.INT_VEC2) gl.uniform2iv(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v); }
}
use.again = name => gl.useProgram(P[name].p); // 同一轮里再用同一个程序：参数还在，不用重新送
use.part = (name, o) => { const { u } = P[name]; for (const k in o) { const q = u[k], v = o[k]; if (!q) continue; if (q.t === gl.FLOAT) gl.uniform1f(q.l, v); else if (q.t === gl.FLOAT_VEC3) gl.uniform3fv(q.l, v); else if (q.t === gl.FLOAT_VEC4) gl.uniform4fv(q.l, v); else gl.uniform1i(q.l, v); } };
let common = {};
function shapeTex(form) {
  if (shapes[form]) return shapes[form];
  const w = halfW(), wide = Math.min(w * 1.62, 8.4), k = Object.keys(FORMS).find(n => FORMS[n] === form);
  const d = k === 'tree' ? treeData() : k === 'heart' ? heartData() : k === 'snow' ? snowData() : k === 'rose' ? roseData() : k === 'globe' ? globeData() : k === 'lake' || k === 'room' ? dustData(k) : k === 'text' ? textData(st.aspect < .8 ? tallLines() : textLines, wide, 4.6) : textData([k[1]], 4, 4.4);
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, TH, 0, gl.RGBA, gl.FLOAT, d);
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
  return shapes[form] = t;
}
const halfW = () => st.base / FOV * st.aspect;
// 临界阻尼弹簧：镜头起步和停下都很柔和
function spring(k, to, w, dt) { const c = cam[k]; const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n; for (let i = 0; i < n; i++) { c[1] += (w * w * (to - c[0]) - 2 * w * c[1]) * h; c[0] += c[1] * h; } return c[0]; }
const cam = { dist: [17, 0], pitch: [.16, 0], f: [FOV, 0], roll: [0, 0], lx: [0, 0], ly: [0, 0], lz: [0, 0], sx: [0, 0], sy: [0, 0], spin: [0, 0], yaw: [0, 0], aper: [1, 0], focus: [0, 0] };
const shot = { dist: 1, pitch: .06, f: 1, roll: 0, look: [0, .2, 0], shift: [0, 0], yaw: 0, spin: 0, aper: 1, focus: 0, w: 1.6 };
function target2D(w, h, old) {
  if (old) { gl.deleteTexture(old.t); gl.deleteFramebuffer(old.f); }
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
}
const SPARKS = 7168, sparkData = new Float32Array(SPARKS * 12), FXN = 96, fxData = new Float32Array(FXN * 12), phos = [], palFlat = new Float32Array(palette.flat()); let sparkI = 0, sparkFrom = 0, sparkNew = 0, sparkEnd = 0, fxVao, fxBuf, fxN = 0;
function initGL() {
  P = {}; shapes = {}; tex = {}; haloVao = silkVao = null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw Error('no float');
  gl.getExtension('OES_texture_float_linear'); gl.getExtension('KHR_parallel_shader_compile');
  program('sim', SIM_V, null, ['oP', 'oV']); program('draw', DRAW_V, DRAW_F); program('stars', STAR_V, DRAW_F); program('snow', SNOW_V, SNOW_F); program('spark', SPARK_V, SPARK_F); program('fx', FX_V, FX_F); program('pho', PHO_V, PHO_F); program('phq', PHQ_V, PHQ_F); program('fire', FIRE_V, DRAW_F); program('top', TOP_V, TOP_F); program('halo', HALO_V, HALO_F); program('orb', ORB_V, ORB_F); program('silk', SILK_V, SILK_F); program('gene', GENE_V, GENE_F); program('beam', BEAM_V, BEAM_F); program('sleigh', SLEIGH_V, DRAW_F);
  { const F3 = window.FX3({ HEAD, LIB, CAM }); F3N = F3.COUNT; program('ps', F3.PS_V, PHO_F); program('dim', QUAD, HEAD + 'in vec2 vUv; uniform float uK; out vec4 o; void main(){ vec2 p=vUv-.5; o=vec4(vec3(.004,.004,.014)*uK,uK*(.80+.20*smoothstep(.2,.7,length(p)))); }'); program('mag', F3.MG_V, F3.MG_F); } for (const q of psTex) q.tex = null; program('neb', QUAD, NEB_F); program('copy', QUAD, HEAD + 'in vec2 vUv; uniform sampler2D uT; uniform float uK; out vec4 o; void main(){ o=vec4(texture(uT,vUv).rgb*uK,1.); }'); program('down', QUAD, DOWN_F); program('up', QUAD, UP_F); program('ray', QUAD, RAY_F); program('streak', QUAD, STREAK_F); program('trail', QUAD, TRAIL_F); program('final', QUAD, FINAL_F); program('wipe', QUAD, WIPE_F); link();
  const init = new Float32Array(N * 8); for (let i = 0; i < N; i++) { const r = 14 + rnd() * 16, a = rnd() * TAU, y = (rnd() - .5) * 16; init.set([Math.cos(a) * r, y, Math.sin(a) * r, 0, 0, 0, 0, 0], i * 8); }
  A = [0, 1].map(() => { const b = gl.createBuffer(), v = gl.createVertexArray(), t = gl.createTransformFeedback(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, init, gl.DYNAMIC_COPY);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, t); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, b); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); return { b, v, t }; }); buf = 0;
  emptyVao = gl.createVertexArray(); sparkVao = gl.createVertexArray(); gl.bindVertexArray(sparkVao); sparkBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf); gl.bufferData(gl.ARRAY_BUFFER, sparkData, gl.DYNAMIC_DRAW);
  for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  fxVao = gl.createVertexArray(); gl.bindVertexArray(fxVao); fxBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fxBuf); gl.bufferData(gl.ARRAY_BUFFER, fxData, gl.DYNAMIC_DRAW); for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); for (const q of phos) q.tex = null;
  sleighVao = gl.createVertexArray(); gl.bindVertexArray(sleighVao); { const q = gl.createBuffer(), s = sleighData(), full = new Float32Array(20000 * 4); full.set(s); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, full, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
  tex.neb = target2D(1024, 614); gl.viewport(0, 0, 1024, 614); gl.disable(gl.BLEND); common = {}; use('neb'); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindTexture(gl.TEXTURE_2D, tex.neb.t); for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.MIRRORED_REPEAT);
}
/* 画质：按显卡的真实耗时自动选一档。每档：像素总数（百万）、抗锯齿、景深采样、环境光采样、换简化模型的大小、粒子 */
const LV = [[3.7, 4, 12, 10, 150, 1], [2.6, 4, 10, 8, 170, 1], [1.9, 4, 8, 7, 190, .8], [1.35, 2, 7, 6, 230, .6], [.95, 2, 5, 5, 330, .4], [.62, 2, 4, 4, 420, .3], [.46, 2, 4, 3, 560, .22]];
let light = false, lv = 1, lvMax = 0, lvT = 0, mode = 'auto', gpuMs = 0, gpuExt = null, qs = [], calm = 0, weak = false;
function level(k) { k = clamp(k, 0, LV.length - 1); const L = LV[k], px = innerWidth * innerHeight / 1e6, pCap = k <= 3 ? 1.08 : k === 4 ? .96 : k === 5 ? .85 : .74, dpr = Math.min(devicePixelRatio || 1, phone ? pCap : 1.5) * (phone || devicePixelRatio > 1.2 ? 1 : 1.12); lv = k; window.QL = { ms: phone ? (k >= 5 ? 1 : 2) : L[1], taps: phone ? (k >= 5 ? 0 : 3) : L[2], ao: phone ? (k >= 4 ? 0 : 2) : L[3], lod: phone ? Math.round(L[4] * 1.45) : L[4] }; quality = window.QQ || Math.min(dpr, Math.sqrt(L[0] / px)); drawN = Math.floor(N * L[5]); }
let RW = 1, RH = 1, winW = 0, winH = 0; // 画面精度；冒险时画布大小不变，切换画质不会闪
function resize() {
  st.aspect = innerWidth / innerHeight; st.base = Math.max(11.4, 2.5 * FOV / st.aspect); const w = Math.round(innerWidth * quality), h = Math.round(innerHeight * quality); RW = w; RH = h; if (!(st.adv && winW === innerWidth && winH === innerHeight)) { winW = innerWidth; winH = innerHeight; if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; }
  tex.main = target2D(w, h, tex.main); if (World.ready) World.resize(w, h, tex.main.t); let a = w, b = h; const old = tex.mips || []; tex.mips = [];
  for (let i = 0; i < (phone ? 5 : 7); i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); tex.mips.push(target2D(a, b, old[i])); }
  tex.streak = target2D(Math.max(2, w >> 3), Math.max(2, h >> 3), tex.streak); tex.histA = target2D(w, h, tex.histA); tex.histB = target2D(w, h, tex.histB);
  if (st.cross <= 0 || !tex.snap) tex.snap = target2D(w, h, tex.snap);
  tex.ray = target2D(Math.max(2, w >> 2), Math.max(2, h >> 2), tex.ray);
  if (Math.abs((tex.aspect || 0) - st.aspect) > .05) { tex.aspect = st.aspect; for (const k of [FORMS.text]) if (shapes[k]) { gl.deleteTexture(shapes[k]); delete shapes[k]; } texts(); }
}

/* ================= 屏幕坐标 ↔ 空间 ================= */
// x、y 为 0–1 的屏幕位置，返回镜头空间中 z=0 平面上的点
function toView(x, y, z = 0) { const w = D() - z; return [((x * 2 - 1) - st.shift[0]) * st.aspect / st.f * w, ((1 - y * 2) - st.shift[1]) / st.f * w, z]; }
const D = () => st.dist * st.zoom;
function toWorld(p, dirOnly) { const q = back(p); return dirOnly ? q : [q[0] + st.look[0], q[1] + st.look[1], q[2] + st.look[2]]; }
function back([x0, y0, z]) { let c = Math.cos(st.roll), s = Math.sin(st.roll); const x = c * x0 + s * y0, y = -s * x0 + c * y0; c = Math.cos(st.pitch); s = Math.sin(st.pitch); const Y = c * y + s * z, Z = -s * y + c * z; c = Math.cos(st.yaw); s = Math.sin(st.yaw); return [c * x - s * Z, Y, s * x + c * Z]; }
function toScreen(p0) { const p = [p0[0] - st.look[0], p0[1] - st.look[1], p0[2] - st.look[2]]; let c = Math.cos(st.yaw), s = Math.sin(st.yaw); const x = c * p[0] + s * p[2], z0 = -s * p[0] + c * p[2]; c = Math.cos(st.pitch); s = Math.sin(st.pitch); const y = c * p[1] - s * z0, z = s * p[1] + c * z0, w = Math.max(.1, D() - z), rc = Math.cos(st.roll), rs = Math.sin(st.roll), X = rc * x - rs * y, Y = rs * x + rc * y; return [((X * st.f / st.aspect / w + st.shift[0]) * .5 + .5), .5 - (Y * st.f / w + st.shift[1]) * .5, z, st.f / w]; }

/* ================= 特效 ================= */
function sparks(x, y, n, o = {}) {
  const [vx, vy, vz] = o.at || toWorld(toView(x, y, o.z ?? .4)), ov = o.v || back([o.vx || 0, o.vy || 0, 0]), col = o.color || palette[2];
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, u = rnd() * 2 - 1, m = Math.sqrt(1 - u * u), s = (o.speed ?? 2.4) * (.25 + rnd()), w = rnd() < .4 ? 1 : 0, b = (o.power ?? 1.4) * (.5 + rnd());
    sparkData.set([vx + (rnd() - .5) * (o.spread ?? .05), vy + (rnd() - .5) * (o.spread ?? .05), vz, st.time + 1e-4, Math.cos(a) * m * s + ov[0], Math.sin(a) * m * s + ov[1], u * s + ov[2], (o.life ?? 1.2) * (.5 + rnd()), mix(col[0], 1, w * .8) * b, mix(col[1], .85, w * .8) * b, mix(col[2], .6, w * .8) * b, Math.min(.99, (o.size ?? .02) * (.5 + rnd())) + (o.shape || 0)], sparkI * 12);
    sparkI = (sparkI + 1) % SPARKS;
  }
  sparkNew += n; sparkEnd = Math.max(sparkEnd, st.time + (o.life ?? 1.2) * 1.52);
}
const shells = []; const cols = [['#ffb45a', '#ff3355'], ['#8fd0ff', '#4a5cff'], ['#ff9ad0', '#b23cff'], ['#ffe6a0', '#ff8a2c'], ['#9cffd8', '#1fc08a'], ['#fff0d8', '#ff5f86']];
let onBoom = () => {};
function firework(x, y, o = {}) {
  if (shells.length > 13) return; const c = cols[Math.floor(rnd() * cols.length)], z = o.z ?? -3.5;
  shells.push({ t: -(o.delay || 0), p: o.at || toWorld(toView(x, y, z)), pan: x * 2 - 1, face: st.yaw, a: hex(o.a || c[0]), b: hex(o.b || c[1]), size: (o.size || 1.7 + rnd() * .9) * (st.aspect < 1 ? .7 : 1), type: o.type ?? [0, 1, 8, 9, 5, 5, 6, 7, 9, 10][Math.floor(rnd() * 10)], seed: rnd(), boom: false, up: false });
}
// 在空间里的某一点撒光点：shape 0 光点 1 爱心 2 星星 3 雪花
const burst = (p, n, o = {}) => sparks(0, 0, n, { ...o, at: p });
/* 照片烟花：src 是图片或画布；x、y 是画面上的位置，h 是占画面高度的比例 */
function photo(src, o = {}) { const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (!w) return false; phos.push({ src, w, h, t: -(o.delay || 0), x: o.x ?? .5, y: o.y ?? .40, k: o.h || .62, z: o.z ?? -3, hold: o.hold ?? 3.6, a: hex(o.a || '#ffd27a'), b: hex(o.b || '#ff6a8a'), seed: rnd(), at: o.at, sz: o.size, text: o.text }); return true; }
/* 照片粒子：同一群光点在烟花、爱心、星环和照片之间变来变去 */
let F3N = [], ps = null; const psTex = [];
function psImg(src) { let q = psTex.find(t => t.src === src); if (!q) { const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (!w) return null; q = { src, w, h, own: true }; psTex.push(q); if (psTex.length > (phone ? 8 : 16)) { const o = psTex.shift(); for (const k of ['tex', 'big']) if (o[k]) gl.deleteTexture(o[k]); } } if (!q.tex) phoTex(q); return q; }
const PS = {
  get on() { return !!ps; }, get dim() { return ps && ps.dim || 0; }, get now() { return ps; }, get k() { return ps ? ps.k : 1; }, get form() { return ps ? ps.b : -1; }, warm(list) { list.forEach((im, i) => setTimeout(() => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { try { psImg(im); } catch (e) {} }), i * 180)); },
  // o: at 世界里的位置，或者 screen [x, y] 画面上的位置；h 占画面高度；big 半径；from 起点（画面位置）
  open(o) { ps = { a: 6, b: 6, k: 1, dur: 1, ta: 0, tb: 0, t: 0, fade: 1, quad: 0, rel: 1, big: 2, amp: .3, yaw: 0, ca: hex('#ffd27a'), cb: hex('#ff6a8a'), qa: null, qb: null, form: 0, ...o }; if (o.colors) this.color(o.colors); if (o.form !== undefined) ps.a = ps.b = o.form; },
  color(c) { if (ps) { ps.ca = hex(c[0]); ps.cb = hex(c[1]); } },
  to(form, o = {}) { if (!ps) return false; let q = null; if (form === 2) { try { q = psImg(o.img); } catch (e) { return false; } if (!q) return false; } if (ps.k > .5) { ps.a = ps.b; ps.ta = ps.tb; ps.qa = ps.qb; } ps.b = form; ps.qb = q; ps.tb = 0; ps.k = 0; ps.dur = o.dur || 1.6; if (o.colors) this.color(o.colors); if (o.end) ps.end = o.end; return true; },
  close(t = 1.6) { if (ps && !ps.end) { this.to(5, { dur: .7 }); ps.end = ps.t + t; } }, kill() { ps = null; }, set(o) { if (ps) Object.assign(ps, o); }
};
function psStep(dt) { if (!ps) return; ps.t += dt; ps.dim = clamp((ps.dim || 0) + (ps.b === 6 && ps.t > 1 || ps.end ? -1.3 : .9) * dt, 0, .86); ps.ta += dt; ps.tb += dt; ps.k = Math.min(1, ps.k + dt / ps.dur); const show = ps.b === 2 && ps.k > .92 && !ps.raw ? 1 : 0; ps.quad += clamp(show - ps.quad, -dt * 7, dt * .75); ps.rel += ((ps.quad > .3 ? .22 : 1) - ps.rel) * (1 - Math.exp(-dt * 1.6)); if (ps.end) { ps.fade = clamp((ps.end - ps.t) / .8); if (ps.t > ps.end) ps = null; } }
function drawPS(X, Y, Z) {
  if (!ps) return; const n = phone ? 30000 : lv > 4 ? 42000 : lv > 2 ? 72000 : 110000; let O, big = ps.big; const w0 = ps.screen ? D() * .52 : 0;
  if (ps.screen) { big = ps.h / st.f * w0; O = toWorld(toView(ps.screen[0], ps.screen[1], D() - w0)); } else O = ps.at;
  const s = Math.sin(st.time * .55) * ps.amp + ps.yaw, c = Math.cos(s), sn = Math.sin(s), x2 = X.map((v, i) => v * c - Z[i] * sn), z2 = X.map((v, i) => v * sn + Z[i] * c), size = q => { if (!q) return [2 * big, 2 * big]; let h = 2 * big, w = h * q.w / q.h; const m = ps.screen ? (ps.maxW || .86) * 2 / st.f * w0 * st.aspect : 99; if (w > m) { h *= m / w; w = m; } return [w, h]; };
  const sa = size(ps.qa), sb = size(ps.qb), grid = q => q ? q.G : [1, 1]; let S = [0, 0, 0]; if (ps.from) { const P0 = toWorld(toView(ps.from[0], ps.from[1], D() - w0)), d = P0.map((v, i) => v - O[i]); S = [x2, Y, z2].map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]); }
  const u = { uTa: 0, uTb: 1, uGa: grid(ps.qa), uGb: grid(ps.qb), uSa: sa, uSb: sb, uFa: ps.a, uFb: ps.b, uN: n, uK3: ps.k, uAgeA: ps.ta, uAgeB: ps.tb, uBig: big, uRel: ps.rel, uFade: ps.fade, uDen: 72000 / n, uO: O, uX: x2, uY: Y, uZ: z2, uCa: ps.ca, uCb: ps.cb, uSt: S, uMir: 99 };
  const go = q => q && q.tex ? q.tex : tex.neb.t; bind(0, go(ps.qa)); bind(1, go(ps.qb)); gl.bindVertexArray(emptyVao); gl.enable(gl.BLEND);
  if (!ps.screen && st.place === 'lake' && !weak && !phone) { gl.disable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); use('ps', { ...u, uMir: World.ICE }); gl.drawArrays(gl.POINTS, 0, n >> 1); }
  if (ps.screen) { gl.disable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); use('dim', { uK: ps.dim || 0 }); quad(); } else gl.enable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); use('ps', u); gl.drawArrays(gl.POINTS, 0, n);
  const q = ps.b === 2 ? ps.qb : ps.a === 2 ? ps.qa : null; if (q && q.big && ps.quad > .01) { const z = ps.b === 2 ? sb : sa; bind(0, q.big); use('phq', { uT: 0, uO: O, uX: x2, uY: Y, uSz: z, uK: smooth(0, 1, ps.quad) * .88 * ps.fade }); quad(); } gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE);
}
/* 场景粒子：每个场景有自己的一套，换场景时旧的淡出，新的散开 */
const mg = { m: -1, show: 0, t: 0 };
const magMode = () => st.adv || st.growing && st.grow < .97 || !st.started ? -1 : st.place === 'lake' ? 1 : st.place === 'room' ? 2 : st.pre ? -1 : ({ 0: 0, 9: 3, 1: 4, 2: 5, 8: 6, 4: 7, 3: 8 })[st.to] ?? -1;
function drawMag(dt) {
  const m = st.warm ? mg.m : magMode(); if (m !== mg.m) { mg.show -= dt * 3.2; if (mg.show <= 0) { mg.m = m; mg.show = 0; mg.t = 0; } } else mg.show = Math.min(1, mg.show + dt * 1.1); mg.t += dt; if (mg.m < 0 || mg.show <= 0) return; if (st.cross > .6 && st.wipe && mg.t > .5 && m !== mg.m) return;
  const G = World.groups(), at = mg.m === 1 ? G.skate.p : mg.m === 2 ? G.rtree.p : [0, 0, 0], n = st.warm ? 8 : Math.floor(F3N[mg.m] * (phone ? .4 : [1, 1, .9, .75, .6, .42, .32][lv]) * (st.game ? .5 : 1) * (light ? .5 : 1)); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); use('mag', { uMode: mg.m, uShow: mg.show * mg.show * (3 - 2 * mg.show), uIn: mg.t, uBt: st.beat, uGainM: Math.max(.25, 1 - .6 * st.dense) * (mg.m === 4 ? Math.sqrt((light ? 1.6 : 1) / [1, 1, .9, .75, .6, .42, .32][lv]) : 1), uIce: World.ICE, uAt: at || [0, 0, 0] }); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.POINTS, 0, n); gl.blendFunc(gl.ONE, gl.ONE);
}
/* 丝带：每条给一串点（从头到尾）、颜色、亮度、最宽的地方有多宽 */
const SN = 6, SM = 72, silkD = new Float32Array(SN * SM * 16);
function drawSilk(eye) {
  if (!silkVao) { silkVao = gl.createVertexArray(); silkBuf = gl.createBuffer(); gl.bindVertexArray(silkVao); gl.bindBuffer(gl.ARRAY_BUFFER, silkBuf); gl.bufferData(gl.ARRAY_BUFFER, silkD.byteLength, gl.DYNAMIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); } gl.bindBuffer(gl.ARRAY_BUFFER, null); }
  const L = silks.slice(0, SN), runs = []; if (!L.length && !st.warm) return; let o = 0;
  for (const s of L) { const n = Math.min(SM, s.p.length), a0 = o / 8; let c = [0, 1, 0]; for (let i = 0; i < n; i++) { const p = s.p[i], a = s.p[Math.max(0, i - 1)], b = s.p[Math.min(n - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], x = [t[1] * v[2] - t[2] * v[1], t[2] * v[0] - t[0] * v[2], t[0] * v[1] - t[1] * v[0]], l = Math.hypot(...x); if (l > 1e-5) { const q = x.map(k => k / l), f = q[0] * c[0] + q[1] * c[1] + q[2] * c[2] < 0 && i ? -1 : 1; c = q.map(k => k * f); } const u = i / (n - 1), w = s.w * (.05 + .95 * Math.pow(u, .7)); for (const e of [-1, 1]) { silkD.set([p[0] + c[0] * w * e, p[1] + c[1] * w * e, p[2] + c[2] * w * e, u, e, s.c[0] * s.k, s.c[1] * s.k, s.c[2] * s.k], o); o += 8; } } runs.push([a0, n * 2]); }
  use('silk'); gl.bindVertexArray(silkVao); if (o) { gl.bindBuffer(gl.ARRAY_BUFFER, silkBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, silkD, 0, o); gl.bindBuffer(gl.ARRAY_BUFFER, null); } else runs.push([0, 4]); for (const [a, n] of runs) gl.drawArrays(gl.TRIANGLE_STRIP, a, n);
}
function phoTex(q) { const K = q.text ? 1024 : 900, r = Math.min(1, K / Math.max(q.w, q.h)), c = document.createElement('canvas'); c.width = Math.round(q.w * r); c.height = Math.round(q.h * r); c.getContext('2d').drawImage(q.src, 0, 0, c.width, c.height); const mk = (s, lin) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, lin ? gl.LINEAR : gl.NEAREST); for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); return t; };
  const N0 = q.own ? (phone ? 26000 : lv > 4 ? 37000 : lv > 2 ? 64000 : 98000) : phone ? 26000 : lv > 3 ? 32000 : 62000, g = Math.sqrt(N0 / (q.w * q.h)), G = [Math.max(8, Math.round(q.w * g)), Math.max(8, Math.round(q.h * g))], s = document.createElement('canvas'); s.width = G[0]; s.height = G[1]; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, G[0], G[1]); q.G = G; q.tex = mk(s); q.big = mk(c, true); }
function drawPhotos(X, Y, Z) {
  for (const q of phos) { if (q.t <= 0) continue; if (!q.tex) try { phoTex(q); } catch (e) { q.t = 99; continue; }
    const w0 = D() - q.z, view = 2 / st.f * w0; let h = q.sz || Math.min(q.k * view, .90 * view * st.aspect * q.h / q.w), w = h * q.w / q.h, O = q.at || toWorld(toView(q.x, q.y, q.z)); const s = Math.sin(st.time * .55 + q.seed * 6) * .16, c = Math.cos(s), sn = Math.sin(s), x2 = X.map((v, i) => v * c - Z[i] * sn), z2 = X.map((v, i) => v * sn + Z[i] * c), u = { uT: 0, uG: q.G, uO: O, uX: x2, uY: Y, uZ: z2, uA: q.a, uB: q.b, uSz: [w, h], uAge: q.t, uHold: q.hold, uSeed: q.seed, uMir: 99 };
    gl.enable(gl.BLEND); const n = q.G[0] * q.G[1] + (q.text ? 0 : 2600); bind(0, q.tex); gl.bindVertexArray(emptyVao);
    if (st.place === 'lake' && !weak && !phone) { gl.disable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); use('pho', { ...u, uMir: World.ICE }); gl.drawArrays(gl.POINTS, 0, n); gl.enable(gl.DEPTH_TEST); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('pho', u); gl.drawArrays(gl.POINTS, 0, n); const k = q.text ? 0 : smooth(2.4, 3.6, q.t - 1) * (1 - smooth(q.hold + 2.0, q.hold + 2.9, q.t - 1)); if (k > .01) { bind(0, q.big); use('phq', { ...u, uK: k * .85 }); quad(); } gl.blendFunc(gl.ONE, gl.ONE); }
}
function blast(p, k) { st.blasts.push([...p, k]); }
function wave() { st.wave = 0; }
// 一圈光从 p 点开始，在圣诞树上散开
function ripple(p, k = 1, sp = 3.4) { st.rip = [p[0], p[1], p[2], 0]; st.ripK[0] = k; st.ripS = sp; }
const STYLES = {
  burst: { stag: 0 }, vortex: { stag: 1, swirl: 11, turb: .25, lift: .5, time: 2.6 }, sweep: { stag: 3, turb: .35, swirl: .6, time: 2.4 }, peel: { stag: 4, swirl: 5, turb: .3, time: 2.8 }, bloom: { stag: 2, turb: .4, swirl: 2, time: 2.2 }
};
// 超新星：先坍缩成一点，再炸开
function nova(name, o) { if (st.pre) { st.pre.name = name; st.pre.o = o; return true; } shapeTex(FORMS[name]); st.pre = { name, o, t: 0 }; return true; }
function morph(name, o = {}) {
  if (o.style === 'nova') return nova(name, o); st.pre = null; const sty = STYLES[o.style]; if (sty) o = { ...sty, ...o }; st.stag = o.stag || 0; st.lift = o.lift || 0; st.trail = Math.max(st.trail, o.trail ?? .9);
  const f = FORMS[name]; if (f === undefined || f === st.to) return false;
  shapeTex(f); st.from = st.mix > .5 ? st.to : st.from; st.to = f; st.mix = 0; st.mixT = o.time || 1.7; st.stiff = o.stiff || 1; st.turb = o.turb ?? .55; st.swirl = o.swirl ?? 3;
  if (name === 'galaxy' && !o.quiet) { blast([0, .2, 0], 15); st.flash = .3; st.ab = .3; st.swirl = 1.5; } else if (name === 'tree') { st.swirl = Math.max(7, st.swirl); st.grow = Math.max(st.grow, 1); } else if (name === 'heart') st.swirl = 4;
  return true;
}

/* ================= 每帧 ================= */
// 树生长的节奏：光往上绕，枝条一圈一圈打开；在树顶停一口气，雪落下来；光再往下绕，挂满装饰；最后冲上树顶，留一拍给星星
const GROW = 16.5, BEAT = [[0, 0], [.285, .003], [.33, .035], [.53, .465], [.605, .520], [.70, .630], [.89, .895], [.965, 1.0], [1, 1.03]];
const pace = u => { let i = 0; while (i < BEAT.length - 2 && u > BEAT[i + 1][0]) i++; const [a, p] = BEAT[i], [b, q] = BEAT[i + 1], m = k => { if (k <= 0 || k >= BEAT.length - 1) return 0; const l = (BEAT[k][1] - BEAT[k - 1][1]) / (BEAT[k][0] - BEAT[k - 1][0]), n = (BEAT[k + 1][1] - BEAT[k][1]) / (BEAT[k + 1][0] - BEAT[k][0]); return 2 * l * n / (l + n + 1e-9); }, h = b - a, t = clamp((u - a) / h), t2 = t * t, t3 = t2 * t; return p * (2 * t3 - 3 * t2 + 1) + m(i) * h * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + m(i + 1) * h * (t3 - t2); };
function step(dt) {
  st.time += dt; const e = (k) => 1 - Math.exp(-dt * k); st.cross = Math.max(0, st.cross - dt / (st.wipe ? 2.1 : 1.3)); if (!st.cross && !st.wantCut) st.wipe = 0;
  if (st.started) { st.fade += (1 - st.fade) * e(1.2); st.intro += dt; }
  if (st.growing && !st.hold) { st.growT = Math.min(1, st.growT + dt / GROW); const u = st.growT; st.born = pace(u); st.grow = u >= 1 ? 1 : clamp(st.born, 0, .98); if (u >= 1) { st.growing = false; st.flash = .30; st.flashC = [1, .82, .55]; st.trail = .5; } }
  // 小镇在睡觉；星星亮了以后，光一圈一圈走出去，把灯都叫醒
  if (st.waking >= 0) { st.waking += dt; const t = st.waking; st.wake = .4 + 3.2 * t + 5.2 * t * t; if (st.wake > 58) { st.wake = 99; st.waking = -1; } } else if (st.wake < 90 && st.started && !st.growing) { if ((st.nap = (st.nap || 0) + dt) > 5) st.waking = 0; } else st.nap = 0;
  st.aurK = (st.aurK || 0) * Math.exp(-dt * .35) + (st.waking >= 0 ? dt * .55 : 0); if (st.emb[0] > .001 && !st.hold) { st.emb[1] += (3.7 - st.emb[1]) * e(1.5); st.emb[2] += dt * .06; st.emb[0] += ((st.growing ? 1 : 0) - st.emb[0]) * e(st.growing ? 3 : 1.1); }
  for (let i = genes.length - 1; i >= 0; i--) { const g = genes[i]; g.t += dt; if (g.t > [40, 5, 7][g.m] || g.m === 0 && (!st.growing || st.born > .72)) genes.splice(i, 1); }
  { const b = st.beam, u = st.growT, on = st.growing && !st.hold ? smooth(.012, .05, u) * (1 - smooth(.22, .34, u)) * .55 : 0, k = on + (st.beamK = (st.beamK || 0) * Math.exp(-dt * .9)); b[0] += (k - b[0]) * e(5); b[1] = st.growing ? 1 + 15 * smooth(.01, .11, u) : 16; b[2] = 1.15; }
  st.ripK[0] *= Math.exp(-dt * .42); st.rip[3] += dt * st.ripS; if (st.rip[3] > 8) st.ripK[0] = 0; st.seed[3] *= Math.exp(-dt * (st.hold ? .2 : .55));
  st.star += ((st.to === 0 && st.grow >= 1 ? 1 : 0) - st.star) * e(st.to === 0 ? 3 : 5);
  if (st.mix < 1) st.mix = Math.min(1, st.mix + dt / st.mixT);
  st.core += ((st.pre ? 1 : 0) - st.core) * e(st.pre ? 5 : 14); st.lift *= Math.exp(-dt * 1.1);
  st.dense = Math.max(st.dense * Math.exp(-dt * 1.7), clamp(st.core * 1.1 - .1)); if (st.pre && (st.pre.t += dt) > 1.15) { const q = st.pre; st.pre = null; st.core = 0; morph(q.name, { ...q.o, style: '', stag: 0, turb: .9, swirl: 2, quiet: true, time: 1.5 }); blast([0, .2, 0], 17); st.flash = 1.5; st.flashC = [1, .82, .6]; st.ab = .5; st.wave = 0; st.trail = 1; q.o.onBlast && q.o.onBlast(); }
  if (st.wish >= 0 && (st.wish += dt) > 40) st.wish = -1;
  if (st.sleigh >= 0 && (st.sleigh += dt) > 13) st.sleigh = -1;
  { const p = st.time % 11, on = st.to === 0 && st.grow >= 1 && st.mix >= 1 && st.mode !== 0; if (p < dt * 1.5) { st.light = st.light % 5 + 1; if (on) ripple([0, TOP, 0], .55, 2.6); } st.lightW = (on ? smooth(0, 1.4, p) * (1 - smooth(9, 10.9, p)) : 0); }
  st.turb *= Math.exp(-dt * 1.5); st.swirl *= Math.exp(-dt * 1.15); st.gust *= Math.exp(-dt * 1.4); st.flash *= Math.exp(-dt * 2.1); st.ab *= Math.exp(-dt * 1.6); st.beat *= Math.exp(-dt * 4.2); st.hit *= Math.exp(-dt * 6);
  st.wind += st.gust * dt * .5; if (st.wave >= 0) { st.wave += dt * 6.5; if (st.wave > 14) st.wave = -1; }
  if (st.growing) st.trail = Math.max(st.trail, .22);
  { const on = !st.rig && !st.adv && st.started ? 1 : 0, x = (st.tilt[0] * on - st.tl[0]) * e(6); st.tl[0] += x; st.yaw += on ? x : 0; st.tl[1] += (st.tilt[1] * on - st.tl[1]) * e(6); } // 手机歪一点，画面也跟着歪一点
  if (!st.held) st.yaw += st.yawV * dt; st.yawV *= Math.exp(-dt * 2.1);
  if (st.auto && !st.free && Math.abs(st.yawV) < .4) { const t = shot.yaw + Math.round((st.yaw - shot.yaw) / TAU) * TAU; st.yaw += (t - st.yaw) * e(shot.w * .8); }
  if (st.place === 'room' && !st.rig) { const y = st.yaw - Math.round(st.yaw / TAU) * TAU; st.yaw = clamp(y, -.52, .52); st.pitchTo = clamp(st.pitchTo, -.04, .24); st.zoomTo = Math.min(st.zoomTo, 1.05); }
  st.zoom += (st.zoomTo - st.zoom) * e(3); st.trail *= Math.exp(-dt * .9);
  { const w = shot.w, t = st.time; st.dist = spring('dist', shot.dist * st.base, w, dt); st.pitch = spring('pitch', st.free ? st.pitchTo : shot.pitch, st.free ? 3 : w, dt) + Math.sin(t * .43) * .004 + st.tl[1]; st.f = spring('f', shot.f * FOV, w, dt); 
    st.roll = spring('roll', shot.roll, w, dt) + Math.sin(t * .31) * .002 ; st.look = [spring('lx', shot.look[0], w, dt), spring('ly', shot.look[1], w, dt), spring('lz', shot.look[2], w, dt)]; if (!st.free || st.rig) st.panTo = [0, 0, 0]; st.pan = st.pan.map((v, i) => v + (st.panTo[i] - v) * e(st.free ? 9 : 2.4)); if (!st.rig) st.look = st.look.map((v, i) => v + st.pan[i]); else st.pan = [0, 0, 0];
    st.shift = [spring('sx', st.shiftTo[0] + shot.shift[0], w, dt), spring('sy', st.shiftTo[1] + shot.shift[1], w, dt)]; st.spin = spring('spin', shot.spin, w, dt); st.aper = spring('aper', shot.aper, w, dt); { const cy = st.look[1] + Math.sin(st.pitch) * st.dist * st.zoom, lo = st.free && st.floorY !== null ? st.floorY : -1.75; if (cy < lo) st.pitch = Math.asin(clamp((lo - st.look[1]) / (st.dist * st.zoom), -1, 1)); } st.focus = Math.max(1.5, st.dist * st.zoom - spring('focus', shot.focus, w, dt)); if (st.rig) { const g = st.rig; g.dy = st.yaw - g.yaw; g.v = st.yawV; g.z = st.zoomTo; st.yaw = g.yaw; st.yawV = 0; st.pitch = g.pitch; st.dist = g.dist; st.zoom = st.zoomTo = 1; st.look = g.look.slice(); st.f = g.f * FOV; st.roll = (g.roll || 0); st.aper = g.aper ?? .35; st.focus = Math.max(1.5, g.focus || g.dist); st.shift = [0, g.up || 0]; for (const [k, v] of [['dist', g.dist], ['pitch', g.pitch], ['f', st.f], ['roll', g.roll || 0], ['lx', g.look[0]], ['ly', g.look[1]], ['lz', g.look[2]], ['sx', 0], ['sy', g.up || 0], ['aper', st.aper], ['focus', 0]]) cam[k] = [v, 0]; } }
  for (let i = phos.length - 1; i >= 0; i--) { const q = phos[i], a = q.t; q.t += dt; if (a <= 0 && q.t > 0) onBoom('up', { pan: q.x * 2 - 1, size: 2 }); if (a <= 1 && q.t > 1) { st.flash = Math.max(st.flash, .22); st.flashC = q.a; onBoom('boom', { pan: q.x * 2 - 1, size: 2.6 }); } if (q.t > q.hold + 8.2) { for (const k of ['tex', 'big']) if (q[k]) gl.deleteTexture(q[k]); phos.splice(i, 1); } }
  psStep(dt);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) palFlat[i * 3 + k] = palette[i][k] += (paletteTo[i][k] - palette[i][k]) * e(2.2);
  for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i]; s.t += dt; if (!s.up && s.t > 0) { s.up = true; onBoom('up', s); } if (!s.boom && s.t > 1) { s.boom = true; st.flash = Math.max(st.flash, .13); st.flashC = s.a; onBoom('boom', s); } if (s.t > 5.6) shells.splice(i, 1); }
}
function simulate(dt) {
  const hs = [], hv = []; for (let i = 0; i < 2; i++) { const h = st.hands[i]; if (h) { const w = toWorld(toView(h.x, h.y)), v = back([h.vx * st.aspect * D() / st.f * 2, -h.vy * D() / st.f * 2, 0]); hs.push(...w, h.force || 0); hv.push(v[0], v[1], v[2], h.r || .5); } else { hs.push(0, 0, 0, 0); hv.push(0, 0, 0, .001); } }
  const bl = []; for (let i = 0; i < 3; i++) { const b = st.blasts.shift(); bl.push(...(b || [0, 0, 0, 0])); }
  common.uHand = hs;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shapeTex(st.from === 1 ? 0 : st.from)); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shapeTex(st.to === 1 ? 0 : st.to));
  use('sim', { uDt: dt, uStiff: st.stiff, uShape: 0, uShape2: 1, uTurb: st.turb, uSwirl: st.swirl, uStag: st.stag, uCore: st.core, uLift: st.lift, uGust: st.gust, uBlast: bl, uHandV: hv, uRay: back([0, 0, 1]), uWave: [0, 0, 0, Math.max(0, st.wave)] });
  const a = A[buf], b = A[1 - buf]; gl.enable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(a.v); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, b.t); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, drawN); gl.endTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); buf = 1 - buf;
}
const bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }, quad = () => { gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
const out = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height); };
function render(dt) {
  common = { uTime: st.time, uGrow: st.grow, uMix: st.mix, uFrom: st.from, uTo: st.to, uBeat: st.beat, uHit: st.hit, uYaw: st.yaw, uPitch: st.pitch, uDist: D(), uF: st.f, uRoll: st.roll, uLook: st.look, uFocus: st.focus, uAper: st.aper, uAspect: st.aspect, uPx: RH / 2, uShift: st.shift, uFlash: st.flash, uFlashC: st.flashC, uStar: st.star, uLight: st.light, uLightW: st.lightW, uHand: [0, 0, 0, 0, 0, 0, 0, 0] };
  simulate(dt);
  if (st.wantCut) { st.wantCut = false; st.cross = 1; st.trail = 0; gl.disable(gl.BLEND); out(tex.snap); bind(0, (tex.last || tex.histA).t); use('copy', { uT: 0, uK: 1 }); quad(); }
  const r = back([1, 0, 0]), u = back([0, 1, 0]), z = back([0, 0, 1]), dd = D(), eye = [0, 1, 2].map(i => st.look[i] + z[i] * dd), dot = a => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
  { const f = st.f, a = st.aspect, [sx, sy] = st.shift, vp = new Float32Array(16), ez = dot(z), row = [r.map((q, i) => q * f / a - z[i] * sx), u.map((q, i) => q * f - z[i] * sy), z.map(q => -q * .9), z.map(q => -q)], w = [-dot(r) * f / a + ez * sx, -dot(u) * f + ez * sy, (ez - 1) * .9, ez]; for (let i = 0; i < 4; i++) { for (let c = 0; c < 3; c++) vp[c * 4 + i] = row[i][c]; vp[12 + i] = w[i]; }
    World.frame({ st, dt, pal: palette, themeI: names.indexOf(themeName), vp, eye, bx: r.map(q => q * a / f), by: u.map(q => q / f), bz: z.map((q, i) => -q - r[i] * sx * a / f - u[i] * sy / f), nebula: tex.neb.t, main: tex.main.f, vao: emptyVao }); }
  const G = World.groups(), solid = Math.max(st.growing ? .97 : 0, st.place !== 'world' ? 1 : 0, G.tree.show > .93 ? (G.tree.show - .93) / .07 : 0, ...['heart', 'text', 'snow', 'rose', 'globe', 'n3', 'n2', 'n1'].map(n => smooth(.45, 1, G[n].show)));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  if (st.place === 'lake') { gl.disable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); for (const s of shells) if (s.t > 0) { use('fire', { uMir: World.ICE, uO: s.p, uA: s.a, uB: s.b, uAge: s.t, uSize: s.size, uSeed: s.seed, uType: s.type, uFace: s.face }); gl.drawArrays(gl.POINTS, 0, SHELL * TAIL); } gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); }
  if (st.place !== 'room') for (const s of shells) if (s.t > 0) { use('fire', { uMir: 99, uO: s.p, uA: s.a, uB: s.b, uAge: s.t, uSize: s.size, uSeed: s.seed, uType: s.type, uFace: s.face }); gl.drawArrays(gl.POINTS, 0, SHELL * TAIL); }
  drawMag(dt); if (phos.length) drawPhotos(r, u, z); if (ps && !ps.screen) drawPS(r, u, z);
  if (fxN) { gl.bindBuffer(gl.ARRAY_BUFFER, fxBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fxData, 0, fxN * 12); gl.bindBuffer(gl.ARRAY_BUFFER, null); use('fx'); gl.bindVertexArray(fxVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, fxN); gl.bindVertexArray(emptyVao); }
  if (st.sleigh >= 0 && st.place !== 'room') { use('sleigh', { uAge: st.sleigh, uGold: palette[2] }); gl.bindVertexArray(sleighVao); gl.drawArrays(gl.POINTS, 13000, 7000); }
  use('draw', { ...(st.place === 'lake' && st.to !== FORMS.lake ? { uLook: [st.look[0], st.look[1] - World.LIFT, st.look[2]] } : {}), uSolid: solid, uC: palFlat, uGain: (st.wipe ? .04 + .96 * (1 - st.cross) ** 3 : 1) * (st.place === 'world' || st.to === 3 ? .74 : st.place === 'room' ? .035 : .22) * Math.max(.06, 1 - .82 * st.dense) * Math.sqrt(262144 / drawN) }); gl.bindVertexArray(A[buf].v); gl.drawArrays(gl.POINTS, 0, drawN);
  { const T = st.place === 'room' ? G.rtree : G.tree, L = World.treeLights; if (L && T.show > .02) { if (!haloVao) { const q = gl.createBuffer(); haloVao = gl.createVertexArray(); gl.bindVertexArray(haloVao); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L.flat()), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindBuffer(gl.ARRAY_BUFFER, null); } use('halo', { uCa: palette[2], uGpE: [...T.p, T.s], uBigE: phone ? 1.25 : 1, uBornE: st.place === 'room' ? 9 : World.born, uShowE: (st.place === 'room' ? .5 : .85) * (st.lit ?? 1) }); gl.bindVertexArray(haloVao); gl.drawArrays(gl.POINTS, 0, L.length); } }
  if (st.warm || st.rehearse) { use('gene', { uM: 0, uA: 1, uBornE: 0, uSizeE: 0 }); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.POINTS, 0, 16); use('beam', { uBeam: [.005, 1, .1, 0] }); quad(); }
  if (genes.length && st.place === 'world' && st.to === 0) { gl.bindVertexArray(emptyVao); for (const g of genes) { use('gene', { uM: g.m, uA: g.t, uBornE: st.growing && !st.hold ? st.born : g.m ? 9 : 0, uSizeE: phone ? 1.35 : 1 }); gl.drawArrays(gl.POINTS, 0, Math.round((phone ? [20000, 7000, 11000] : [76000, 22000, 34000])[g.m] * [1, 1, .8, .6][Math.min(3, lv)])); } }
  if (st.beam[0] > .004 && st.place === 'world') { use('beam', { uBeam: st.beam }); quad(); }
  drawSilk(eye); if (st.orb[3] > .01 || st.warm || st.rehearse) { use('orb', { uOrb: st.orb }); quad(); }
  if (st.star > .01) { use('top', { uAt: [Math.sin(st.time * .9) * .01, TOP, 0], uFade: st.star, uTint: palette[2] }); quad(); }
  if (sparkNew) { gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf); const n = Math.min(sparkNew, SPARKS), a = (sparkI - n + SPARKS) % SPARKS, m = Math.min(n, SPARKS - a); gl.bufferSubData(gl.ARRAY_BUFFER, a * 48, sparkData, a * 12, m * 12); if (n > m) gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparkData, 0, (n - m) * 12); gl.bindBuffer(gl.ARRAY_BUFFER, null); sparkNew = 0; }
  if (st.time <= sparkEnd) { use('spark'); gl.bindVertexArray(sparkVao); gl.drawArrays(gl.POINTS, 0, SPARKS); }
  if (st.place !== 'room') { const L = World.lights(); use('snow', { uWind: [st.wind, st.gust], uE: eye, uLa: L[0], uLb: L[1], uSpc: st.place === 'world' ? 1 - Math.max(G.world.show, G.run.show) : 0, uFlr: G.run.show > .5 ? eye[1] - 5 : -2.34 }); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.POINTS, 0, phone ? 1200 : 7000); }
  if (ps && ps.screen) drawPS(r, u, z);
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
  const useTrail = st.trail > .005 || st.cross > 0;
  if (useTrail) { const k = tex.trailOn ? clamp(st.trail) * .93 : 0; out(tex.histB); bind(0, tex.main.t); bind(1, tex.histA.t); use('trail', { uT: 0, uB: 1, uK: k }); quad(); [tex.histA, tex.histB] = [tex.histB, tex.histA]; tex.trailOn = true; } else tex.trailOn = false;
  if (st.cross > 0 && st.wipe) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); out(tex.histA); bind(0, tex.snap.t); use('wipe', { uT: 0, uK: smooth(0, 1, st.cross) }); quad(); gl.disable(gl.BLEND); } else if (st.cross > 0) { const c = smooth(0, 1, st.cross); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, c); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); out(tex.histA); bind(0, tex.snap.t); use('copy', { uT: 0, uK: 1 }); quad(); gl.disable(gl.BLEND); }
  const scene = tex.last = useTrail ? tex.histA : tex.main; let src = scene; tex.mips.forEach((m, i) => { out(m); bind(0, src.t); use('down', { uT: 0, uE: [1 / src.w, 1 / src.h], uFirst: i ? 0 : 1 }); quad(); src = m; });
  const sun = toScreen(st.to === 0 ? [0, TOP, 0] : [0, .2, 0]), rayK = (st.to === 0 ? .55 * st.star : st.to === 1 ? .55 : .35) + st.flash * .5; out(tex.streak); bind(0, tex.mips[3].t); use('streak', { uT: 0 }); quad(); out(tex.ray); if (rayK > .001) { bind(0, tex.mips[2].t); use('ray', { uT: 0, uSun: [sun[0], 1 - sun[1]], uK: rayK }); quad(); } else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = tex.mips.length - 1; i > 0; i--) { const a = tex.mips[i], b = tex.mips[i - 1]; out(b); bind(0, a.t); use('up', { uT: 0, uE: [1 / a.w, 1 / a.h], uK: .74 }); quad(); }
  gl.disable(gl.BLEND); out(null); bind(0, scene.t); bind(1, tex.mips[0].t); bind(4, tex.streak.t); bind(2, tex.neb.t); bind(3, tex.ray.t);
  use('final', { uT: 0, uB: 1, uN: 2, uR: 3, uS: 4, uSun: [sun[0], 1 - sun[1], st.star * (sun[0] > -.1 && sun[0] < 1.1 && sun[1] > -.1 && sun[1] < 1.1 ? 1 : 0)], uAur: .115 * (st.started ? st.fade : .3), uTint: palette[7], uTint2: palette[6], uAb: .0012 + st.ab * .022, uFadeIn: st.started ? .72 + .28 * st.fade : .72 }); quad();
}
const tallLines = () => textLines.flatMap(l => l.includes(' & ') ? [l.split(' & ')[0] + ' &', l.split(' & ')[1]] : l.includes(' ') ? l.split(' ') : [l]);
let snapF = null, last = 0, frames = 0, sum = 0, each = () => {};
let running = false, needSize = false;
function texts() { if (!World.ready) return; const w = halfW(), a = st.aspect < .8; World.setText('text', a ? tallLines() : textLines, Math.min(w * 1.62, 8.4), 4.6); ['3', '2', '1'].forEach(n => World.setText('n' + n, [n], 4, 4.4)); }
const oops = {}; const ft = []; let sm = .016, rest = 0, want = -1, late = 0, calib = 0, batt = false; if (navigator.getBattery) navigator.getBattery().then(b => { const f = () => { batt = !b.charging; }; f(); b.onchargingchange = f; }).catch(() => {}); // 用电池时显卡会变慢，先选轻一点的画质 const LK = 'christmas-lv';
// 冒险时不在走路中途换画质：先记下来，等切换场景时再换
function settle() { if (want > lv) { level(want); needSize = true; try { localStorage.setItem(LK, lv); } catch (e) {} } want = -1; late = 0; slow = 0; rest = 6; }
function fit(mid) { const ms = Math.max(gpuMs, mid > 20 ? mid * .9 : 0); let k = lv + 1; while (k < LV.length - 1 && ms * (.25 + .75 * LV[k][0] / LV[lv][0]) > 13) k++; return Math.min(k, LV.length - 1, lv + 3); } // 一次选到够快的那一档，不用一档一档地换
function tune(raw) { // 每半秒看一次：慢了就降一档，很空闲就升一档
  if (raw > .2 || document.hidden) return; if (st.hold && st.fly) { ft.length = 0; return; } ft.push(raw); // 镜头正飞进门时不换画质，换一次会停一下
  if (st.adv && calib > 0) { calib -= raw; if (ft.length < 16 || calib > 3.3) { if (calib > 3.3) ft.length = 0; return; } const a = ft.splice(0).sort((x, y) => x - y), mid = a[8] * 1000; if (mode === 'auto' && lv < LV.length - 1 && (mid > 17.6 || gpuMs > 12.5 && mid > 13)) { level(fit(mid)); needSize = true; try { localStorage.setItem(LK, lv); } catch (e) {} } return; }
  if (ft.length < (phone ? 20 : 30)) return; if (light && mode === 'auto' && !st.adv && lv === 3 && gpuMs > 9.5 && st.cross <= 0) { ft.length = 0; level(4); needSize = true; rest = 2; return; } const a = ft.splice(0).sort((x, y) => x - y), mid = a[a.length >> 1] * 1000; if (rest > 0) { rest--; return; } if (mode !== 'auto') return; const busy = gpuMs > 0 ? gpuMs > 15 && mid > 15.5 : false;
  const bad = (busy || mid > (phone ? 21 : 18.5)) && (gpuMs === 0 || gpuMs > 8 || mid > 24) && lv < LV.length - 1; slow = bad ? slow + 1 : 0; if (lvMax && performance.now() > lvT) lvMax = 0;
  if (st.adv) { if (bad) { want = fit(mid); if (mid > 25) late++; } else late = Math.max(0, late - 1); if (want > lv && (st.still > .6 || late > 16) && st.cross <= 0) settle(); return; } // 站住不动时才悄悄换；真的很慢才在路上换一次
  if (bad && slow < (mid > (phone ? 26 : 34) ? 1 : phone ? 2 : 3)) return;
  if (bad) { slow = calm = 0; lvMax = lv + 1; lvT = performance.now() + 40000; level(lv + (gpuMs > 26 || mid > 40 ? 2 : 1)); needSize = true; rest = st.adv ? 8 : 2; } else if (gpuMs > 0 && gpuMs * LV[lv - 1 < 0 ? 0 : lv - 1][0] / LV[lv][0] < 9.2 && !light && mid < 17.5 && lv > lvMax && st.cross <= 0 && !st.growing) { if (!st.adv && ++calm > 5) { calm = 0; level(lv - 1); needSize = true; rest = 2; } } else calm = 0;
}
function frame(now) {
  if (document.hidden) { last = now; requestAnimationFrame(frame); return; }
  if (now - last < (phone ? 15.5 : light ? 12 : 9.5)) { requestAnimationFrame(frame); return; } if (needSize && !st.wantCut && (st.adv ? st.cross > .2 || st.cross <= 0 : st.cross <= 0)) { needSize = false; resize(); } const raw = (now - last) / 1000; last = now; sm += (clamp(raw, .001, .05) - sm) * (raw > .05 ? .1 : .25); const dt = sm;
  try { if (!gl.isContextLost()) { step(dt); each(dt); if (running) { let q = null; if (gpuExt && qs.length < 4) { q = gl.createQuery(); gl.beginQuery(gpuExt.TIME_ELAPSED_EXT, q); } render(dt); if (q) { gl.endQuery(gpuExt.TIME_ELAPSED_EXT); qs.push(q); } while (qs.length && gl.getQueryParameter(qs[0], gl.QUERY_RESULT_AVAILABLE)) { const q = qs.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (!gl.getParameter(gpuExt.GPU_DISJOINT_EXT) && v < 400) gpuMs += (v - gpuMs) * (gpuMs ? .12 : 1); } } if (snapF && running) { const f = snapF; snapF = null; const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); f(c); } }
  tune(raw); } catch (e) { const k = String(e && e.message); if (!oops[k]) { oops[k] = 1; console.error(e && e.stack || e); } } // 某一帧出错也不会让画面停住
  requestAnimationFrame(frame);
}
return {
  st, FORMS, names, N, firework, photo, ps: PS, mg, burst, back, get photos() { return phos.length; }, clearPhotos() { for (const q of phos) q.t = Math.max(q.t, q.hold + 6.2); }, fx(list) { fxN = Math.min(FXN, list.length); for (let i = 0; i < fxN; i++) fxData.set(list[i], i * 12); }, sparks, blast, wave, ripple, morph, toView, toWorld, toScreen, rnd, hex,
  get palette() { return palette; }, setQuality(m) { mode = m; if (!gl) return m; if (m !== 'auto') { level(m === 'fast' ? (phone || !weak ? 3 : 5) : 0); resize(); } else { lvMax = 0; } return m; }, set light(v) { light = !!v; lvMax = 0; if (light && mode === 'auto' && lv < 3) { level(3); needSize = true; } }, get info() { return { lv, gpu: +gpuMs.toFixed(1), drawN, quality: +quality.toFixed(3), w: RW, h: RH }; },
  set onBoom(f) { onBoom = f; }, set each(f) { each = f; },
  theme(n) { themeName = n; paletteTo = themes[n].map(hex); },
  text(l) { textLines = l; }, get textLines() { return textLines; }, load: o => World.init({ gl, use, program, ready, phone, HEAD, QUAD, ...o }).then(async () => { World.resize(RW, RH, tex.main.t); texts(); if (!phone) { for (const p of ['lake', 'room', 'world']) { st.warm = true; st.place = p; st.star = 1; st.sleigh = 1; shells.push({ t: 1.3, p: [0, 1, -3], a: [1, 1, 1], b: [1, 1, 1], size: 1, type: 0, seed: .5, face: 0, boom: true, up: true }); if (p === 'lake') st.wish = 1; if (p === 'world') { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 32, 32); photo(c); phos[phos.length - 1].t = 4; fxN = 1; PS.open({ at: [0, 1, -3], big: 1 }); PS.to(2, { img: c }); ps.quad = 1; } mg.m = p === 'lake' ? 1 : p === 'room' ? 2 : 0; mg.show = 1; try { render(.001); } finally { st.warm = false; st.wish = st.sleigh = -1; st.star = 0; shells.length = phos.length = 0; fxN = 0; ps = null; mg.m = -1; mg.show = 0; } gl.flush(); await new Promise(r => setTimeout(r, 30)); } } else { st.place = 'world'; try { render(.001); } catch (e) {} gl.flush(); } frames = sum = slow = 0; running = true; }),
  snap(f) { snapF = f; },
  camera(o) { Object.assign(shot, { dist: 1, pitch: .06, f: 1, roll: 0, look: [0, .2, 0], shift: [0, 0], yaw: 0, spin: 0, aper: 1, focus: 0, w: 1.6 }, o); if (st.place === 'room') shot.yaw = clamp(shot.yaw, -.5, .5); },
  unwind() { const n = Math.round(st.pitch / TAU) * TAU; if (!n) return; st.pitch -= n; st.pitchTo -= n; if (cam.pitch) cam.pitch[0] -= n; },
  place(o) { for (const k in o) { if (k === 'look') ['lx', 'ly', 'lz'].forEach((q, i) => cam[q] = [o.look[i], 0]); else if (k === 'dist') cam.dist = [o.dist * st.base, 0]; else if (k === 'f') cam.f = [o.f * FOV, 0]; else if (cam[k]) cam[k] = [o[k], 0]; if (k === 'yaw') { st.yaw = o.yaw; st.yawV = 0; } } },
  cut(w) { st.wipe = w ? 1 : 0; st.wantCut = true; World.cutTaa(); if (st.adv) settle(); }, adventure() { let k = -1; try { k = +(localStorage.getItem(LK) ?? -1); } catch (e) {} if (mode === 'auto' && k > lv && k < LV.length) { if (!weak) try { localStorage.setItem(LK, k - 1); } catch (e) {} level(weak ? k : Math.min(k, lv + 1)); needSize = true; } else if (mode === 'auto' && lv < (batt ? 4 : 3)) { level(batt ? 4 : 3); needSize = true; } calib = 3.8; want = -1; late = 0; rest = 3; ft.length = 0; },
  silk(l) { silks = l; }, gene(m) { genes = genes.filter(g => g.m !== m); genes.push({ m, t: 0 }); }, pace, GROW, wake() { if (st.wake < 90 && st.waking < 0) st.waking = 0; },
  start(hold) { genes = []; st.beam = [0, 0, 1, 0]; st.beamK = 0; st.wake = 0; st.waking = -1; st.nap = 0; st.emb = [0, 0, 0, 0]; st.orb = [0, 0, 0, 0]; st.started = true; st.growing = true; st.hold = !!hold; st.grow = st.growT = st.born = 0; st.star = 0; st.lightW = 0; st.intro = 0; },
  prepare() { if (phone) return; [FORMS.text, FORMS.heart, FORMS.snow, FORMS.n3, FORMS.n2, FORMS.n1, FORMS.rose, FORMS.globe].forEach((f, i) => setTimeout(() => { try { shapeTex(f); } catch (e) {} }, 400 + i * 260)); },
  init(c) {
    canvas = c; gl = c.getContext('webgl2', { alpha: false, depth: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return false;
    { const x = gl.getExtension('WEBGL_debug_renderer_info'), r = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; weak = /intel|uhd|iris|swiftshader|basic render|vega 8|radeon\(tm\) graphics/i.test(r) && !/arc/i.test(r); gpuExt = window.NOQ ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2'); level(mode === 'high' ? 0 : mode === 'fast' ? (phone || !weak ? 3 : 5) : phone ? (window.LITE ? 6 : 3) : weak ? 4 : 1); } // 打开网页前就选好的画质，在这里生效
    try { initGL(); } catch (e) { console.error(e); return false; }
    resize(); let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(resize, 80); });
    c.addEventListener('webglcontextlost', e => e.preventDefault()); c.addEventListener('webglcontextrestored', () => { initGL(); resize(); });
    requestAnimationFrame(t => { last = t; frame(t); }); return true;
  }
};
})();
