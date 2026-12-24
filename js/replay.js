// Turns the log of a resolved turn into a short show: what was built, who settled where, then the battles.
(function (root) {
const W = root.W, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], num = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || String(n);
W.list = list; W.num = num;
const pick = (a, e) => a[(e.r * 7 + e.at.length + e.at[0].s * 3 + e.ds) % a.length];
W.battleText = (e, N, L, me = -1) => { // N(p) realm name, L(r) region name. One headline, and at most a few words under it
  const a = e.at[0], A = N(a.p), D = e.d >= 0 ? N(e.d) : '', R = L(e.r), won = e.win === a.p;
  if (e.tie) return [`Nobody takes ${R}`, 'Two armies, dead level.'];
  const h = won ? a.p === me ? `You take ${R}` : e.d === me && me >= 0 ? `You lose ${R} to ${A}` : `${A} takes ${R}` : e.d === me && me >= 0 ? `You hold ${R}` : `${D || 'The wild'} holds ${R}`;
  if (won && e.d >= 0 && e.cap === e.d) return [h, 'The capital has fallen!'];
  if (D && won && a.s <= e.ds) return [h, 'Against the odds!'];
  if (D && !won && a.s > e.ds) return [h, a.wet ? 'Storm at sea!' : e.high ? 'They held the ridge!' : 'Against the odds!'];
  if (D && !won && a.s + (a.l || 0) === e.ds + (e.dl || 0)) return [h, 'A tie goes to the defender.'];
  if (won && D && a.x > 0) return [h, `${W.TYPES[a.ty].n} +${a.x}`];
  return [h, '']; };
W.steps = function (last, S, map, N, L, me) {
  const log = last.log, B = k => log.filter(e => e.k === k), out = [], add = o => out.push(o), T = last.prev.t, prev = last.prev;
  const miss = B('miss').map(e => N(e.p)), intro = (last.deals || []).map(d => `${N(d.f)} and ${N(d.t)} ${d.k === 'pact' ? 'sign a pact' : 'trade'}.`); if (miss.length) intro.push(`No word from ${list(miss)}.`);
  if (intro.length) add({ h: `Turn ${T}`, p: intro.join(' '), d: 2400 });
  const by1 = {}, put = (e, t) => (by1[e.p] = by1[e.p] || []).push(t), many = (k, t) => { const c = {}; B(k).forEach(e => { c[e.p] = (c[e.p] || 0) + 1; }); for (const p in c) put({ p }, c[p] > 1 ? `${num(c[p])} ${t}s` : t); }; B('wonder').forEach(e => put(e, e.done ? 'the last stage of a wonder' : `wonder stage ${e.n} of ${e.of}`)); many('town', 'town'); many('fort', 'fort');
  const w = Object.entries(by1).map(([p, a]) => `${N(+p)}: ${a.join(', ')}`), mus = B('muster').length;
  if (w.length || mus) add({ h: w.length ? 'Built' : 'New troops', li: w, p: '', f: [...B('wonder'), ...B('town'), ...B('fort')].slice(0, 1).map(e => e.r)[0], pulse: [...B('town'), ...B('fort'), ...B('wonder')].map(e => e.r), d: w.length ? 1500 + Math.min(6, w.length) * 350 : 1000, go: V => { for (const e of B('muster')) V.tr[e.r] += e.n; for (const k of ['town', 'fort', 'wonder']) for (const e of B(k)) { V.b[e.r] |= k === 'town' ? 1 : k === 'fort' ? 2 : e.done ? 4 : 0; if (k === 'wonder') V.w[e.r] = e.n; } } });
  for (const e of B('wonder')) if (e.done) add({ h: `${e.p === me ? 'You finish' : `${N(e.p)} finishes`} a wonder`, p: `${L(e.r)} now earns ${W.RULES.prize[S.type[e.p]]} points at every count. Whoever holds it gets them.`, f: e.r, pulse: [e.r], burst: [{ r: e.r, p: e.p, big: 1 }], boom: 2, d: 3200 });
  const M = B('march'), F = B('battle'), wild = F.filter(e => e.d < 0 && e.at.length === 1 && e.win >= 0), real = F.filter(e => !wild.includes(e)), aim = new Set(F.map(e => e.r));
  const leave = V => { for (const m of M) { V.tr[m.a] -= m.n; if (!aim.has(m.b)) V.tr[m.b] = (V.tr[m.b] || 0) + m.n; } };
  if (wild.length) { const by = {}; wild.forEach(e => (by[e.win] = by[e.win] || []).push(L(e.r))); const mine = wild.find(e => e.win === me); add({ h: wild.length === 1 ? 'New land' : 'New lands', p: '', li: Object.entries(by).map(([p, r]) => `${N(+p)}: ${r.length > 2 ? num(r.length) + ' regions' : list(r)}`), arrows: M.filter(m => wild.some(e => e.r === m.b)), f: (mine || wild[0]).r, pulse: wild.map(e => e.r), d: 1700 + Object.keys(by).length * 400, go: V => { leave(V); wild.forEach(e => { V.own[e.r] = e.win; V.tr[e.r] = e.left; }); } }); } else if (M.length) add({ h: 'The armies move', p: '', arrows: M, d: 1300, go: leave });
  // your own fights one by one, everybody else's on a single card
  const mineF = e => me < 0 || e.d === me || e.at.some(x => x.p === me), apply = e => V => { V.own[e.r] = e.win; V.tr[e.r] = e.left; V.b[e.r] = S.b[e.r]; V.w[e.r] = S.w[e.r]; }, arr = e => M.filter(m => m.b === e.r && e.at.some(x => x.p === m.p)); real.forEach(e => { e.cap = prev.cap[e.r]; });
  const far = real.filter(e => !mineF(e)), solo = far.length > 1 ? real.filter(mineF) : real;
  if (far.length > 1) add({ h: 'Elsewhere', p: '', burst: far.filter(e => e.win >= 0 && e.win !== e.d).map(e => ({ r: e.r, p: e.win, big: e.cap === e.d && e.d >= 0 })), li: far.map(e => { const [h, p] = W.battleText(e, N, L); return h + (p.endsWith('!') ? `. ${p}` : ''); }), f: far[far.length - 1].r, pulse: far.map(e => e.r), arrows: far.flatMap(arr), d: 1900 + far.length * 650, go: V => far.forEach(e => apply(e)(V)) });
  for (const e of solo) { const [h, p] = W.battleText(e, N, L, me); const fell = e.win >= 0 && e.win !== e.d, crown = fell && e.d >= 0 && e.cap === e.d; add({ h, p, e, burst: fell ? [{ r: e.r, p: e.win, big: crown }] : null, boom: crown ? 2 : fell && mineF(e) ? 1 : 0, f: e.r, pulse: [e.r], big: mineF(e), arrows: arr(e), d: mineF(e) ? 3600 : 2800, go: apply(e) }); }
  const odd = []; for (const e of B('pactstop')) odd.push(`${N(e.p)} is stopped by its pact with ${N(e.q)}.`); for (const e of B('crowd')) odd.push(`${N(e.p)} turns back: ${N(e.q)} already has two attackers.`); for (const e of B('pactend')) odd.push(`The pact between ${N(e.p)} and ${N(e.q)} is over.`); if (odd.length) add({ h: 'Also', p: odd.join(' '), d: 1700 + odd.length * 800 });
  for (const e of B('exile')) add({ h: `${N(e.p)} is not finished`, p: `Back at ${L(e.r)} with ${num(W.RULES.exile)} troops.`, f: e.r, pulse: [e.r], d: 2800, go: V => { V.own[e.r] = e.p; V.tr[e.r] = W.RULES.exile; } });
  for (const e of B('score')) add({ h: `The ${['first', 'second', 'final'][e.day - 1]} count`, score: e, p: e.x > 1 ? 'Worth double.' : '', d: 5600 });
  for (const e of B('hold')) if (!S.over) add({ h: `${N(e.p)} holds half the planet`, p: e.p === me ? 'Hold it one more turn and you win.' : 'Stop them next turn, or they win.', d: 3600, warn: 1 });
  if (!out.length) add({ h: `Turn ${T}`, p: 'All quiet.', d: 1500 }); return out; };
})(typeof self !== 'undefined' ? self : globalThis);
