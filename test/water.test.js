const { test } = require('node:test'), assert = require('node:assert'), W = require('../app/water/reken.js');
const r = (a, b, f) => { const u = []; for (let t = a; t <= b; t += 600) u.push([t, f(t)]); return u; }, punt = o => ({ code: 'x', naam: 'X', gemeten: [], verwacht: [], getij: [], ...o });
test('keert bij hoog- en laagwater, rimpels tellen niet', () => {
  const k = W.keren(r(0, 90000, t => 90 + 30 * Math.sin(t / 7000) + (t % 1200 ? 1 : 0)), 0);
  assert.deepEqual(k.map(x => x.soort), ['hoog', 'laag', 'hoog', 'laag']); assert.ok(Math.abs(k[0].t - 7000 * Math.PI / 2) < 1300);
});
test('verse meting: stand, trend en verschil met normaal', () => {
  const p = W.punt(punt({ gemeten: r(0, 7200, t => 50 + t / 600), getij: r(0, 9000, () => 70) }), 7300);
  assert.equal(p.cm, 62); assert.equal(p.trend, 'stijgt'); assert.equal(p.verschil, -8); assert.match(W.zin(p), /8 cm lager dan normaal/);
});
test('oude meting: verwachting voor nu, anders gemarkeerd als oud', () => {
  const g = r(0, 600, () => 50), a = W.punt(punt({ gemeten: g, verwacht: r(0, 40000, t => 50 + t / 1000) }), 20000);
  assert.ok(a.verwacht); assert.equal(a.cm, 70);
  const b = W.punt(punt({ gemeten: g }), 20000); assert.ok(b.oud); assert.equal(b.trend, null); assert.equal(W.punt(punt({}), 0).cm, null);
});
test('stroming: in, uit, stil en verouderd', () => {
  const s = (g, v) => W.stroom({ richting: [[0, g]], snelheid: [[0, v]] }, 60)?.kant;
  assert.equal(s(70, .5), 'in'); assert.equal(s(250, .5), 'uit'); assert.equal(s(250, .05), 'stil'); assert.equal(W.stroom({ richting: [[0, 1]], snelheid: [[0, 1]] }, 9999), null);
});
