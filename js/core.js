// Shared foundations: seeded randomness, noise, and the geodesic sphere grid.
// Everything hangs off one global, W, so the same files run in the page, in a worker and in Node.
(function (root) {
const W = root.W = root.W || {};
const fr = Math.fround;
// Browsers may differ in the last digit of sin, exp and friends, and a drifting planet magnifies that
// into a different coastline. These use only + - * / and sqrt, which every phone must do identically.
const PI2 = 6.283185307179586, LN2 = .6931471805599453;
const sin0 = x => { x -= PI2 * Math.floor(x / PI2 + .5); if (x > PI2 / 4) x = PI2 / 2 - x; else if (x < -PI2 / 4) x = -PI2 / 2 - x; const q = x * x; return x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800)))))); };
const exp0 = x => { if (x < -700) return 0; const k = Math.floor(x / LN2 + .5), r = x - k * LN2; let t = 1, s = 1; for (let i = 1; i < 16; i++) { t *= r / i; s += t; } let p = 1, b = k < 0 ? .5 : 2, n = k < 0 ? -k : k; while (n) { if (n & 1) p *= b; b *= b; n >>= 1; } return s * p; };
const log0 = x => { if (x <= 0) return -1e300; let k = 0; while (x > 1.5) { x *= .5; k++; } while (x < .75) { x *= 2; k--; } const y = (x - 1) / (x + 1), q = y * y; let t = y, s = 0; for (let i = 1; i < 40; i += 2) { s += t / i; t *= q; } return 2 * s + k * LN2; };
const atan0 = x => { let n = 1, sg = 1; if (x < 0) { x = -x; sg = -1; } let inv = 0; if (x > 1) { x = 1 / x; inv = 1; } for (let i = 0; i < 3; i++) { x = x / (1 + Math.sqrt(1 + x * x)); n *= 2; } const q = x * x; let t = x, s = 0; for (let i = 1; i < 26; i += 2) { s += t / i; t *= -q; } s *= n; return sg * (inv ? PI2 / 4 - s : s); };
W.sin = x => fr(sin0(x)); W.cos = x => fr(sin0(x + PI2 / 4)); W.exp = x => fr(exp0(x)); W.log = x => fr(log0(x)); W.pow = (a, b) => a <= 0 ? 0 : fr(exp0(b * log0(a)));
W.asin = x => x >= 1 ? PI2 / 4 : x <= -1 ? -PI2 / 4 : fr(atan0(x / Math.sqrt(1 - x * x))); W.acos = x => PI2 / 4 - W.asin(x);
W.hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
W.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
W.lerp = (a, b, t) => a + (b - a) * t;
W.smooth = (a, b, x) => { x = W.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

W.normWord = s => String(s).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 40);
W.hash = function (s, h = 2166136261) {
  s = String(s);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ h >>> 16) >>> 0;
};
class Rng {
  constructor(seed) { this.s = (typeof seed === 'number' ? seed : W.hash(seed)) >>> 0; this.f(); this.f(); }
  f() { this.s = this.s + 0x6D2B79F5 | 0; let t = Math.imul(this.s ^ this.s >>> 15, 1 | this.s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  r(a, b) { return a + (b - a) * this.f(); }
  i(n) { return Math.floor(this.f() * n); }
  ri(a, b) { return a + Math.floor(this.f() * (b - a + 1)); }
  p(x) { return this.f() < x; }
  pick(a) { return a[Math.floor(this.f() * a.length)]; }
  g() { let s = 0; for (let i = 0; i < 6; i++) s += this.f(); return (s - 3) * 1.414; }
  w(items, weight) { let t = 0; const ws = items.map((x, i) => { const v = Math.max(0, weight ? weight(x, i) : x[1]); t += v; return v; }); let r = this.f() * t; for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return weight ? items[i] : items[i][0]; } return weight ? items[items.length - 1] : items[items.length - 1][0]; }
  shuf(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = this.i(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  dir() { let x, y, z, d; do { x = this.r(-1, 1); y = this.r(-1, 1); z = this.r(-1, 1); d = x * x + y * y + z * z; } while (d > 1 || d < 0.01); d = Math.sqrt(d); return [x / d, y / d, z / d]; }
}
W.Rng = Rng;

// 3D gradient noise, range about -1..1
W.Noise = function (seed) {
  const r = new Rng(seed), P = new Uint8Array(512), G = new Float32Array(768);
  const a = r.shuf([...Array(256).keys()]);
  for (let i = 0; i < 256; i++) { P[i] = P[i + 256] = a[i]; const d = r.dir(); G[i * 3] = d[0]; G[i * 3 + 1] = d[1]; G[i * 3 + 2] = d[2]; }
  const n3 = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); x -= xi; y -= yi; z -= zi;
    const X = xi & 255, Y = yi & 255, Z = zi & 255;
    const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
    const g = (h, a, b, c) => { h *= 3; return G[h] * a + G[h + 1] * b + G[h + 2] * c; };
    const A = P[X] + Y, B = P[X + 1] + Y, AA = P[A & 511 ? A & 255 : 0] + Z, AB = P[(A + 1) & 255] + Z, BA = P[B & 255] + Z, BB = P[(B + 1) & 255] + Z;
    const l = (t, a, b) => a + t * (b - a);
    return 1.5 * l(w, l(v, l(u, g(P[AA & 255], x, y, z), g(P[BA & 255], x - 1, y, z)), l(u, g(P[AB & 255], x, y - 1, z), g(P[BB & 255], x - 1, y - 1, z))),
      l(v, l(u, g(P[(AA + 1) & 255], x, y, z - 1), g(P[(BA + 1) & 255], x - 1, y, z - 1)), l(u, g(P[(AB + 1) & 255], x, y - 1, z - 1), g(P[(BB + 1) & 255], x - 1, y - 1, z - 1))));
  };
  n3.fbm = (x, y, z, o, f = 1) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * n3(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
  n3.ridge = (x, y, z, o, f = 1) => { let s = 0, a = 0.5, w = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(n3(x * f, y * f, z * f)); v *= v; s += a * v * w; w = W.clamp(v * 1.4, 0, 1); a *= 0.5; f *= 2.07; } return s; };
  return n3;
};

// Icosphere. Vertices of a coarse level are the first vertices of every finer one.
W.sphere = function (L) {
  const N = 10 * (1 << 2 * L) + 2, pos = new Float32Array(N * 3), t = (1 + Math.sqrt(5)) / 2, k = 1 / W.hyp(1, t);
  [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].forEach((v, i) => { pos[i * 3] = v[0] * k; pos[i * 3 + 1] = v[1] * k; pos[i * 3 + 2] = v[2] * k; });
  let tri = Uint32Array.from([0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]);
  let n = 12; const levels = [{ n: 12, nb: nbrs(12, tri) }], mid = new Uint32Array(N * 2);
  for (let l = 1; l <= L; l++) {
    const E = tri.length / 2, cap = 1 << (32 - Math.clz32(E * 2 - 1)), hk = new Float64Array(cap).fill(-1), hv = new Uint32Array(cap), out = new Uint32Array(tri.length * 4);
    const m = (a, b) => {
      if (a > b) { const q = a; a = b; b = q; }
      const key = a * N + b; let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & (cap - 1);
      while (hk[h] >= 0) { if (hk[h] === key) return hv[h]; h = (h + 1) & (cap - 1); }
      hk[h] = key; hv[h] = n; let x = pos[a * 3] + pos[b * 3], y = pos[a * 3 + 1] + pos[b * 3 + 1], z = pos[a * 3 + 2] + pos[b * 3 + 2]; const d = 1 / Math.sqrt(x * x + y * y + z * z);
      pos[n * 3] = x * d; pos[n * 3 + 1] = y * d; pos[n * 3 + 2] = z * d; mid[n * 2] = a; mid[n * 2 + 1] = b; return n++;
    };
    for (let i = 0, o = 0; i < tri.length; i += 3) {
      const a = tri[i], b = tri[i + 1], c = tri[i + 2], ab = m(a, b), bc = m(b, c), ca = m(c, a);
      out[o++] = a; out[o++] = ab; out[o++] = ca; out[o++] = b; out[o++] = bc; out[o++] = ab; out[o++] = c; out[o++] = ca; out[o++] = bc; out[o++] = ab; out[o++] = bc; out[o++] = ca;
    }
    tri = out; levels.push({ n, nb: nbrs(n, tri) });
  }
  // six slots per vertex; the twelve five-sided vertices repeat their first neighbour
  function nbrs(n, tri) {
    const nb = new Uint32Array(n * 6), c = new Uint8Array(n);
    for (let i = 0; i < tri.length; i += 3) for (let j = 0; j < 3; j++) { const a = tri[i + j]; nb[a * 6 + c[a]++] = tri[i + (j + 1) % 3]; }
    for (let i = 0; i < n; i++) if (c[i] < 6) nb[i * 6 + 5] = nb[i * 6];
    return nb;
  }
  const S = { L, N, pos, tri, nb: levels[L].nb, levels, mid };
  S.climb = (x, y, z, c, l = L) => { const nb = levels[l].nb; let best = pos[c * 3] * x + pos[c * 3 + 1] * y + pos[c * 3 + 2] * z; for (; ;) { let b = c; for (let j = c * 6, e = j + 6; j < e; j++) { const q = nb[j], d = pos[q * 3] * x + pos[q * 3 + 1] * y + pos[q * 3 + 2] * z; if (d > best) { best = d; b = q; } } if (b === c) return c; c = b; } };
  S.find = (x, y, z) => { let c = 0, bd = -2; for (let i = 0; i < 12; i++) { const d = pos[i * 3] * x + pos[i * 3 + 1] * y + pos[i * 3 + 2] * z; if (d > bd) { bd = d; c = i; } } for (let l = 1; l <= L; l++) c = S.climb(x, y, z, c, l); return c; };
  // fast nearest-cell table on a cube
  S.table = R => {
    const T = new Uint32Array(6 * R * R); let c = 0;
    for (let f = 0; f < 6; f++) for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const u = (i + .5) / R * 2 - 1, v = (j + .5) / R * 2 - 1; let p = f === 0 ? [1, v, u] : f === 1 ? [-1, v, u] : f === 2 ? [u, 1, v] : f === 3 ? [u, -1, v] : f === 4 ? [u, v, 1] : [u, v, -1]; const d = 1 / W.hyp(p[0], p[1], p[2]); c = i ? S.climb(p[0] * d, p[1] * d, p[2] * d, c) : S.find(p[0] * d, p[1] * d, p[2] * d); T[(f * R + j) * R + i] = c; }
    return (x, y, z) => {
      const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); let f, u, v;
      if (ax >= ay && ax >= az) { f = x > 0 ? 0 : 1; u = z / ax; v = y / ax; } else if (ay >= az) { f = y > 0 ? 2 : 3; u = x / ay; v = z / ay; } else { f = z > 0 ? 4 : 5; u = x / az; v = y / az; }
      const i = Math.min(R - 1, (u + 1) * .5 * R | 0), j = Math.min(R - 1, (v + 1) * .5 * R | 0); return S.climb(x, y, z, T[(f * R + j) * R + i]);
    };
  };
  return S;
};
})(typeof self !== 'undefined' ? self : globalThis);
