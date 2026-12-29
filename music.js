/* 圣诞音乐：公有领域旋律，乐器和编曲全部用代码合成。
   钟琴、竖琴、弦乐、人声合唱、雪橇铃、低音，会随着段落慢慢变丰富。 */
window.Music = (() => {
'use strict';
let ac, master, dry, wet, musicBus, sfxBus, on = false, timer, song = 0, evs = [], idx = 0, t0 = 0, endT = 0, pass = 0;
const hits = [], beats = []; let bank = {}, sr = 44100, rs = 7, booms = [];
const rnd = () => { rs = rs * 16807 % 2147483647; return rs / 2147483647; }, TAU = Math.PI * 2, hz = m => 440 * Math.pow(2, (m - 69) / 12);
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const note = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const CH = { C: [48, 55, 60, 64, 67], G: [43, 55, 59, 62, 67], F: [41, 53, 57, 60, 65], Am: [45, 57, 60, 64, 69], D: [50, 57, 62, 66, 69], E: [40, 56, 59, 64, 68], Dm: [50, 57, 62, 65, 69], Gm: [43, 55, 58, 62, 67], GmF: [41, 55, 58, 62, 67], Eb: [39, 55, 58, 63, 67], D7: [38, 54, 57, 60, 66], Cm: [36, 55, 60, 63, 67] };
// 音符写法：音名:拍数；R 是休止
const SONGS = [
  { name: '铃儿响叮当', spb: .40, bar: 4, tr: 2, mel:
    'G4:1 E5:1 D5:1 C5:1 G4:3 G4:.5 G4:.5 G4:1 E5:1 D5:1 C5:1 A4:4 A4:1 F5:1 E5:1 D5:1 B4:4 G5:1 G5:1 F5:1 D5:1 E5:4 ' +
    'G4:1 E5:1 D5:1 C5:1 G4:4 G4:1 E5:1 D5:1 C5:1 A4:3 A4:1 A4:1 F5:1 E5:1 D5:1 G5:1 G5:1 G5:1 G5:1 A5:1 G5:1 F5:1 D5:1 C5:2 G5:2 ' +
    'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 ' +
    'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4',
    ch: 'C C C F F G G C C C C F F G G C C C C C F C D G C C C C F C G C' },
  { name: '钟声颂歌', spb: .335, bar: 3, tr: 0, mel:
    'Bb4:1 A4:.5 Bb4:.5 G4:1 '.repeat(8) + 'D5:1 C5:.5 D5:.5 Bb4:1 '.repeat(4) + 'G5:1 G5:.5 G5:.5 F5:.5 Eb5:.5 D5:1 D5:.5 D5:.5 C5:.5 Bb4:.5 C5:1 C5:.5 C5:.5 D5:.5 C5:.5 G4:1 G4:.5 G4:.5 G4:1 '.repeat(2) +
    'D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 Bb4:.5 C5:1 Bb4:2 '.repeat(2) + 'Bb4:1 A4:.5 Bb4:.5 G4:1 '.repeat(4) + 'G4:3 G5:3',
    ch: 'Gm Gm Gm Gm Gm GmF Eb D7 Gm GmF Eb D7 Cm Gm Cm Gm Cm Gm Cm Gm D7 Gm D7 Gm Gm GmF Eb D7 Gm Gm' },
  { name: '平安夜', spb: .62, bar: 3, tr: -2, soft: true, mel:
    'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 ' +
    'A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6',
    ch: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
  { name: '祝你圣诞快乐', spb: .37, bar: 3, tr: 0, mel:
    'R:2 G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 ' +
    'C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:3',
    ch: 'C C F D G E Am G C C G D G C G G C' }
];

/* ---------- 乐器采样：开场前算好，播放时几乎不占资源 ---------- */
function buffer(sec, ch, fill) { const b = ac.createBuffer(ch, Math.ceil(sec * sr), sr); for (let c = 0; c < ch; c++) fill(b.getChannelData(c), c); return b; }
const additive = (f, parts, sec, noise = 0) => buffer(sec, 1, d => {
  for (const [r, a, dec] of parts) { const w = TAU * f * r / sr; if (f * r > sr * .45) continue; const k = Math.exp(-1 / (dec * sr)); let e = a; for (let i = 0; i < d.length; i++) { d[i] += Math.sin(w * i) * e; e *= k; } }
  for (let i = 0; i < noise * sr; i++) d[i] += (rnd() * 2 - 1) * .10 * (1 - i / (noise * sr)); const a = .0015 * sr, z = .05 * sr; for (let i = 0; i < a; i++) d[i] *= i / a; for (let i = 0; i < z; i++) d[d.length - 1 - i] *= i / z;
});
function ensemble(f, sec, voices, formants) { // 弦乐或合唱：多个略微走音的声部叠加
  return buffer(sec, 2, (d, c) => {
    for (let v = 0; v < voices; v++) { const det = Math.pow(2, ((v / (voices - 1) - .5) * 17 + (c ? 2.5 : -2.5)) / 1200), vr = 4.6 + rnd() * 1.1, vp = rnd() * TAU; let ph = rnd(); const base = f * det / sr;
      for (let i = 0; i < d.length; i++) { const st = base * (1 + .0032 * Math.sin(TAU * vr * i / sr + vp)); ph += st; if (ph >= 1) ph -= 1; let s = 2 * ph - 1; if (ph < st) { const t = ph / st; s -= t + t - t * t - 1; } else if (ph > 1 - st) { const t = (ph - 1) / st; s -= t * t + t + t + 1; } d[i] += s; } }
    if (formants) { const src = d.slice(); d.fill(0); for (const [fr, bw, g] of formants) { const w = TAU * fr / sr, al = Math.sin(w) * bw / fr / 2, a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const x = src[i], y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] += y * g; } } }
    else { const k = 1 - Math.exp(-TAU * Math.min(2600, 700 + f * 3) / sr); let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += (d[i] - a) * k; b += (a - b) * k; d[i] = b; } }
    let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] /= m || 1;
  });
}
const MAKE = {
  bell: f => additive(f, [[1, .62, .95], [2, .20, .6], [3.01, .10, .3], [4.02, .12, .18], [6.3, .05, .07], [1.002, .22, 1.3]], 3, .004),
  glock: f => additive(f, [[1, .55, 1.1], [2.756, .24, .5], [5.404, .10, .2], [8.93, .04, .08]], 3.2, .002),
  harp: f => buffer(2.6, 1, d => { const n = Math.round(sr / f - .5), q = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { p = p * .55 + (rnd() * 2 - 1) * .45; q[i] = p; } const g = Math.pow(.001, 1 / (f * 2.4)); for (let i = 0, j = 0; i < d.length; i++) { const k = (j + 1) % n; d[i] = q[j]; q[j] = (q[j] * .5 + q[k] * .5) * g; j = k; } const z = .1 * sr; for (let i = 0; i < z; i++) d[d.length - 1 - i] *= i / z; }),
  strings: f => ensemble(f, 5, 6), choir: f => ensemble(f, 5, 5, [[620, 110, 1], [1060, 130, .5], [2600, 220, .16], [350, 120, .35]]),
  bass: f => additive(f, [[1, .7, .7], [2, .28, .45], [3, .12, .25], [4, .05, .12]], 2, .003)
};
const RATE = { bell: 4, glock: 4, harp: 4, strings: 4, choir: 4, bass: 5 };
function sample(kind, midi) { const st = RATE[kind], base = Math.round(midi / st) * st, k = kind + base; return [bank[k] || (bank[k] = MAKE[kind](hz(base))), Math.pow(2, (midi - base) / 12) * (kind === 'harp' ? hz(base) * (Math.round(sr / hz(base) - .5) + .5) / sr : 1)]; }
function noiseBuf(kind) {
  if (bank[kind]) return bank[kind];
  if (kind === 'sleigh') return bank[kind] = buffer(.34, 1, d => { const fs = [4210, 5380, 6470, 7650, 8890, 10240]; for (const t of [0, .013, .029]) for (const f of fs) { const w = TAU * f * (1 + (rnd() - .5) * .03) / sr, o = Math.floor(t * sr), k = Math.exp(-1 / ((.03 + rnd() * .05) * sr)); let e = .16 * (1 - t * 14); for (let i = o; i < d.length; i++) { d[i] += Math.sin(w * i) * e * (.6 + .4 * rnd()); e *= k; } } });
  if (kind === 'noise') return bank[kind] = buffer(2.5, 1, d => { for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; });
  // 烟花是一层一层合成的：胸口能感到的低频、空气的爆鸣、山谷里的回声
  if (kind === 'mortar') return bank[kind] = buffer(.7, 1, d => { let a = 0, b = 0, ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; ph += TAU * (46 + 62 * Math.exp(-t * 26)) / sr; const k = 1 - Math.exp(-TAU * (180 + 500 * Math.exp(-t * 18)) / sr); a += ((rnd() * 2 - 1) - a) * k; b += (a - b) * k; d[i] = (Math.sin(ph) * .8 * Math.exp(-t * 13) + b * 2.2 * Math.exp(-t * 15)) * Math.min(1, t / .006) * Math.min(1, (.7 - t) / .1); } });
  if (kind.startsWith('burst')) { const v = +kind[5], echo = [[.23, .30], [.41, .19], [.66, .12], [1.02, .07]]; return bank[kind] = buffer(3.6, 2, (d, c) => { const n = d.length, x = new Float32Array(n); let a = 0, b = 0, r = 0, r2 = 0, ph = 0, md = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = rnd() * 2 - 1, k = 1 - Math.exp(-TAU * (150 + 1500 * Math.exp(-t * (8 + v * 2))) / sr); a += (w - a) * k; b += (a - b) * k; const q = 1 - Math.exp(-TAU * 95 / sr); r += (w - r) * q; r2 += (r - r2) * q; md += ((rnd() * 2 - 1) - md) * .0006; ph += TAU * (31 + 34 * Math.exp(-t * 11) + v * 2) / sr;
      x[i] = Math.sin(ph) * .75 * Math.exp(-t * 5.2) * Math.min(1, t / .010) + b * 1.75 * Math.exp(-t * (5 + v)) * Math.min(1, t / .005) + r2 * 5.5 * (1 - Math.exp(-t * 16)) * Math.exp(-t * 1.55) * (1 + md * 14); }
    let lp = 0; for (let i = 0; i < n; i++) d[i] = x[i]; echo.forEach(([s, g], e) => { const o = Math.floor((s + (c ? .031 : 0) + v * .027) * sr), kk = 1 - Math.exp(-TAU * (420 - e * 70) / sr); lp = 0; for (let i = o; i < n; i++) { lp += (x[i - o] - lp) * kk; d[i] += lp * g; } }); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * .9) * .8 * Math.min(1, (n - i) / (sr * .5)); }); }
  if (kind.startsWith('sizzle')) return bank[kind] = buffer(2.6, 2, d => { for (let g = 0; g < 210; g++) { const u = rnd(), t0 = .05 + 2.2 * Math.pow(u, .75), o = Math.floor(t0 * sr), am = Math.pow(rnd(), 2.6) * Math.min(1, t0 / .35) * Math.pow(1 - t0 / 2.5, 1.2), tau = (.0012 + rnd() * .004) * sr, k = .25 + rnd() * .4; let lp = 0; for (let i = 0; i < tau * 6 && o + i < d.length; i++) { lp += ((rnd() * 2 - 1) - lp) * k; d[o + i] += lp * am * Math.exp(-i / tau) * Math.min(1, i / 12); } } });
  if (kind === 'crackle') return bank[kind] = buffer(1.8, 2, d => { for (let n = 0; n < 130; n++) { const o = Math.floor(Math.pow(rnd(), .8) * 1.7 * sr), a = (.2 + rnd() * .8) * (1 - o / d.length), l = Math.floor((.001 + rnd() * .004) * sr); for (let i = 0; i < l && o + i < d.length; i++) d[o + i] += (rnd() * 2 - 1) * a * (1 - i / l); } });
}
function setup(ctx) {
  ac = ctx; sr = ac.sampleRate; master = ac.createGain(); master.gain.value = .82; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .22; master.connect(lim).connect(ac.destination);
  dry = ac.createGain(); dry.connect(master); musicBus = ac.createGain(); musicBus.gain.value = .95; musicBus.connect(dry); sfxBus = ac.createGain(); sfxBus.gain.value = .75; sfxBus.connect(dry);
  const rev = ac.createConvolver(); rev.buffer = buffer(3.6, 2, d => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length, k = .62 * Math.pow(1 - t, 1.6) + .05; lp += ((rnd() * 2 - 1) - lp) * k; d[i] = lp * Math.pow(1 - t, 2.7) * Math.min(1, i / (sr * .012)); } });
  wet = ac.createGain(); wet.gain.value = .85; wet.connect(rev).connect(master);
}
function play(buf, rate, t, vol, o = {}) {
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.buffer = buf; s.playbackRate.value = rate; if (p) p.pan.value = o.pan || 0;
  if (o.dur) { const a = o.att || .02, r = o.rel || .4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, Math.max(t + a, t + o.dur)); g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + o.dur) + r); s.start(t); s.stop(Math.max(t + a, t + o.dur) + r + .05); } else { g.gain.value = vol; s.start(t); }
  let n = s; if (o.filter) { const f = ac.createBiquadFilter(); f.type = o.filter[0]; f.frequency.setValueAtTime(o.filter[1], t); if (o.filter[2]) f.frequency.exponentialRampToValueAtTime(o.filter[2], t + (o.filter[3] || 1)); f.Q.value = o.q || .8; n = n.connect(f); }
  n = n.connect(g); if (p) n = n.connect(p); n.connect(o.sfx ? sfxBus : musicBus); if (o.rev) { const w = ac.createGain(); w.gain.value = o.rev; n.connect(w).connect(wet); }
}
const inst = (kind, m, t, vol, o) => { const [b, r] = sample(kind, m); play(b, r, t, vol, o); };

/* ---------- 编曲 ---------- */
function arrange(s, p) { // p：第几遍，越往后越丰富
  const E = [], tr = s.tr || 0, add = (b, f) => E.push([b, f]); let b = 0; const rich = p > 0;
  for (const tk of s.mel.trim().split(/\s+/)) {
    const [n, l] = tk.split(':'), len = +l, at = b; b += len; if (n === 'R') continue; const m = note(n) + tr;
    add(at, t => { hits.push(t); inst('bell', m + 12, t, .30, { rev: .5, pan: .08 }); inst('glock', m + 24, t, rich ? .085 : .045, { rev: .6, pan: .3 });
      if (rich) { inst('strings', m, t, .075, { dur: len * s.spb * .92, att: .06, rel: .25, rev: .35, pan: -.2 }); if (!s.soft && len >= 1) inst('harp', m, t, .12, { rev: .3 }); if (s.soft && len >= 1) inst('choir', m, t, .085, { dur: len * s.spb, att: .16, rel: .5, rev: .6 }); } });
  }
  const chords = s.ch.split(' '); chords.forEach((c, i) => { const at = i * s.bar, v = CH[c].map(x => x + tr), L = s.bar * s.spb, big = i / chords.length > .5;
    add(at, t => { beats.push(t); inst('bass', v[0] < 40 ? v[0] + 12 : v[0], t, .34, { rev: .12 }); v.slice(1, 4).forEach((m, k) => inst('strings', m, t, (rich ? .07 : .05), { dur: L * .94, att: s.soft ? .5 : .22, rel: .6, rev: .5, pan: (k - 1) * .5 }));
      if (rich || s.soft) v.slice(2, 5).forEach((m, k) => inst('choir', m, t, rich ? .055 : .035, { dur: L * .95, att: .3, rel: .7, rev: .8, pan: (1 - k) * .6 }));
      if (rich && big && i % 4 === 0) { play(noiseBuf('noise'), 1, t, .035, { dur: .1, att: .005, rel: 2, filter: ['highpass', 6500], rev: .5 }); } });
    const arp = s.bar === 4 ? [1, 3, 2, 4, 3, 2, 4, 3] : [1, 2, 3, 4, 3, 2]; arp.forEach((k, j) => add(at + j / 2, t => inst('harp', v[k] + (s.soft ? 0 : 12), t, j % 2 ? .085 : .12, { rev: .35, pan: -.35 + j * .1 })));
    if (!s.soft) { for (let j = 0; j < s.bar * 2; j++) add(at + j / 2, t => { play(noiseBuf('sleigh'), .96 + rnd() * .08, t, (j % 2 ? .10 : .19) * (rich ? 1.1 : .75), { pan: -.25, rev: .15 }); if (j % 2 === 0) beats.push(t); }); if (s.bar === 4) for (const j of [1, 3]) add(at + j, t => inst('bass', v[0] < 40 ? v[0] + 19 : v[0] + 7, t, .17, {})); }
    else add(at, t => { if (rich) play(noiseBuf('sleigh'), .8, t, .07, { rev: .5, pan: .3 }); }); });
  if (rich && !s.soft) add(chords.length * s.bar - s.bar, t => gliss(t, .06, false));
  E.sort((x, y) => x[0] - y[0]); return [E, Math.max(b, chords.length * s.bar)];
}
function gliss(t, v = .08, up = true, sfx) { const sc = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98]; (up ? sc : sc.slice().reverse()).forEach((m, i) => inst('glock', m, t + i * .045, v, { rev: .7, pan: -.6 + i * .1, sfx })); }
function load(p) { const s = SONGS[song]; pass = p; const [e, len] = arrange(s, p); evs = e; idx = 0; endT = t0 + len * s.spb; }
function tick() {
  const now = ac.currentTime, spb = () => SONGS[song].spb; if (t0 < now - 1.5) { const d = now + .1 - (t0 + (evs[idx] ? evs[idx][0] : 0) * spb()); if (d > 0) { t0 += d; endT += d; } }
  while (idx < evs.length && t0 + evs[idx][0] * spb() < now + .45) { evs[idx][1](Math.max(now, t0 + evs[idx][0] * spb())); idx++; }
  if (idx >= evs.length && endT < now + .45) { t0 = endT + (pass ? .9 : 0); if (pass) { song = (song + 1) % SONGS.length; api.onSong(SONGS[song].name); load(0); } else load(1); }
}
const api = {
  onSong() {}, get on() { return on; }, get name() { return SONGS[song].name; }, songs: SONGS.map(s => s.name),
  // 趁她还没点开始，先把乐器算好
  prepare() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A || ac) return; try { setup(new A()); } catch (e) { return; }
    const todo = []; for (let m = 72; m <= 96; m += 4) todo.push(['bell', m]); for (let m = 72; m <= 108; m += 4) todo.push(['glock', m]); for (let m = 48; m <= 84; m += 4) todo.push(['harp', m]); for (let m = 52; m <= 84; m += 4) todo.push(['strings', m]); for (let m = 56; m <= 76; m += 4) todo.push(['choir', m]); for (let m = 40; m <= 60; m += 5) todo.push(['bass', m]);
    const go = () => { const n = todo.shift(); if (!n) return; sample(n[0], n[1]); setTimeout(go, 12); }; setTimeout(go, 200); noiseBuf('sleigh'); noiseBuf('noise'); noiseBuf('mortar'); [0, 1, 2].forEach(i => setTimeout(() => { noiseBuf('burst' + i); noiseBuf('sizzle' + i); }, 500 + i * 260));
  },
  start(delay = .2) { if (!ac) api.prepare(); if (!ac) return; ac.resume(); on = true; t0 = ac.currentTime + delay; load(0); clearInterval(timer); timer = setInterval(tick, 90); api.onSong(SONGS[song].name); },
  toggle() { if (!on) { master.gain.setTargetAtTime(.82, ac.currentTime, .1); api.start(.1); } else { on = false; clearInterval(timer); master.gain.setTargetAtTime(0, ac.currentTime, .25); hits.length = beats.length = 0; } return on; },
  next() { if (!ac) return; song = (song + 1) % SONGS.length; if (on) { musicBus.gain.cancelScheduledValues(0); musicBus.gain.setTargetAtTime(0, ac.currentTime, .12); musicBus.gain.setTargetAtTime(.95, ac.currentTime + .75, .08); t0 = ac.currentTime + .8; load(0); } api.onSong(SONGS[song].name); },
  // 画面跟着音乐跳动：返回这一帧刚响过的音
  poll() { if (!ac || !on) return [0, 0]; const n = ac.currentTime; let h = 0, b = 0; while (hits.length && hits[0] <= n) { hits.shift(); h = 1; } while (beats.length && beats[0] <= n) { beats.shift(); b = 1; } hits.sort((x, y) => x - y); beats.sort((x, y) => x - y); return [h, b]; },
  // 舞会：从《铃儿响叮当》的某一拍开始，返回每个音的时间，画面跟着它走
  now() { return ac && on && ac.state === 'running' ? ac.currentTime : performance.now() / 1000; },
  party(from = 32, beats = 96, lead = 3.4) { const s = SONGS[0], notes = []; let b = 0; for (const tk of s.mel.trim().split(/\s+/)) { const [n, l] = tk.split(':'); if (n !== 'R' && b >= from && b < from + beats) notes.push({ b: b - from, m: note(n), l: +l }); b += +l; } const live = ac && on && ac.state === 'running', at = api.now() + lead; if (live) { song = 0; pass = 1; const [e] = arrange(s, 1); evs = e.filter(q => q[0] >= from && q[0] < from + beats).map(([q, f]) => [q - from, f]); idx = 0; t0 = at; endT = at + beats * s.spb + 2; hits.length = 0; const g = musicBus.gain; g.cancelScheduledValues(0); g.setTargetAtTime(0, ac.currentTime, .12); g.setTargetAtTime(1.05, at - .25, .05); api.onSong(s.name); } return { t0: at, spb: s.spb, notes, beats }; },
  endParty() { if (ac && on) { musicBus.gain.cancelScheduledValues(0); musicBus.gain.setTargetAtTime(.95, ac.currentTime, .2); } },
  bellNote(i) { if (ac && on) { const m = [76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76][i % 11] + 12, t = ac.currentTime + .01; inst('bell', m, t, .34, { rev: .7, sfx: true }); inst('glock', m + 12, t, .10, { rev: .8, sfx: true }); } },
  duck(v) { if (ac) musicBus.gain.setTargetAtTime(v, ac.currentTime, .4); },
  // 手机上换页后，要碰一下屏幕才有声音：没有声音时先不排队，免得一下子全响
  shy: false, wake() { if (ac && on && ac.state !== 'running' && !document.hidden) ac.resume(); },
  sfx(kind, k = 1, pan = 0) {
    if (!ac || !on || this.shy && ac.state !== 'running') return; const t = ac.currentTime + .005, N = noiseBuf('noise');
    if (kind === 'chime') gliss(t, .07 * k, true, true);
    else if (kind === 'grow') { // 圣诞树长一截，就响一个音，越长越高
      const sc = [60, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103], i = Math.max(0, Math.min(sc.length - 1, k | 0)); inst('harp', sc[i], t, .15, { rev: .7, sfx: true, pan }); inst('glock', sc[i] + (i < 9 ? 12 : 0), t + .03, .055, { rev: .8, sfx: true, pan: -pan }); if (i % 4 === 0) inst('harp', sc[i] - 12, t, .11, { rev: .7, sfx: true }); }
    else if (kind === 'falling') [103, 100, 98, 96, 93, 91, 88, 86, 84, 81, 79, 76].forEach((m, i) => inst('glock', m, t + i * .105, .03 + i * .003, { rev: .85, sfx: true, pan: -.7 + i * .06 }));
    else if (kind === 'fall') gliss(t, .06 * k, false, true);
    else if (kind === 'whoosh') play(N, .7, t, .17 * k, { dur: .3, att: .3, rel: 1.0, filter: ['lowpass', 260, 1300, .8], q: .3, rev: .6, sfx: true, pan });
    else if (kind === 'suck') play(N, .6, t, .13 * k, { dur: .85, att: .8, rel: .2, filter: ['lowpass', 220, 900, 1], q: .3, rev: .5, sfx: true });
    else if (kind === 'up') { play(noiseBuf('mortar'), .92 + rnd() * .16, t, .30 * k, { rev: .35, sfx: true, pan }); play(N, .5, t + .05, .022 * k, { dur: .5, att: .3, rel: .5, filter: ['lowpass', 500, 1100, .8], q: .2, rev: .4, sfx: true, pan }); }
    else if (kind === 'boom') { // 远处的烟花：低沉、柔和，带山谷回声；连着放时自动变轻
      booms = booms.filter(x => t - x < .9); const soft = 1 / (1 + booms.length * .45); booms.push(t); const v = Math.floor(rnd() * 3), at = t + .10 + rnd() * .10, near = Math.min(1, .55 + k * .5);
      play(noiseBuf('burst' + v), .86 + rnd() * .24, at, .62 * Math.min(1.1, k) * soft, { rev: .30, sfx: true, pan: pan * .7, filter: ['lowpass', 2600 * near, 900, 1.2], q: .3 }); play(noiseBuf('sizzle' + v), .9 + rnd() * .2, at + .28, .11 * k * soft, { rev: .5, sfx: true, pan: pan * .8, filter: ['lowpass', 5200], q: .3 }); }
    else if (kind === 'bells') for (let i = 0; i < 30; i++) { const u = i / 30, a = Math.sin(u * Math.PI) * k; play(noiseBuf('sleigh'), .94 + rnd() * .1, t + i * .27, (i % 2 ? .13 : .26) * a, { pan: -.8 + 1.6 * u, rev: .5, sfx: true }); if (i % 8 === 0) inst('glock', [84, 88, 91, 96][i / 8], t + i * .27, .05 * a, { pan: -.8 + 1.6 * u, rev: .8, sfx: true }); }
    else if (kind === 'crackle') for (let i = 0; i < 1 + rnd() * 3; i++) play(N, .8 + rnd() * .9, t + rnd() * .22, (.06 + .16 * rnd() * rnd()) * k, { dur: .004, att: .001, rel: .02 + rnd() * .03, filter: ['bandpass', 900 + rnd() * 2600], q: 1.2, rev: .15, sfx: true, pan: (rnd() - .5) * .5 });
    else if (kind === 'purr') for (let i = 0; i < 40; i++) play(N, .34, t + i * .042, .11 * k * Math.sin((i + .5) / 40 * Math.PI) * (i % 20 < 17 ? 1 : .2), { dur: .014, att: .008, rel: .03, filter: ['lowpass', 240, 180, .03], q: 1, rev: .08, sfx: true });
    else if (kind === 'pour') for (let i = 0; i < 9; i++) play(N, .9 + rnd() * .2, t + i * .075, .035 * k, { dur: .07, att: .03, rel: .06, filter: ['bandpass', 620 + i * 70, 760 + i * 80, .06], q: 3, rev: .12, sfx: true });
    else if (kind === 'fire') play(N, .32, t, .13 * k, { dur: 1.6, att: .9, rel: 1.4, filter: ['lowpass', 210, 300, 2], q: .4, rev: .2, sfx: true });
    else if (kind === 'sled') play(N, .8 + k * .3, t, .045 * k, { dur: .30, att: .12, rel: .30, filter: ['bandpass', 700 + 900 * k, 900 + 1100 * k, .4], q: .5, rev: .25, sfx: true, pan });
    else if (kind === 'skate') play(N, 1.1, t, .030 * k, { dur: .22, att: .22, rel: .5, filter: ['bandpass', 2300, 3400, .7], q: .8, rev: .7, sfx: true, pan });
    else if (kind === 'wipe') play(N, 1.3, t, .035 * k, { dur: .05, att: .04, rel: .14, filter: ['bandpass', 1500 + rnd() * 900], q: 1.4, rev: .25, sfx: true, pan });
    else if (kind === 'train') { for (const [d, l] of [[0, .32], [.5, .8]]) for (const [f, v] of [[466, .030], [587, .026], [698, .022]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .97, t + d); o.frequency.linearRampToValueAtTime(f, t + d + .09); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v * k, t + d + .07); g.gain.setValueAtTime(v * k, t + d + l); g.gain.linearRampToValueAtTime(0, t + d + l + .28); o.connect(g).connect(sfxBus); g.connect(wet); o.start(t + d); o.stop(t + d + l + .35); } for (let i = 0; i < 22; i++) play(N, .55, t + 1.5 + i * .19, (i % 4 ? .028 : .05) * k * Math.sin((i + 1) / 23 * Math.PI), { dur: .02, att: .015, rel: .09, filter: ['lowpass', 900, 380, .1], q: .5, rev: .3, sfx: true }); }
    else if (kind === 'lift') { gliss(t, .05 * k, true, true); play(N, .5, t, .10 * k, { dur: .9, att: .7, rel: 1.4, filter: ['lowpass', 260, 700, 1.5], q: .3, rev: .6, sfx: true }); }
    else if (kind === 'catch') { const n = [79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103, 105][Math.max(0, pan - 1) % 12]; inst('glock', n, t, .11 * k, { rev: .4, sfx: true }); inst('glock', n + 12, t + .05, .05 * k, { rev: .5, sfx: true }); }
    else if (kind === 'pop') play(N, 1.2, t, .16 * k, { dur: .015, att: .003, rel: .09, filter: ['bandpass', 700, 1500, .06], q: .9, rev: .25, sfx: true, pan });
    else if (kind === 'throw') play(N, 1, t, .07 * k, { dur: .08, att: .07, rel: .16, filter: ['bandpass', 600, 1700, .2], q: .7, rev: .2, sfx: true, pan });
    else if (kind === 'splat') { play(N, .7, t, .26 * k, { dur: .02, att: .004, rel: .14, filter: ['lowpass', 1500, 500, .15], q: .4, rev: .2, sfx: true, pan }); play(N, 1.3, t + .03, .05 * k, { dur: .05, att: .02, rel: .22, filter: ['bandpass', 2600], q: .7, rev: .3, sfx: true, pan }); }
    else if (kind === 'step') { const r = .85 + rnd() * .3; play(N, .75 * r, t, .075 * k, { dur: .03, att: .012, rel: .09, filter: ['lowpass', 900 * r, 480, .1], q: .4, rev: .06, sfx: true, pan }); play(N, 1.2 * r, t + .025, .022 * k, { dur: .04, att: .02, rel: .07, filter: ['bandpass', 2500 * r], q: .8, rev: .05, sfx: true, pan }); }
    else if (kind === 'talkM' || kind === 'talkZ') { const b = kind === 'talkM' ? 86 : 74; for (let i = 0; i < 3; i++) inst('glock', b + [0, 4, 2, 7, 5][Math.floor(rnd() * 5)], t + i * .075, .035 * k, { rev: .25, sfx: true }); }
    else if (kind === 'star') { [84, 88, 91, 96, 100, 103].forEach((m, i) => { inst('glock', m, t + i * .085, .10 * k, { rev: .7, sfx: true }); inst('harp', m - 12, t + i * .085, .09 * k, { rev: .7, sfx: true }); }); inst('glock', 108, t + .62, .06 * k, { rev: .9, sfx: true }); }
    else if (kind === 'gliss') for (let i = 0; i < 30; i++) inst('harp', [60, 62, 64, 67, 69][i % 5] + 12 * Math.floor(i / 5), t + Math.pow(i / 30, .8) * 4.6, (.04 + .06 * i / 30) * k, { rev: .7, sfx: true, pan: -.7 + 1.4 * i / 30 });
    else if (kind === 'kiss') { play(N, 1.6, t, .06 * k, { dur: .02, att: .015, rel: .035, filter: ['bandpass', 1900, 3200, .05], q: 2.4, rev: .3, sfx: true }); inst('harp', 79, t + .12, .10 * k, { rev: .7, sfx: true }); inst('harp', 84, t + .22, .10 * k, { rev: .7, sfx: true }); inst('harp', 88, t + .32, .10 * k, { rev: .8, sfx: true }); }
    else if (kind === 'woof') { play(N, .75, t, .20 * k, { dur: .03, att: .008, rel: .09, filter: ['bandpass', 640, 380, .08], q: 2.2, rev: .1, sfx: true }); inst('glock', 57, t, .02 * k, { rev: .1, sfx: true }); }
    else if (kind === 'thud') play(N, .5, t, .10 * k, { dur: .02, att: .005, rel: .10, filter: ['lowpass', 420], q: .3, rev: .1, sfx: true });
    else if (kind === 'miss') { inst('glock', 63, t, .10 * k, { rev: .3, sfx: true }); inst('glock', 58, t + .13, .10 * k, { rev: .3, sfx: true }); }
    else if (kind === 'stamp') { play(N, .45, t, .34 * k, { dur: .02, att: .004, rel: .11, filter: ['lowpass', 520], q: .4, rev: .15, sfx: true }); inst('glock', 88, t + .16, .09 * k, { rev: .6, sfx: true }); inst('glock', 95, t + .26, .09 * k, { rev: .7, sfx: true }); }
    else if (kind === 'paper') for (let i = 0; i < 4; i++) play(N, 1.1 + rnd() * .5, t + i * .07 + rnd() * .03, .05 * k, { dur: .03, att: .02, rel: .06, filter: ['bandpass', 2200 + rnd() * 1800], q: .7, rev: .15, sfx: true });
    else if (kind === 'squeak') { inst('glock', 91, t, .09 * k, { rev: .5, sfx: true }); inst('glock', 96, t + .10, .10 * k, { rev: .5, sfx: true }); inst('glock', 103, t + .20, .08 * k, { rev: .6, sfx: true }); }
    else if (kind === 'shutter') for (const d of [0, .09]) play(N, 1.4, t + d, .10 * k, { dur: .008, att: .002, rel: .03, filter: ['bandpass', 1900], q: .8, rev: .08, sfx: true });
    else if (kind === 'tick') inst('glock', 96, t, .12 * k, { rev: .4, sfx: true });
    else if (kind === 'heart') for (const [d, v] of [[0, .7], [.24, .5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(72, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + .18); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v * k, t + d + .012); g.gain.exponentialRampToValueAtTime(.001, t + d + .3); o.connect(g).connect(sfxBus); o.start(t + d); o.stop(t + d + .35); }
  },
  // 供测试：离线渲染一首
  async renderSfx(list, sec) { const save = [ac, master, dry, wet, musicBus, sfxBus, bank, sr, on, booms]; bank = {}; booms = []; const o = new OfflineAudioContext(2, sec * 44100, 44100); setup(o); on = true; const real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime'); let fake = 0; Object.defineProperty(o, 'currentTime', { get: () => fake, configurable: true }); for (const [t, k, v, p] of list) { fake = t; this.sfx(k, v, p || 0); } delete o.currentTime; const r = await o.startRendering(); [ac, master, dry, wet, musicBus, sfxBus, bank, sr, on, booms] = save; return r; },
  async render(i, p, sec) { const save = [ac, master, dry, wet, musicBus, sfxBus, bank, sr]; bank = {}; const o = new OfflineAudioContext(2, sec * 44100, 44100); setup(o); const s = SONGS[i], [e, len] = arrange(s, p); for (const [b, f] of e) if (b * s.spb < sec) f(.05 + b * s.spb); const r = await o.startRendering(); hits.length = beats.length = 0; [ac, master, dry, wet, musicBus, sfxBus, bank, sr] = save; return [r, len, len * s.spb, s.ch.split(' ').length * s.bar]; }
};
document.addEventListener('visibilitychange', () => { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); });
return api;
})();
