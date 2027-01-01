// Onafhankelijke controle van de gevorderde situaties: antwoord opnieuw uit vorm en ligging, en de film veilig.
require('../app/wijkt/engine.js'); require('../app/wijkt/gevorderd.js'); const Q = globalThis.Quiz, assert = require('assert');
const N = +process.argv[2] || 200, R = Math.PI / 180, lat = (s, p) => p.x * Math.cos(s.as * R) - p.y * Math.sin(s.as * R), langs = (s, p) => p.x * Math.sin(s.as * R) + p.y * Math.cos(s.as * R);
const zeilSb = (s, b) => ((s.wind - b.h) % 360 + 360) % 360 > 180, rang = { motor: 0, spier: 1, zeil: 2 };
function wie(s) {                                             // eigen lezing van het BPR, los van de makers
  const [a, b] = s.boten, half = s.frames[80], mee = b => Math.cos((b.h - s.as) * R) > .7;
  if (a.vorm === 'pont' || b.vorm === 'pont') return a.vorm === 'pont' ? 1 : 0;
  if (s.neven) { const n = Math.abs(lat(s, half[0])) > 30 ? 0 : 1; return s.bord ? n : s.boten[n].groot ? 1 - n : n; }
  if (s.engte) {
    if (s.stroom !== null) return Math.cos((a.h - s.stroom) * R) < 0 ? 0 : 1;
    if (!!a.groot !== !!b.groot) return a.groot ? 1 : 0;
    const zeilt = q => q.t === 'zeil' && Math.abs(Math.cos((s.wind - s.as) * R)) < .5, k = [a, b].map(q => (q.t === 'zeil' && !zeilt(q) ? -1 : rang[q.t]));
    if (k[0] !== k[1]) return k[0] < k[1] ? 0 : 1;
    if (a.t === 'zeil') { assert.notEqual(zeilSb(s, a), zeilSb(s, b)); return zeilSb(s, a) ? 0 : 1; }
    assert.equal(s.engte, 'kant'); return mee(a) ? 0 : 1;      // het blok ligt rechts van de as
  }
  if (s.as !== null && !s.loswal) { const w = [a, b].map(q => (mee(q) ? lat(s, q) : -lat(s, q)) > 20); assert.notEqual(w[0], w[1]); return w[0] ? 1 : 0; }
  if (!!a.groot !== !!b.groot) return a.groot ? 1 : 0;
  if (a.t !== b.t) return rang[a.t] < rang[b.t] ? 0 : 1;
  if (Math.cos((a.h - b.h) * R) < -.97) return a.t === 'zeil' ? (zeilSb(s, a) ? 0 : 1) : 2;
  const c = (b.x - a.x) * Math.cos(a.h * R) - (b.y - a.y) * Math.sin(a.h * R); return c > 0 ? 0 : 1;
}
let n = 0; const types = ['groot', 'spier', 'rechts', 'tegen', 'tegenwal', 'neven', 'blauw', 'pont', ...['stroom', 'groot', 'kruiser', 'soort', 'zeil', 'hindernis'].map(x => 'engte-' + x)];
for (const t of types) { const c = {}; let krap = 1e9, hoek = 0;
  for (let i = 0; i < N; i++) { const s = Q.maak(t, 4, i * 7919 + 13); n++;
    try {
      assert.equal(s.wijkt, wie(s), 'antwoord'); assert.equal(s.frames.length, 311); const gr = s.boten.some(b => b.groot);
      let min = 1e9; for (const f of s.frames) { min = Math.min(min, Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y)); f.forEach((p, j) => { assert(Number.isFinite(p.x + p.y + p.h));
        if (s.boten[j].t === 'zeil' && s.man?.soort !== 'overstag') { const a = Math.abs(Q.twa(p.h, s.wind)); assert(a >= 41 && a <= 170, 'niet te bezeilen ' + a); hoek = Math.max(hoek, a); }
        if (s.as !== null && !s.neven && s.boten[j].vorm !== 'pont') assert(Math.abs(lat(s, p)) < 26, 'te dicht op de wal');
        if (s.engte && Math.abs(langs(s, p)) < 16) assert(s.engte === 'kant' ? lat(s, p) < -12 : Math.abs(lat(s, p)) < 6, 'raakt de engte ' + lat(s, p)); }); }
      krap = Math.min(krap, min); assert(min >= (gr ? 17 : 13), 'te dichtbij ' + min);
      const h = s.frames[80]; assert(Math.hypot(h[0].x - h[1].x, h[0].y - h[1].y) >= 16, 'tikvlak'); h.forEach(p => assert(Math.max(Math.abs(p.x), Math.abs(p.y)) < 48, 'buiten beeld'));
      assert(/^BPR art\. 6\.\d/.test(Q.artikel(s)), Q.artikel(s)); for (const x of [Q.uitleg(s), Q.manTekst(s), Q.feit(s)]) assert(x && !/undefined|null/.test(x), x);
      const k = s.regel + ' ' + s.boten.map(b => b.vorm || b.t).join('/') ; c[k] = (c[k] || 0) + 1;
    } catch (e) { console.error(t, i, e.message); process.exitCode = 1; } }
  console.log(t, 'krapst', krap.toFixed(1), JSON.stringify(c)); }
for (let i = 0; i < 200; i++) assert.equal(Q.ronde(4, i).length, 10); for (const g of Q.REGELS) for (const q of Q.regelronde(g[0], 5)) Q.maak(q.type, q.niveau, q.seed);
require('../app/wijkt/kennis.js');
for (const q in Kennis.QUIZ) { const l = Kennis.QUIZ[q][2]; assert.equal(new Set(l.map(k => k[0])).size, l.length); assert.equal(new Set(l.map(k => k[2])).size, l.length, 'dubbel antwoord');
  for (const k of l) for (let i = 0; i < 5; i++) { const v = Kennis.kaart(q, k[0], i); assert.equal(new Set(v.opties).size, 4); assert.equal(v.opties[v.goed], k[2]); assert(!/undefined|NaN/.test(v.svg + v.uitleg + v.bron), k[0]); }
  assert.equal(new Set(Kennis.ronde(q, 3).map(x => x.id)).size, Math.min(10, l.length)); }
console.log(process.exitCode ? 'FOUT' : 'OK', n);
