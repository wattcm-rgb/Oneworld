// The rules of the game. Whole numbers only, no clock. Fortune is drawn from everybody's sealed orders together,
// so nobody can know it beforehand, and the same orders always give the same result.
(function (root) {
const W = root.W, G = 0, ST = 1, AU = 2;
const R = W.RULES = {
  seats: 9, turns: 12, days: [4, 8, 12], orders: 3, muster: 6, start: [4, 1, 1], capital: 5,
  cost: { town: [1, 1, 1], fort: [0, 2, 0], wonder: [1, 2, 2] }, stages: 3,
  luck: 2, high: 1, landing: 1, wall: 3, fort: 2, pts: { region: 1, town: 1, capital: 1, wonder: 4 }, attackers: 2, exile: 5, bank: 3,
  extra: 5, final: 2, help: 2 // a fourth order costs 5 goods, the last count is worth double, and whoever is last gets 2 free goods a turn
};
// what each people is good and bad at, in the order warrior, farmer, thinker, trader, seafarer, pioneer.
// The seventh is nobody in particular, for trying out starting places.
Object.assign(R, {
  land: [2, -1, 0, -1, -1, -1, 0], // added when attacking a realm by land
  sea: [1, -2, -1, -2, 1, -2, -1], // and when most of the troops come by sea
  forts: [2, 2, 2, 2, 2, 2, 2], recruits: [6, 9, 4, 6, 5, 6, 6], rate: [3, 3, 3, 2, 3, 3, 3], gifts: [0, 0, 0, 3, 0, 0, 0],
  harvest: [0, 1, 0, 0, 0, 0, 0], // extra grain from every grain region
  steps: [3, 3, 2, 3, 3, 3, 3], stage: [[1, 3, 2], [1, 2, 2], [1, 1, 1], [1, 2, 2], [1, 2, 2], [1, 2, 2], [1, 2, 2]], town: [[1, 2, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]],
  prize: [4, 4, 9, 4, 4, 4, 4], // points at each count from a finished wonder
  spared: [0, 0, 0, 0, 0, 1, 0], camp: [0, 0, 0, 0, 0, 1, 0] // settling: troops not lost, and troops found there
});
if (typeof process !== 'undefined' && process.env && process.env.RULES) { const x = JSON.parse(process.env.RULES); for (const k in x) R[k] = x[k]; }
// games begun under older rules keep them
W.v2 = S => S.v === 2; W.most = S => R.orders + (W.v2(S) ? 1 : 0); W.weight = (S, t) => W.v2(S) && t > R.days[1] ? R.final : 1;
// the goods a fourth order costs come off whatever would be left in the biggest pile
W.extra = (g, need) => { const h = g.map((n, i) => n - need[i]), c = [0, 0, 0]; for (let k = 0; k < R.extra; k++) { let b = 0; for (let i = 1; i < 3; i++) if (h[i] - c[i] > h[b] - c[b]) b = i; if (!(h[b] - c[b] >= 1) || !(g[b] > c[b])) return null; c[b]++; } return c; };
W.needs = (type, o, mu) => { const c = [mu ? mu[1] : 0, 0, 0]; for (const x of o) if (x.k !== 'm') W.cost(type, x.k).forEach((n, i) => { c[i] += n; }); return c; };
// alone in last place once points have been counted
W.behind = S => { if (!W.v2(S) || S.t <= R.days[0]) return -1; const m = Math.min(...S.pts), l = S.pts.map((v, p) => p).filter(p => S.pts[p] === m); return l.length === 1 ? l[0] : -1; };
W.cost = (type, what) => what === 'town' ? R.town[type] : what === 'wonder' ? R.stage[type] : R.cost.fort;
W.canPay = (g, c) => g[0] >= c[0] && g[1] >= c[1] && g[2] >= c[2];
const pay = (g, c, k = -1) => { for (let i = 0; i < 3; i++) g[i] += c[i] * k; };
W.links = (map, S, p, r) => { const q = map.regs[r]; return S.type[p] === 4 ? q.adj.concat(q.sea, q.far) : q.adj.concat(q.sea); };
W.pactOf = (S, p) => { const x = S.pact.find(q => q.a === p || q.b === p); return x ? { with: x.a === p ? x.b : x.a, end: x.end || 0 } : null; };
W.stages = t => R.steps[t]; W.rate = t => R.rate[t]; W.recruits = t => R.recruits[t];
W.income = (map, S, p) => { const g = [0, 0, 0]; for (let r = 0; r < map.R; r++) if (S.own[r] === p) { if (S.cap[r] >= 0) { g[0]++; g[1]++; g[2]++; } else { const q = map.regs[r].good; g[q] += S.b[r] & 1 ? 2 : 1; if (q === 0) g[0] += R.harvest[S.type[p]]; } } for (let k = R.gifts[S.type[p]] + (W.behind(S) === p ? R.help : 0); k > 0; k--) { const h = S.goods[p]; let b = 0; for (let i = 1; i < 3; i++) if (h[i] + g[i] < h[b] + g[b]) b = i; g[b]++; } return g; };
W.worth = (map, S, p) => { let v = 0; for (let r = 0; r < map.R; r++) if (S.own[r] === p) v += R.pts.region + (S.b[r] & 1 ? R.pts.town : 0) + (S.cap[r] >= 0 ? R.pts.capital : 0) + (S.b[r] & 4 ? R.prize[S.type[p]] : 0); return v; };
W.count = (S, p) => S.own.reduce((n, o) => n + (o === p ? 1 : 0), 0);
W.leader = (map, S) => { let b = -1, bv = -1, tie = false; S.type.forEach((t, p) => { const v = (S.pts[p] + W.worth(map, S, p)) * 100 + W.count(S, p); if (v > bv) { bv = v; b = p; tie = false; } else if (v === bv) tie = true; }); return tie ? -1 : b; };
// what an attack on a held region is worth before fortune has its say
W.fight = (map, S, p, r, dn, land, sea) => { const ty = S.type[p], fort = S.b[r] & 2 ? R.forts[S.type[S.own[r]]] : 0, high = dn > 0 && map.regs[r].high ? R.high : 0, wall = Math.min(R.wall, fort + high), wet = sea > land, x0 = wet ? R.sea[ty] : R.land[ty], x = dn > 0 ? x0 : Math.max(0, x0); return { s: land + sea + x, d: dn + wall, x, wall, fort, high: high ? 1 : 0, wet: wet && dn > 0 && ty !== 4 ? 1 : 0 }; };
// each side draws 0, 1 or 2, though a region with nobody in it draws nothing. Out of 1.
W.chance = (s, d, dn) => { let w = 0, n = 0; for (let a = 0; a <= R.luck; a++) for (let b = 0; b <= (dn > 0 ? R.luck : 0); b++) { n++; if (s + a > d + b) w++; } return w / n; };
// how each people should be played, and what the trait has been worth so far
W.TYPES = [
  { k: 'warrior', n: 'Warriors', up: 'You attack with 2 extra. From the sea it is 1 extra.', dn: 'Building is dear: a town costs 1 more stone, and so does each stage of a wonder.', how: 'Take land that others have settled. On open land, equal troops give you an 89% chance. Most peoples get 11%.', got: n => `${n} ${n === 1 ? 'battle' : 'battles'} won only because of your extra strength` },
  { k: 'farmer', n: 'Farmers', up: 'Every grain region gives you 1 extra grain. You can raise 9 troops a turn, where most can raise 6.', dn: 'You attack with 1 fewer. From the sea it is 2 fewer.', how: 'Collect grain regions, then win by numbers. By land, 4 more troops than they have is a certain win.', got: n => `${n} extra grain harvested` },
  { k: 'thinker', n: 'Thinkers', up: 'Your wonder takes 2 stages, not 3, and each costs only 1 of everything. It earns 9 points at each count, not 4.', dn: 'You can raise only 4 troops a turn, where most can raise 6.', how: 'Finish your wonder before points are counted after turn 4. Then guard it: a fort, spare troops and a pact.', got: n => `${n} goods saved on wonders` },
  { k: 'trader', n: 'Traders', up: 'You get 3 free goods every turn, whatever you are shortest of. The market swaps 2 for 1, where others pay 3.', dn: 'You attack with 1 fewer. From the sea it is 2 fewer.', how: 'Never sit on a pile. Swap every turn, and build something every turn.', got: n => `${n} goods gained by trading` },
  { k: 'seafarer', n: 'Seafarers', up: 'You can cross wide seas that nobody else can, and you attack from the sea with 1 extra.', dn: 'By land you attack with 1 fewer. You can raise only 5 troops a turn, where most can raise 6.', how: 'Attack across the water, where nobody is looking. Leave your land borders to a fort or a pact.', got: n => `${n} ${n === 1 ? 'region' : 'regions'} taken from the sea` },
  { k: 'pioneer', n: 'Pioneers', up: 'Settling empty land costs you nobody, and you find 1 new troop there.', dn: 'You attack with 1 fewer. From the sea it is 2 fewer.', how: 'Settle fast. Send just enough to each empty region, up to three a turn, before the others get there.', got: n => `${n} troops saved or found while settling` }
];
W.TYPES.forEach((t, i) => { t.id = i; });
W.need = map => Math.ceil(map.R / 2);

W.newState = (map, types, bots, gift) => { // gift: how much help each starting place needs, 0 to 6
  const S = { v: 2, t: 1, own: map.regs.map(() => -1), tr: map.regs.map(r => r.wild), b: map.regs.map(() => 0), w: map.regs.map(() => 0), cap: map.regs.map(() => -1), type: types.slice(), bot: bots.slice(), goods: types.map(() => R.start.slice()), pts: types.map(() => 0), miss: types.map(() => 0), edge: types.map(() => 0), pact: [], hold: null, over: null };
  map.homes.forEach((h, p) => { S.own[h] = p; S.tr[h] = R.capital; S.cap[h] = p; }); if (gift) { S.gift = gift.slice(); W.giveStart(map, S); } return S;
};

// a poor place to begin is made up for: troops and goods first, then a neighbouring region already settled
W.giveStart = (map, S) => S.gift.forEach((n, p) => { const h = map.homes[p]; S.tr[h] += Math.min(3, n); if (n > 1) for (let i = 0; i < 3; i++) S.goods[p][i] += n > 3 ? 2 : 1; for (let k = n - 3; k > 0; k--) { const q = map.regs[h], b = q.adj.concat(q.sea).filter(x => S.own[x] < 0 && !map.homes.includes(x)).sort((x, y) => map.regs[x].wild - map.regs[y].wild || x - y)[0]; if (b === undefined) { S.tr[h] += 2; continue; } S.own[b] = p; S.tr[b] = 1; } });

// orders: { mu: [region, n], sw: [[give, get, times]], o: [{k:'m',a,b,n} | {k:'town'|'fort'|'wonder', r}] }
W.resolve = function (map, S0, orders) {
  const S = JSON.parse(JSON.stringify(S0)), P = S.type.length, log = [], seed = W.hash(JSON.stringify([map.key, S0.t, S0.tr, S0.goods, orders])), luck = (r, p) => W.hash(seed + '|' + r + '|' + p) % (R.luck + 1), add = e => log.push(e), lead = W.leader(map, S), T = S.t; if (!S.edge) S.edge = S.type.map(() => 0); if (S.over) return { S, log };
  const O = []; for (let p = 0; p < P; p++) { let o = orders[p]; if (!o) { S.miss[p]++; o = W.steward(map, S, p); add({ k: 'miss', p }); } else S.miss[p] = 0; O.push({ mu: o.mu || null, sw: (o.sw || []).slice(0, 60), o: (o.o || []).slice(0, W.most(S0)) }); }
  // market, then muster, then building
  for (let p = 0; p < P; p++) { const g = S.goods[p], rate = W.rate(S.type[p]); for (const [a, b, n0] of O[p].sw) { const n = Math.min(n0 | 0, Math.floor(g[a] / rate)); if (n > 0 && a !== b && a >= 0 && b >= 0 && a < 3 && b < 3) { g[a] -= n * rate; g[b] += n; if (rate < R.bank) S.edge[p] += n * (R.bank - rate); } } }
  for (let p = 0; p < P; p++) {
    const g = S.goods[p]; if (O[p].o.length > R.orders) { const c = W.extra(g, W.needs(S.type[p], O[p].o, O[p].mu)); if (c) { pay(g, c); add({ k: 'fourth', p }); } else O[p].o.length = R.orders; }
    for (const x of O[p].o) if (x.k === 'town' || x.k === 'fort' || x.k === 'wonder') {
      const r = x.r, c = W.cost(S.type[p], x.k); if (S.own[r] !== p || !W.canPay(g, c)) { add({ k: 'fizz', p, w: x.k, r }); continue; }
      if (x.k === 'town' && !(S.b[r] & 1) && S.cap[r] < 0) { S.b[r] |= 1; pay(g, c); add({ k: 'town', p, r }); } else if (x.k === 'fort' && !(S.b[r] & 2)) { S.b[r] |= 2; pay(g, c); add({ k: 'fort', p, r }); }
      else if (x.k === 'wonder' && (S.b[r] & 1 || S.cap[r] >= 0) && !(S.b[r] & 4) && !S.w.some((w, i) => i !== r && w > 0 && S.own[i] === p)) { S.w[r]++; pay(g, c); if (S.type[p] === 2) S.edge[p] += 5 - c[0] - c[1] - c[2]; if (S.w[r] >= W.stages(S.type[p])) S.b[r] |= 4; add({ k: 'wonder', p, r, n: S.w[r], of: W.stages(S.type[p]), done: S.b[r] & 4 ? 1 : 0 }); } else add({ k: 'fizz', p, w: x.k, r });
    }
    if (O[p].mu) { const [r, n0] = O[p].mu, n = Math.min(n0 | 0, g[G], W.recruits(S.type[p])); if (n > 0 && S.own[r] === p) { S.tr[r] += n; g[G] -= n; add({ k: 'muster', p, r, n }); } }
  }
  // marches: everybody leaves at the same moment
  let M = []; for (let p = 0; p < P; p++) for (const x of O[p].o) if (x.k === 'm') { const n = Math.min(x.n | 0, S.tr[x.a]); if (S.own[x.a] !== p || n < 1 || !W.links(map, S, p, x.a).includes(x.b)) { add({ k: 'fizz', p, w: 'm', r: x.a, b: x.b }); continue; } const t = S.own[x.b], pc = W.pactOf(S, p); if (t >= 0 && t !== p && pc && pc.with === t) { add({ k: 'pactstop', p, q: t, r: x.b }); continue; } S.tr[x.a] -= n; M.push({ p, a: x.a, b: x.b, n }); }
  // no more than two realms may fall on the same victim, unless the victim is winning
  if (P >= 4) for (let v = 0; v < P; v++) { if (v === lead) continue; const f = {}; for (const m of M) if (S0.own[m.b] === v && m.p !== v) f[m.p] = (f[m.p] || 0) + m.n; const a = Object.keys(f).map(Number).sort((x, y) => f[y] - f[x] || x - y); for (const p of a.slice(R.attackers)) { for (const m of M) if (m.p === p && S0.own[m.b] === v) { S.tr[m.a] += m.n; m.off = 1; } add({ k: 'crowd', p, q: v }); } }
  M = M.filter(m => !m.off); for (const m of M) add({ k: 'march', p: m.p, a: m.a, b: m.b, n: m.n });
  const own1 = S.own.slice(), fights = []; for (let r = 0; r < map.R; r++) {
    const inn = M.filter(m => m.b === r); if (!inn.length) continue; const d = S.own[r]; const side = {}; for (const m of inn) side[m.p] = (side[m.p] || 0) + m.n;
    if (d >= 0 && side[d]) { S.tr[r] += side[d]; delete side[d]; } const at = Object.keys(side).map(Number); if (!at.length) continue;
    const dn = S.tr[r], F = at.map(p => { const sum = f => inn.filter(m => m.p === p && map.regs[m.a].adj.includes(r) === f).reduce((q, m) => q + m.n, 0); return d < 0 ? { s: side[p], d: dn, x: 0, wall: 0, high: 0, wet: 0 } : W.fight(map, S, p, r, dn, sum(true), sum(false)); });
    const def = F[0].d, wall = F[0].wall, dl = d >= 0 && dn > 0 ? luck(r, 'd') : 0, L = at.map((p, i) => ({ p, n: side[p], s: F[i].s, l: d >= 0 ? luck(r, p) : 0, x: F[i].x, ty: S.type[p], wet: F[i].wet })).sort((x, y) => y.s + y.l - x.s - x.l || y.s - x.s || x.p - y.p), top = L[0], tot = top.s + top.l, tie = L.length > 1 && L[1].s + L[1].l === tot, e = { k: 'battle', r, d, dn, ds: def, dl, high: F[0].high, at: L };
    // fortune decides who wins, not how many come home: that goes by the numbers
    if (tot > def + dl && !tie) { const sec = Math.max(def, ...L.slice(1).map(x => x.s)); let left = Math.max(1, Math.min(top.n, top.s - sec)); const ty = S.type[top.p]; if (d < 0 && L.length === 1 && R.spared[ty]) { const was = left; left = Math.min(top.n, left + R.spared[ty]) + R.camp[ty]; S.edge[top.p] += left - was; } if (d >= 0 && ((ty === 0 && tot - top.x <= def + dl) || (ty === 4 && inn.some(m => m.p === top.p && !map.regs[m.a].adj.includes(r))))) S.edge[top.p]++; own1[r] = top.p; S.tr[r] = left; e.win = top.p; e.left = left; if (d >= 0) { if (S.b[r] & 2) S.b[r] &= ~2; if (!(S.b[r] & 4)) S.w[r] = 0; } }
    else { const hurt = Math.max(0, Math.max(...L.map(x => x.s)) - wall); S.tr[r] = Math.max(Math.min(1, dn), dn - hurt); e.win = d; e.left = S.tr[r]; if (tie && tot > def + dl) e.tie = 1; } fights.push(e);
  }
  // small fights first, the big ones last
  fights.sort((x, y) => (x.d < 0 ? 0 : 1) - (y.d < 0 ? 0 : 1) || (S.cap[x.r] >= 0 ? 1 : 0) - (S.cap[y.r] >= 0 ? 1 : 0) || x.at[0].s + x.ds - y.at[0].s - y.ds || x.r - y.r).forEach(add); S.own = own1;
  // pacts that were given notice run out now
  S.pact = S.pact.filter(x => { if (x.end && x.end <= T) { add({ k: 'pactend', p: x.a, q: x.b }); return false; } return true; });
  // the landless come back
  for (let p = 0; p < P; p++) if (!S.own.includes(p)) { let b = -1, bv = 1e9; for (let r = 0; r < map.R; r++) { const v = S.own[r] < 0 ? map.dist[map.homes[p]][r] : 1000 + S.tr[r] * 10 + (S.b[r] & 2 ? 20 : 0) + (S.own[r] === lead ? 0 : 500) + (S.cap[r] >= 0 ? 90 : 0) + r / 100; if (v < bv) { bv = v; b = r; } } const from = S.own[b]; S.own[b] = p; S.tr[b] = R.exile; S.goods[p][G] += 2; S.goods[p][ST] += 1; S.goods[p][AU] += 1; add({ k: 'exile', p, r: b, q: from }); }
  // day's end: count up
  if (R.days.includes(T)) { const v = S.type.map((t, p) => W.worth(map, S, p) * W.weight(S, T)); v.forEach((x, p) => { S.pts[p] += x; }); add({ k: 'score', day: R.days.indexOf(T) + 1, x: W.weight(S, T), v, pts: S.pts.slice() }); }
  const need = W.need(map), n = S.type.map((t, p) => W.count(S, p)), h = n.findIndex(x => x >= need);
  if (h >= 0) { S.hold = S.hold && S.hold[0] === h ? [h, S.hold[1] + 1] : [h, 1]; add({ k: 'hold', p: h, n: n[h], need, c: S.hold[1] }); } else S.hold = null;
  if (S.hold && S.hold[1] >= 2) S.over = { win: [h], how: 'half', t: T };
  else if (T >= R.turns) { const key = p => S.pts[p] * 10000 + n[p] * 100 + Math.min(99, S.goods[p][0] + S.goods[p][1] + S.goods[p][2]), m = Math.max(...S.type.map((t, p) => key(p))); S.over = { win: S.type.map((t, p) => p).filter(p => key(p) === m), how: 'points', t: T }; }
  if (S.over) add({ k: 'over', win: S.over.win, how: S.over.how }); else { S.t = T + 1; for (let p = 0; p < P; p++) { const g = W.income(map, S, p), ty = S.type[p]; if (ty === 1) S.edge[p] += R.harvest[1] * map.regs.reduce((n, q) => n + (S.own[q.id] === p && q.good === 0 && S.cap[q.id] < 0 ? 1 : 0), 0); if (ty === 3) S.edge[p] += R.gifts[3]; for (let i = 0; i < 3; i++) S.goods[p][i] = Math.min(20, S.goods[p][i] + g[i]); } }
  S.t = T + 1; return { S, log };
};

// a realm whose player is away: gather what grain there is and stand still
W.steward = (map, S, p) => { let b = -1, bv = -1; for (let r = 0; r < map.R; r++) if (S.own[r] === p) { const v = W.threat(map, S, p, r) * 3 + (S.cap[r] >= 0 ? 4 : 0) + (S.b[r] & 1 ? 2 : 0) + (S.w[r] ? 5 : 0) - S.tr[r]; if (b < 0 || v > bv) { bv = v; b = r; } } return { mu: b < 0 ? null : [b, Math.min(W.recruits(S.type[p]), S.goods[p][0])], sw: [], o: [] }; };
W.threat = (map, S, p, r) => { let m = 0; for (const b of map.regs[r].adj.concat(map.regs[r].sea)) { const o = S.own[b]; if (o < 0 || o === p) continue; const pc = W.pactOf(S, p); if (pc && pc.with === o && !pc.end) continue; if (S.tr[b] > m) m = S.tr[b]; } return m; };

// ---- a computer player: weighs up everything it could do and takes the best three -----------------
W.bot = function (map, S, p, seed, style = {}) {
  const rng = new W.Rng(seed), ty = S.type[p], g = S.goods[p].slice(), tr = S.tr.slice(), own = S.own, o = [], sw = [], rate = W.rate(ty), wob = style.wob === undefined ? 1.2 : style.wob, pc = W.pactOf(S, p), lead = W.leader(map, S), mine = []; for (let r = 0; r < map.R; r++) if (own[r] === p) mine.push(r);
  const thr = r => W.threat(map, S, p, r), last = R.days.find(d => d >= S.t) - S.t; let hasW = mine.find(r => S.w[r] > 0); const stg = W.stages(ty), done = mine.some(r => S.b[r] & 4);
  // make up a shortfall at the market if it can be done
  const afford = c => { const h = g.slice(), s = []; for (let i = 0; i < 3; i++) while (h[i] < c[i]) { let b = -1; for (let j = 0; j < 3; j++) if (j !== i && h[j] - c[j] >= rate && (b < 0 || h[j] - c[j] > h[b] - c[b])) b = j; if (b < 0) return null; h[b] -= rate; h[i]++; s.push([b, i, 1]); } return s; };
  const take = (c, s) => { for (const [a, b] of s) { g[a] -= rate; g[b]++; sw.push([a, b, 1]); } pay(g, c); }; const built = {};
  // muster where it matters most: a front that can break through, or a home about to fall
  let mr = -1, mn = Math.min(W.recruits(ty), g[0]); const plan = k => { const L = []; for (const r of mine) { const t = thr(r), keep = Math.max(S.cap[r] >= 0 || S.b[r] & 1 ? 1 : 0, Math.min(tr[r] - 1, t - (S.b[r] & 2 ? 2 : 0) + (S.cap[r] >= 0 ? 0 : -1))); const free = Math.max(0, tr[r] - Math.max(0, keep));
    for (const b of W.links(map, S, p, r)) { const q = own[b]; if (q === p) { if (free > 1 && t === 0) { const tb = thr(b); if (tb > 0) L.push({ v: 1.2 + tb * .25 + rng.g() * wob * .3, k: 'm', a: r, b, n: free }); else if (!map.regs[r].adj.some(x => own[x] !== p)) L.push({ v: .8, k: 'm', a: r, b, n: free }); } continue; } if (o.some(x => x.k === 'm' && x.b === b)) continue;
      if (q < 0) { const n = Math.min(free, tr[b] + 1 + (ty === 5 ? 0 : 1)); if (n > tr[b]) L.push({ v: 6.4 - tr[b] * .5 + (g[map.regs[b].good] < 2 ? .8 : 0) + (ty === 1 && map.regs[b].good === 0 ? .9 : 0) + (ty === 5 ? .6 : 0) + (last < 2 ? .8 : 0) + rng.g() * wob, k: 'm', a: r, b, n }); continue; }
      if (pc && pc.with === q) continue; const al = Math.max(free, tr[r] - 1), dry = map.regs[r].adj.includes(b), f = W.fight(map, S, p, b, tr[b], dry ? al : 0, dry ? 0 : al), exp = f.d + Math.min(2, S.goods[q][0] * .35), s = f.s, ch = W.chance(s, Math.round(exp), tr[b]); if (al > 0 && ch > (style.war > .8 ? .3 : .6)) L.push({ v: 4.6 + (style.war || 0) + (S.b[b] & 1 ? 1.6 : 0) + (S.cap[b] >= 0 ? 2.4 : 0) + (S.b[b] & 4 ? 4 : 0) + (q === lead ? 1 : 0) + Math.max(-1, Math.min(2, (s - exp) * .4)) - (1 - ch) * 3 - (thr(r) > 3 ? .8 : 0) + rng.g() * wob, k: 'm', a: r, b, n: al }); } } return L; };
  let bestM = null; for (const r of mine) { tr[r] += mn; const L = plan(); const v = Math.max(0, ...L.filter(x => x.a === r).map(x => x.v)) + (thr(r) > tr[r] - mn ? 3 + (S.cap[r] >= 0 ? 2 : 0) + (S.b[r] & 1 ? 1 : 0) + (S.w[r] ? 3 : 0) : 0) + (thr(r) ? .6 : 0) + rng.f() * .4; tr[r] -= mn; if (!bestM || v > bestM.v) bestM = { v, r }; }
  // spending on buildings comes before men if the building is better
  for (let k = 0; k < W.most(S); k++) {
    if (k === R.orders) { const c = W.extra(g, [Math.min(W.recruits(ty), g[0]), 0, 0]); if (!c || g[0] + g[1] + g[2] < R.extra + 4) break; pay(g, c); }
    const L = plan(); const tn = W.cost(ty, 'town'), ts = afford(tn); if (ts) for (const r of mine) if (!(S.b[r] & 1) && S.cap[r] < 0 && !built[r]) L.push({ v: 6 + (S.t < 9 ? 1.1 : 0) - thr(r) * .45 + tr[r] * .1 - ts.length * .7 + (style.build || 0) + rng.g() * wob * .6, k: 'town', r, c: tn, s: ts });
    const fc = W.cost(ty, 'fort'); if (g[1] >= 2) for (const r of mine) if (!(S.b[r] & 2) && !built['f' + r] && thr(r) > 1) L.push({ v: 2.2 + thr(r) * .3 + (S.cap[r] >= 0 ? 1.2 : 0) + (S.w[r] ? 2.6 : 0) + (S.b[r] & 1 ? .6 : 0) + rng.g() * wob * .5, k: 'fort', r, c: fc, s: [] });
    const wc = W.cost(ty, 'wonder'), ws = afford(wc); if (ws && !done) { const c = hasW !== undefined ? [hasW] : mine.filter(r => S.b[r] & 1 || S.cap[r] >= 0); for (const r of c) if (!built['w' + r]) { const st = S.w[r], tl = R.turns - S.t; if (tl + 1 < stg - st) continue; L.push({ v: 4.6 + st * 1.4 + (S.t > 2 ? 1 : -4) - thr(r) * .25 - ws.length * .8 + (style.build || 0) + rng.g() * wob * .5, k: 'wonder', r, c: wc, s: ws }); } }
    if (!L.length) break; L.sort((a, b) => b.v - a.v); const x = L[0]; if (x.v < 1 || (k === R.orders && x.k !== 'm')) break;
    if (x.k === 'm') { // marching out may lean on the new recruits
      tr[x.a] -= x.n; o.push({ k: 'm', a: x.a, b: x.b, n: x.n }); } else { take(x.c, x.s); if (x.k === 'town') built[x.r] = 1; if (x.k === 'fort') built['f' + x.r] = 1; if (x.k === 'wonder') { built['w' + x.r] = 1; hasW = x.r; } o.push({ k: x.k, r: x.r }); }
  }
  mn = Math.min(W.recruits(ty), g[0]); let mu = bestM && mn > 0 ? [bestM.r, mn] : null;
  if (mu && o.length) { const m = o.filter(x => x.k === 'm' && own[x.b] >= 0 && own[x.b] !== p).pop(); if (m && thr(bestM.r) <= tr[bestM.r]) { mu = [m.a, mn]; m.n += Math.max(0, mn - 1); } }
  return { mu, sw, o };
};
W.botDeal = (map, S, p, give, get) => { const v = (g, k) => { const h = S.goods[p][k]; return 1 + (h < 2 ? .7 : h > 5 ? -.45 : 0) + (k === 0 ? .1 : 0); }; let a = 0, b = 0; for (let k = 0; k < 3; k++) { a += get[k] * v(0, k); b += give[k] * v(0, k); } return give.every((n, k) => S.goods[p][k] >= n) && a >= b * 1.02; }; // p gives `give`, receives `get`
})(typeof self !== 'undefined' ? self : globalThis);
