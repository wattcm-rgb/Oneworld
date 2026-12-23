// Shared games, kept in Firebase. Practice games live on this phone and use the same four calls.
(function (root) {
const W = root.W, FB = 'https://www.gstatic.com/firebasejs/10.12.2/'; let fb = null, offset = 0;
const connect = async () => { if (fb) return fb; const [a, d] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-database.js')]); const db = d.getDatabase(a.initializeApp(root.CONFIG.firebase)); d.onValue(d.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; }); return fb = { d, db }; };
const clean = v => JSON.parse(JSON.stringify(v));
W.net = {
  now: () => Date.now() + offset,
  async exists(code) { const { d, db } = await connect(); return (await d.get(d.ref(db, `games/${root.CONFIG.prefix}${code}/meta`))).exists(); },
  async open(code, cb, onLink) {
    const { d, db } = await connect(), at = p => d.ref(db, `games/${root.CONFIG.prefix}${code}${p ? '/' + p : ''}`); let last = null;
    const off = d.onValue(at(''), s => { last = s.val(); cb(last); }, e => onLink && onLink(false, e)), off2 = d.onValue(d.ref(db, '.info/connected'), s => onLink && onLink(!!s.val()));
    return { code, data: () => last, close() { off(); off2(); }, set: (p, v) => d.set(at(p), v === null ? null : clean(v)), txn: async (p, f) => { const r = await d.runTransaction(at(p), f); return r.committed; } };
  },
  local(code, cb) { // one phone, no internet needed
    const key = 'oneworld:game:' + code, get = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }; let mem = get(); const save = () => { try { localStorage.setItem(key, JSON.stringify(mem)); } catch { } setTimeout(() => cb(mem), 0); };
    const walk = (p, make) => { const k = p.split('/'), l = k.pop(); let o = mem = mem || {}; for (const x of k) { if (!o[x]) { if (!make) return [null, l]; o[x] = {}; } o = o[x]; } return [o, l]; };
    setTimeout(() => cb(mem), 0); return { code, local: 1, data: () => mem, close() { }, async set(p, v) { const [o, l] = walk(p, 1); if (v === null) delete o[l]; else o[l] = clean(v); save(); }, async txn(p, f) { const [o, l] = walk(p, 1), v = f(o[l] === undefined ? null : o[l]); if (v === undefined) return false; o[l] = v; save(); return true; } };
  }
};
// Orders are scrambled so that nobody sees them by accident. It is a sealed envelope, not a safe.
const key = (code, t, p) => new W.Rng(W.hash(`${code}|${t}|${p}|wax`));
W.seal = (o, code, t, p) => { const r = key(code, t, p), s = unescape(encodeURIComponent(JSON.stringify(o))); let q = ''; for (let i = 0; i < s.length; i++) q += String.fromCharCode(s.charCodeAt(i) ^ r.i(256)); return btoa(q); };
W.unseal = (x, code, t, p) => { try { const r = key(code, t, p), s = atob(x); let q = ''; for (let i = 0; i < s.length; i++) q += String.fromCharCode(s.charCodeAt(i) ^ r.i(256)); return JSON.parse(decodeURIComponent(escape(q))); } catch { return undefined; } };
// grown planets are kept on the phone, so that coming back is quick
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('oneworld', 1); r.onupgradeneeded = () => r.result.createObjectStore('planets', { keyPath: 'w' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
W.shelf = { v: 1, async get(w) { try { const d = await idb(); return await new Promise(ok => { const q = d.transaction('planets').objectStore('planets').get(w); q.onsuccess = () => ok(q.result && q.result.v === W.shelf.v ? q.result.pl : null); q.onerror = () => ok(null); }); } catch { return null; } }, async put(w, pl) { try { const d = await idb(), t = d.transaction('planets', 'readwrite').objectStore('planets'); t.put({ w, v: W.shelf.v, at: Date.now(), pl }); const q = t.getAll(); q.onsuccess = () => q.result.sort((a, b) => b.at - a.at).slice(5).forEach(x => t.delete(x.w)); } catch { } } };
})(typeof self !== 'undefined' ? self : globalThis);
