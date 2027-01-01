// Rekenhart van Bootindeling. Geen DOM, dus ook los te testen in Node.
(function (root) {
'use strict';

const NIVEAUS = 4;          // 1 = beginner, 4 = verst
const RECENT = 6;            // zoveel lessen terug kijkt de app
// Volgorde: graag samen, dan de lievelingsboot, dan niet weer hetzelfde maatje, dan pas niveaus.
// Elke stap weegt zwaarder dan wat eronder in één boot bij elkaar kan komen.
const W = {
  motor: 300,                // motorboot pas als de zeilboten vol zijn
  leeg: 300,                 // elke Pico en Bic op het water heeft minstens 1 cursist
  samen: 60,
  type: 18, typeGemist: 6,   // gemist: kreeg vorige les ook al niet de lievelingsboot
  partner: 10,               // vorige les samen; elke les langer geleden telt 0,8 keer zo zwaar
  niveau: 1.6,
  alleenBeginner: 1.5, kg: 1, boot: .5, soort: .4,
  boven: 20,                 // zwaarder dan de fabrikant opgeeft
};

const byId = (l, id) => l.find(x => x.id === id);
const cap = (st, b) => b.type === 'motor' ? b.plaatsen : st.types[b.type].cap;
const kg = (st, s) => s.gewicht || 0;   // null = nog niet gekozen
// Gewicht: van-tot is aanbevolen, max is de opgave van de fabrikant. 0 = onbekend. Nooit een harde regel.
const grens = (st, b) => { const t = st.types[b.type]; return { van: +t.van || 0, tot: +t.tot || 0, max: +t.max || 0 }; };
// Met de hand mag een Pico of kielboot voller; een Bic en een motorboot nooit.
const magVoller = b => b.type === 'pico' || b.type === 'kiel';
const load = (st, ids) => ids.reduce((n, id) => n + kg(st, byId(st.students, id)), 0);
const members = (place, bid) => Object.keys(place).filter(s => place[s] === bid);
const nietSamen = (st, a, b) => {
  const x = byId(st.students, a), y = byId(st.students, b);
  return !!x && !!y && (x.niet.includes(b) || y.niet.includes(a));
};
const rng = seed => () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const shuffle = (a, r) => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/* ---------- harde regels ---------- */
// p: {n, boats:[{cap,dicht,auto}], bad:bool[][], vast:(index|-1)[]}
// Antwoord: {ok:true,a} | {ok:false} | {ok:null} (niet op tijd bewezen)
function feasible(p, r, limit = 150000) {
  const a = Array(p.n).fill(-1), mem = p.boats.map(() => []);
  let left = p.n, nodes = 0;
  const fits = (i, b) => mem[b].length < p.boats[b].cap && !mem[b].some(j => p.bad[i][j]);
  for (let i = 0; i < p.n; i++) {
    const b = p.vast[i];
    if (b < 0) continue;
    if (p.boats[b].dicht || !fits(i, b)) return { ok: false };
    a[i] = b; mem[b].push(i); left--;
  }
  const open = shuffle(p.boats.map((_, i) => i).filter(i => !p.boats[i].dicht && p.boats[i].auto), r);
  const people = shuffle([...Array(p.n).keys()].filter(i => a[i] < 0), r);
  const deg = p.bad.map(l => l.filter(Boolean).length);
  people.sort((x, y) => deg[y] - deg[x]);             // meeste 'niet samen' eerst
  const rec = () => {
    if (!left) return true;
    if (++nodes > limit) return null;
    if (open.reduce((n, b) => n + Math.max(0, p.boats[b].cap - mem[b].length), 0) < left) return false;
    let best = null, who = -1;
    for (const i of people) {
      if (a[i] >= 0) continue;
      const seen = new Set();
      const o = open.filter(b => {
        if (!fits(i, b)) return false;
        if (mem[b].length) return true;
        if (seen.has(p.boats[b].cap)) return false;   // gelijke lege boten: één keer proberen
        seen.add(p.boats[b].cap); return true;
      });
      if (!best || o.length < best.length) { best = o; who = i; }
      if (!best.length) return false;
    }
    for (const b of best) {
      a[who] = b; mem[b].push(who); left--;
      const v = rec();
      if (v !== false) return v;
      a[who] = -1; mem[b].pop(); left++;
    }
    return false;
  };
  const v = rec();
  return v ? { ok: true, a } : { ok: v };
}

function problem(st, vast, uit = new Set()) {
  const S = st.students.filter(s => s.aanwezig), B = st.boats;
  const boats = B.map(b => ({
    // wie met de hand extra in een Pico of kielboot is gezet, blijft zitten; de knop zet er nooit iemand bij
    cap: uit.has('cap:' + b.id) ? 999 : magVoller(b) ? Math.max(cap(st, b), S.filter(s => vast[s.id] === b.id && !uit.has('vast:' + s.id)).length) : cap(st, b),
    dicht: b.kapot && !uit.has('kapot:' + b.id),
    auto: b.type === 'motor' ? b.auto : b.type !== 'kiel',   // de kielboot vult de knop nooit vanzelf
  }));
  const bad = S.map(x => S.map(y => x !== y && nietSamen(st, x.id, y.id) &&
    !uit.has('niet:' + [x.id, y.id].sort().join('|'))));
  return { S, B, n: S.length, boats, bad,
    vast: S.map(s => vast[s.id] && !uit.has('vast:' + s.id) ? B.findIndex(b => b.id === vast[s.id]) : -1) };
}

function explain(st, vast) {
  const p = problem(st, vast), r = rng(1);
  const seats = p.boats.reduce((n, b, i) => {
    const zit = p.vast.filter(v => v === i).length;
    return n + (b.dicht || !b.auto ? 0 : Math.max(0, b.cap - zit));
  }, 0);
  const wacht = p.vast.filter(v => v < 0).length;
  if (wacht > seats) return {
    soort: 'plaatsen', wacht, plaatsen: seats, totaal: p.n,
    kapot: st.boats.filter(b => b.kapot).map(b => b.id),
    motor: st.boats.filter(b => b.type === 'motor' && !b.kapot && !b.auto && b.plaatsen > 0).map(b => b.id),
    kiel: st.boats.filter(b => b.type === 'kiel' && !b.kapot && Object.values(vast).filter(v => v === b.id).length < cap(st, b)).map(b => b.id),
  };
  // Eén voor één regels weglaten; wat niet weg kan, vormt samen de blokkade.
  const all = [
    ...st.boats.map(b => 'cap:' + b.id),
    ...st.boats.filter(b => b.kapot).map(b => 'kapot:' + b.id),
    ...p.S.flatMap((x, i) => p.S.slice(i + 1).filter(y => nietSamen(st, x.id, y.id)).map(y => 'niet:' + [x.id, y.id].sort().join('|'))),
    ...p.S.filter(s => vast[s.id]).map(s => 'vast:' + s.id),
  ];
  const uit = new Set(); let zeker = true;
  for (const c of all) {
    uit.add(c);
    const f = feasible(problem(st, vast, uit), r, 40000);
    if (f.ok !== false) uit.delete(c);
    if (f.ok === null) zeker = false;
  }
  return { soort: 'regels', zeker, regels: all.filter(c => !uit.has(c)).map(c => {
    const [k, v] = c.split(/:(.*)/s); return { k, ids: v.split('|') };
  }) };
}

/* ---------- zachte regels ---------- */
function history(st) {
  return st.lessons.filter(l => l.id !== st.draft.les)
    .slice().sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : b.stamp - a.stamp).slice(0, RECENT);
}

function scorer(st, p, recent = []) {
  const { S, B } = p, H = history(st);
  const wasIn = (l, id) => l.boten.find(b => b.lln.some(x => x.id === id));
  const solo = S.map(s => B.map(b => {
    let c = 0;
    const eigen = s.voorkeur === b.type;
    if (b.type === 'motor') c += (eigen ? 0 : W.motor) + (b.rust ? 0 : 5);   // eerst de boot om uit te rusten
    if (s.voorkeur && !eigen) {
      c += W.type;
      const v = H[0] && wasIn(H[0], s.id);
      if (v && v.type !== s.voorkeur) c += W.typeGemist;
    }
    H.forEach((l, k) => {
      const v = wasIn(l, s.id); if (!v) return;
      const d = Math.pow(.6, k);
      if (v.bid === b.id) c += W.boot * d;
      if (v.type === b.type && !eigen) c += W.soort * d;
    });
    recent.forEach((pl, k) => { if (pl[s.id] === b.id) c += 1 / (k + 1); });
    return c;
  }));
  const pair = S.map(x => S.map(y => {
    if (x === y) return 0;
    const xy = x.samen.includes(y.id), yx = y.samen.includes(x.id);
    let c = -W.samen * (xy + yx);
    const k = H.findIndex(l => { const v = wasIn(l, x.id); return v && v.type !== 'motor' && v.type !== 'kiel' && v.lln.some(q => q.id === y.id); });
    if (k >= 0) c += W.partner * Math.pow(.8, k);
    recent.forEach((pl, k) => { if (pl[x.id] && pl[x.id] === pl[y.id]) c += 1 / (k + 1); });
    return c;
  }));
  const lev = S.map(x => S.map(y => {
    const d = Math.abs(x.niveau - y.niveau);
    if (st.opts.niveau === 'gelijk') return 2 * W.niveau * d / (NIVEAUS - 1);
    if (st.opts.niveau === 'mix') return d ? W.niveau * Math.pow(1 - d / (NIVEAUS - 1), 1.3) : W.niveau * (x.niveau === 1 ? 2 : 1);
    return 0;
  }));
  const zw = S.map(s => kg(st, s)), doel = B.map(b => grens(st, b));
  const boat = (b, m) => {
    if (!m.length) return !p.boats[b].dicht && p.boats[b].cap && (B[b].type === 'pico' || B[b].type === 'bic') ? W.leeg : 0;
    let c = 0, som = 0;
    for (let i = 0; i < m.length; i++) {
      c += solo[m[i]][b]; som += zw[m[i]];
      for (let j = i + 1; j < m.length; j++) c += pair[m[i]][m[j]] + lev[m[i]][m[j]] / (m.length - 1);
    }
    const t = B[b].type;
    if (m.length === 1 && S[m[0]].niveau === 1 && (t === 'pico' || t === 'bic')) c += W.alleenBeginner;
    const g = doel[b];
    if (g.van && som < g.van) c += .5 * W.kg * (g.van - som) / g.van;
    if (g.tot && som > g.tot) c += W.kg * (som - g.tot) / g.tot;
    if (g.max && som > g.max) c += W.boven;
    return c;
  };
  return { boat, total: a => B.reduce((n, _, b) => n + boat(b, a.flatMap((x, i) => x === b ? [i] : [])), 0) };
}

// vast: {cursistId: bootId} die blijven zitten. recent: vorige uitkomsten om bij husselen te vermijden.
function solve(st, { vast = {}, seed = 1, recent = [], rondes = 6, stappen = 5000 } = {}) {
  const p = problem(st, vast), r = rng(seed);
  if (!p.n) return { ok: true, plaats: {}, kosten: 0 };
  const start = feasible(p, r);
  if (start.ok === false) return { ok: false, waarom: explain(st, vast) };
  if (start.ok === null) return { ok: null };
  const sc = scorer(st, p, recent);
  const open = p.boats.map((_, i) => i).filter(i => !p.boats[i].dicht && p.boats[i].auto && p.boats[i].cap > 0);
  const vrij = p.vast.flatMap((v, i) => v < 0 ? [i] : []);
  let best = start.a.slice(), bc = sc.total(best);
  for (let q = 0; vrij.length && q < rondes; q++) {
    const f = q ? feasible(p, r, 20000) : start;
    const a = (f.ok ? f.a : best).slice();
    const mem = p.boats.map((_, b) => a.flatMap((x, i) => x === b ? [i] : []));
    let c = sc.total(a);
    for (let k = 0; k < stappen; k++) {
      const T = 14 * Math.pow(.02, k / stappen);
      const i = vrij[r() * vrij.length | 0], b = open[r() * open.length | 0], o = a[i];
      if (b === o) continue;
      const kan = mem[b].filter(j => p.vast[j] < 0);
      let j = -1;
      if (mem[b].length >= p.boats[b].cap || (kan.length && r() < .4)) {
        if (!kan.length || !p.boats[o].auto) continue;
        j = kan[r() * kan.length | 0];
      }
      const nb = mem[b].filter(x => x !== j), no = mem[o].filter(x => x !== i);
      if (nb.some(x => p.bad[i][x]) || (j >= 0 && no.some(x => p.bad[j][x]))) continue;
      nb.push(i); if (j >= 0) no.push(j);
      const d = sc.boat(b, nb) + sc.boat(o, no) - sc.boat(b, mem[b]) - sc.boat(o, mem[o]);
      if (d <= 0 || r() < Math.exp(-d / T)) {
        mem[b] = nb; mem[o] = no; a[i] = b; if (j >= 0) a[j] = o; c += d;
        if (c < bc - 1e-9) { bc = c; best = a.slice(); }
      }
    }
  }
  return { ok: true, kosten: bc, plaats: Object.fromEntries(p.S.map((s, i) => [s.id, p.B[best[i]].id])) };
}

/* ---------- controle en uitleg bij een indeling ---------- */
function canPlace(st, place, sid, bid, zonder = []) {
  const b = byId(st.boats, bid);
  if (b.kapot) return { ok: false, regel: 'kapot' };
  const m = members(place, bid).filter(x => x !== sid && !zonder.includes(x));
  const met = m.find(x => nietSamen(st, sid, x));
  if (met) return { ok: false, regel: 'niet', met };
  if (m.length >= cap(st, b)) return { ok: false, regel: 'vol' };
  return { ok: true };
}

function violations(st, place) {
  const out = [];
  for (const b of st.boats) {
    const m = members(place, b.id);
    if (!m.length) continue;
    if (b.kapot) out.push({ k: 'kapot', bid: b.id, ids: m });
    else if (m.length > cap(st, b)) out.push({ k: 'cap', bid: b.id, ids: m, mag: magVoller(b) });
    m.forEach((x, i) => m.slice(i + 1).forEach(y => { if (nietSamen(st, x, y)) out.push({ k: 'niet', bid: b.id, ids: [x, y] }); }));
  }
  return out;
}

function notes(st, place, bid) {
  const b = byId(st.boats, bid), m = members(place, bid), H = history(st)[0], out = [];
  const nm = id => byId(st.students, id).naam;
  const dinghy = b.type === 'pico' || b.type === 'bic';
  for (const id of m) {
    const s = byId(st.students, id);
    if (dinghy && s.niveau === 1 && m.length === 1) out.push({ k: 'let', t: `${s.naam} is beginner en vaart alleen` });
    if (dinghy && s.niveau === 1 && st.opts.wind) out.push({ k: 'let', t: `Veel wind en ${s.naam} is beginner` });
    if (s.voorkeur && s.voorkeur !== b.type) out.push({ k: 'wens', t: `${s.naam} wil liever een ${st.types[s.voorkeur].naam}` });
    const mist = s.samen.filter(x => place[x] && place[x] !== bid);
    if (mist.length) out.push({ k: 'wens', t: `${s.naam} wil met ${mist.map(nm).join(' en ')}` });
    const v = H && H.boten.find(x => x.lln.some(q => q.id === id));
    if (v && v.bid === bid) out.push({ k: 'rot', t: `${s.naam} zat vorige les ook in ${b.naam}` });
    if (v && dinghy) m.filter(y => y > id && v.lln.some(q => q.id === y)).forEach(y =>
      out.push({ k: 'rot', t: `${s.naam} en ${nm(y)} voeren vorige les ook samen` }));
  }
  return out;
}

/* ---------- wisselen tijdens de dag ---------- */
// eruit: varen nu en gaan uitrusten in boot bid. erin: rusten nu en gaan varen.
function wissel(st, place, bid, eruit, erin) {
  const nieuw = { ...place }, zeil = st.boats.filter(b => (b.type === 'pico' || b.type === 'bic') && !b.kapot && cap(st, b) && members(place, b.id).length);
  [...eruit, ...erin].forEach(s => delete nieuw[s]);
  for (const s of eruit) {
    const r = canPlace(st, nieuw, s, bid);
    if (!r.ok) return { ok: false, regel: r.regel, wie: s, met: r.met };
    nieuw[s] = bid;
  }
  const st2 = { ...st, boats: st.boats.map(b => b.type === 'motor' ? { ...b, auto: false } : b), students: st.students.filter(s => nieuw[s.id] || erin.includes(s.id)).map(s => ({ ...s, aanwezig: true })) };
  const r = solve(st2, { vast: nieuw, seed: 1 });
  if (!r.ok) return { ok: false, regel: 'plek', waarom: r.waarom };
  const p = r.plaats, verplaatst = [];
  // Raakt een boot leeg, dan stapt iemand over uit een boot met de meeste mensen.
  for (const b of zeil) {
    if (members(p, b.id).length) continue;
    const donor = st.boats.filter(x => x.type !== 'motor').map(x => members(p, x.id)).filter(m => m.length > 1).sort((x, y) => y.length - x.length)
      .flat().find(s => !st.draft.slot[s] && canPlace(st, p, s, b.id).ok);
    if (!donor) return { ok: false, regel: 'leeg', bid: b.id };
    p[donor] = b.id; verplaatst.push(donor);
  }
  return { ok: true, plaats: p, verplaatst };
}

root.Engine = { wissel, solve, explain, feasible, problem, scorer, canPlace, violations, notes, history,
  members, nietSamen, cap, magVoller, kg, grens, load, byId, rng };
})(typeof globalThis !== 'undefined' ? globalThis : this);
