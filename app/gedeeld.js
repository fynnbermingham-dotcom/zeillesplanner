// De gedeelde leerlingenlijst. Voortgang beheert die; Boten en Lesplan lezen hem hier.
globalThis.Gedeeld = (() => {
'use strict';
const SLEUTEL = 'ezb:voortgang';
let ruw = null, data = null;
function lees() {
  let r = null; try { r = localStorage.getItem(SLEUTEL); } catch {}
  if (r !== ruw) { ruw = r; try { const d = JSON.parse(r); data = d && Array.isArray(d.leerlingen) && Array.isArray(d.sjablonen) ? d : null; } catch { data = null; } }
  return data;
}
const actief = () => (lees()?.leerlingen || []).filter(l => l.actief !== false);
const groepen = () => {
  const m = new Map(); for (const l of actief()) { const g = (l.lesgroep || '').trim(); if (g) m.set(g, [...(m.get(g) || []), l]); }
  return [...m].sort((a, b) => a[0].localeCompare(b[0], 'nl')).map(([naam, leerlingen]) => ({ id: naam, naam, leerlingen }));
};
// '*' is iedereen die actief is.
const groep = id => id === '*' ? { id, naam: 'Alle leerlingen', leerlingen: actief() } : groepen().find(g => g.id === id) || null;
const sjabloon = l => lees()?.sjablonen.find(s => s.id === l.doelSjabloonId);

// Voornaam, met een letter van de achternaam erachter als er twee dezelfde zijn.
function roepnamen(ll) {
  const tel = {}, uit = {}, k = n => n.toLowerCase(), vn = l => (l.voornaam || l.achternaam || 'Naamloos').trim();
  ll.forEach(l => { tel[k(vn(l))] = (tel[k(vn(l))] || 0) + 1; });
  const gebruikt = new Set();
  for (const l of ll) {
    let n = vn(l); const a = (l.achternaam || '').trim().split(/\s+/).at(-1) || '';
    if (tel[k(n)] > 1 && a && l.voornaam) { n = `${vn(l)} ${a[0].toUpperCase()}`; if (gebruikt.has(k(n))) n = `${vn(l)} ${a}`; }
    for (let i = 2, b = n; gebruikt.has(k(n)); i++) n = `${b} ${i}`;
    gebruikt.add(k(n)); uit[l.id] = n;
  }
  return uit;
}

// Niveaus in Boten: 1 beginner, 2 voor CWO 2, 3 voor 2 met vorderingenstaat, 4 voor CWO 3 met vorderingenstaat.
const niveauVan = l => ({ 1: 1, 2: 2, 3: 4 })[sjabloon(l)?.niveau] || 1;
const doelVoor = n => ['zb1', 'zb2', 'zb2', 'zb3'][n - 1];
function voegToe(naam, niveau, lesgroep) {
  const d = lees(); if (!d) return null;
  const [voornaam, ...rest] = naam.trim().split(/\s+/), nu = new Date().toISOString(), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const s = d.sjablonen.find(x => x.id === doelVoor(niveau)) || d.sjablonen[0]; if (!s) return null;
  const l = { id, voornaam, achternaam: rest.join(' '), discipline: s.discipline, bootType: s.discipline === 'kielboot' ? '16m²' : 'Laser Pico', doelSjabloonId: s.id,
    lesgroep: lesgroep === '*' ? '' : lesgroep, actief: true, voortgang: {}, notities: [], aangemaakt: nu, bijgewerkt: nu };
  try { localStorage.setItem(SLEUTEL, JSON.stringify({ ...d, leerlingen: [...d.leerlingen, l], bijgewerkt: nu })); } catch { return null; }
  return id;
}

// Van een onderdeel in Voortgang naar de CWO-eis in Lesplan. Motor, trapeze en spinnaker zitten niet in Lesplan.
const THEORIE = [[/^schiemans/, 'schie'], [/^(zeiltermen|onderdelen)/, 'termen'], [/^reglementen/, 'regels'], [/^veiligheid/, 'veilig'], [/^krachten/, 'krachten'], [/^gedragsregels/, 'gedrag'],
  [/^weers/, 'weer'], [/^(vaarproblematiek|scheepstypen)/, 'schepen'], [/onderhoud/, 'onderhoud'], [/wedstrijdzeilen/, 'wedstrijd'], [/^reefsystemen/, 'reef2']];
const WATER = [[/motor\b|trapeze|spinnaker/, ''], [/langere periode/, 'opruimen'], [/zeilklaar/, 'klaar'], [/te water/, 'water'], [/^verhalen/, 'verhalen'], [/hijsen/, 'hijsen'], [/aanslaan/, 'aanslaan'],
  [/^stand en/, 'stand'], [/^sturen/, 'sturen'], [/^overstag/, 'overstag'], [/breed vaarwater/, 'kruisen'], [/nauw vaarwater/, 'nauw'], [/bovenwinds/, 'bovenwinds'], [/vermijden/, 'vermijd'], [/^gijp/, 'gijp'],
  [/windvlagen/, 'vlagen'], [/^hangtech/, 'gewicht'], [/stilleggen/, 'stil'], [/deinzen/, 'bijz'], [/^planeren/, 'planeren'], [/^achteruit/, 'achteruit'], [/^boei/, 'boei'], [/driehoeksbaan/, 'wedstrijd'],
  [/^aankomen aan lager/, 'aanklw'], [/^afvaren van lager/, 'aflw'], [/^afvaren/, 'afhw'], [/aankomen/, 'aankhw'], [/^afmeren/, 'afmeren'], [/ankeren/, 'anker'], [/trim/, 'trim'],
  [/^omslaan/, 'omslaan'], [/sleep/, 'sleep'], [/peiling/, 'peiling'], [/reglementen/, 'regels'], [/noodzaak van het reven/, 'reefnood'], [/reven/, 'reven'], [/^man-over/, 'mob'], [/^loskomen/, 'grond'], [/samenwerking/, 'bemannen']];
function eisVan(id, naam) {
  const th = id.includes('.theorie.'), n = naam.toLowerCase();
  const r = (th ? THEORIE : WATER).find(([p]) => p.test(n));
  return r && r[1] ? (th ? 't_' : 'e_') + r[1] : null;
}
// Welke eisen staan bij de meeste leerlingen nog open? Alleen verplichte onderdelen onder 'beheerst'.
function openEisen(ll) {
  const tel = {};
  for (const l of ll) {
    const mijn = new Set();
    for (const c of sjabloon(l)?.categorieen || []) for (const o of c.onderdelen) {
      if (!o.verplicht || (l.voortgang?.[o.id]?.status || 0) >= 2) continue;
      const e = eisVan(o.id, o.naam); if (e) mijn.add(e);
    }
    mijn.forEach(e => { tel[e] = (tel[e] || 0) + 1; });
  }
  // Bij gelijke stand eerst op het water, daarna theorie; verder de volgorde van het diploma.
  return Object.entries(tel).map(([eis, n], i) => ({ eis, n, i })).sort((a, b) => b.n - a.n || eisSoort(a) - eisSoort(b) || a.i - b.i);
}
const eisSoort = x => x.eis.startsWith('t_') ? 1 : 0;

const bootLetter = l => l.discipline === 'kielboot' ? 'K' : /optimist/i.test(l.bootType) ? 'O' : /bic/i.test(l.bootType) ? 'B' : 'P';
function lesInvoer(ll, perKiel) {
  const niveaus = [...new Set(ll.map(l => +sjabloon(l)?.niveau || 1))].sort(), boten = [...new Set(ll.map(bootLetter))].sort();
  const twee = ll.some(l => /^zt/.test(l.doelSjabloonId)), kiel = boten.every(b => b === 'K');
  return { n: Math.min(40, Math.max(1, ll.length)), niveaus, boten, opl: kiel ? 'Kielboot' : twee ? 'Zwaardboot 2-mans' : 'Zwaardboot 1-mans', crew: twee ? 2 : 1,
    kiel: Math.min(8, Math.max(1, Math.ceil(ll.filter(l => bootLetter(l) === 'K').length / (perKiel || 4)))) };
}
return { SLEUTEL, lees, groepen, groep, sjabloon, roepnamen, niveauVan, doelVoor, voegToe, eisVan, openEisen, lesInvoer };
})();
