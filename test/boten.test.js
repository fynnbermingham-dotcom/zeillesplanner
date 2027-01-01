const test = require('node:test'), assert = require('node:assert');
require('../app/boten/engine.js'); require('../app/boten/data.js');
const E = globalThis.Engine, D = globalThis.Data;
const noMotor = st => (st.boats.filter(b => b.type === 'motor').forEach(b => b.auto = false), st);
const les = (st, id, datum) => { const r = E.solve(st, { seed: +id.slice(1) }); assert(r.ok);
  st.lessons.push({ id, datum, stamp: st.lessons.length, boten: st.boats.map(b => ({ bid: b.id, naam: b.naam, type: b.type, lln: E.members(r.plaats, b.id).map(x => ({ id: x, naam: x })) })) }); return r.plaats; };

test('8 cursisten, 6 boten, 1 kapot: geldig bij 100 seeds', () => {
  const st = D.voorbeeld();
  for (let seed = 0; seed < 100; seed++) {
    const r = E.solve(st, { seed, rondes: 2, stappen: 1500 });
    assert.equal(Object.keys(r.plaats).length, 8);
    assert.deepEqual(E.violations(st, r.plaats), []);
    assert(!Object.values(r.plaats).some(b => b === 'p3' || b[0] === 'm'));
  }
});
test('zoeker vindt het echte optimum (alle mogelijkheden nageteld)', () => {
  for (const mode of ['mix', 'gelijk', 'geen']) {
    const st = noMotor(D.voorbeeld()); st.opts.niveau = mode;
    const p = E.problem(st, {}), sc = E.scorer(st, p), a = Array(8); let best = Infinity;
    const rec = i => { if (i === 8) { best = Math.min(best, sc.total(a)); return; }
      for (let b = 0; b < 6; b++) { if (p.boats[b].dicht) continue; let n = 0, bad = false;
        for (let j = 0; j < i; j++) if (a[j] === b) { n++; bad ||= p.bad[i][j]; }
        if (bad || n >= p.boats[b].cap) continue; a[i] = b; rec(i + 1); } };
    rec(0);
    const r = E.solve(st, { seed: 7 });
    assert(Math.abs(r.kosten - best) < 1e-6, `${mode}: ${r.kosten} vs ${best}`);
  }
});
test('niveaumodi geven echt andere paren', () => {
  const st = D.voorbeeld(); st.students.forEach(s => { s.samen = []; s.niet = []; s.voorkeur = ''; });
  const dif = m => { st.opts.niveau = m; const p = E.solve(st, { seed: 3 }).plaats; let d = 0;
    st.boats.forEach(b => { const l = E.members(p, b.id).map(i => E.byId(st.students, i).niveau); if (l.length === 2) d += Math.abs(l[0] - l[1]); }); return d; };
  assert(dif('mix') > dif('gelijk'));
});
test('te weinig plaatsen noemt aantallen en de kapotte boot', () => {
  const st = noMotor(D.voorbeeld()); st.students.push(D.student('s9', 'Jip', 2, 30));
  const r = E.solve(st); assert.equal(r.ok, false);
  assert.equal(r.waarom.soort, 'plaatsen'); assert.equal(r.waarom.plaatsen, 8); assert.deepEqual(r.waarom.kapot, ['p3']);
  assert.deepEqual(r.waarom.motor, ['m1', 'm2']);
});
test('motorboot alleen als zeilboten vol zijn', () => {
  const st = D.voorbeeld(); st.students.push(D.student('s9', 'Jip', 2, 30));
  const r = E.solve(st); assert.equal(Object.values(r.plaats).filter(b => b[0] === 'm').length, 1);
});
test('niet-samen-kliek wordt als blokkade genoemd', () => {
  const st = noMotor(D.voorbeeld()); st.boats = st.boats.filter(b => ['p1', 'p2', 'm1'].includes(b.id));
  st.students = st.students.slice(0, 3); st.students.forEach((s, i, l) => { s.samen = []; s.niet = l.filter(x => x !== s).map(x => x.id); });
  const w = E.solve(st).waarom; assert.deepEqual(w.regels.map(r => r.k), ['niet', 'niet', 'niet']);
});
test('dubbel conflict: elke genoemde regel is echt nodig', () => {
  const st = D.voorbeeld(); const vast = { s1: 'p3', s4: 'p1', s8: 'p1' };
  const w = E.solve(st, { vast }).waarom; assert.equal(w.soort, 'regels');
  assert(w.regels.length >= 2 && w.regels.length <= 3, JSON.stringify(w));
});
test('sloten blijven staan bij husselen, en uitkomst verandert', () => {
  const st = D.voorbeeld(), vast = { s2: 'p1' }; let recent = [], seen = new Set();
  for (let k = 0; k < 6; k++) { const r = E.solve(st, { vast, seed: k, recent }); assert.equal(r.plaats.s2, 'p1');
    seen.add(JSON.stringify(r.plaats)); recent = [r.plaats, ...recent].slice(0, 3); }
  assert(seen.size >= 5, 'verschillend: ' + seen.size);
});
test('rotatie: vier Bic-fans krijgen in 4 lessen elk 2x een Bic', () => {
  const st = D.voorbeeld(); st.students.forEach((s, i) => { s.samen = []; s.niet = []; s.voorkeur = i < 4 ? 'bic' : 'pico'; s.niveau = 2; s.gewicht = 50; });
  const n = {}; for (let k = 1; k <= 4; k++) { const p = les(st, 'l' + k, '2027-01-0' + k); for (const s in p) if (p[s][0] === 'b') n[s] = (n[s] || 0) + 1; }
  assert.deepEqual(n, { s1: 2, s2: 2, s3: 2, s4: 2 });
});
test('rotatie: partners wisselen', () => {
  const st = D.voorbeeld(); st.students.forEach(s => { s.samen = []; s.niet = []; });
  const pr = p => new Set(Object.keys(p).flatMap(a => Object.keys(p).filter(b => a < b && p[a] === p[b]).map(b => a + b)));
  const a = pr(les(st, 'l1', '2027-01-01')), b = pr(les(st, 'l2', '2027-01-02')); assert(![...a].some(x => b.has(x)));
});
test('kielboot: nooit vanzelf, ook niet bij veel wind, wens of volle boten; gekozen cursisten blijven', () => {
  const st = D.voorbeeld(); st.boats.push(D.boat('k1', 'kiel', 'Kielboot 1')); st.opts.wind = true; st.students[0].voorkeur = 'kiel'; st.students.push(D.student('s9', 'Jip', 1, 30));
  const p = E.solve(st).plaats; assert.equal(E.members(p, 'k1').length, 0); assert.equal(Object.values(p).filter(b => b[0] === 'm').length, 1);
  assert.deepEqual(E.members(E.solve(st, { vast: { s2: 'k1', s5: 'k1' } }).plaats, 'k1').sort(), ['s2', 's5']);
});
test('24 cursisten: snel en geldig; 13 onderling niet samen in 12 boten: bewezen onmogelijk', () => {
  const st = D.leeg(); for (let i = 0; i < 12; i++) st.boats.push(D.boat('p' + i, 'pico', 'Pico ' + i));
  for (let i = 0; i < 24; i++) st.students.push(D.student('x' + i, 'N' + i, i % 3 + 1, 50, '', [], i % 5 ? [] : ['x' + (i + 1) % 24]));
  let t = Date.now(); const r = E.solve(st); t = Date.now() - t; assert.deepEqual(E.violations(st, r.plaats), []); console.log('24 cursisten:', t, 'ms'); assert(t < 1500);
  noMotor(st); for (let i = 0; i < 13; i++) st.students[i].niet = st.students.slice(0, 13).filter((_, j) => j !== i).map(s => s.id);
  t = Date.now(); assert.equal(E.solve(st).ok, false); console.log('uitleg:', Date.now() - t, 'ms');
});
// Vier cursisten in twee Picos; elke regel hieronder moet winnen van alle lagere samen.
const vier = () => { const st = D.voorbeeld(); st.boats = ['p1', 'p2'].map(i => D.boat(i, 'pico', i)); st.students = [1, 1, 4, 4].map((n, i) => D.student('s' + (i + 1), 'N' + i, n, 50)); return st; };
const ooit = (st, paren, datum) => st.lessons.push({ id: datum, datum, naam: '', stamp: 1, boten: paren.map((l, i) => ({ bid: 'p' + (i + 1), naam: '', type: 'pico', lln: l.map(id => ({ id, naam: id })) })) });
const maat = (p, s) => Object.keys(p).find(x => x !== s && p[x] === p[s]);
const altijd = (st, s, m) => { for (let seed = 0; seed < 12; seed++) assert.equal(maat(E.solve(st, { seed }).plaats, s), m); };
test('volgorde: samen, dan lievelingsboot, dan maatje, dan niveau', () => {
  let st = vier(); st.opts.niveau = 'gelijk'; altijd(st, 's1', 's2');                                   // alleen niveau
  ooit(st, [['s1', 's2'], ['s3', 's4']], '2026-01-01'); for (let k = 2; k < 7; k++) ooit(st, [], '2026-01-0' + k); assert.notEqual(maat(E.solve(st).plaats, 's1'), 's2');   // zes lessen terug wint van niveau
  ooit(st, [], '2026-01-07'); altijd(st, 's1', 's2');                                                   // zeven lessen terug telt niet meer
  st.lessons = []; for (let k = 1; k < 7; k++) ooit(st, [['s1', 's2'], ['s3', 's4']], '2026-01-0' + k); st.students[0].samen = ['s2']; altijd(st, 's1', 's2');   // graag samen wint van steeds hetzelfde maatje
  st = vier(); st.opts.niveau = 'gelijk'; st.boats = [D.boat('p1', 'pico', 'p1'), D.boat('b1', 'bic', 'b1'), D.boat('b2', 'bic', 'b2')]; ['s1', 's2'].forEach((_, i) => st.students[i].voorkeur = 'bic'); for (let k = 1; k < 7; k++) ooit(st, [['s3', 's4']], '2026-01-0' + k);
  altijd(st, 's3', 's4');                                                                              // lievelingsboot wint van maatje
  st.students[0].samen = ['s2']; altijd(st, 's1', 's2');                                               // samen wint van lievelingsboot
});
test('4 Picos en 9 cursisten geeft 8 op het water en 1 in de motorboot', () => {
  const st = D.voorbeeld(); st.boats = st.boats.filter(b => b.type !== 'bic'); st.boats.forEach(b => b.kapot = false); st.students.push(D.student('s9', 'Jip', 2, 30));
  const p = E.solve(st).plaats; assert.equal(Object.values(p).filter(b => b[0] === 'p').length, 8); assert.equal(Object.values(p).filter(b => b[0] === 'm').length, 1);
});
test('elke Pico en Bic krijgt minstens 1 cursist als er genoeg zijn', () => {
  for (const n of [5, 6, 7]) for (const mode of ['mix', 'gelijk', 'geen']) for (let seed = 0; seed < 10; seed++) { const st = D.voorbeeld(); st.opts.niveau = mode; st.students = st.students.slice(0, n);
    st.students.forEach(s => { s.samen = st.students.filter(x => x !== s && !s.niet.includes(x.id)).map(x => x.id); s.voorkeur = 'pico'; });
    const p = E.solve(st, { seed }).plaats; for (const b of ['p1', 'p2', 'p4', 'b1', 'b2']) assert(E.members(p, b).length >= 1, n + mode + b); }
});
test('met de hand 3 in een Pico blijft staan; de knop zet nooit extra mensen; 2 op een Bic kan niet', () => {
  const st = D.voorbeeld(), r = E.solve(st, { vast: { s1: 'p1', s2: 'p1', s3: 'p1' } }); assert(r.ok); assert.equal(E.members(r.plaats, 'p1').length, 3); assert(E.violations(st, r.plaats).every(v => v.mag && v.bid === 'p1'));
  assert.equal(E.solve(st, { vast: { s1: 'b1', s2: 'b1' } }).ok, false);
});
test('afwezigen tellen niet mee', () => { const st = D.voorbeeld(); st.students[0].aanwezig = false; const r = E.solve(st); assert.equal(Object.keys(r.plaats).length, 7); });
test('gewicht: boven het fabrieksmaximum alleen als het niet anders kan, nooit blokkerend', () => {
  const st = D.voorbeeld(); st.students.forEach(s => { s.samen = []; s.niet = []; s.voorkeur = ''; });
  st.students[0].gewicht = 70; const p = E.solve(st).plaats;
  st.boats.filter(b => b.type === 'pico' || b.type === 'bic').forEach(b => { const m = E.members(p, b.id); if (m.length) assert(E.load(st, m) <= E.grens(st, b).max, b.naam); });
  st.students.forEach(s => s.gewicht = 100); assert(E.solve(st).ok);
});
test('wissel: 8+1 wordt 5+4, elke Pico houdt minstens 1; te veel eruit wordt geweigerd', () => {
  const st = D.voorbeeld(); st.boats = st.boats.filter(b => b.type !== 'bic'); st.boats.forEach(b => b.kapot = false); st.students.push(D.student('s9', 'Jip', 2, 30)); st.students.forEach(s => s.niet = []);
  const p = E.solve(st).plaats, aan = E.members(p, 'm1'), op = b => E.members(p, b); assert.equal(aan.length, 1);
  const w = E.wissel(st, p, 'm1', [...op('p1'), ...op('p2')], aan); assert(w.ok); assert.equal(E.members(w.plaats, 'm1').length, 4);
  for (const b of ['p1', 'p2', 'p3', 'p4']) assert(E.members(w.plaats, b).length >= 1, b); assert.deepEqual(E.violations(st, w.plaats), []); assert.equal(Object.keys(w.plaats).length, 9);
  const een = E.wissel(st, p, 'm1', [op('p1')[0]], aan); assert.equal(een.plaats[aan[0]], 'p1'); assert.deepEqual(een.verplaatst, []);
  assert.equal(E.wissel(st, p, 'm1', [...op('p1'), ...op('p2'), op('p3')[0]], aan).regel, 'vol');
  st.boats.find(b => b.id === 'm1').plaatsen = 9; assert.equal(E.wissel(st, p, 'm1', [...op('p1'), ...op('p2'), ...op('p3')], []).regel, 'leeg');
});
