// Cuts a planet into regions a strategy game can be played on, and picks fair starting places.
(function (root) {
const W = root.W;
W.GOODS = ['grain', 'stone', 'gold'];
W.planetKey = pl => { let h = 7; for (let i = 0; i < pl.h7.length; i += 13) h = Math.imul(h ^ Math.round(pl.h7[i] * 1000), 16777619) >>> 0; return h.toString(36); };

W.makeMap = function (pl, realms, per = 6) {
  const S = pl.S, N = S.N, nb = S.nb, pos = S.pos, rng = new W.Rng(pl.P.seed ^ 0x6d61 ^ realms), want = realms * per;
  const dot = (a, b) => pos[a * 3] * pos[b * 3] + pos[a * 3 + 1] * pos[b * 3 + 1] + pos[a * 3 + 2] * pos[b * 3 + 2], ang = (a, b) => W.acos(W.clamp(dot(a, b), -1, 1));
  // playable ground: land that is not permanent ice, on landmasses big enough to matter
  const ok = new Uint8Array(N), comp = new Int32Array(N).fill(-1), q = new Int32Array(N); let cs = [];
  const grow = cold => { for (let i = 0; i < N; i++) { ok[i] = pl.land[i] && pl.temp[i] > cold ? 1 : 0; comp[i] = -1; } cs = []; for (let i = 0; i < N; i++) if (ok[i] && comp[i] < 0) { let a = 0, b = 0; const id = cs.length; comp[i] = id; q[b++] = i; while (a < b) { const c = q[a++]; for (let j = 0; j < 6; j++) { const d = nb[c * 6 + j]; if (ok[d] && comp[d] < 0) { comp[d] = id; q[b++] = d; } } } cs.push({ id, n: b, k: 0 }); } };
  grow(-7); let tot = cs.reduce((s, c) => s + c.n, 0); const unit = tot / want;
  let big = cs.filter(c => c.n > unit * .33).sort((a, b) => b.n - a.n || a.id - b.id).slice(0, Math.floor(want * .6)); tot = big.reduce((s, c) => s + c.n, 0);
  let left = want; big.forEach(c => { c.k = Math.max(1, Math.floor(c.n / tot * want)); left -= c.k; });
  while (left !== 0) { let b = null; for (const c of big) { if (left < 0 && c.k < 2) continue; const v = left > 0 ? c.n / (c.k + .5) : -c.n / c.k; if (!b || v > b.v) b = { c, v }; } if (!b) { big.pop(); left = want - big.reduce((s, c) => s + c.k, 0); continue; } b.c.k += left > 0 ? 1 : -1; left += left > 0 ? -1 : 1; }
  // seeds pushed apart, then relaxed so that regions come out a similar size
  const reg = new Int16Array(N).fill(-1); let seeds = [];
  for (const c of big) { const cells = []; for (let i = 0; i < N; i++) if (comp[i] === c.id) cells.push(i); let sd = [cells[rng.i(cells.length)]]; while (sd.length < c.k) { let b = cells[0], bv = -1; for (let t = 0; t < 220; t++) { const x = cells[rng.i(cells.length)]; let m = 9; for (const s of sd) { const d = ang(s, x); if (d < m) m = d; } if (m > bv) { bv = m; b = x; } } sd.push(b); }
    const off = seeds.length; let own;
    for (let it = 0; it < 14; it++) {
      own = new Map(); const cost = new Map(), bk = [[]], put = (d, i) => { (bk[d] = bk[d] || []).push(i); }; sd.forEach((s, k) => { own.set(s, k); cost.set(s, 0); put(0, s); });
      for (let d = 0; d < bk.length; d++) for (const i of bk[d] || []) { if (cost.get(i) !== d) continue; for (let j = 0; j < 6; j++) { const e = nb[i * 6 + j]; if (comp[e] !== c.id) continue; const st = 2 + (pl.h[e] > 1.4 ? 3 : 0) + (pl.river[e] > 80 ? 1 : 0), v = d + st; if (!cost.has(e) || v < cost.get(e)) { cost.set(e, v); own.set(e, own.get(i)); put(v, e); } } }
      if (it === 13) break; const cen = sd.map(() => [0, 0, 0, 0]); own.forEach((k, i) => { const m = cen[k]; m[0] += pos[i * 3]; m[1] += pos[i * 3 + 1]; m[2] += pos[i * 3 + 2]; m[3]++; }); const best = sd.map(() => [-1, -9]); own.forEach((k, i) => { const m = cen[k], d = m[0] * pos[i * 3] + m[1] * pos[i * 3 + 1] + m[2] * pos[i * 3 + 2]; if (d > best[k][1]) best[k] = [i, d]; }); sd = best.map(b => b[0]);
    }
    own.forEach((k, i) => { reg[i] = off + k; }); seeds = seeds.concat(sd); }
  const R = seeds.length, cellN = new Int32Array(R), regs = seeds.map((c, i) => ({ id: i, c, adj: [], sea: [], far: [] }));
  // stray islands belong to whoever is closest, ice stays empty
  for (let i = 0; i < N; i++) if (reg[i] < 0 && ok[i]) { let b = 0, bd = -2; for (let r = 0; r < R; r++) { const d = dot(i, seeds[r]); if (d > bd) { bd = d; b = r; } } if (bd > .9) reg[i] = b; }
  for (let i = 0; i < N; i++) if (reg[i] >= 0) cellN[reg[i]]++;
  // borders
  const edge = new Map(); for (let i = 0; i < N; i++) if (reg[i] >= 0 && comp[i] === comp[seeds[reg[i]]]) for (let j = 0; j < 6; j++) { const e = nb[i * 6 + j]; if (reg[e] > reg[i] && comp[e] === comp[i]) { const k = reg[i] * 100 + reg[e]; edge.set(k, (edge.get(k) || 0) + 1); } }
  [...edge].sort((a, b) => a[0] - b[0]).forEach(([k, n]) => { if (n >= 3) { const a = Math.floor(k / 100), b = k % 100; regs[a].adj.push(b); regs[b].adj.push(a); } });
  // sea crossings: closest shores
  const shore = regs.map(() => []); for (let i = 0; i < N; i++) if (reg[i] >= 0) { let s = 0; for (let j = 0; j < 6; j++) if (!pl.land[nb[i * 6 + j]]) s = 1; if (s) shore[reg[i]].push(i); }
  const near = []; for (let a = 0; a < R; a++) for (let b = a + 1; b < R; b++) { if (regs[a].adj.includes(b) || !shore[a].length || !shore[b].length) continue; if (dot(seeds[a], seeds[b]) < -.3) continue; let m = -2, p = 0, s = 0; const sa = shore[a], sb = shore[b], ka = Math.max(1, Math.floor(sa.length / 26)), kb = Math.max(1, Math.floor(sb.length / 26)); for (let i = 0; i < sa.length; i += ka) for (let j = 0; j < sb.length; j += kb) { const d = dot(sa[i], sb[j]); if (d > m) { m = d; p = sa[i]; s = sb[j]; } } near.push({ a, b, d: Math.round(W.acos(Math.min(1, m)) * 10000), p, s }); }
  near.sort((x, y) => x.d - y.d || x.a - y.a || x.b - y.b); const lanes = [], par = regs.map((r, i) => i), find = i => { while (par[i] !== i) i = par[i]; return i; }; regs.forEach(r => r.adj.forEach(b => { par[find(r.id)] = find(b); }));
  const lane = e => { regs[e.a].sea.push(e.b); regs[e.b].sea.push(e.a); lanes.push([e.a, e.b, e.p, e.s]); };
  for (const e of near) if (find(e.a) !== find(e.b)) { par[find(e.a)] = find(e.b); lane(e); } // enough to join everything up
  const grp = regs.map(r => comp[r.c]); for (const e of near) { if (lanes.length >= R * .55) break; if (regs[e.a].sea.includes(e.b)) continue; const da = regs[e.a].adj.length + regs[e.a].sea.length, db = regs[e.b].adj.length + regs[e.b].sea.length; if (grp[e.a] !== grp[e.b] && da < 5 && db < 5 && e.d < 9000) lane(e); }
  for (const e of near) if (da2(e.a, e.b)) { if (regs[e.a].adj.length + regs[e.a].sea.length < 2 || regs[e.b].adj.length + regs[e.b].sea.length < 2) lane(e); } function da2(a, b) { return !regs[a].sea.includes(b); }
  for (const e of near) if (!regs[e.a].sea.includes(e.b) && e.d < 11000 && regs[e.a].far.length < 4 && regs[e.b].far.length < 4) { regs[e.a].far.push(e.b); regs[e.b].far.push(e.a); }
  // what the land gives: ranked by climate, then shared out evenly
  const sc = regs.map(r => { let h = 0, t = 0, m = 0, rv = 0, n = 0; for (let i = r.id % 3; i < N; i++) if (reg[i] === r.id) { h += pl.h[i]; t += pl.temp[i]; m += pl.moist[i]; rv += Math.min(200, pl.river[i]); n++; } h /= n; t /= n; m /= n; rv /= n; r.t = Math.round(t); r.m = Math.round(m * 100); r.e = Math.round(h * 100); return [m * 1.1 + rv / 160 + (t > 6 && t < 26 ? .5 : 0) - h * .4, h * 1.1 + (t < 8 ? .7 : 0), (m < .3 ? .9 : 0) + (t > 21 ? .5 : 0) + (m > .8 ? .5 : 0) + n / 1500]; });
  const cap = [0, 1, 2].map(g => Math.floor(R / 3) + (g < R % 3 ? 1 : 0)), cand = []; sc.forEach((s, r) => { const av = (s[0] + s[1] + s[2]) / 3; for (let g = 0; g < 3; g++) cand.push([Math.round((s[g] - av) * 1000), r, g]); }); cand.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]); for (const [, r, g] of cand) if (regs[r].good === undefined && cap[g] > 0) { regs[r].good = g; cap[g]--; }
  // the highest quarter of the regions counts as high ground, on every planet
  regs.slice().sort((a, b) => b.e - a.e || a.id - b.id).forEach((r, i) => { r.high = i < Math.round(R / 4) ? 1 : 0; }); regs.forEach(r => { r.wild = r.high ? 2 : 1; r.n = cellN[r.id]; });
  // starting places: far apart, equally roomy
  const dist = regs.map(r => { const d = regs.map(() => 99); d[r.id] = 0; const Q = [r.id]; while (Q.length) { const a = Q.shift(); for (const b of [...regs[a].adj, ...regs[a].sea]) if (d[b] === 99) { d[b] = d[a] + 1; Q.push(b); } } return d; });
  const room = regs.map(r => dist[r.id].filter(d => d === 1).length * 2 + dist[r.id].filter(d => d === 2).length); let best = null; const cands = [];
  for (let t = 0; t < 2600; t++) { const h = [rng.i(R)]; while (h.length < realms) { let b = -1, bv = -1; for (let k = 0; k < 7; k++) { const x = rng.i(R); if (h.includes(x)) continue; let m = 99; for (const y of h) m = Math.min(m, dist[x][y]); m = m * 4 + rng.f(); if (m > bv) { bv = m; b = x; } } if (b < 0) break; h.push(b); } if (h.length < realms) continue; let mn = 99; const nearest = h.map((x, i) => { let m = 99; h.forEach((y, j) => { if (i !== j) m = Math.min(m, dist[x][y]); }); mn = Math.min(mn, m); return m; }); const vor = h.map(() => 0); for (let r = 0; r < R; r++) { let m = 99; h.forEach(x => { m = Math.min(m, dist[r][x]); }); const w = h.filter(x => dist[r][x] === m).length; h.forEach((x, i) => { if (dist[r][x] === m) vor[i] += 12 / w; }); } const rm = h.map(x => room[x]), sp = a => Math.max(...a) - Math.min(...a); const v = Math.min(mn, 3) * 40 - sp(rm) * 3.2 - sp(h.map(x => regs[x].adj.length + regs[x].sea.length)) * 4 - sp(vor) * .9 - sp(nearest) * 3 - (Math.min(...rm) < 6 ? 25 : 0) - sp(h.map(x => regs[x].high)) * 12; const k = h.slice().sort((a, b) => a - b).join(); if (!cands.some(c => c.k === k)) { cands.push({ v, h, k }); cands.sort((a, b) => b.v - a.v || (a.k < b.k ? -1 : 1)); if (cands.length > 24) cands.pop(); } } best = cands[0];
  const homes = best.h; for (const h of [...new Set(cands.flatMap(c => c.h))].sort((a, b) => a - b)) for (const e of near) { if (regs[h].adj.length + regs[h].sea.length >= 3) break; if ((e.a === h || e.b === h) && !regs[e.a].sea.includes(e.b)) lane(e); }
  const ties = regs.map(r => r.adj.concat(r.sea)); 
  // neighbouring regions never share a shade
  const tone = regs.map(() => -1); regs.forEach(r => { const used = new Set(ties[r.id].map(b => tone[b])); let t = 0; while (used.has(t)) t++; tone[r.id] = t; r.tone = t % 5; });
  let key = 5; for (let i = 0; i < N; i++) key = Math.imul(key ^ (reg[i] + 3), 16777619) >>> 0;
  return { reg, regs, R, lanes, homes, cands: cands.map(c => c.h), dist, key: key.toString(36), score: Math.round(best.v) };
};
// Plays quick computer games with the real peoples in their places. Returns each seat's average points.
W.tryHomes = function (map, types, gift, seed, games) { const pt = types.map(() => 0), bots = types.map(() => 1); for (let g = 0; g < games; g++) { let S = W.newState(map, types, bots, gift); while (!S.over) S = W.resolve(map, S, types.map((x, p) => W.bot(map, S, p, W.hash(seed + '|' + g + '|' + S.t + '|' + p)))).S; S.pts.forEach((v, p) => { pt[p] += v + (S.over.win.includes(p) ? 5 * types.length : 0); }); } return pt.map(x => x / games); };
// Looks for fair places: many sets tried briefly, the most even ones tried again, then a little help for whoever still has it hard.
W.fairStart = async function (map, types, ms = 12000, rest = null) {
  const now = () => Date.now(), t0 = now(), P = types.length, avg = v => v.reduce((a, b) => a + b, 0) / P, uneven = v => { const m = avg(v); return Math.sqrt(avg(v.map(x => (x - m) * (x - m)))) / m; }; let n = 0;
  const run = async (c, games) => { for (let g = 0; g < games; g++) { map.homes = c.h; const v = W.tryHomes(map, types, c.gift, 'fair' + n++, 1); c.n++; c.sum = c.sum.map((x, i) => x + v[i]); if (rest && !(n & 7)) await rest(); if (now() - t0 > ms) break; } c.v = c.sum.map(x => x / c.n); c.u = uneven(c.v); }, fresh = (h, gift) => ({ h, gift, n: 0, sum: types.map(() => 0) });
  const rng = new W.Rng(W.hash(map.key + types.join())); let C = map.cands.map(h => fresh(rng.shuf(h.slice()), null)); const share = f => now() - t0 < ms * f;
  for (const [games, keep, f] of [[16, 8, .25], [32, 3, .4], [60, 1, .5]]) { for (const c of C) { if (!share(f) && c.n === 0 && C.some(x => x.n)) continue; await run(c, games); } C = C.filter(c => c.n).sort((a, b) => a.u - b.u).slice(0, keep); }
  let best = C[0], gift = types.map(() => 0), last = best;
  for (let k = 0; k < 12 && share(.95); k++) { const m = avg(last.v), next = gift.map((x, i) => { const d = last.v[i] / m; return W.clamp(x + (d < .55 ? 3 : d < .75 ? 2 : d < .92 ? 1 : d > 1.12 && x ? -1 : 0), 0, 6); }); if (next.join() === gift.join()) break; gift = next; last = fresh(best.h, gift); await run(last, 110); if (last.u < best.u) best = last; }
  map.homes = best.h; return { homes: best.h, gift: best.gift || types.map(() => 0), uneven: best.u, games: n, ms: now() - t0 };
};
W.fairHomes = function (map) { map.homes = new W.Rng(map.regs[0].c + 77).shuf(map.cands[0].slice()); return map.homes; }; // a quick stand-in, for tests
})(typeof self !== 'undefined' ? self : globalThis);
