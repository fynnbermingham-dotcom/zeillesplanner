// Rekent uit wat er op de kaart komt. d = water.json van de tak waterdata, tijden in seconden, standen in cm NAP.
const Water = {
  OUD: 90 * 60, // een meting ouder dan dit telt niet meer als 'nu'
  bij(r, t) {
    if (!r.length || t < r[0][0] || t > r.at(-1)[0]) return null;
    const i = r.findIndex(x => x[0] >= t); if (!i || r[i][0] === t) return r[i][1];
    const a = r[i - 1], b = r[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
  },
  // De eerstvolgende keren dat het water keert; rimpels onder de 4 cm tellen niet.
  keren(r, t) {
    const p = r.filter(x => x[0] >= t), uit = []; if (p.length < 2) return uit;
    let lo = p[0], hi = p[0], kant = 0;
    for (const x of p) {
      if (x[1] > hi[1]) hi = x; if (x[1] < lo[1]) lo = x;
      if (kant >= 0 && hi[1] - x[1] >= 4) { if (hi !== p[0]) uit.push({ t: hi[0], cm: hi[1], soort: 'hoog' }); kant = -1; lo = hi = x; }
      else if (kant <= 0 && x[1] - lo[1] >= 4) { if (lo !== p[0]) uit.push({ t: lo[0], cm: lo[1], soort: 'laag' }); kant = 1; lo = hi = x; }
    }
    return uit;
  },
  // Is de meting oud, dan toont de kaart de verwachting voor nu; is die er niet, dan de oude meting zonder pijl.
  punt(p, nu) {
    const m = p.gemeten.at(-1), vers = m && nu - m[0] <= Water.OUD, v = Water.bij(p.verwacht, nu), keer = Water.keren(p.verwacht, nu)[0] || null;
    const uit = { code: p.code, naam: p.naam, keer, verwacht: false, oud: false, cm: null, tijd: null, trend: null, verschil: null, heeftVerwachting: p.verwacht.length > 0 };
    if (vers) { uit.cm = m[1]; uit.tijd = m[0]; } else if (v != null) { uit.cm = Math.round(v); uit.tijd = nu; uit.verwacht = true; } else if (m) { uit.cm = m[1]; uit.tijd = m[0]; uit.oud = true; return uit; } else return uit;
    const g = Water.bij(p.getij, uit.tijd); if (g != null) uit.verschil = Math.round(uit.cm - g);
    if (keer) uit.trend = keer.soort === 'hoog' ? 'stijgt' : 'zakt';
    else { const e = vers ? Water.bij(p.gemeten, m[0] - 3600) : null, u = e == null ? null : m[1] - e; if (u != null) uit.trend = Math.abs(u) < 2 ? 'stil' : u > 0 ? 'stijgt' : 'zakt'; }
    return uit;
  },
  // Richting is waar het water heen stroomt. Bij de Moerdijkbrug is ongeveer 70 graden de Biesbosch in en 250 naar zee.
  stroom(s, nu) {
    const r = s?.richting.at(-1), v = s?.snelheid.at(-1); if (!r || !v || nu - v[0] > Water.OUD) return null;
    return { kmu: v[1] * 3.6, kant: v[1] < .1 ? 'stil' : Math.cos((r[1] - 70) * Math.PI / 180) > 0 ? 'in' : 'uit' };
  },
  zin(p) { const a = Math.abs(p.verschil); return p.verschil == null ? '' : a < 6 ? 'Dat is ongeveer normaal voor dit uur.' : `Dat is ${a} cm ${p.verschil > 0 ? 'hoger' : 'lager'} dan normaal voor dit uur.`; },
};
if (typeof module !== 'undefined') module.exports = Water;
