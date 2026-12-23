// the hundred questions: complete, no repeats, and the same chances whichever ones come up
for (const f of ['core', 'lang', 'lore', 'map', 'rules', 'questions', 'realm']) require('../js/' + f + '.js');
const assert = require('assert'), all = W.QUESTIONS.flat(); assert.equal(W.QUESTIONS.length, 4); for (const g of W.QUESTIONS) assert.equal(g.length, 25);
for (const q of all) { assert(q.q && q.a.length === 4 && q.a.every(a => a[0] && a[0].length < 60), q.q); } assert.equal(new Set(all.map(q => q.q)).size, 100);
const seen = {}, got = new Set(); for (let i = 0; i < 25; i++) { const k = W.pickQuestions(seen); k.forEach((x, g) => { got.add(g + ':' + x); (seen[g] = seen[g] || []).push(x); }); } assert(got.size >= 96);
let n = 0; for (let i = 0; i < 400; i++) { const r = new W.Rng(i), ans = [0, 1, 2, 3].map(() => r.i(4)), c = W.capitalOf('Tom' + i, 'x'), s = { name: 'Tom', realm: 'Tomia', ans, qs: [r.i(25), r.i(25), r.i(25), r.i(25)], type: W.typeOf(ans), cap: c.s, mean: c.mean }, e = W.chronicle(s, 'x').E; assert(e.every(x => x[1] && !/[{}]|undefined/.test(x[1]))); assert.equal(new Set(e.map(x => x[1])).size, e.length); n++; }
console.log('100 questions,', n, 'histories checked');
