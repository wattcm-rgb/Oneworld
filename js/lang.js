// Invented languages. A root language is built from sounds; its descendants inherit every word
// through ordered sound laws, so related tongues really are related.
(function (root) {
const W = root.W;
// Internal sounds, one character each: N ng, S sh, Z zh, C ch, J j, T th, D dh, G gh, L hl, c ts, ' glottal stop, 2 oe, @ schwa, : length
const CONS = "pbtdkgq'mnNfvszSZhxGrljwCJTDcL", VOW = 'aeiou@y2EO', V = '[aeiou@y2EO]', C = "[pbtdkgq'mnNfvszSZhxGrljwCJTDcL]";
W.VOW = VOW; W.CONS = CONS;

// [name shown to the reader, pattern, replacement, weight, limit to one of a family]
const LAWS = [
  ['p, t, k softened to f, th, kh', /[ptk](?![ptkC])/g, m => ({ p: 'f', t: 'T', k: 'x' })[m], 5, 'grimm'],
  ['p, t, k became b, d, g between vowels', new RegExp(`(?<=${V}:?)[ptk](?=${V})`, 'g'), m => ({ p: 'b', t: 'd', k: 'g' })[m], 9, 'len'],
  ['b, d, g wore down to v, dh, gh between vowels', new RegExp(`(?<=${V}:?)[bdg](?=${V})`, 'g'), m => ({ b: 'v', d: 'D', g: 'G' })[m], 7, 'len2'],
  ['g vanished between vowels', new RegExp(`(?<=${V}:?)[gG](?=${V})`, 'g'), '', 5, 'gdrop'],
  ['k became ch before e and i', /k(?=[ieEy2])/g, 'C', 8, 'pal'],
  ['k became s before e and i', /k(?=[ieEy2])/g, 's', 4, 'pal'],
  ['g became j before e and i', /g(?=[ieEy2])/g, 'J', 6, 'palg'],
  ['s became sh before i', /s(?=[iy])/g, 'S', 5, 'sh'],
  ['t became ts before i', /t(?=[iy])/g, 'c', 4, 'ts'],
  ['short final vowels fell silent', new RegExp(`(?<=${V}:?${C}+)[aeiou@y2EO]$`, 'g'), '', 11, 'apoc'],
  ['final b, d, g, v, z hardened', /[bdgvzZDJG]$/g, m => ({ b: 'p', d: 't', g: 'k', v: 'f', z: 's', Z: 'S', D: 'T', J: 'C', G: 'x' })[m], 6, 'fdev'],
  ['h was lost', /h/g, '', 6, 'h'],
  ['s became h at the start of words', new RegExp(`^s(?=${V})`, 'g'), 'h', 4, 's2h'],
  ['s became z between vowels', new RegExp(`(?<=${V}:?)s(?=${V})`, 'g'), 'z', 6, 's2z'],
  ['z rolled into r', new RegExp(`(?<=${V}:?)z(?=${V})`, 'g'), 'r', 4, 'rhot'],
  ['w became v', /w/g, 'v', 6, 'w'],
  ['w hardened to gw', new RegExp(`^w(?=${V})`, 'g'), 'gw', 2, 'w'],
  ['l merged into r', /l(?!$)/g, 'r', 2.2, 'lr'],
  ['r merged into l', /r/g, 'l', 2, 'lr'],
  ['l softened to y after consonants', new RegExp(`(?<=[pbkgf])l`, 'g'), 'j', 4, 'ly'],
  ['long a rounded to long o', /a:/g, 'o:', 7, 'a:'],
  ['long i broke into ai', /i:/g, 'ai', 6, 'i:'],
  ['long u broke into au', /u:/g, 'au', 6, 'u:'],
  ['ai closed to e', /ai/g, 'e:', 4, 'ai'],
  ['au closed to o', /au/g, 'o:', 4, 'au'],
  ['short e rose to i', /e(?!:)/g, 'i', 3, 'e'],
  ['short o rose to u', /o(?!:)/g, 'u', 3.5, 'o'],
  ['a fronted to e before a following i', new RegExp(`a(?=:?${C}+i)`, 'g'), 'e', 5, 'uml'],
  ['o and u fronted before a following i', new RegExp(`[ou](?=:?${C}+i)`, 'g'), m => m === 'o' ? '2' : 'y', 5, 'uml2'],
  ['kt and pt became tt', /[kpxf]t/g, 'tt', 5, 'kt'],
  ['m, n were lost before s', /[mn](?=[sSzf])/g, ':', 4, 'ns'],
  ['a vowel grew before s-clusters', new RegExp(`^s(?=[ptkmnlbdg])`, 'g'), 'es', 5, 'esc'],
  ['the middle vowel of long words dropped', new RegExp(`(?<=${V}:?${C})[aeiou@](?=${C}${V}:?${C}?$)`, 'g'), '', 8, 'sync'],
  ['q moved forward to k', /q/g, 'k', 6, 'q'],
  ['q shrank to a catch in the throat', /q/g, "'", 3, 'q'],
  ['th became s', /T/g, 's', 3, 'th'],
  ['th became t', /T/g, 't', 4, 'th'],
  ['dh became d', /D/g, 'd', 5, 'dh'],
  ['kh weakened to h', /x/g, 'h', 5, 'x'],
  ['ts became s', /c/g, 's', 5, 'c'],
  ['ng became n', /N(?![kg])/g, 'n', 4, 'ng'],
  ['y hardened to j', new RegExp(`(?<![${C.slice(1, -1)}])j(?=${V})`, 'g'), 'J', 5, 'y'],
  ['ch became sh', /C/g, 'S', 4, 'ch'],
  ['j softened to zh', /J/g, 'Z', 4, 'jz'],
  ['final n faded, stretching the vowel', new RegExp(`(?<=${V})n$`, 'g'), ':', 4, 'fn'],
  ['r was lost after vowels, stretching them', new RegExp(`(?<=${V})r(?=${C}|$)`, 'g'), ':', 3.5, 'rl'],
  ['kw became p', /kw/g, 'p', 6, 'kw'],
  ['long vowels were cut short', /:/g, '', 3, 'short'],
  ['a at the end became o', /a$/g, 'o', 3, 'fa'],
  ['e and o opened in closed syllables', new RegExp(`[eo](?=${C}(?:${C}|$))`, 'g'), m => m === 'e' ? 'E' : 'O', 3, 'open'],
  ['p disappeared at the start of words', new RegExp(`^p(?=${V})`, 'g'), '', 3, 'pdrop'],
  ['b became v', /b(?!b)/g, 'v', 3, 'bv'],
  ['f became h', /f(?=[aeiou])/g, 'h', 3, 'fh']
];
W.LAWS = LAWS;
const tidy = w => {
  w = w.replace(/::+/g, ':').replace(/(.)\1\1+/g, '$1$1').replace(/^:/, '').replace(new RegExp(`(${C}):`, 'g'), '$1');
  w = w.replace(/^(.)\1/, '$1').replace(new RegExp(`(${C})(${C})(${C})(?=${C})`, 'g'), '$1$2a$3');
  w = w.replace(new RegExp(`(${C})(?!\\1)(?![rljw])(${C})(${C})$`), '$1$2a$3').replace(new RegExp(`(${V}:?)(${V}:?)(${V}:?)`, 'g'), '$1$2');
  w = w.replace(new RegExp(`^([mnNrljw'])(?![jw])(${C})`), '$1a$2').replace(new RegExp(`([ptkbdgfsxqvzhcCJDTGSZL'])([rljwmnN])$`), '$1a$2').replace(/([aeiou@y2EO]:?)\1/g, '$1:').replace(/::+/g, ':');
  w = w.replace(new RegExp(`(${C})(${C})(${C})`, 'g'), (m, a, b, c) => 'rljw'.includes(c) && !'rljw'.includes(b) ? m : a + b + 'a' + c);
  if (!new RegExp(V).test(w)) w += 'a'; return w;
};

const CONCEPTS = ("river sea mountain hill stone forest tree wind rain snow ice fire sun moon star ring sky night day dawn island valley desert sand grass earth salt iron gold copper silver ash smoke shadow light " +
  "wolf bear horse bird fish snake deer ox hound owl whale bee hare lion crow goat " +
  "mother father child daughter son woman man friend king people stranger dead god ghost name voice song word story dream heart hand eye blood bone " +
  "house gate wall bridge ford road harbour field market tower well temple city village boat sail lamp drum bread wine knife door bell book thread wheel " +
  "old new white black red green blue great small long deep high cold warm holy lost bright silent bitter sweet broken hidden three seven " +
  "give take see hear walk sleep remember forget build burn eat drink love carry wait sing return open close fall grow know die ask " +
  "not and one two four five six eight nine ten war peace winter summer harvest year world grain love2 fear truth luck law seed").split(' ');
W.CONCEPTS = CONCEPTS;

const BAD = /nig|n[iy]g+[aeu]|cunt|kunt|f[uvo]+c?k|sh[iy]t|shat|rape|naz|hitler|^cum|cum$|kum$|^kum|di[ck]k|dyke|cock|kok$|^kok|tits|titt|anus|anal|puta|slut|kike|coon|spic|paki|gook|twat|wank|poop|porn|sex|puss|homo$|arse|piss|bitch|^ass|ass$|fag|jew|negr|kaf+ir|slave|whore|^hor$|pedo|^poo|bum$|^bum|tard|mong|gay|dago|chink|muslim|allah|jesus|christ|isis|penis|vagin|orgas|suck|crap|dam+n|hell$|turd|pee$|^pee/i;
W.bad = s => BAD.test(s.normalize('NFD').replace(/[\u0300-\u036f' -]/g, ''));

W.makeRoot = function (id, seed) {
  const r = new W.Rng(seed), L = { id, parent: -1, seed, laws: [], gen: 0 };
  const has = p => r.p(p), stops = has(.5) ? 'ptk' : 'ptk' + 'bdg', on = [];
  const add = (s, w) => { for (const c of s) on.push([c, w * r.r(.4, 1.6)]); };
  add(stops, 1); add('mn', 1); add('s', 1.1); add('r', .9); if (has(.8)) add('l', .9); if (has(.6)) add('h', .6); if (has(.5)) add('w', .6); if (has(.6)) add('j', .5);
  if (has(.35)) add('S', .6); if (has(.3)) add('C', .6); if (has(.25)) add('v', .6); if (has(.3)) add('f', .6); if (has(.2)) add('z', .5); if (has(.22)) add('x', .5); if (has(.16)) add('q', .5); if (has(.18)) add('N', .4); if (has(.14)) add('T', .5); if (has(.13)) add('c', .5); if (has(.09)) add('L', .5); if (has(.12)) add("'", .35); if (has(.15)) add('J', .5);
  L.on = on;
  const vs = r.w([['aiu', 2], ['aeiou', 7], ['aeiouy2', 1.2], ['aeiouEO', 1.2], ['aeiou@', 1.2]]); L.vo = [...vs].map(v => [v, (v === 'a' ? 1.7 : 1) * r.r(.4, 1.5)]); L.long = has(.55) ? r.r(.08, .25) : 0;
  L.cluster = has(.5) ? r.r(.08, .3) : 0; L.coda = r.w([[0, 1.5], [.25, 3], [.5, 3], [.7, 1.2]]);
  L.codas = on.filter(o => (L.coda > .4 ? "nmrlsktpNSxTq" : 'nrlsmN').includes(o[0])); if (!L.codas.length) L.coda = 0;
  L.dip = has(.4) ? .1 : 0;
  L.order = r.w([['SVO', 4], ['SOV', 4.5], ['VSO', 1.4], ['VOS', .5]]); L.adjFirst = has(.5); L.genFirst = L.order === 'SOV' ? has(.85) : has(.3);
  L.join = has(.35) ? r.pick(['a', 'i', 'o', 'u', 'e']) : ''; L.stress = r.pick([0, -2, -1, -2]);
  L.ortho = W.makeOrtho(r); L.namePat = r.pick(['of', 'patro', 'trade', 'two', 'single']); L.masc = '', L.fem = r.pick(['a', 'i', 'e', 'is', 'ar', 'en', 'a']);
  return L;
};
W.makeOrtho = r => ({
  S: r.pick(['sh', 'sh', 'š', 'x', 'sch']), Z: r.pick(['zh', 'ž', 'j']), C: r.pick(['ch', 'ch', 'č', 'tch', 'cz']), J: r.pick(['j', 'j', 'dj', 'dž']), T: r.pick(['th', 'th', 'þ']), D: r.pick(['dh', 'ð', 'th']), G: r.pick(['gh', 'gh', 'ğ']), x: r.pick(['kh', 'kh', 'ch', 'h']),
  c: r.pick(['ts', 'tz', 'z']), L: r.pick(['ll', 'hl', 'lh']), N: r.pick(['ng', 'ng', 'ñ']), "'": r.pick(["'", "'", '']), k: r.pick(['k', 'k', 'k', 'c']), w: r.pick(['w', 'w', 'v']), j: r.pick(['y', 'y', 'j']), q: 'q',
  '@': r.pick(['e', 'ë', 'ă']), y: r.pick(['y', 'ü']), 2: r.pick(['ö', 'ø', 'oe']), E: r.pick(['e', 'è', 'ae']), O: r.pick(['o', 'ò', 'å']), long: r.pick(['mac', 'mac', 'dbl', 'acute', 'circ', 'none']), dbl: r.p(.75)
});
const LONG = { mac: { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū' }, acute: { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' }, circ: { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û' }, dbl: { a: 'aa', e: 'ee', i: 'ii', o: 'oo', u: 'uu' }, none: {} };
W.spell = function (L, w) {
  let o = ''; const q = L.ortho; if (!q.dbl) w = w.replace(/([^aeiou@y2EO:])\1/g, '$1');
  for (let i = 0; i < w.length; i++) { const c = w[i]; if (c === ':') continue; let s = q[c] !== undefined ? q[c] : c; if (c === 'k' && s === 'c' && 'eiyE2'.includes(w[i + 1] || '-')) s = 'k'; if (w[i + 1] === ':' && LONG[q.long][s]) s = LONG[q.long][s]; o += s; }
  return o;
};
W.cap = s => { const i = s.search(/[^'’]/); return i < 0 ? s : s.slice(0, i) + s.charAt(i).toUpperCase() + s.slice(i + 1); };

W.makeDaughter = function (id, P, seed, langs) {
  const r = new W.Rng(seed), L = { id, parent: P.id, seed, gen: P.gen + 1, laws: [], order: P.order, adjFirst: P.adjFirst, genFirst: P.genFirst, join: P.join, stress: r.p(.2) ? r.pick([0, -1, -2]) : P.stress, ortho: Object.assign({}, P.ortho), namePat: r.p(.3) ? r.pick(['of', 'patro', 'trade', 'two', 'single']) : P.namePat, masc: '', fem: r.p(.3) ? r.pick(['a', 'i', 'e', 'is', 'ar', 'en']) : P.fem, coda: P.coda };
  L.root = P.root === undefined ? P.id : P.root; langs[id] = L;
  if (r.p(.3)) L.order = r.pick(['SVO', 'SOV', 'VSO', 'SVO']); if (r.p(.15)) L.adjFirst = !L.adjFirst;
  const fresh = W.makeOrtho(r); for (const k in fresh) if (r.p(.3)) L.ortho[k] = fresh[k];
  // choose laws that actually bite on this language's words
  const probe = CONCEPTS.slice(0, 90).map(c => W.word(langs, P.id, c)), want = r.ri(4, 7), used = new Set(), avail = LAWS.map((l, i) => i); let cur = probe, guard = 0;
  while (L.laws.length < want && guard++ < 60) {
    const i = r.w(avail, k => used.has(LAWS[k][4]) ? 0 : LAWS[k][3]), l = LAWS[i]; if (used.has(l[4])) continue;
    const nx = cur.map(w => tidy(w.replace(l[1], l[2]))); let ch = 0; nx.forEach((w, k) => { if (w !== cur[k]) ch++; }); used.add(l[4]);
    if (ch < 4 || nx.reduce((s, w) => s + (w.length < 2 ? 1 : 0), 0) > 6) continue; if (new Set(nx).size < cur.length * .86) continue; cur = nx; L.laws.push(i);
  }
  L.swap = r.r(.05, .14); return L;
};

const memo = new WeakMap();
const rootOf = (langs, id) => { while (langs[id].parent >= 0) id = langs[id].parent; return langs[id]; };
function coin(R, r, syl) {
  let w = ''; for (let s = 0; s < syl; s++) {
    if (!(s === 0 && r.p(.12))) { const c = r.w(R.on); w += c; if (R.cluster && r.p(R.cluster) && 'ptkbdgfsx'.includes(c)) { const l = R.on.filter(o => 'rlwj'.includes(o[0]) && !(c + o[0]).match(/tl|dl|sr|xj/)); if (l.length) w += r.w(l); } }
    w += r.w(R.vo); if (r.p(R.long)) w += ':'; else if (r.p(R.dip)) w += r.pick(['i', 'u']);
    if (r.p(R.coda * (s === syl - 1 ? .9 : .55))) w += r.w(R.codas);
  } return tidy(w);
}
// a word: inherited through the sound laws, now and then replaced
W.word = function (langs, id, c) {
  const L = langs[id]; let m = memo.get(L); if (!m) memo.set(L, m = {}); if (m[c]) return m[c]; let w;
  if (L.parent < 0) { const small = c.startsWith('-') || c === 'not' || c === 'and' || c === 'the'; for (let t = 0; t < 12; t++) { const r = new W.Rng(W.hash(c + '|' + t, L.seed)); w = coin(L, r, small ? 1 : r.w([[1, 2.2], [2, 6], [3, .8]])); if (c.startsWith('-')) w = w.slice(0, 3); if (!W.bad(W.spell(L, w)) && w.length > 1 && w.length < 9) break; } }
  else {
    const k = W.hash(c, L.seed) / 4294967296;
    if (k < L.swap && !c.startsWith('-')) { const R = rootOf(langs, id), r = new W.Rng(W.hash('new' + c, L.seed)); w = coin(R, r, 2); } else w = W.word(langs, L.parent, c);
    for (const i of L.laws) { const n = tidy(w.replace(LAWS[i][1], LAWS[i][2])); if (n.length > 1 || w.length <= 2) w = n; }
    if (W.bad(W.spell(L, w))) w = tidy(w + 'r' + 'a');
  }
  return m[c] = w;
};
// one example of each sound law at work in this language
W.lawExamples = function (langs, id) { const L = langs[id], out = []; if (L.parent < 0) return out; const cs = CONCEPTS.slice(0, 130), used = new Set(); let cur = cs.map(c => W.word(langs, L.parent, c)); for (const i of L.laws) { const nx = cur.map(w => tidy(w.replace(LAWS[i][1], LAWS[i][2]))); let k = nx.findIndex((w, j) => w !== cur[j] && w.length > 1 && !used.has(j) && cur[j].length < 9); if (k < 0) k = nx.findIndex((w, j) => w !== cur[j]); if (k >= 0) { used.add(k); out.push({ law: LAWS[i][0], c: cs[k], a: W.spell(L, cur[k]), b: W.spell(L, nx[k]) }); } cur = nx; } return out; };
W.replaced = (langs, id, c) => langs[id].parent >= 0 && W.hash(c, langs[id].seed) / 4294967296 < langs[id].swap;
W.say = (langs, id, c) => W.spell(langs[id], W.word(langs, id, c));
W.compound = function (langs, id, a, b, max = 11) { // modifier a, head b
  const L = langs[id]; let x = W.word(langs, id, a), y = W.word(langs, id, b); if (!L.genFirst) [x, y] = [y, x];
  let j = L.join && new RegExp(C + '$').test(x) && new RegExp('^' + C).test(y) ? L.join : ''; let w = tidy(x + j + y); if (w.length > max) w = tidy(x.replace(new RegExp(V + ':?$'), '') + y.replace(/:/g, '')); if (w.length > max) w = tidy(w.slice(0, max)); return w;
};
W.nameOf = (L, w) => { let s = W.spell(L, w); if (W.bad(s)) s = W.spell(L, tidy(w.replace(/[aeiou]/, m => ({ a: 'e', e: 'a', i: 'o', o: 'i', u: 'a' })[m]) + 'r')); if (W.bad(s)) s = 'Ar' + s.slice(-3); return W.cap(s); };

// ---- people's names ------------------------------------------------------------
const NM = 'wolf bear horse bird deer owl hound hare lion stone river star moon sun fire dawn light snow wind song hand heart gold iron tree sea bright white great friend bee word'.split(' ');
W.given = function (langs, id, sex, r) {
  const L = langs[id], a = r.pick(NM), b = r.pick(NM); let w = r.p(.55) ? W.word(langs, id, a) : W.compound(langs, id, a, b === a ? 'friend' : b, 8);
  w = w.replace(/:$/, ''); const v = new RegExp(V + '$'); if (sex === 'f') w = v.test(w) ? w.replace(v, L.fem) : w + L.fem; else if (v.test(w) && w.length > 3 && L.coda && new RegExp(`${V}:?[ptkbdgmnNrlsSxTfvz]${V}$`).test(w)) w = w.replace(v, '');
  if (w.length < 3) w += L.fem === 'a' ? 'on' : 'an'; w = tidy(w); let s = W.nameOf(L, w); return { s, w, mean: a };
};

// ---- sentences: a small grammar over concepts --------------------------------------
W.sentence = function (langs, id, S) {
  const L = langs[id], w = c => W.word(langs, id, c), g = [], vowelEnd = x => new RegExp(V + ':?$').test(x);
  const suf = (x, k) => { const s = w(k), y = tidy(vowelEnd(x) && new RegExp('^' + V).test(s) ? x + s.replace(new RegExp('^' + V + ':?'), '') : x + s); return y; };
  const np = (n, obj) => { if (!n) return []; let h = w(n.n), t = n.n; if (n.pl) { h = suf(h, '-PL'); t += '-many'; } if (obj && L.order !== 'SVO') { h = suf(h, '-OBJ'); } const a = n.adj ? [{ w: w(n.adj), g: n.adj }] : [], o = n.of ? [{ w: suf(w(n.of), '-GEN'), g: n.of + "'s" }] : []; const core = [{ w: h, g: t }]; return [...(L.genFirst ? o : []), ...(L.adjFirst ? a : []), ...core, ...(L.adjFirst ? [] : a), ...(L.genFirst ? [] : o)]; };
  const s = np(S.s), o = np(S.o, true), v = S.v ? [...(S.neg ? [{ w: w('not'), g: 'not' }] : []), { w: S.past ? suf(w(S.v), '-PST') : w(S.v), g: S.v + (S.past ? '-ed' : '') }] : [];
  const parts = { S: s, V: v, O: o }; for (const k of L.order) g.push(...parts[k]); if (S.and) { g.push({ w: w('and'), g: 'and' }); g.push(...W.sentence(langs, id, S.and)); } return g.map(x => ({ w: x.w, g: x.g, s: x.s || W.spell(L, x.w) }));
};
W.PROVERBS = [
  [{ s: { n: 'river' }, v: 'remember', o: { n: 'mountain' } }, 'The river remembers the mountain.'],
  [{ s: { n: 'dead', pl: 1 }, neg: 1, v: 'close', o: { n: 'door' } }, 'The dead do not close the door.'],
  [{ s: { n: 'hand', adj: 'small' }, v: 'carry', o: { n: 'fire' } }, 'A small hand can carry fire.'],
  [{ s: { n: 'stone' }, v: 'wait' }, 'The stone waits.'],
  [{ s: { n: 'wolf', adj: 'old' }, v: 'know', o: { n: 'snow' } }, 'The old wolf knows the snow.'],
  [{ s: { n: 'stranger' }, v: 'carry', o: { n: 'story' } }, 'A stranger carries a story.'],
  [{ s: { n: 'king' }, v: 'sleep', and: { s: { n: 'grain' }, v: 'grow' } }, 'The king sleeps and the grain grows.'],
  [{ s: { n: 'word' }, neg: 1, v: 'return' }, 'A word does not come back.'],
  [{ s: { n: 'sea' }, v: 'eat', o: { n: 'name', pl: 1 } }, 'The sea eats names.'],
  [{ s: { n: 'mother' }, v: 'build', o: { n: 'house' }, and: { s: { n: 'child' }, v: 'open', o: { n: 'gate' } } }, 'The mother builds the house and the child opens the gate.'],
  [{ s: { n: 'bread', adj: 'warm' }, neg: 1, v: 'ask', o: { n: 'name' } }, 'Warm bread does not ask your name.'],
  [{ s: { n: 'crow' }, v: 'love', o: { n: 'war' } }, 'Only the crow loves war.'],
  [{ s: { n: 'lamp' }, neg: 1, v: 'see', o: { n: 'shadow' } }, 'The lamp does not see its own shadow.'],
  [{ s: { n: 'bee' }, neg: 1, v: 'forget', o: { n: 'summer' } }, 'The bee does not forget summer.'],
  [{ s: { n: 'wall', adj: 'high' }, v: 'fall', and: { s: { n: 'grass' }, v: 'remember' } }, 'High walls fall, and the grass remembers.'],
  [{ s: { n: 'boat', adj: 'broken' }, v: 'know', o: { n: 'harbour' } }, 'The broken boat knows the harbour best.']
];
// four-line verses, for singing
W.VERSES = [
  [[{ s: { n: 'river' }, v: 'carry', o: { n: 'star', pl: 1 } }, 'The river carries the stars'], [{ s: { n: 'night' }, v: 'open' }, 'the night opens'], [{ s: { n: 'mother' }, v: 'sing' }, 'my mother is singing'], [{ s: { n: 'child' }, v: 'sleep' }, 'the child sleeps']],
  [[{ s: { n: 'sail', adj: 'white' }, v: 'return' }, 'The white sail returns'], [{ s: { n: 'sea' }, neg: 1, v: 'sleep' }, 'the sea does not sleep'], [{ s: { n: 'harbour' }, v: 'wait' }, 'the harbour is waiting'], [{ s: { n: 'lamp', adj: 'small' }, v: 'burn' }, 'one small lamp burns']],
  [[{ s: { n: 'snow' }, v: 'fall' }, 'Snow is falling'], [{ s: { n: 'mountain' }, v: 'remember', o: { n: 'name', pl: 1 } }, 'the mountain remembers our names'], [{ s: { n: 'fire' }, v: 'wait' }, 'the fire waits'], [{ s: { n: 'friend' }, v: 'walk' }, 'a friend is walking home']],
  [[{ s: { n: 'king', adj: 'old' }, v: 'die' }, 'The old king dies'], [{ s: { n: 'grain' }, v: 'grow' }, 'the grain grows'], [{ s: { n: 'king', adj: 'new' }, v: 'fall' }, 'the new king falls'], [{ s: { n: 'grain' }, v: 'grow' }, 'the grain grows']],
  [[{ s: { n: 'dawn' }, v: 'open', o: { n: 'field', pl: 1 } }, 'Dawn opens the fields'], [{ s: { n: 'bird' }, v: 'ask' }, 'a bird asks'], [{ s: { n: 'wind' }, v: 'know' }, 'the wind knows'], [{ s: { n: 'heart' }, v: 'return' }, 'the heart returns']]
];

// ---- writing systems ----------------------------------------------------------------
W.makeScript = function (seed) {
  const r = new W.Rng(seed), kind = r.w([['alphabet', 4], ['syllabary', 3], ['abugida', 3]]), hand = r.pick(['carved', 'reed', 'brush', 'wedge', 'thread']);
  return { seed, kind, hand, dir: r.w([['ltr', 6], ['ttb', 3]]), bar: hand === 'thread' || r.p(.2), dots: r.p(.35), n: hand === 'wedge' ? 4 : r.ri(2, 3) };
};
W.SCRIPT_NOTE = { carved: 'cut in straight strokes, for stone and bone', reed: 'round, for a reed pen on leaves', brush: 'written with a soft brush', wedge: 'pressed into wet clay', thread: 'hung from a line like knots on a cord' };
W.glyph = function (sc, key) { // strokes on a 0..1 square
  const r = new W.Rng(W.hash('g' + key, sc.seed)), P = () => [r.pick([.12, .5, .88]), r.pick([.1, .37, .63, .9])], out = []; let a = P();
  for (let i = 0; i < sc.n; i++) {
    let b, g = 0; do b = P(); while (Math.hypot(a[0] - b[0], a[1] - b[1]) < .35 && g++ < 9);
    if (sc.hand === 'wedge') { const h = r.p(.5), p = P(); out.push({ k: 'w', p, d: h ? [.42, 0] : [0, .42] }); continue; }
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, k = sc.hand === 'carved' ? 0 : r.r(.25, .6) * (r.p(.5) ? 1 : -1);
    out.push({ k: 'l', a, b, c: [mx - (b[1] - a[1]) * k, my + (b[0] - a[0]) * k] }); a = r.p(.72) ? b : P();
  }
  if (sc.dots && r.p(.35)) out.push({ k: 'd', p: P() }); if (sc.hand === 'reed' && r.p(.3)) out.push({ k: 'o', p: P() }); return out;
};
W.scriptUnits = function (sc, w) {
  w = w.replace(/:/g, ''); const u = [];
  if (sc.kind === 'alphabet') for (const c of w) u.push([c]); else { const re = new RegExp(`(${C})?(${V})|(${C})`, 'g'); let m; while ((m = re.exec(w))) sc.kind === 'syllabary' ? u.push([m[0]]) : u.push([m[1] || m[3] || '_', m[2] && m[2] !== 'a' ? '^' + m[2] : null]); } return u;
};
W.scriptSVG = function (sc, words, size = 34, color = 'currentColor') {
  const v = sc.dir === 'ttb', gap = size * 1.12; let x = 0, y = 0, mx = 0, my = 0, d = '', f = ''; const n = z => z.toFixed(1), sw = { carved: .07, reed: .075, brush: .1, wedge: .05, thread: .06 }[sc.hand] * size;
  const draw = (k, X, Y, s) => { for (const g of W.glyph(sc, k)) { const p = q => `${n(X + q[0] * s)} ${n(Y + q[1] * s)}`; if (g.k === 'l') d += `M${p(g.a)}Q${p(g.c)} ${p(g.b)}`; else if (g.k === 'd') f += `<circle cx="${n(X + g.p[0] * s)}" cy="${n(Y + g.p[1] * s)}" r="${n(s * .075)}"/>`; else if (g.k === 'o') d += `M${n(X + (g.p[0] - .1) * s)} ${n(Y + g.p[1] * s)}a${n(.1 * s)} ${n(.1 * s)} 0 1 0 ${n(.2 * s)} 0a${n(.1 * s)} ${n(.1 * s)} 0 1 0 ${n(-.2 * s)} 0`; else { const [a, b] = g.p, h = g.d[0] > 0, q = s * .15; const A = X + a * s * .7, B = Y + b * s * .7; f += h ? `<path d="M${n(A)} ${n(B - q)}L${n(A + q)} ${n(B)}L${n(A)} ${n(B + q)}Z"/>` : `<path d="M${n(A - q)} ${n(B)}L${n(A)} ${n(B + q)}L${n(A + q)} ${n(B)}Z"/>`; d += h ? `M${n(A)} ${n(B)}h${n(s * .45)}` : `M${n(A)} ${n(B)}v${n(s * .45)}`; } } };
  words.forEach((w, i) => { for (const u of W.scriptUnits(sc, w)) { const X = v ? x : x, Y = y; draw(u[0], X, Y + size * .08, size * .92); if (u[1]) draw(u[1], X + size * .3, Y - size * .22, size * .4); if (sc.bar) d += v ? `M${n(X)} ${n(Y)}v${n(gap)}` : `M${n(X - size * .06)} ${n(Y)}h${n(gap)}`; if (v) y += gap; else x += gap; mx = Math.max(mx, X + size); my = Math.max(my, Y + size); } if (v) { y = 0; x += gap * 1.25; } else x += gap * .55; });
  const p = size * .28; return `<svg class="scr" viewBox="${n(-p)} ${n(-p)} ${n(mx + p * 2)} ${n(my + p * 2)}" width="${n(mx + p * 2)}" height="${n(my + p * 2)}" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="${n(sw)}" stroke-linecap="${sc.hand === 'carved' || sc.hand === 'wedge' ? 'square' : 'round'}" stroke-linejoin="round"/><g fill="${color}">${f}</g></svg>`;
};
// what an invented word sounds like, in plain letters
W.soundsLike = w => { const m = { N: 'ng', S: 'sh', Z: 'zh', C: 'ch', J: 'j', T: 'th', D: 'th', G: 'gh', x: 'kh', c: 'ts', L: 'hl', j: 'y', y: 'ü', 2: 'ö', '@': 'uh', E: 'eh', O: 'aw' }; return [...w].map(c => m[c] || (c === ':' ? '' : c)).join(''); };
})(typeof self !== 'undefined' ? self : globalThis);
