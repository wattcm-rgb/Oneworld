// Grows a planet: drifting plates, mountains, erosion, rivers, winds and rain.
(function (root) {
const W = root.W, { clamp, lerp, smooth } = W;

W.STAR = [
  { n: 'white', c: [1, .97, .94] }, { n: 'gold', c: [1, .92, .78] }, { n: 'amber', c: [1, .84, .64] }, { n: 'blue-white', c: [.88, .94, 1] }
];
// the pigment that plants settled on: [lush, dry]
W.LEAF = [
  { n: 'green', w: 10, a: [.040, .105, .028], b: [.25, .235, .085] },
  { n: 'crimson', w: 1.6, a: [.24, .035, .045], b: [.42, .20, .12] },
  { n: 'violet', w: 1.4, a: [.13, .055, .21], b: [.33, .22, .32] },
  { n: 'teal', w: 1.8, a: [.02, .15, .14], b: [.22, .32, .27] },
  { n: 'gold', w: 1.4, a: [.30, .19, .03], b: [.46, .36, .15] }
];

W.makeParams = function (word) {
  const r = new W.Rng(W.hash('world:' + word)), p = {};
  p.word = word; p.seed = W.hash('seed:' + word);
  p.plates = r.ri(9, 15); p.ocean = r.r(.56, .76); p.tilt = r.r(6, 34); p.warm = r.r(-3.5, 4.5);
  p.star = r.w([[0, 4], [1, 4], [2, 2], [3, 2]]); p.leaf = r.w(W.LEAF.map((l, i) => [i, l.w]));
  p.ring = r.p(.3) ? { a: r.r(1.38, 1.6), b: r.r(1.9, 2.4), h: r.f(), t: r.f() } : null;
  p.moons = r.w([[0, 1.5], [1, 5], [2, 3], [3, 1]]); p.moon = [];
  for (let i = 0; i < p.moons; i++) p.moon.push({ d: 3.1 + i * 1.5 + r.r(0, .7), r: r.r(.07, .2) / (1 + i * .3), a: r.f() * 6.283, i: r.r(-.35, .35), tone: r.r(.55, 1), hue: r.f(), month: Math.round(r.r(11, 24) * (1 + i * 1.3)) });
  p.year = r.ri(190, 560); p.day = r.ri(17, 34); p.radius = Math.round(r.r(5200, 7400) / 10) * 10;
  p.age = +(r.r(3.4, 5.6)).toFixed(2);
  return p;
};

W.makePlanet = function (word, onStep, opt = {}) {
  const P = W.makeParams(word), rng = new W.Rng(P.seed), S = W.sphere(6), S7 = W.sphere(7), N = S.N, pos = S.pos, nb = S.nb;
  const noise = W.Noise(P.seed ^ 77), look = S.table(96);
  if (onStep) onStep({ t: 'params', p: P });

  // ---- plates -------------------------------------------------------------
  const K = P.plates, plate = new Int8Array(N).fill(-1), fbmA = new Float32Array(N);
  for (let i = 0; i < N; i++) fbmA[i] = noise.fbm(pos[i * 3] + 9, pos[i * 3 + 1], pos[i * 3 + 2], 5, 2.1);
  const seeds = []; while (seeds.length < K) { const d = rng.dir(); if (seeds.every(s => s[0] * d[0] + s[1] * d[1] + s[2] * d[2] < .84)) seeds.push(d); else if (rng.p(.02)) seeds.push(d); }
  const bias = seeds.map(() => rng.r(-.16, .16));
  for (let i = 0; i < N; i++) { let b = -9; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], wx = noise(x * 2.3, y * 2.3, z * 2.3) * .28 + fbmA[i] * .12, wy = noise(x * 2.3 + 31, y * 2.3, z * 2.3) * .28, wz = noise(x * 2.3, y * 2.3 + 57, z * 2.3) * .28; for (let k = 0; k < K; k++) { const s = seeds[k], d = s[0] * (x + wx) + s[1] * (y + wy) + s[2] * (z + wz) + bias[k]; if (d > b) { b = d; plate[i] = k; } } }
  // one great continent (sometimes two) to begin with
  const cs = [rng.dir()]; if (rng.p(.4)) { let d; do d = rng.dir(); while (d[0] * cs[0][0] + d[1] * cs[0][1] + d[2] * cs[0][2] > -.2); cs.push(d); }
  const cv = new Float32Array(N); for (let i = 0; i < N; i++) { let m = -1; cs.forEach((c, k) => { m = Math.max(m, c[0] * pos[i * 3] + c[1] * pos[i * 3 + 1] + c[2] * pos[i * 3 + 2] - k * .22); }); cv[i] = m * .62 + fbmA[i] * 1.15; }
  const thr = Float32Array.from(cv).sort()[Math.floor(N * (1 - (1 - P.ocean) * 1.12))];
  const H = [], TY = [], AG = [], rot = [], om = [];
  for (let k = 0; k < K; k++) {
    H.push(new Float32Array(N)); TY.push(new Uint8Array(N)); AG.push(new Float32Array(N)); rot.push([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    // push away from the first continent, plus a wander
    const s = seeds[k], c = cs[0], out = [c[1] * s[2] - c[2] * s[1], c[2] * s[0] - c[0] * s[2], c[0] * s[1] - c[1] * s[0]], d = rng.dir(), v = rng.r(.011, .024);
    om.push([(out[0] * .9 + d[0] * .75) * v, (out[1] * .9 + d[1] * .75) * v, (out[2] * .9 + d[2] * .75) * v]);
  }
  for (let i = 0; i < N; i++) { const k = plate[i], c = cv[i] > thr; TY[k][i] = c ? 2 : 1; H[k][i] = c ? .25 + W.pow((cv[i] - thr), .7) * .9 : 0; AG[k][i] = c ? 0 : 30 + 50 * Math.abs(fbmA[i]) * 2; }
  const owner = Int8Array.from(plate), own2 = new Int8Array(N), trench = new Uint8Array(N), ring = new Int8Array(N), oh = new Float32Array(N), volc = new Float32Array(N), otype = new Uint8Array(N);
  const hot = [...Array(rng.ri(3, 6))].map(() => rng.dir());
  const STEPS = opt.steps || 84, dt = 6, snaps = [], loc = new Int32Array(N), q = new Int32Array(N);
  const rotate = (R, w) => { const a = W.hyp(w[0], w[1], w[2]); if (a < 1e-9) return R; const x = w[0] / a, y = w[1] / a, z = w[2] / a, c = W.cos(a), s = W.sin(a), t = 1 - c, m = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c], o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(m[i * 3] * R[j] + m[i * 3 + 1] * R[3 + j] + m[i * 3 + 2] * R[6 + j]); return o; };
  const elev = (ty, h, ag) => ty === 2 ? h : Math.max(h, -(2.3 + .34 * Math.sqrt(Math.min(ag, 95))));
  // plates only need testing near where they were last seen
  const near = Array.from({ length: K }, () => new Uint8Array(N));
  for (let st = 0; st < STEPS; st++) {
    if (st === Math.floor(STEPS * .5)) for (let k = 0; k < K; k++) if (rng.p(.5)) { const d = rng.dir(), v = rng.r(.008, .02); om[k] = d.map((x, i) => x * v + om[k][i] * .35); }
    for (let k = 0; k < K; k++) { rot[k] = rotate(rot[k], om[k]); near[k].fill(0); }
    for (let i = 0; i < N; i++) { const k = owner[i], M = near[k]; if (M[i] > 1) continue; M[i] = 2; for (let j = 0; j < 6; j++) { const a = nb[i * 6 + j]; if (!M[a]) M[a] = 1; for (let l = 0; l < 6; l++) { const b = nb[a * 6 + l]; if (!M[b]) M[b] = 1; } } }
    trench.fill(0); const hit = new Float32Array(K * K);
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let bk = -1, bl = -1, bs = -1e9;
      for (let k = 0; k < K; k++) {
        if (!near[k][i]) continue; const R = rot[k], l = look(R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z);
        if (!TY[k][l]) continue; const sc = TY[k][l] === 2 ? 1000 + H[k][l] * 10 - k * .01 : 500 - AG[k][l] - k * .01;
        if (bk < 0) { bk = k; bl = l; bs = sc; continue; }
        // two plates want this spot: one goes under
        let wk = bk, wl = bl, lk = k, ll = l; if (sc > bs) { wk = k; wl = l; lk = bk; ll = bl; bk = k; bl = l; bs = sc; }
        if (TY[wk][wl] === 2 && TY[lk][ll] === 2) { H[wk][wl] += .34 + Math.max(0, H[lk][ll]) * .22; hit[wk * K + lk]++; if (!trench[i]) trench[i] = 2; } else trench[i] = TY[wk][wl] === 2 ? 1 : 3;
        TY[lk][ll] = 0;
      }
      if (bk < 0) { // a gap opened: fresh sea floor
        let k = owner[i]; if (rng.p(.5)) k = owner[nb[i * 6 + rng.i(6)]]; const R = rot[k]; bk = k; bl = look(R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z); TY[k][bl] = 1; H[k][bl] = -99; AG[k][bl] = 0;
      }
      own2[i] = bk; loc[i] = bl;
    }
    owner.set(own2);
    for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) { const n = hit[a * K + b]; if (n) { const f = Math.min(.3, n * .004); for (let j = 0; j < 3; j++) { const m = (om[a][j] + om[b][j]) / 2; om[a][j] = lerp(om[a][j], m, f); om[b][j] = lerp(om[b][j], m, f); } } }
    // volcanic arcs rise a little way in from each trench
    ring.fill(-1); let qh = 0, qt = 0; for (let i = 0; i < N; i++) if (trench[i]) { ring[i] = 0; q[qt++] = i; }
    while (qh < qt) { const i = q[qh++], r = ring[i]; if (r >= 5) continue; for (let j = 0; j < 6; j++) { const a = nb[i * 6 + j]; if (ring[a] < 0 && owner[a] === owner[i]) { ring[a] = r + 1; trench[a] = trench[i]; q[qt++] = a; } } }
    const prof = [.03, .10, .15, .11, .06, .02];
    for (let i = 0; i < N; i++) {
      const k = owner[i], l = loc[i], T = TY[k], h = H[k]; volc[i] *= .9;
      if (ring[i] >= 0) {
        const u = prof[ring[i]] * clamp(.75 + fbmA[l] * 2.4, 0, 1.8);
        if (T[l] === 2) { h[l] += u * (trench[i] === 2 ? .55 : 1); if (trench[i] !== 2) volc[i] += u * 3; }
        else if (trench[i] === 3 && ring[i] > 0 && ring[i] < 3 && fbmA[l] > .13) { if (h[l] < -50) h[l] = elev(1, -99, AG[k][l]); h[l] += u * 3.6; volc[i] += u * 3; if (h[l] > .1) { T[l] = 2; } }
      }
      if (T[l] === 2 && h[l] > -.5 && AG[k][l] > 0) h[l] -= .012; if (T[l] === 2 && h[l] > .3) h[l] -= (h[l] - .3) * (h[l] > 2.5 ? .05 : .021); if (h[l] > 7) h[l] = 7;
      if (T[l] === 1) AG[k][l] += dt;
    }
    hot.forEach(d => { const c = look(d[0], d[1], d[2]); for (let j = -1; j < 6; j++) { const i = j < 0 ? c : nb[c * 6 + j], k = owner[i], l = loc[i]; if (j >= 0 && !rng.p(.35)) continue; if (H[k][l] < -50) H[k][l] = elev(1, -99, AG[k][l]); H[k][l] += TY[k][l] === 2 ? .1 : j < 0 ? 2.6 : .9; if (H[k][l] > 2.4) H[k][l] = 2.4; if (H[k][l] > -.3) TY[k][l] = 2; volc[i] += .8; } });
    for (let i = 0; i < N; i++) { const k = owner[i], l = loc[i]; otype[i] = TY[k][l]; oh[i] = elev(TY[k][l], H[k][l], AG[k][l]) + fbmA[l] * (TY[k][l] === 2 ? .5 : .35); }
    // soften continental margins into shelves
    const sm = Float32Array.from(oh); for (let it = 0; it < 2; it++) { const src = it ? Float32Array.from(sm) : oh; for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < 6; j++) s += src[nb[i * 6 + j]]; sm[i] = src[i] * .5 + s / 12; } }
    snaps.push(sm); if (onStep && st % 2 === 0) onStep({ t: 'snap', i: st / 2, of: STEPS / 2, h: sm });
  }
  // sea level: whatever gives this world its share of ocean
  let h6 = snaps[STEPS - 1]; const sorted = Float32Array.from(h6).sort(), sea = sorted[Math.floor(N * P.ocean)];
  h6 = h6.map(x => x - sea);
  if (onStep) onStep({ t: 'sea', sea });

  // ---- finer grid, erosion and rivers ----------------------------------------
  const M = S7.N, p7 = S7.pos, n7 = S7.nb, h = new Float32Array(M), up = (src, n0) => { const o = new Float32Array(M); o.set(src); for (let i = N; i < M; i++) o[i] = (o[S7.mid[i * 2]] + o[S7.mid[i * 2 + 1]]) / 2; return o; };
  h.set(up(h6)); const n2 = W.Noise(P.seed ^ 991);
  for (let i = 0; i < M; i++) { const x = p7[i * 3], y = p7[i * 3 + 1], z = p7[i * 3 + 2], e = h[i], hi = smooth(.1, 2.6, e); h[i] = e + n2.fbm(x, y, z, 4, 7) * (.35 + hi * .7) + (hi > 0 ? (n2.ridge(x + 5, y, z, 4, 6) - .45) * hi * 1.7 : 0); if (e > 0 && e < .25 && h[i] < 0) h[i] *= .4; }
  const base = Float32Array.from(h), recv = new Int32Array(M), order = new Int32Array(M), flow = new Float32Array(M), fill = new Float32Array(M), seen = new Uint8Array(M), hp = new Int32Array(M + 1);
  const flood = () => { // priority flood: every land cell learns its way to the sea
    let n = 0, o = 0; seen.fill(0);
    const push = i => { let k = ++n; const v = fill[i]; while (k > 1 && fill[hp[k >> 1]] > v) { hp[k] = hp[k >> 1]; k >>= 1; } hp[k] = i; };
    const pop = () => { const r = hp[1], x = hp[n--], v = fill[x]; let k = 1; for (; ;) { let c = k * 2; if (c > n) break; if (c < n && fill[hp[c + 1]] < fill[hp[c]]) c++; if (fill[hp[c]] >= v) break; hp[k] = hp[c]; k = c; } hp[k] = x; return r; };
    for (let i = 0; i < M; i++) if (h[i] <= 0) { seen[i] = 1; recv[i] = -1; for (let j = 0; j < 6; j++) if (h[n7[i * 6 + j]] > 0) { fill[i] = h[i] = Math.min(h[i], -.001); push(i); break; } }
    while (n) { const i = pop(); if (h[i] > 0) order[o++] = i; for (let j = 0; j < 6; j++) { const a = n7[i * 6 + j]; if (seen[a]) continue; seen[a] = 1; recv[a] = i; fill[a] = Math.max(h[a], fill[i] + 1e-4); push(a); } }
    for (let k = 0; k < o; k++) { const i = order[k]; let b = recv[i], bv = fill[b]; for (let j = 0; j < 6; j++) { const a = n7[i * 6 + j]; if (fill[a] < bv && h[a] > -9 && (h[a] > 0 ? fill[a] < fill[i] : true)) { bv = fill[a]; b = a; } } recv[i] = b; }
    return o;
  };
  let cnt = 0; const IT = 9;
  for (let it = 0; it < IT; it++) {
    cnt = flood(); flow.fill(1); for (let k = cnt - 1; k >= 0; k--) { const i = order[k]; if (h[recv[i]] > 0) flow[recv[i]] += flow[i]; }
    for (let k = 0; k < cnt; k++) { const i = order[k], F = .085 * Math.sqrt(flow[i]); let nh = (h[i] + (base[i] > 0 ? base[i] * .05 : 0) + F * Math.max(0, h[recv[i]])) / (1 + F); h[i] = Math.max(nh, .004); }
    if (it % 3 === 1) { const c = Float32Array.from(h); for (let i = 0; i < M; i++) if (c[i] > 0) { let s = 0; for (let j = 0; j < 6; j++) s += Math.max(0, c[n7[i * 6 + j]]); h[i] = Math.max(.004, c[i] * .82 + s * .03); } }
  }
  cnt = flood();

  // ---- winds, warmth and rain ------------------------------------------------
  const lat = new Float32Array(N), temp = new Float32Array(N), moist = new Float32Array(N).fill(.3), rain = new Float32Array(N), hC = new Float32Array(N);
  for (let i = 0; i < N; i++) { let s = h[i] * 2, w = 2; for (let j = 0; j < 6; j++) { s += h[n7[i * 6 + j]]; w++; } hC[i] = h[i] <= 0 && s > 0 ? h[i] : s / w; lat[i] = W.asin(clamp(pos[i * 3 + 1], -1, 1)) * 57.2958; }
  const dist = new Int16Array(N).fill(-1); { let a = 0, b = 0; for (let i = 0; i < N; i++) if (hC[i] <= 0) { dist[i] = 0; q[b++] = i; } while (a < b) { const i = q[a++]; for (let j = 0; j < 6; j++) { const c = nb[i * 6 + j]; if (dist[c] < 0) { dist[c] = dist[i] + 1; q[b++] = c; } } } }
  const upw = new Float32Array(N * 6), oro = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], L = lat[i], a = Math.abs(L);
    temp[i] = 29.5 + P.warm - 47 * W.pow(Math.abs(y), 2.15) * (1.06 - P.tilt * .0045) - Math.max(0, hC[i]) * 5.6 - (hC[i] > 0 ? smooth(30, 70, a) * Math.min(5, dist[i] * .25) : 0) + noise(x * 3, y * 3, z * 3 + 40) * 2.5;
    // trade winds, westerlies, polar easterlies
    const zon = a < 28 ? -1 : a < 33 ? (a - 30.5) / 2.5 : a < 58 ? 1 : a < 64 ? (61 - a) / 3 : -.8, mer = (a < 30 ? -.45 : a < 60 ? .4 : -.4) * Math.sign(L || 1);
    let ex = z, ez = -x; const el = W.hyp(ex, ez) || 1; ex /= el; ez /= el; const nx = -y * x, ny = 1 - y * y, nz = -y * z, nl = W.hyp(nx, ny, nz) || 1;
    const wx = ex * zon + nx / nl * mer, wy = ny / nl * mer, wz = ez * zon + nz / nl * mer; let s = 0;
    for (let j = 0; j < 6; j++) { const c = nb[i * 6 + j]; let dx = x - pos[c * 3], dy = y - pos[c * 3 + 1], dz = z - pos[c * 3 + 2]; const d = W.hyp(dx, dy, dz) || 1, w = Math.max(0, (dx * wx + dy * wy + dz * wz) / d) + .06; upw[i * 6 + j] = w; s += w; oro[i * 6 + j] = Math.max(0, Math.max(0, hC[i]) - Math.max(0, hC[c])); }
    for (let j = 0; j < 6; j++) upw[i * 6 + j] /= s;
  }
  let m0 = moist, m1 = new Float32Array(N);
  for (let it = 0; it < 70; it++) {
    for (let i = 0; i < N; i++) {
      let m = 0, o = 0; for (let j = 0; j < 6; j++) { const w = upw[i * 6 + j]; m += w * m0[nb[i * 6 + j]]; o += w * oro[i * 6 + j]; }
      const a = Math.abs(lat[i]), belt = .55 + .75 * W.exp(-(a * a) / 130) + .38 * W.exp(-((a - 50) * (a - 50)) / 260) - .33 * W.exp(-((a - 27) * (a - 27)) / 90);
      const rr = clamp(m * (.075 * belt + o * .5), 0, m * .8); rain[i] = rr;
      if (hC[i] <= 0) { const e = clamp(.35 + temp[i] * .03, .12, 1.15); m += (e - m) * .3 - rr; } else m += -rr * .62;
      m1[i] = Math.max(.01, m);
    }
    const t = m0; m0 = m1; m1 = t;
  }
  const mo = new Float32Array(N); { const land = []; for (let i = 0; i < N; i++) if (hC[i] > 0) land.push(rain[i]); land.sort((a, b) => a - b); const md = land[Math.floor(land.length * .5)] || .03; for (let i = 0; i < N; i++) mo[i] = clamp(rain[i] / md * .5 + noise(pos[i * 3] * 5, pos[i * 3 + 1] * 5, pos[i * 3 + 2] * 5) * .09, 0, 1.35); }
  for (let it = 0; it < 2; it++) { const c = Float32Array.from(mo); for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < 6; j++) s += c[nb[i * 6 + j]]; mo[i] = c[i] * .5 + s / 12; } }

  const t7 = up(temp), m7 = up(mo); for (let i = 0; i < M; i++) { t7[i] -= (Math.max(0, h[i]) - Math.max(0, i < N ? hC[i] : (hC[S7.mid[i * 2]] || 0) * .5 + (hC[S7.mid[i * 2 + 1]] || 0) * .5)) * 5; }
  // rivers carry the rain that fell
  flow.fill(0); for (let k = 0; k < cnt; k++) { const i = order[k]; flow[i] = Math.max(0, m7[i] - .12) * (t7[i] > -6 ? 1 : .25); }
  for (let k = cnt - 1; k >= 0; k--) { const i = order[k], r = recv[i]; if (r >= 0) { if (m7[r] < .3) flow[i] *= .985; flow[r] += flow[i]; } }
  const RT = 26, riv = [], don = new Int32Array(M).fill(-1);
  for (let k = 0; k < cnt; k++) { const i = order[k]; if (flow[i] > RT) { riv.push(i, recv[i]); } }
  const river6 = new Float32Array(N); for (let i = 0; i < N; i++) { let f = h[i] > 0 ? flow[i] : 0; for (let j = 0; j < 6; j++) { const a = n7[i * 6 + j]; if (h[a] > 0 && flow[a] > f) f = flow[a]; } river6[i] = f; }
  for (let i = 0; i < M; i++) if (h[i] > 0 && flow[i] > RT * 2) { m7[i] = Math.max(m7[i], Math.min(.62, m7[i] + .22)); }

  // ---- what each cell is like, for the people to come ---------------------------
  const land = new Uint8Array(N), mass = new Int16Array(N).fill(-1), massN = []; for (let i = 0; i < N; i++) land[i] = h[i] > 0 || hC[i] > .04 ? 1 : 0;
  for (let i = 0; i < N; i++) if (land[i] && mass[i] < 0) { let a = 0, b = 0, id = massN.length; mass[i] = id; q[b++] = i; while (a < b) { const c = q[a++]; for (let j = 0; j < 6; j++) { const d = nb[c * 6 + j]; if (land[d] && mass[d] < 0) { mass[d] = id; q[b++] = d; } } } massN.push(b); }
  const ord = massN.map((n, i) => i).sort((a, b) => massN[b] - massN[a]), rk = []; ord.forEach((m, i) => rk[m] = i); for (let i = 0; i < N; i++) if (mass[i] >= 0) mass[i] = rk[mass[i]];
  return { P, S, S7, h7: h, t7, m7, flow7: flow, riv: Int32Array.from(riv), h: hC, temp, moist: mo, lat, dist, river: river6, land, mass, massN: massN.sort((a, b) => b - a), volc, sea };
};
W.biome = (h, t, m) => h <= 0 ? (t < -8 ? 'ice sea' : 'sea') : t < -9 ? 'ice' : h > 2.6 ? 'mountain' : t < 0 ? 'tundra' : m < .17 ? (t > 16 ? 'desert' : 'cold desert') : t < 7 ? (m > .33 ? 'taiga' : 'steppe') : t > 21 ? (m > .72 ? 'rainforest' : m > .36 ? 'savanna' : 'dry scrub') : (m > .42 ? 'forest' : m > .27 ? 'grassland' : 'dry scrub');
})(typeof self !== 'undefined' ? self : globalThis);
