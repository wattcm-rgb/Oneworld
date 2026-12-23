// Speech and song for languages nobody speaks: a small formant synthesiser, plucked strings and drums.
(function (root) {
const W = root.W, SR = 22050;
W.SR = SR;
const VO = { a: [740, 1180, 2500], e: [470, 1950, 2600], i: [290, 2280, 3000], o: [490, 880, 2450], u: [320, 800, 2300], '@': [500, 1450, 2450], y: [290, 1850, 2250], 2: [420, 1580, 2280], E: [620, 1780, 2500], O: [610, 960, 2500] };
// k: v vowel, n nasal/liquid, f fricative, s stop. nf: noise centre, nb: noise width, na: noise level
const CO = { m: ['n', 260, 1050, 2200, .42], n: ['n', 260, 1500, 2500, .42], N: ['n', 270, 2050, 2700, .4], l: ['n', 370, 1200, 2700, .55], r: ['r', 420, 1300, 1750, .6], j: ['n', 300, 2150, 2900, .6], w: ['n', 320, 760, 2250, .55],
  s: ['f', 6300, 2600, .30, 0], S: ['f', 3300, 1500, .34, 0], f: ['f', 5200, 5200, .11, 0], T: ['f', 5800, 4800, .09, 0], x: ['f', 1550, 900, .30, 0], h: ['f', 1200, 1800, .12, 0], L: ['f', 3600, 1900, .24, 0], z: ['f', 6300, 2600, .17, .35], Z: ['f', 3200, 1500, .19, .35], v: ['f', 4200, 4500, .06, .4], D: ['f', 5200, 4500, .05, .4], G: ['f', 1400, 900, .12, .42],
  p: ['s', 900, 1100, .30, 0], t: ['s', 4300, 2400, .34, 0], k: ['s', 1900, 900, .36, 0], q: ['s', 1150, 700, .36, 0], b: ['s', 700, 900, .2, .3], d: ['s', 3600, 2200, .2, .3], g: ['s', 1700, 900, .22, .3], "'": ['s', 500, 500, 0, 0], c: ['a', 6300, 2600, .32, 0], C: ['a', 3300, 1500, .36, 0], J: ['a', 3200, 1500, .2, .3] };
const seg = w => { const o = []; for (const c of w) { if (c === ':') { if (o.length) o[o.length - 1].long = 1; } else if (o.length && o[o.length - 1].c === c && CO[c]) o[o.length - 1].gem = 1; else o.push({ c }); } return o; };

// frames: list of {d seconds, f:[3], av voice, na, nf, nb, f0}
function render(fr, o) {
  let n = 0; for (const f of fr) n += Math.max(1, Math.round(f.d * SR)); const out = new Float32Array(n + 2000), rnd = new W.Rng(o.seed || 7), sc = o.scale || 1; let ph = 0, i = 0;
  const cur = { f: fr[0].f.slice(), av: 0, na: 0, nf: 2000, nb: 1000, f0: fr[0].f0 || o.f0 }, R = [0, 0, 0, 0, 0].map(() => [0, 0, 0, 0, 0]); let nz = [0, 0], nc = [0, 0, 0], lp = 0, tilt = 0, vib = 0, drift = 0;
  const setR = (r, f, b) => { const e = Math.exp(-Math.PI * b / SR), c = 2 * e * Math.cos(2 * Math.PI * Math.min(f, SR * .46) / SR); r[0] = c; r[1] = -e * e; r[2] = 1 - c + e * e; };
  for (const f of fr) {
    const m = Math.max(1, Math.round(f.d * SR)), tf = 1 - Math.exp(-1 / (SR * (f.k || .016))), ta = 1 - Math.exp(-1 / (SR * (f.ka || .007))), t0 = 1 - Math.exp(-1 / (SR * (o.sing ? .035 : .05)));
    for (let k = 0; k < m; k++, i++) {
      if ((i & 31) === 0) { for (let j = 0; j < 3; j++) cur.f[j] += (f.f[j] - cur.f[j]) * Math.min(1, tf * 32); cur.nf = f.nf || cur.nf; cur.nb = f.nb || cur.nb; setR(R[0], cur.f[0] * sc, 70 + cur.f[0] * .03); setR(R[1], cur.f[1] * sc, 90 + cur.f[1] * .015); setR(R[2], cur.f[2] * sc, 150); setR(R[3], 3500 * sc, 260); setR(R[4], 4500 * sc, 400); const e = Math.exp(-Math.PI * cur.nb / SR); nc = [2 * e * Math.cos(2 * Math.PI * Math.min(cur.nf, SR * .45) / SR), -e * e, (1 - e * e) * .9]; drift += (rnd.f() - .5) * .004 - drift * .02; }
      cur.av += (f.av - cur.av) * ta; cur.na += ((f.na || 0) - cur.na) * ta; cur.f0 += ((f.f0 || o.f0) - cur.f0) * t0; vib += 5.4 / SR; const vd = o.sing ? Math.min(1, k / SR / .35) * .012 : .004;
      ph += cur.f0 * (1 + drift + Math.sin(vib * 6.2832) * vd) / SR; if (ph >= 1) ph -= 1;
      // glottal pulse: opens slowly, shuts quickly
      const g = ph < .42 ? .5 * (1 - Math.cos(Math.PI * ph / .42)) : ph < .58 ? Math.cos(Math.PI * .5 * (ph - .42) / .16) : 0, dg = g - tilt; tilt = g; const wn = rnd.f() * 2 - 1; let x = (dg * 5.5 + g * .12 + wn * .012 * g) * cur.av * (f.trill ? .45 + .55 * Math.cos(k / SR * 6.2832 * 27) : 1) + wn * (f.asp || 0) * .12;
      for (let j = 0; j < 5; j++) { const r = R[j], y = r[2] * x + r[0] * r[3] + r[1] * r[4]; r[4] = r[3]; r[3] = y; x = y; }
      const y = nc[2] * wn * cur.na + nc[0] * nz[0] + nc[1] * nz[1]; nz[1] = nz[0]; nz[0] = y; out[i] = x * 1.5 + y * .55;
    }
  } for (let k = i - 1; k > 0; k--) out[k] -= .56 * out[k - 1]; return out.subarray(0, i);
}
// timing: words -> frames. notes, when given, is one {hz, d} per vowel.
function frames(words, o, notes) {
  const fr = [], sp = o.speed || 1; let vi = 0, tot = 0; for (const w of words) for (const s of seg(w)) if (VO[s.c]) tot++; let done = 0;
  const f0 = p => o.f0 * (1.12 - .26 * p + (o.lift || 0) * Math.max(0, p - .8) * 2);
  words.forEach((w, wi) => {
    const g = seg(w), vs = g.map((s, i) => VO[s.c] ? i : -1).filter(i => i >= 0), st = vs[o.stress === 0 ? 0 : Math.max(0, vs.length + (o.stress || -2))];
    g.forEach((s, i) => {
      const nx = g.slice(i + 1).find(q => VO[q.c]), pv = g.slice(0, i).reverse().find(q => VO[q.c]), tv = nx ? VO[nx.c] : pv ? VO[pv.c] : VO.a, P = done / Math.max(1, tot), base = notes ? (notes[Math.min(vi, notes.length - 1)] || notes[0]).hz : f0(P);
      if (VO[s.c]) { const q = notes && notes[Math.min(vi, notes.length - 1)]; const cons = q ? .1 : 0; const d = q ? Math.max(.09, q.d - cons) : (i === st ? .13 : .085) * (s.long ? 1.6 : 1) / sp * (wi === words.length - 1 && i === vs[vs.length - 1] ? 1.5 : 1); fr.push({ d: d * .8, f: VO[s.c], av: i === st || q ? 1 : .78, f0: q ? q.hz : base * (i === st ? 1.1 : 1) }); fr.push({ d: d * .2, f: VO[s.c], av: q ? .8 : .7, f0: q ? q.hz : base }); vi++; done++; return; }
      const c = CO[s.c]; if (!c) return; const ge = s.gem ? 1.7 : 1, q = notes ? .75 : 1;
      if (c[0] === 'n') fr.push({ d: .062 * ge * q / sp, f: [c[1], c[2], c[3]], av: c[4], f0: base });
      else if (c[0] === 'r') fr.push({ d: (s.gem ? .13 : .055) * q / sp, f: [c[1], c[2], c[3]], av: c[4], trill: 1, f0: base });
      else if (c[0] === 'f') fr.push({ d: (s.c === 'h' ? .05 : .092) * ge * q / sp, f: tv, av: c[4], na: c[3], nf: c[1], nb: c[2], f0: base, ka: .012 });
      else { fr.push({ d: (c[0] === 'a' ? .045 : .055) * ge * q / sp, f: tv, av: c[4] * .28, na: 0, f0: base * .95, ka: .004 }); fr.push({ d: c[0] === 'a' ? .07 * q : .013, f: tv, av: c[4] * .5, na: c[3] * (c[0] === 'a' ? .8 : 1.3), nf: c[1], nb: c[2], f0: base, ka: .0015 }); if (!c[4] && c[0] === 's' && s.c !== "'") fr.push({ d: .018, f: tv, av: .12, asp: 1, f0: base }); }
    });
    if (!notes) fr.push({ d: (wi === words.length - 1 ? .12 : .028) / sp, f: [500, 1450, 2450], av: 0, f0: f0(done / Math.max(1, tot)), ka: .02 });
  });
  fr.push({ d: .1, f: [500, 1450, 2450], av: 0, f0: o.f0 * .8, ka: .03 }); return fr;
}
const norm = (x, p = .8) => { let m = 1e-6; for (const v of x) { const a = Math.abs(v); if (a > m) m = a; } for (let i = 0; i < x.length; i++) x[i] *= p / m; return x; };
const body = x => { // level out quiet sounds, add a little warmth and a small room
  norm(x, 1); let e = 0; const a = 1 - Math.exp(-1 / (SR * .004)), r = 1 - Math.exp(-1 / (SR * .09)); for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); e += (v - e) * (v > e ? a : r); x[i] = Math.tanh(x[i] / Math.pow(e + .06, .62) * 1.15); }
  const o = new Float32Array(x.length + SR * .3); o.set(x); for (const [d, g] of [[.013, .16], [.029, .12], [.047, .09], [.083, .06], [.131, .035]]) { const k = Math.round(d * SR); for (let i = 0; i < x.length; i++) o[i + k] += x[i] * g; } return norm(o, .92); };
W.speak = (L, words, o = {}) => { const q = Object.assign({ f0: o.sex === 'f' ? 196 : 112, scale: o.sex === 'f' ? 1.15 : 1, stress: L.stress, speed: .9 }, o), fr = frames(words, q), a = render(fr, q), b = render(fr, Object.assign({}, q, { seed: 23, scale: q.scale * 1.012 })); for (let i = 0; i < a.length; i++) a[i] += (b[i - 90] || 0) * .3; return body(a); };

// ---- instruments ---------------------------------------------------------------
const pluck = (out, at, hz, g, o) => { const n = Math.floor(SR / hz), b = new Float32Array(n), r = new W.Rng(at + 3), len = Math.min(out.length - at, SR * (o.len || 1.8)) | 0; let p = 0; for (let i = 0; i < n; i++) { const x = r.f() * 2 - 1; p += (x - p) * (o.bright || .5); b[i] = p; } let k = 0, z = 0; const fr = SR / hz - n; for (let i = 0; i < len; i++) { const j = (k + 1) % n, y = b[k] * (1 - fr) + b[j] * fr; const v = (b[k] + b[j]) * .5 * (o.dec || .996); b[k] = v; out[at + i] += y * g; k = j; } };
const bell = (out, at, hz, g, o) => { const len = Math.min(out.length - at, SR * 2.4) | 0, pr = [1, 2.76, 5.4, 8.9]; for (let i = 0; i < len; i++) { const t = i / SR; let s = 0; for (let k = 0; k < 4; k++) if (hz * pr[k] < SR * .45) s += Math.sin(6.2832 * hz * pr[k] * t) * Math.exp(-t * (1.6 + k * 2.4)) / (k + 1); out[at + i] += s * g * .5 * Math.min(1, i / 40); } };
const flute = (out, at, hz, g, o) => { const len = Math.min(out.length - at, SR * (o.d || .5)) | 0, r = new W.Rng(at); let lp = 0; for (let i = 0; i < len; i++) { const t = i / SR, e = Math.min(1, t / .06) * Math.min(1, (len - i) / (SR * .08)), v = 1 + Math.sin(t * 33) * .004; lp += (r.f() * 2 - 1 - lp) * .3; const p = 6.2832 * hz * v * t; out[at + i] += (Math.sin(p) + .28 * Math.sin(2 * p) + .1 * Math.sin(3 * p) + lp * .22) * e * g * .5; } };
const drum = (out, at, g, hz, nz) => { const len = Math.min(out.length - at, SR * .45) | 0, r = new W.Rng(at + 9); let lp = 0; for (let i = 0; i < len; i++) { const t = i / SR; lp += (r.f() * 2 - 1 - lp) * .5; out[at + i] += (Math.sin(6.2832 * (hz * t + hz * .35 * (1 - Math.exp(-t * 28)) / 9)) * Math.exp(-t * 11) + lp * nz * Math.exp(-t * 55)) * g; } };
const room = (x, wet) => { const L = new Float32Array(x.length), R = new Float32Array(x.length), comb = (o, d, g) => { const b = new Float32Array(d); let k = 0, l = 0; for (let i = 0; i < x.length; i++) { const y = b[k]; l += (y - l) * .45; b[k] = x[i] + l * g; o[i] += y * .25; if (++k === d) k = 0; } }, ap = (o, d) => { const b = new Float32Array(d); let k = 0; for (let i = 0; i < o.length; i++) { const y = b[k], v = o[i] + y * .5; b[k] = v; o[i] = y - v * .5; if (++k === d) k = 0; } }; [1117, 1277, 1423, 1557].forEach(d => comb(L, d, .84)); [1153, 1303, 1459, 1601].forEach(d => comb(R, d, .84)); [225, 341].forEach(d => { ap(L, d); ap(R, d + 17); }); for (let i = 0; i < x.length; i++) { L[i] = x[i] + L[i] * wet; R[i] = x[i] + R[i] * wet; } return [L, R]; };
W.MODES = [[0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 7, 9], [0, 1, 4, 5, 7, 8, 11], [0, 3, 5, 7, 10], [0, 1.5, 3.5, 5, 7, 8.5, 10.5], [0, 2, 4, 6, 7, 9, 11]];
W.MODE_NOTE = ['a seven-note scale, grave and even', 'five notes, with no half steps', 'a seven-note scale with two narrow turns', 'five notes, dark at the bottom', 'a scale with quarter tones that no piano has', 'a seven-note scale with a raised fourth'];

W.song = function (H, cuId) {
  const cu = H.cultures[cuId], Lg = H.langs[cu.lang], r = new W.Rng(W.hash('song' + cuId, H.pl.P.seed)), mode = W.MODES[cu.mode], verse = r.pick(W.VERSES), beat = .52 / cu.tempo, root = 196 * Math.pow(2, r.ri(-4, 3) / 12), hz = d => { const o = Math.floor(d / mode.length), k = d - o * mode.length; return root * Math.pow(2, o + mode[k] / 12); };
  const lines = verse.map(v => { const s = W.sentence(H.langs, cu.lang, v[0]); return { s, en: v[1], words: s.map(x => x.w) }; }), bpb = r.pick([3, 4, 4, 5, 6]), sung = [], intro = bpb * 2; let t = intro * beat, d = r.ri(2, 4); const motif = [...Array(5)].map(() => r.pick([-1, 1, 1, 2, -2, 0]));
  lines.forEach((l, i) => { let n = 0; for (const w of l.words) for (const s of seg(w)) if (VO[s.c]) n++; l.t = t; const notes = []; let tot = 0; for (let k = 0; k < n; k++) { const last = k === n - 1; let len = last ? 2.5 : r.w([[1, 5], [.5, 2.4], [1.5, 1.6], [2, .8]]); d = W.clamp(d + motif[(k + i) % 5] * (r.p(.75) ? 1 : -1), -1, mode.length + 3); if (last) d = i === lines.length - 1 ? 0 : i % 2 ? 2 : 4 % mode.length; notes.push({ hz: hz(d), d: len * beat }); tot += len; } l.notes = notes; const bars = Math.ceil((tot + 1) / bpb); l.dur = bars * bpb * beat; t += l.dur; });
  const end = t + bpb * 2 * beat, N = Math.round((end + 1.5) * SR), dry = new Float32Array(N), band = new Float32Array(N), fem = r.p(.55), add = (src, at, g) => { at = Math.round(at * SR); for (let i = 0; i < src.length && at + i < N; i++) dry[at + i] += src[i] * g; };
  const voices = [[1, 1, .8]]; if (r.p(.7)) voices.push([.5, 1, .34]); if (r.p(.5)) voices.push([1.004, 1.07, .4]);
  lines.forEach((l, i) => voices.forEach(([m, s, g], k) => { if (k && i < 2 && r.p(.6)) return; const f = fem ? 2 : 1, nt = l.notes.map(q => ({ hz: q.hz * m * (f === 2 && q.hz < 230 ? 1.0 : 1), d: q.d })); const x = render(frames(l.words, { f0: 200, stress: Lg.stress }, nt), { f0: nt[0].hz, scale: (fem ? 1.14 : 1) * s, sing: 1, seed: 11 + k }); add(norm(body(x), .62), l.t + k * .012, g); }));
  const inst = [pluck, bell, flute][cu.arch % 3], io = [{ dec: .9965, bright: .45, len: 2 }, {}, { d: beat * .9 }][cu.arch % 3], pat = [...Array(bpb * 2)].map((_, i) => i % bpb === 0 ? 0 : r.p(.7) ? r.pick([2, 4, 3, 5, 7]) % (mode.length + 1) : null), dp = [...Array(bpb * 2)].map((_, i) => i === 0 ? 1 : r.p(.42) ? .55 : 0), hz2 = r.ri(62, 95);
  for (let k = 0; k * beat / 2 < end - .3; k++) { const at = Math.round(k * beat / 2 * SR), p = pat[k % pat.length], fade = k * beat / 2 > end - bpb * beat ? .5 : 1; if (p !== null) inst(band, at, hz(p) * (inst === pluck ? .5 : 1), .3 * fade, io); if (k >= bpb * 2 && dp[k % dp.length]) drum(band, at, .5 * dp[k % dp.length] * fade, k % 2 ? hz2 * 1.7 : hz2, k % 2 ? .5 : .15); }
  let a = 0, b = 0; for (let i = 0; i < N; i++) { const tt = i / SR, e = Math.min(1, tt / 2) * Math.min(1, (N - i) / SR / 2); band[i] += (Math.sin(6.2832 * root / 2 * tt) + .4 * Math.sin(6.2832 * root * .7505 * tt)) * .03 * e; dry[i] += band[i] * .34; } norm(dry, .7); const [L, R] = room(dry, .5); let m = .001; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < N; i++) { L[i] *= .85 / m; R[i] *= .85 / m; } return { L, R, lines, dur: N / SR, inst: ['plucked strings', 'bells', 'a flute'][cu.arch % 3], mode: W.MODE_NOTE[cu.mode], bpb };
};
W.chime = (hz, kind = 0) => { const x = new Float32Array(SR * 2.4); (kind ? bell : pluck)(x, 0, hz, .5, { dec: .997, bright: .35, len: 2.3 }); return norm(x, .5); };
})(typeof self !== 'undefined' ? self : globalThis);
