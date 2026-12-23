// Finds the best voice on offer: Google's (built into Chrome), then Claude's, then the page's own synthesiser.
(function (root) {
const W = root.W;
// Invented words are respelled for a real language with steady vowels, so a natural voice says them properly.
const front = c => 'eiyE2'.includes(c || '-'), BASE = { ':': '', "'": '', q: 'k', '@': 'e', E: 'e', O: 'o', D: 'd', L: 'l', G: 'g', N: 'ng' };
const SPELL = {
  es: { S: 'sh', Z: 'y', C: 'ch', J: 'y', T: 'z', x: 'j', h: 'j', j: 'y', w: 'u', z: 's', c: 'ts', y: 'i', 2: 'e', v: 'b', g: n => front(n) ? 'gu' : 'g' },
  it: { S: n => front(n) ? 'sc' : 'sci', Z: n => front(n) ? 'g' : 'gi', C: n => front(n) ? 'c' : 'ci', J: n => front(n) ? 'g' : 'gi', k: n => front(n) ? 'ch' : 'c', q: n => front(n) ? 'ch' : 'c', g: n => front(n) ? 'gh' : 'g', G: n => front(n) ? 'gh' : 'g', T: 't', x: n => front(n) ? 'ch' : 'c', h: '', j: 'i', w: 'u', z: 's', c: 'z', y: 'i', 2: 'e' },
  id: { S: 'sy', Z: 'z', C: 'c', J: 'j', T: 't', x: 'kh', j: 'y', w: 'w', c: 'ts', y: 'i', 2: 'e', v: 'f' },
  de: { S: 'sch', Z: 'sch', C: 'tsch', J: 'dsch', T: 't', x: 'ch', j: 'j', w: 'u', z: 's', c: 'z', v: 'w', y: 'ü', 2: 'ö' },
  en: { S: 'sh', Z: 'zh', C: 'ch', J: 'j', T: 'th', x: 'kh', j: 'y', w: 'w', c: 'ts', y: 'oo', 2: 'er', a: 'ah', i: 'ee', u: 'oo', e: 'eh', o: 'oh', '@': 'uh', O: 'aw', E: 'eh' }
};
W.respell = (w, l) => { const m = Object.assign({}, BASE, SPELL[l]); let o = ''; for (let i = 0; i < w.length; i++) { const v = m[w[i]], n = w[i + 1] === ':' ? w[i + 2] : w[i + 1]; o += v === undefined ? w[i] : typeof v === 'function' ? v(n) : v; } return o || w; };

W.Speaker = function (opt) { // opt: own(words, L, o) plays the synthesiser, pref, save(pref)
  const syn = root.speechSynthesis, S = { pref: opt.pref || 'auto', claude: null, langs: [] }; let run = 0, vs = [], dud = false; const lost = () => { dud = true; opt.change && opt.change(); };
  const load = () => { try { vs = syn ? syn.getVoices() : []; } catch { vs = []; } }; load(); if (syn && syn.addEventListener) syn.addEventListener('voiceschanged', () => { load(); opt.change && opt.change(); });
  const droid = /Android/.test(root.navigator ? navigator.userAgent : ''), isG = v => /google/i.test(v.name + v.voiceURI) || droid; // on Android the browser hands speech to the phone's engine, usually Google's
  const pick = (langs, sex, seed) => { const g = vs.filter(isG); for (const l of langs) { let c = g.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(l.toLowerCase())); if (!c.length) continue; const sx = c.filter(v => sex === 'f' ? /female/i.test(v.name) : /(^|[^e])male/i.test(v.name) && !/female/i.test(v.name)); if (sx.length) c = sx; return c[seed % c.length]; } return null; };
  S.list = () => [...(!dud && vs.some(isG) ? ['google'] : []), ...(S.claude ? ['claude'] : []), 'own'];
  S.now = () => { const l = S.list(); return l.includes(S.pref) ? S.pref : l[0]; };
  S.label = () => ({ google: vs.some(v => /google/i.test(v.name + v.voiceURI)) ? 'Google voice' : 'phone’s own voice', claude: 'Claude voice', own: 'built-in voice' })[S.now()];
  S.next = () => { const l = S.list(); S.pref = l[(l.indexOf(S.now()) + 1) % l.length]; opt.save(S.pref); };
  S.stop = () => { run++; try { syn && syn.cancel(); } catch { } if (S.claude && S.claude.active()) S.claude.stop().catch(() => { }); };
  const google = (text, v, o, id) => new Promise(res => { const u = new SpeechSynthesisUtterance(text); let began = false; u.voice = v; u.lang = v.lang; u.rate = o.rate || .9; u.pitch = o.sex === 'f' ? 1.05 + (o.seed % 5) * .04 : (/male/i.test(v.name) && !/female/i.test(v.name) ? .95 : .72) + (o.seed % 5) * .03; u.onstart = () => { began = true; }; u.onend = () => res(true); u.onerror = e => res(began || id !== run || e.error === 'interrupted' || e.error === 'canceled'); S.u = u; syn.speak(u); setTimeout(() => { if (!began && id === run) { syn.cancel(); res(false); } }, 2600); });
  const NAMES = ['buttery', 'airy', 'glassy', 'rounded'];
  const claude = (text, lang, o) => S.claude.speak(text, { voice: NAMES[o.seed % 4], rate: o.rate || .9, language: lang }).then(() => true, e => { const c = e && e.code; if (c === 'not_granted' || c === 'unavailable') { S.claude = null; opt.change && opt.change(); } return c === 'stopped' || c === 'not_granted'; });
  // an invented phrase; each people keeps its own accent
  S.words = async (words, L, o) => {
    S.stop(); const id = run, a = ['es', 'it', 'id', 'de'], k = o.accent % 4, order = [...a.slice(k), ...a.slice(0, k), 'en']; let m = S.now(); const text = l => words.map(w => W.respell(w, l)).join(' ') + '.';
    if (m === 'google') { const v = pick(order, o.sex, o.seed); if (v && await google(text(v.lang.slice(0, 2)), v, o, id)) return; if (id !== run) return; if (v) lost(); m = S.claude ? 'claude' : 'own'; }
    if (m === 'claude') { const l = order.find(q => S.langs.includes(q)) || 'en'; if (await claude(text(l), l, o)) return; if (id !== run) return; }
    opt.own(words, L, o);
  };
  // plain English, for conversation; the synthesiser can't do this one
  S.english = async (text, o) => { S.stop(); const id = run; text = text.slice(0, 1900); let m = S.now(); if (m === 'own') m = S.list()[0]; if (m === 'google') { const v = pick(['en-GB', 'en'], o.sex, o.seed); if (v && await google(text, v, Object.assign({ rate: .98 }, o), id)) return; if (id !== run) return; if (v) lost(); if (S.claude) m = 'claude'; } if (m === 'claude') await claude(text, 'en', Object.assign({ rate: 1 }, o)); };
  S.canEnglish = () => S.list().length > 1;
  if (root.claude && root.claude.use) root.claude.use('tts').then(async t => { S.claude = t || null; if (t) { S.langs = await (t.languages ? t.languages().catch(() => []) : []) || []; opt.change && opt.change(); } }).catch(() => { });
  return S;
};
})(typeof self !== 'undefined' ? self : globalThis);
