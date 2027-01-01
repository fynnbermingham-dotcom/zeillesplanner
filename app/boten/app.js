{
'use strict';
const E = Engine, KEY = 'ezb:boten', $ = s => document.querySelector(s);
const NIV = { 1: 'Beginner', 2: 'Voor 2', 3: 'Voor 2 + staat', 4: 'Voor 3 + staat' };
const GEW = [30, 40, 50, 60, 70, 80];   // van licht naar zwaar
const gewT = g => g ? `${g} kg` : 'gewicht nog kiezen';
const VAREN = ['pico', 'bic', 'kiel'], ALLE = [...VAREN, 'motor'];
const MEER = { pico: "Pico's", bic: 'Bics', kiel: 'Kielboten', motor: 'Motorboten' };
const HINT = { pico: 'Fabrikant: 1 of 2 personen, samen maximaal 175 kg. Een minimum of aanbevolen gewicht geeft die niet.', bic: 'Fabrikant: 1 volwassene of 2 kinderen, samen maximaal 90 kg. Ideaal is 30 tot 65 kg.' };
const grensT = g => [g.van || g.tot ? `aanbevolen ${g.van || 0} tot ${g.tot} kg` : '', g.max ? `maximaal ${g.max} kg` : ''].filter(Boolean).join(', ');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const vandaag = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const mooi = d => { const [j, m, g] = d.split('-').map(Number); return new Date(j, m - 1, g).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); };
const en = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l.at(-1);

/* ---------- opslag ---------- */
let stuk = false, st, tab = 'water', kies = null, blok = null, recent = [], terug = [];
// Maakt van elke geldige back-up een complete, veilige stand; gooit een fout bij onzin.
const normaal = x => {
  if (!x || x.v !== 1 || !Array.isArray(x.students) || !Array.isArray(x.boats)) throw Error('Dit is geen back-up van Bootindeling.');
  const d = Data.leeg(), num = (v, f, max = 9999) => Number.isFinite(+v) && v !== '' && v !== null ? Math.min(max, Math.max(0, +v)) : f, arr = v => Array.isArray(v) ? v.map(String) : [];
  const o = Object.assign(d, { voorbeeld: false, groep: String(x.groep ?? '*'), profiel: x.profiel && typeof x.profiel === 'object' ? x.profiel : {} });
  for (const t of VAREN) { o.types[t].cap = Math.round(num(x.types?.[t]?.cap, o.types[t].cap, 20)); for (const k of ['van', 'tot', 'max']) o.types[t][k] = num(x.types?.[t]?.[k], o.types[t][k]); }
  let mot = 0;
  o.boats = x.boats.filter(b => b && b.id && ALLE.includes(b.type) && (b.type !== 'motor' || ++mot <= 3)).map(b => Data.boat(String(b.id), b.type, String(b.naam || 'Boot'), Object.assign({ kapot: !!b.kapot },
    b.type === 'motor' ? { plaatsen: Math.round(num(b.plaatsen, 0, 20)), bemanning: String(b.bemanning || ''), plek: String(b.plek || ''), auto: b.auto !== false, rust: !!b.rust } : b.type === 'kiel' ? { bemanning: String(b.bemanning ?? '1 docent') } : {})));
  const ids = new Set(x.students.map(s => String(s?.id)));
  o.students = x.students.filter(s => s && s.id).map(s => Object.assign(Data.student(String(s.id), String(s.naam || 'Naamloos'), NIV[s.niveau] ? +s.niveau : 1, GEW.includes(s.gewicht) ? s.gewicht : null, ALLE.includes(s.voorkeur) ? s.voorkeur : '',
    arr(s.samen).filter(i => ids.has(i) && i !== s.id), arr(s.niet).filter(i => ids.has(i) && i !== s.id)), { aanwezig: s.aanwezig !== false }));
  o.opts = { niveau: ['mix', 'gelijk', 'geen'].includes(x.opts?.niveau) ? x.opts.niveau : 'mix', wind: !!x.opts?.wind, zicht: x.opts?.zicht === 'dicht' ? 'dicht' : 'alles' };
  const bs = new Set(o.boats.map(b => b.id)), D = x.draft || {};
  for (const [s, b] of Object.entries(D.plaats || {})) if (ids.has(s) && bs.has(b)) { o.draft.plaats[s] = b; if (D.slot?.[s]) o.draft.slot[s] = true; }
  o.lessons = (Array.isArray(x.lessons) ? x.lessons : []).filter(l => l && l.id && /^\d{4}-\d\d-\d\d$/.test(l.datum) && Array.isArray(l.boten)).map(l => ({
    id: String(l.id), datum: l.datum, naam: String(l.naam || ''), stamp: num(l.stamp, 0, 1e15),
    boten: l.boten.map(b => ({ bid: String(b.bid), naam: String(b.naam), type: ALLE.includes(b.type) ? b.type : 'pico', bemanning: String(b.bemanning || ''),
      lln: (Array.isArray(b.lln) ? b.lln : []).map(q => ({ id: String(q.id), naam: String(q.naam), ...(q.min ? { min: Math.round(num(q.min, 0)) } : {}) })) })) }));
  if (D.klok && typeof D.klok === 'object') {
    o.draft.klok = { loopt: !!D.klok.loopt, pauze: !!D.klok.pauze, dag: String(D.klok.dag || ''), tijd: {} };
    for (const [s, t] of Object.entries(D.klok.tijd || {})) if (ids.has(s)) o.draft.klok.tijd[s] = { tot: num(t?.tot, 0, 1e9), reeks: num(t?.reeks, 0, 1e9), sinds: num(t?.sinds, 0, 1e15) };
  }
  o.draft.les = o.lessons.some(l => l.id === D.les) ? D.les : null;
  return o;
};
const bewaar = () => {
  try { localStorage.setItem(KEY, JSON.stringify(st)); $('#fout').hidden = !stuk; }
  catch { $('#fout').hidden = false; $('#fout').textContent = 'Opslaan lukt niet in deze browser. Maak een back-up via het logo onderaan voordat je afsluit.'; }
};
try { const r = localStorage.getItem(KEY); st = r ? normaal(JSON.parse(r)) : Data.start(); }
catch {
  st = Data.start(); stuk = true;
  try { const r = localStorage.getItem(KEY); if (r) localStorage.setItem(KEY + '-kapot', r); } catch {}
}
// Elke wijziging loopt hierdoor: vorige stand onthouden, wijzigen, opslaan, tekenen.
const wijzig = (f, zeg, stil) => {
  const oud = JSON.stringify(st);
  if (f() === false) return;
  Groep.onthoud(st);
  klokBij();
  if (JSON.stringify(st) !== oud) { terug.push(oud); if (terug.length > 40) terug.shift(); blok = null; }
  bewaar(); if (stil) $('#undo').disabled = !terug.length; else teken(); if (zeg) toast(zeg);
};
let tt;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('op'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('op'), 4200); };

const S = id => E.byId(st.students, id), B = id => E.byId(st.boats, id);
const P = () => st.draft.plaats;
const erbij = () => st.students.filter(s => s.aanwezig);
const aanWal = () => erbij().filter(s => !P()[s.id]);

/* ---------- vaartijd ---------- */
// tijd[id] = { tot: gevaren vandaag, reeks: gevaren sinds de laatste rust, sinds: begin van dit stuk of 0 } in ms
const vaart = id => { const b = B(P()[id]); return !!b && b.type !== 'motor'; };
function klokBij() {
  const k = st.draft.klok, nu = Date.now(), hier = erbij();
  // De tijd gaat vanzelf lopen zodra iedereen een boot heeft.
  if (!k.loopt && !k.pauze && hier.length && hier.every(s => P()[s.id])) { k.loopt = true; k.dag = k.dag || vandaag(); }
  for (const s of st.students) {
    const vaar = k.loopt && vaart(s.id); let t = k.tijd[s.id];
    if (!t) { if (!vaar) continue; t = k.tijd[s.id] = { tot: 0, reeks: 0, sinds: 0 }; }
    if (vaar && !t.sinds) t.sinds = nu;
    if (!vaar && t.sinds) { t.tot += nu - t.sinds; t.reeks += nu - t.sinds; t.sinds = 0; }
    if (!vaart(s.id)) t.reeks = 0;
  }
  for (const id in k.tijd) if (!S(id)) delete k.tijd[id];
}
const min = (id, wat) => { const t = st.draft.klok.tijd[id]; return t ? Math.floor((t[wat] + (t.sinds ? Date.now() - t.sinds : 0)) / 60000) : 0; };
const klokAan = () => st.draft.klok.loopt || Object.keys(st.draft.klok.tijd).length > 0;

/* ---------- plaatsen ---------- */
const zetWal = id => { delete P()[id]; delete st.draft.slot[id]; };
const waarom = (r, sid, b) => r.regel === 'kapot' ? `${b.naam} is kapot.` : r.regel === 'niet' ? `${S(sid).naam} en ${S(r.met).naam} mogen niet samen.` : `${b.naam} is vol.`;
function ruil(a, b) {
  const pa = P()[a] || null, pb = P()[b];
  if (st.draft.slot[b]) return toast(`${S(b).naam} staat vast. Maak die plek eerst los.`);
  const r1 = E.canPlace(st, P(), a, pb, [b]);
  if (!r1.ok) return toast(waarom(r1, a, B(pb)));
  if (pa) { const r2 = E.canPlace(st, P(), b, pa, [a]); if (!r2.ok) return toast(waarom(r2, b, B(pa))); }
  kies = null;
  wijzig(() => { P()[a] = pb; if (pa) P()[b] = pa; else zetWal(b); }, `${S(a).naam} en ${S(b).naam} zijn gewisseld.`);
}
function zet(sid, bid, op) {
  if (P()[sid] === bid) { kies = null; return teken(); }
  const b = B(bid), r = E.canPlace(st, P(), sid, bid);
  if (r.ok) { kies = null; return wijzig(() => { P()[sid] = bid; }, `${S(sid).naam} zit in ${b.naam}.`); }
  const m = E.members(P(), bid), c = E.cap(st, b);
  if (b.kapot || !c || (m.length > c && !E.magVoller(b))) return toast(c ? waarom(r, sid, b) : `${b.naam} heeft geen plaatsen voor cursisten.`);
  if (m.length < c) return toast(waarom(r, sid, b));
  const erbijZetten = () => { kies = null; wijzig(() => { P()[sid] = bid; }, `${S(sid).naam} zit in ${b.naam}.`); };
  if (op && op !== sid) return ruil(sid, op);
  if (b.type === 'kiel') return erbijZetten();
  if (m.length === 1 && !E.magVoller(b)) return ruil(sid, m[0]);
  open(`<h2>${esc(b.naam)} is vol</h2><p>${E.magVoller(b) ? `Met ${m.length + 1} zijn dat veel mensen voor deze boot, normaal ${c}. ` : ''}Met wie wisselt ${esc(S(sid).naam)} van plek?</p><div class="rij2">
    ${m.map(x => `<button class="los" value="x" data-a="ruil" data-x="${esc(sid)}" data-y="${esc(x)}">${esc(S(x).naam)}</button>`).join('')}</div>
    <p></p><div class="rij2">${E.magVoller(b) ? '<button class="vol" value="toch">Toch erbij zetten</button>' : ''}<button class="plain" value="x">Annuleren</button></div>`, v => { if (v === 'toch') erbijZetten(); });
}

// Een les van een eerdere dag is afgesloten: de volgende indeling wordt een nieuwe les.
const sluitOudeLes = () => { const k = st.draft.klok, oud = k.dag && k.dag < vandaag();
  if (oud) st.draft.klok = { loopt: false, pauze: false, dag: '', tijd: {} };
  const l = st.lessons.find(x => x.id === st.draft.les); if (l && l.datum < vandaag()) { st.draft.les = null; bewaar(); return true; } if (oud) bewaar(); return oud; };

/* ---------- verdelen ---------- */
function verdeel(alles) {
  sluitOudeLes();
  // De kielboot nooit vanzelf vullen: bij veel wind of een wens eerst vragen, beginners voorop.
  const los = erbij().filter(s => !st.draft.slot[s.id] && (alles || !P()[s.id]));
  const kiel = st.boats.filter(b => b.type === 'kiel' && !b.kapot);
  const vrij = kiel.reduce((n, b) => n + Math.max(0, E.cap(st, b) - E.members(P(), b.id).filter(i => !los.some(s => s.id === i)).length), 0);
  const nu = los.filter(s => B(P()[s.id])?.type === 'kiel'), wens = los.filter(s => s.voorkeur === 'kiel');
  if (!vrij || !los.length || !(st.opts.wind || nu.length || wens.length)) return reken(alles);
  const orde = [...los].sort((a, b) => a.niveau - b.niveau || (b.voorkeur === 'kiel') - (a.voorkeur === 'kiel'));
  const voor = (nu.length ? nu : orde.filter(s => s.voorkeur === 'kiel' || (st.opts.wind && s.niveau === 1))).slice(0, vrij).map(s => s.id);
  open(`<h2>Wie gaat in de kielboot?</h2><p>${vrij === 1 ? 'Er is 1 plaats' : `Er zijn ${vrij} plaatsen`} naast de docent. Beginners staan vooraan.</p>
    <div class="keus los2 tijd">${orde.map(s => `<label><input type="checkbox" name="kiel" value="${esc(s.id)}" ${voor.includes(s.id) ? 'checked' : ''}><span>${esc(s.naam)}<small>${NIV[s.niveau]}${s.voorkeur === 'kiel' ? ', wil graag' : ''}</small></span></label>`).join('')}</div><p></p>
    <div class="rij2"><button class="vol" value="ok">Zo verdelen</button><button class="los" value="geen">Niemand in de kielboot</button><button class="plain" value="x">Annuleren</button></div>`, (v, d) => {
    if (v === 'geen') return reken(alles);
    if (v !== 'ok') return;
    const erin = {}, plek = { ...P() }; los.forEach(s => delete plek[s.id]);
    for (const id of d.getAll('kiel')) {
      const r = kiel.map(b => [b, E.canPlace(st, plek, id, b.id)]), b = r.find(x => x[1].ok);
      if (!b) { const n = r.find(x => x[1].regel === 'niet'); return toast(n ? waarom(n[1], id, n[0]) : `De kielboot heeft maar ${vrij} ${vrij === 1 ? 'plaats' : 'plaatsen'}.`); }
      erin[id] = plek[id] = b[0].id;
    }
    reken(alles, erin);
  });
}
function reken(alles, erin = {}) {
  const vast = { ...erin };
  for (const [s, b] of Object.entries(P())) {
    if (!S(s)?.aanwezig) continue;
    if (st.draft.slot[s] || (!alles && !B(b).kapot)) vast[s] = b;
  }
  const seed = Math.random() * 2 ** 31 | 0;
  if (alles && Object.keys(P()).length) recent = [{ ...P() }, ...recent].slice(0, 3);
  const r = E.solve(st, { vast, seed, recent: alles ? recent : [] });
  kies = null;
  if (r.ok) {
    wijzig(() => { st.draft.plaats = r.plaats; }, 'De indeling is klaar.');
    scrollTo({ top: 0 });
  } else { blok = r.ok === false ? r.waarom : { soort: 'tijd' }; teken(); scrollTo({ top: 0 }); }
}
function blokHTML() {
  if (!blok) return '';
  const w = blok, knop = (a, d, t) => `<button class="los" data-a="${a}" ${d}>${esc(t)}</button>`;
  let h, l = [], k = [];
  if (w.soort === 'tijd') h = 'Niet op tijd een indeling gevonden', l = ['Er is niet bewezen dat het onmogelijk is. Probeer het opnieuw of haal een paar regels weg.'];
  else if (w.soort === 'plaatsen') {
    h = 'Geen indeling mogelijk: te weinig plaatsen';
    l.push(`Er ${w.wacht === 1 ? 'moet nog 1 cursist' : `moeten nog ${w.wacht} cursisten`} een plek krijgen, maar er ${w.plaatsen === 1 ? 'is 1 plaats' : `zijn ${w.plaatsen} plaatsen`} vrij. De regel "maximaal aantal per boot" blokkeert.`);
    w.kapot.map(B).filter(Boolean).forEach(b => { l.push(`${b.naam} is kapot en telt niet mee.`); k.push(knop('heel', `data-b="${esc(b.id)}"`, `${b.naam} is weer heel`)); });
    if (w.motor.length) { l.push(`${en(w.motor.map(i => B(i).naam))} ${w.motor.length > 1 ? 'doen' : 'doet'} niet mee bij automatisch verdelen.`); k.push(knop('motoraan', '', 'Gebruik ook motorboten')); }
    if (w.kiel.length) l.push(`In ${en(w.kiel.map(i => B(i).naam))} is nog plek, maar die vul je zelf.`);
    k.push(knop('boot', 'data-t="pico"', 'Pico erbij'));
  } else {
    h = w.zeker ? 'Geen indeling mogelijk: deze regels botsen' : 'Waarschijnlijk botsen deze regels';
    const caps = w.regels.filter(r => r.k === 'cap');
    if (caps.length > 3) l.push('Het maximale aantal per boot, in al je boten samen');
    for (const r of w.regels) {
      const [x, y] = r.ids;
      if (r.k === 'cap' && caps.length <= 3) l.push(`In ${B(x).naam} ${E.cap(st, B(x)) === 1 ? 'past' : 'passen'} maximaal ${E.cap(st, B(x))}`);
      if (r.k === 'kapot') { l.push(`${B(x).naam} is kapot`); k.push(knop('heel', `data-b="${esc(x)}"`, `${B(x).naam} is weer heel`)); }
      if (r.k === 'niet') { l.push(`${S(x).naam} en ${S(y).naam} mogen niet samen`); k.push(knop('welsamen', `data-x="${esc(x)}" data-y="${esc(y)}"`, `${S(x).naam} en ${S(y).naam} mag toch`)); }
      if (r.k === 'vast') { l.push(`${S(x).naam} ${st.draft.slot[x] ? 'staat vast' : 'zit al'} in ${B(P()[x]).naam}`); k.push(knop('wal', `data-s="${esc(x)}"`, `${S(x).naam} aan wal`)); }
    }
    if (w.regels.every(r => r.k === 'niet')) l.push('Er zijn te weinig bruikbare boten om iedereen uit elkaar te houden');
  }
  return `<section class="blok" role="alert"><h2>${h}</h2><ul>${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${w.soort === 'regels' ? '<p>Los er één op, dan is deze blokkade weg. Soms blijkt er daarna nog een andere regel te botsen.</p>' : ''}<div class="rij">${k.join('')}<button class="plain" data-a="blokweg">Sluiten</button></div></section>`;
}

/* ---------- tekenen ---------- */
const slotje = '<svg viewBox="0 0 15 17" role="img" aria-label="staat vast"><path d="M4 8V5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="1.5" y="7.5" width="12" height="9" rx="1.5" fill="currentColor"/></svg>';
const chip = s => `<button class="chip" data-s="${esc(s.id)}" data-k="s${esc(s.id)}" aria-pressed="${kies === s.id}" title="${esc(s.naam)}, ${NIV[s.niveau].toLowerCase()}, ${gewT(s.gewicht)}">
  <span class="grip" aria-hidden="true"></span><span class="n">${esc(s.naam)}${klokAan() ? `<small data-min="${esc(s.id)}">${min(s.id, 'tot')} min</small>` : ''}</span><span class="niv" role="img" aria-label="${NIV[s.niveau]}">${[1, 2, 3, 4].map(i => `<i class="${i <= s.niveau ? 'a' : ''}"></i>`).join('')}</span>${st.draft.slot[s.id] ? slotje : ''}</button>`;
// Alles wat een boottegel moet weten, voor beide weergaven en het bootvel.
function bootStand(b) {
  const m = E.members(P(), b.id), c = E.cap(st, b), g = E.grens(st, b), schaal = g.max || g.tot * 1.4;
  const s = kies && P()[kies] !== b.id ? S(kies) : null;
  const kan = s && !b.kapot && (E.canPlace(st, P(), kies, b.id).ok || (m.length >= c && c > 0));
  const past = s && kan && m.length < c, straks = E.load(st, m) + (past ? E.kg(st, s) : 0);
  const geen = [...m.map(S), ...(past ? [s] : [])].filter(x => !x.gewicht).length;
  const hard = E.violations(st, P()).filter(v => v.bid === b.id && !(v.k === 'cap' && b.type === 'kiel')).map(v => { const w = en(v.ids.map(i => S(i).naam));
    return v.k === 'kapot' ? `Kapot: verplaats ${w}` : v.k === 'cap' ? v.mag ? `Veel mensen voor deze boot: ${m.length}, normaal ${c}` : `Te vol: maximaal ${c}` : `${w} mogen niet samen`; });
  const zwaar = !b.kapot && g.max && straks > g.max;
  const weeg = schaal && !b.kapot && (m.length || past) ? `<div class="weeg"><i>${g.tot ? `<u style="left:${g.van / schaal * 100}%;width:${(g.tot - g.van) / schaal * 100}%"></u>` : ''}<b style="width:${Math.min(100, straks / schaal * 100)}%"></b></i>${past ? 'Wordt ' : ''}${Math.round(straks)} kg${geen ? ` en ${geen} zonder gewicht` : ''}, ${grensT(g)}${zwaar ? '<br><strong>Zwaarder dan de fabrikant opgeeft</strong>' : ''}</div>` : '';
  return { m, c, s, kan, past, hard, zwaar, weeg, n: E.notes(st, P(), b.id), klas: `boot ${b.type} ${b.kapot ? 'kapot' : ''} ${s ? kan ? 'kan' : 'kannie' : ''}` };
}
const bemT = b => [b.bemanning, b.plek].filter(Boolean).join(', ');
const let_ = (hard, n) => hard.length || n.length ? `<ul class="let">${hard.map(t => `<li class="hard">${esc(t)}</li>`).join('')}${n.map(x => `<li>${esc(x.t)}</li>`).join('')}</ul>` : '';
// Dichtbij: grote boot met naamplaatjes die je kunt slepen.
function bootGroot(b) {
  const q = bootStand(b), { m, c, s } = q, motor = b.type === 'motor';
  return `<section class="${q.klas}" data-b="${esc(b.id)}" aria-label="${esc(b.naam)}">
    <button class="kop" data-a="toonboot" data-b="${esc(b.id)}" data-k="b${esc(b.id)}" aria-label="${esc(b.naam)} bekijken, ${m.length} van ${c} plaatsen bezet">${esc(b.naam)} <small>${b.kapot ? 'kapot' : `${m.length}/${c}`}</small></button>
    <div class="dek">${Boten.teken(b.type, b.kapot, { ids: m, stuur: !!b.bemanning && !b.kapot, dicht: true })}
      <div class="plekken">${m.map(x => chip(S(x))).join('')}${b.kapot ? '' : Array.from({ length: Math.max(0, Math.min(c - m.length, 20)) }, (_, i) =>
      q.past && !i ? `<button class="vrij" data-a="hier" data-b="${esc(b.id)}">${esc(s.naam)} hier</button>` : '<div class="vrij">vrij</div>').join('')}</div></div>
    <div class="onderschrift">${q.weeg}${motor || b.type === 'kiel' ? `<p>${esc(bemT(b) || 'Nog niemand als begeleiding ingevuld')}</p>` : ''}${let_(q.hard, q.n)}</div>
  </section>`;
}
// Overzicht: alle boten in één scherm, namen op de romp.
function bootKlein(b) {
  const q = bootStand(b), { m, c } = q, T = Boten.T[b.type], [x, y, w, h] = T.vak;
  const kol = m.length > 2 && b.type !== 'pico' ? 2 : 1, rijen = Math.ceil(m.length / kol), maat = Math.min(32, h / Math.max(1, rijen) * .97), vakW = w / kol;
  const namen = m.map((id, i) => {
    const vast = st.draft.slot[id], [t, g] = Boten.naam(S(id).naam, maat, vakW - (vast ? 30 : 6)), rij = Math.floor(i / kol), alleen = i === m.length - 1 && i % kol === 0;
    const tx = x + (alleen ? w / 2 : (i % kol + .5) * vakW) - (vast ? 9 : 0), ty = y + h / 2 + (rij - (rijen - 1) / 2) * (h / Math.max(1, rijen)) + g * .35;
    return `<text class="wie" x="${tx}" y="${ty}" font-size="${g}">${esc(t)}</text>${vast ? `<g transform="translate(${tx + t.length * g * .265 + 5} ${ty - g * .74}) scale(${g / 22})"><path d="M4 8V5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="1.5" y="7.5" width="12" height="9" rx="1.5" fill="currentColor"/></g>` : ''}`;
  }).join('');
  const op = `<g class="op ${T.licht ? 'licht' : ''}">${namen || `<text class="wie dim" x="${x + w / 2}" y="${y + h / 2 + 9}" font-size="27">${b.kapot ? 'kapot' : 'leeg'}</text>`}</g>`;
  const [nt, ng] = Boten.naam(b.naam, 27, 220);
  const uit = q.hard.length || q.zwaar ? '<g transform="translate(26 34)"><circle r="20" fill="#c2230c" stroke="#fff" stroke-width="4"/><path d="M0 -10V3M0 9v1" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>' : '';
  return `<button class="${q.klas} klein-boot" data-b="${esc(b.id)}" data-k="o${esc(b.id)}" aria-label="${esc(`${b.naam}${b.kapot ? ', kapot' : ''}: ${en(m.map(i => S(i).naam)) || 'leeg'}, ${m.length} van ${c}${q.hard.length ? '. ' + q.hard.join('. ') : ''}`)}">${Boten.teken(b.type, b.kapot, { ids: m, stuur: !!b.bemanning && !b.kapot, op, extra: `<text class="nr" x="118" y="250" font-size="${ng}">${esc(nt)}</text>${uit}` })}</button>`;
}
const SCHERM = {
  water() {
    const wal = aanWal(), M = st.boats.filter(b => b.type === 'motor');
    const orde = [...st.boats].sort((a, b) => ALLE.indexOf(a.type) - ALLE.indexOf(b.type));
    return `    <section id="wal" data-wal>${wal.length ? `<h2>Aan wal: ${wal.length}</h2>` : ''}
      ${wal.length ? `<div class="rij">${wal.map(chip).join('')}</div>` : `<p class="leegwal">${erbij().length ? `Alle ${erbij().length} cursisten zitten in een boot.` : 'Nog geen cursisten. Voeg ze toe bij Groep.'}</p>`}</section>
    ${blokHTML()}
    <div class="balk"><div class="wip" role="group" aria-label="Weergave">${[['alles', 'Overzicht'], ['dicht', 'Dichtbij']].map(([v, t]) => `<button data-a="zicht" data-v="${v}" data-k="z${v}" aria-pressed="${st.opts.zicht === v}">${t}</button>`).join('')}</div>
      <button class="opties" data-a="opties" data-k="opties">${st.opts.wind ? 'Veel wind' : 'Verdeelregels'}</button></div>
    ${st.opts.zicht === 'alles' ? `<div class="alles" style="--n:${orde.length}">${orde.map(b => bootKlein(b)).join('')}</div>` : `<div class="zee">${orde.map(b => bootGroot(b)).join('')}</div>`}
    <div class="bij">${ALLE.map(t => `<button data-a="boot" data-t="${t}" data-k="plus${t}" aria-label="${st.types[t].naam} erbij" ${t === 'motor' && M.length >= 3 ? 'disabled' : ''}>${Boten.teken(t)}<span>+ ${st.types[t].naam}</span></button>`).join('')}</div>`;
  },
  groep() {
    const gs = Gedeeld.groepen();
    return `<div class="pag">${gs.length ? `<label class="veld"><span>Lesgroep uit Voortgang</span><select data-c="groep" data-k="groep"><option value="*">Alle leerlingen</option>${gs.map(g => `<option value="${esc(g.id)}" ${g.id === st.groep ? 'selected' : ''}>${esc(g.naam)} (${g.leerlingen.length})</option>`).join('')}</select></label>` : ''}<h2>${erbij().length} van ${st.students.length} aanwezig</h2>
    <form class="toe" id="nieuw"><input type="text" id="nieuwnaam" maxlength="40" autocomplete="off" placeholder="Voornaam" aria-label="Voornaam van nieuwe cursist"><button class="vol">Toevoegen</button></form>
    <ul class="lijst">${st.students.map(s => `<li><input type="checkbox" data-c="aanwezig" data-s="${esc(s.id)}" data-k="a${esc(s.id)}" ${s.aanwezig ? 'checked' : ''} aria-label="${esc(s.naam)} is aanwezig">
      <button class="meer" data-a="bewerk" data-s="${esc(s.id)}" data-k="e${esc(s.id)}"><b>${esc(s.naam)}</b><span class="klein">${esc([NIV[s.niveau], gewT(s.gewicht), s.voorkeur && 'liefst ' + st.types[s.voorkeur].naam,
        s.samen.length && 'met ' + en(s.samen.map(i => S(i).naam)), nietLijst(s.id).length && 'niet met ' + en(nietLijst(s.id).map(i => S(i).naam))].filter(Boolean).join(', '))}</span></button>
      <span class="klein" aria-hidden="true">Bewerk</span></li>`).join('')}</ul>
    ${st.students.length ? '' : '<p>Typ een voornaam, tik op Toevoegen en kies het niveau. Gewicht en wensen vul je daarna in.</p>'}</div>`;
  },
  vloot() {
    const n = (id, v, l, x = '') => `<label class="veld"><span>${l}</span><input type="number" inputmode="numeric" min="0" max="999" data-c="getal" data-p="${id}" data-k="${id}" value="${v}" ${x}></label>`;
    return `<div class="pag">${ALLE.map(t => {
      const l = st.boats.filter(b => b.type === t);
      return `<section class="type"><div><h2>${MEER[t]}</h2><span class="stap"><button data-a="minder" data-t="${t}" data-k="min${t}" aria-label="Eén ${st.types[t].naam} minder" ${l.length ? '' : 'disabled'}>−</button><output>${l.length}</output><button data-a="boot" data-t="${t}" data-k="mee${t}" aria-label="Eén ${st.types[t].naam} erbij" ${t === 'motor' && l.length >= 3 ? 'disabled' : ''}>+</button></span></div>
      ${t === 'motor' ? '<p class="klein">Maximaal 3. Tik op een motorboot voor de begeleiding en de plaatsen voor cursisten.</p>' : `<div class="twee">${n('types.' + t + '.cap', st.types[t].cap, t === 'kiel' ? 'Cursisten, naast de docent' : 'Maximaal aantal')}${t === 'kiel' ? '' : n('types.' + t + '.max', st.types[t].max, 'Maximaal (kg)')}</div>${t === 'kiel' ? '' : `<div class="twee">${n('types.' + t + '.van', st.types[t].van, 'Aanbevolen vanaf (kg)')}${n('types.' + t + '.tot', st.types[t].tot, 'Aanbevolen tot (kg)')}</div><p class="klein">0 betekent: geen grens bekend.</p>`}${HINT[t] ? `<p class="klein">${HINT[t]}</p>` : ''}`}
      <ul class="lijst">${l.map(b => `<li><button class="meer" data-a="bewerkboot" data-b="${esc(b.id)}" data-k="v${esc(b.id)}"><b>${esc(b.naam)}</b>${t === 'motor' ? `<span class="klein">${esc([b.bemanning, `${b.plaatsen} plaatsen voor cursisten`].filter(Boolean).join(', '))}</span>` : ''}</button>
        <label class="vink"><input type="checkbox" data-c="kapot" data-b="${esc(b.id)}" data-k="k${esc(b.id)}" ${b.kapot ? 'checked' : ''}> Kapot</label></li>`).join('')}</ul></section>`;
    }).join('')}
    </div>`;
  },
  lessen() {
    const l = [...st.lessons].sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : b.stamp - a.stamp);
    return `<div class="pag"><h2>Bewaarde lessen</h2>${l.length ? `<p class="klein">De app kijkt 6 lessen terug, zodat cursisten steeds een ander maatje krijgen.</p>` : '<p>Nog geen lessen. Maak een indeling en tik op Les opslaan.</p>'}
    ${l.map(x => `<details class="les"><summary><b>${esc(mooi(x.datum))}</b>${x.naam ? ', ' + esc(x.naam) : ''}</summary>
      <table>${x.boten.filter(b => b.lln.length || b.type === 'motor').map(b => `<tr><td><b>${esc(b.naam)}</b></td><td>${esc(en(b.lln.map(q => q.naam + (q.min ? ` (${q.min} min)` : '')))) || '<span class="klein">geen cursisten</span>'}${b.bemanning ? `<br><span class="klein">${esc(b.bemanning)}</span>` : ''}</td></tr>`).join('')}</table>
      <div class="rij2"><button class="los" data-a="kopieerles" data-l="${esc(x.id)}">Kopieer als tekst</button><button class="plain" data-a="wisles" data-l="${esc(x.id)}">Verwijder</button></div><p></p></details>`).join('')}
    <h3>Back-up</h3><p>Een back-up van de hele app maak je via het logo onderaan.</p>
    <button class="plain" data-a="alleswissen">Boten en lessen wissen</button></div>`;
  },
};
const nietLijst = id => st.students.filter(x => x.id !== id && E.nietSamen(st, id, x.id)).map(x => x.id);
function actieHTML() {
  if (tab !== 'water') return '';
  if (kies) {
    const s = S(kies), b = B(P()[kies]);
    return `<div class="wie"><span><b>${esc(s.naam)}</b>${b ? ` zit in ${esc(b.naam)}` : ''}. Tik op een boot.</span><button class="plain" data-a="los">Klaar</button></div>
      ${b ? `<button class="${st.draft.slot[kies] ? 'vol' : 'los'}" data-a="slot" data-k="slot">${st.draft.slot[kies] ? 'Losmaken' : 'Vastzetten'}</button><button class="los" data-a="wal" data-s="${esc(kies)}">Aan wal</button>` : ''}
      <button class="los" data-a="bewerk" data-s="${esc(kies)}">Bewerk</button>`;
  }
  const n = erbij().length, wal = aanWal().length;
  if (!n) return '<button class="vol" data-a="naargroep">Cursisten toevoegen</button>';
  if (wal === n) return '<button class="vol" data-a="verdeel" data-k="go">Maak indeling</button>';
  const rust = st.boats.find(b => b.type === 'motor' && b.rust && !b.kapot);
  if (!wal && st.draft.klok.loopt && rust) return `<button class="vol" data-a="wissel" data-k="wis">Wissel</button><button class="los" data-a="hussel" data-k="hus">Hussel</button><button class="los" data-a="opslaan" data-k="op">${st.draft.les ? 'Les bijwerken' : 'Les opslaan'}</button><button class="plain" data-a="meer" data-k="meer">Meer</button>`;
  return `${wal ? '<button class="vol" data-a="verdeel" data-k="go">Vul de rest in</button>' : ''}<button class="${wal ? 'los' : 'vol'}" data-a="hussel" data-k="hus">${wal ? 'Hussel alles' : 'Hussel opnieuw'}</button>
    ${wal ? '' : `<button class="los" data-a="opslaan" data-k="op">${st.draft.les ? 'Les bijwerken' : 'Les opslaan'}</button>`}<button class="plain" data-a="meer" data-k="meer">Meer</button>`;
}
// Kiest het aantal kolommen waarbij alle boten zo groot mogelijk in één scherm passen.
function pas() {
  const a = $('.alles'); if (!a) return;
  const n = a.children.length, W = a.clientWidth - 12, H = Math.max(260, innerHeight - (a.getBoundingClientRect().top + scrollY) - $('#onder').offsetHeight - 6);
  let k = 1, best = 0;
  for (let c = 1; c <= 8; c++) { const s = Math.min(W / c / 248, H / Math.ceil(n / c) / 258); if (s > best + .001) { best = s; k = c; } }
  a.style.gridTemplateColumns = `repeat(${k},minmax(0,1fr))`; a.style.height = H + 'px';
}
addEventListener('resize', pas);
function teken() {
  if (kies && !S(kies)?.aanwezig) kies = null;
  const f = document.activeElement?.dataset?.k, rol = $('#wal .rij')?.scrollTop;
  document.body.dataset.tab = tab;
  $('#view').innerHTML = SCHERM[tab]();
  $('#actie').innerHTML = actieHTML();
  $('#undo').disabled = !terug.length;
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  pas();
  if (rol && $('#wal .rij')) $('#wal .rij').scrollTop = rol;
  document.body.style.setProperty('--onder', $('#onder').offsetHeight + 'px');
  if (f) [...document.querySelectorAll('[data-k]')].find(e => e.dataset.k === f)?.focus({ preventScroll: true });
}

/* ---------- vellen ---------- */
let klaar = null;
const open = (html, cb) => { klaar = cb || null; $('#sheetin').innerHTML = html; if (!$('#sheet').open) $('#sheet').showModal(); $('#sheet').scrollTop = 0; };
const keus = (naam, opties, nu, meer) => `<div class="keus ${meer ? 'los2' : ''}">${opties.map(([v, t]) => `<label><input type="${meer ? 'checkbox' : 'radio'}" name="${naam}" value="${esc(v)}" ${(meer ? nu.includes(v) : nu === v) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;
const opslaanKnop = '<div class="rij2"><button class="vol" value="ok">Opslaan</button><button class="plain" value="x" formnovalidate>Annuleren</button>';
function bewerkCursist(id) {
  const s = S(id), rest = st.students.filter(x => x.id !== id).map(x => [x.id, x.naam]), niet = nietLijst(id);
  open(`<h2>${esc(s.naam)}</h2>
    <fieldset><legend>Niveau</legend>${keus('niveau', Object.entries(NIV), String(s.niveau))}</fieldset>
    <fieldset><legend>Gewicht</legend><div class="schaal"><span>Licht</span><span>Zwaar</span></div>${keus('gewicht', GEW.map(g => [String(g), g + ' kg']), String(s.gewicht))}</fieldset>
    <fieldset><legend>Liefst in</legend>${keus('voorkeur', [['', 'Maakt niet uit'], ...ALLE.map(t => [t, st.types[t].naam])], s.voorkeur)}</fieldset>
    ${rest.length ? `<fieldset><legend>Graag samen met</legend>${keus('samen', rest, s.samen, true)}</fieldset><fieldset><legend>Niet samen met</legend>${keus('niet', rest, niet, true)}</fieldset>` : ''}
    ${opslaanKnop}</div><p class="klein">Verwijderen of de achternaam aanpassen doe je bij Voortgang.</p>`, (v, d) => {
    // Opnieuw opzoeken: Voortgang kan de lijst ververst hebben terwijl dit vel openstond.
    const s = S(id); if (v !== 'ok' || !s) return;
    const wn = d.getAll('niet'), ws = d.getAll('samen'), dubbel = ws.filter(i => wn.includes(i));
    wijzig(() => {
      Object.assign(s, { niveau: +d.get('niveau'), gewicht: +d.get('gewicht') || null, voorkeur: d.get('voorkeur'), niet: wn, samen: ws.filter(i => !wn.includes(i)) });
      st.students.forEach(x => { if (x !== s) { x.niet = x.niet.filter(i => i !== id); if (wn.includes(x.id)) x.samen = x.samen.filter(i => i !== id); } });
    }, dubbel.length ? `Niet samen gaat voor bij ${en(dubbel.map(i => S(i).naam))}.` : '');
  });
}
function toonBoot(id) {
  const b = B(id), q = bootStand(b), wal = aanWal();
  open(`<h2>${esc(b.naam)}</h2><div class="ruit">${Boten.teken(b.type, b.kapot, { ids: q.m, stuur: !!b.bemanning && !b.kapot })}</div>
    ${b.type === 'motor' || b.type === 'kiel' ? `<p>${esc(bemT(b) || 'Nog niemand als begeleiding ingevuld')}</p>` : ''}
    ${q.m.length ? `<ul class="lijst">${q.m.map(i => S(i)).map(s => `<li class="inz"><span class="meer"><b>${esc(s.naam)}</b><span class="klein">${NIV[s.niveau]}, ${gewT(s.gewicht)}${klokAan() ? `, ${min(s.id, 'tot')} min gevaren` : ''}</span></span>
      <span class="rij2"><button class="los" data-a="kiesuit" data-s="${esc(s.id)}">Verplaats</button><button class="los" data-a="slotvan" data-s="${esc(s.id)}">${st.draft.slot[s.id] ? 'Losmaken' : 'Vastzetten'}</button><button class="los" data-a="wal" data-s="${esc(s.id)}">Aan wal</button></span></li>`).join('')}</ul>` : `<p>${b.kapot ? 'Deze boot is kapot en doet niet mee.' : 'Er zit nog niemand in.'}</p>`}
    ${!b.kapot && wal.length && q.m.length < q.c ? `<fieldset><legend>Zet erin</legend><div class="keus los2">${wal.map(s => `<button class="los" data-a="erin" data-s="${esc(s.id)}" data-b="${esc(id)}">${esc(s.naam)}</button>`).join('')}</div></fieldset>` : ''}
    ${q.weeg}${let_(q.hard, q.n)}
    <p></p><div class="rij2"><button class="vol" value="x">Klaar</button><button class="los" data-a="bewerkboot" data-b="${esc(id)}">Boot aanpassen</button></div>`);
}
function bewerkBoot(id) {
  const b = B(id), mot = b.type === 'motor';
  open(`<h2>${esc(b.naam)}</h2><label class="veld"><span>Naam of nummer</span><input type="text" name="naam" maxlength="24" required value="${esc(b.naam)}"></label>
    <label class="vink"><input type="checkbox" name="kapot" ${b.kapot ? 'checked' : ''}> Kapot, niet gebruiken</label>
    ${b.type === 'kiel' ? `<label class="veld"><span>Wie zit erin</span><input type="text" name="bemanning" maxlength="60" value="${esc(b.bemanning)}"></label>` : ''}
    ${mot ? `<label class="veld"><span>Wie zit erin</span><input type="text" name="bemanning" maxlength="60" value="${esc(b.bemanning)}"></label>
      <label class="veld"><span>Waar ligt of vaart hij</span><input type="text" name="plek" maxlength="60" value="${esc(b.plek)}"></label>
      <label class="veld"><span>Plaatsen voor cursisten, naast de begeleiding</span><input type="number" name="plaatsen" inputmode="numeric" min="0" max="20" value="${b.plaatsen}"></label>
      <label class="vink"><input type="checkbox" name="rust" ${b.rust ? 'checked' : ''}> Hier rusten cursisten uit bij Wissel</label>
      <label class="vink"><input type="checkbox" name="auto" ${b.auto ? 'checked' : ''}> Vul automatisch als de zeilboten vol zijn</label>` : ''}
    <p></p>${opslaanKnop}<button class="plain" value="weg" formnovalidate>Verwijder</button></div>`, (v, d) => {
    if (v === 'weg') return wijzig(() => bootWeg(id), `${b.naam} is weg.`);
    if (v !== 'ok') return;
    wijzig(() => {
      b.naam = d.get('naam').trim() || b.naam; b.kapot = d.has('kapot'); if (b.type === 'kiel') b.bemanning = d.get('bemanning').trim();
      if (mot) Object.assign(b, { bemanning: d.get('bemanning').trim(), plek: d.get('plek').trim(), plaatsen: Math.min(20, Math.max(0, Math.round(+d.get('plaatsen')) || 0)), auto: d.has('auto'), rust: d.has('rust') });
      if (mot && b.rust) st.boats.forEach(x => { if (x !== b && x.type === 'motor') x.rust = false; });
    });
  });
}
function bootWeg(id) {
  E.members(P(), id).forEach(zetWal);
  st.boats = st.boats.filter(b => b.id !== id);
}
function bootErbij(t) {
  const l = st.boats.filter(b => b.type === t);
  if (t === 'motor' && l.length >= 3) return toast('Er passen maximaal 3 motorboten in de app.');
  let n = 1; while (st.boats.some(b => b.naam === `${st.types[t].naam} ${n}`)) n++;
  const b = Data.boat(uid('b'), t, `${st.types[t].naam} ${n}`, {});
  wijzig(() => { st.boats.push(b); }, `${b.naam} ligt op het water.`);
  if (t === 'motor') { bewerkBoot(b.id); toast('Vul in wie erin zit en hoeveel cursisten erbij kunnen.'); }
}

/* ---------- lessen ---------- */
const momentopname = () => st.boats.map(b => ({ bid: b.id, naam: b.naam, type: b.type, bemanning: b.bemanning || '', kapot: b.kapot,
  lln: E.members(P(), b.id).map(i => ({ id: i, naam: S(i).naam, ...(min(i, 'tot') ? { min: min(i, 'tot') } : {}) })) })).filter(b => b.lln.length || (b.type === 'motor' && !b.kapot)).map(({ kapot, ...b }) => b);
const alsTekst = boten => boten.filter(b => b.lln.length || b.type === 'motor').map(b => `${b.naam}${b.bemanning ? ` (${b.bemanning})` : ''}: ${en(b.lln.map(q => q.naam)) || '-'}`).join('\n');
function lesOpslaan() {
  sluitOudeLes();
  const fout = E.violations(st, P()).filter(v => !v.mag);
  if (fout.length) return toast(`Los eerst op: ${B(fout[0].bid).naam} klopt niet.`);
  const nu = st.lessons.find(l => l.id === st.draft.les);
  open(`<h2>${nu ? 'Les bijwerken' : 'Les opslaan'}</h2><label class="veld"><span>Datum</span><input type="date" name="datum" required value="${nu ? nu.datum : vandaag()}"></label>
    <label class="veld"><span>Naam (mag leeg)</span><input type="text" name="naam" maxlength="60" value="${esc(nu ? nu.naam : '')}" placeholder="Ochtend"></label>${opslaanKnop}${nu ? '<button class="plain" value="extra">Bewaar als aparte les</button>' : ''}</div>`, (v, d) => {
    if (v !== 'ok' && v !== 'extra') return;
    const oud = v === 'ok' && nu;
    wijzig(() => {
      const l = { id: oud ? nu.id : uid('l'), datum: d.get('datum') || vandaag(), naam: d.get('naam').trim(), stamp: oud ? nu.stamp : Date.now(), boten: momentopname() };
      st.lessons = [...st.lessons.filter(x => x.id !== l.id), l]; st.draft.les = l.id;
    }, 'De les is opgeslagen.');
  });
}
const kopieer = async (t, wat) => {
  try { await navigator.clipboard.writeText(t); toast(`${wat} is gekopieerd.`); }
  catch { open(`<h2>Kopieer zelf</h2><p>Selecteer de tekst en kopieer die.</p><textarea rows="10" readonly>${esc(t)}</textarea><p></p><button class="vol" value="x">Klaar</button>`); }
};
const leegDraft = () => { st.draft = { les: null, plaats: {}, slot: {}, klok: { loopt: false, pauze: false, dag: '', tijd: {} } }; recent = []; };

/* ---------- acties ---------- */
const DOE = {
  undo() { if (!terug.length) return; st = JSON.parse(terug.pop()); Groep.haal(st); kies = blok = null; bewaar(); teken(); toast('De laatste wijziging is teruggedraaid.'); },
  verdeel: () => verdeel(false), hussel: () => verdeel(true),
  hier: d => zet(kies, d.b), erin: d => zet(d.s, d.b), ruil: d => ruil(d.x, d.y),
  los() { kies = null; teken(); }, blokweg() { blok = null; teken(); },
  slot() { const s = kies; wijzig(() => { if (st.draft.slot[s]) delete st.draft.slot[s]; else st.draft.slot[s] = true; }, st.draft.slot[s] ? `${S(s).naam} is los.` : `${S(s).naam} staat vast en blijft zitten bij husselen.`); },
  wal: d => { kies = null; wijzig(() => zetWal(d.s)); },
  boot: d => bootErbij(d.t),
  minder(d) {
    const l = st.boats.filter(b => b.type === d.t), b = [...l].reverse().find(x => !E.members(P(), x.id).length) || l.at(-1);
    if (b) wijzig(() => bootWeg(b.id), `${b.naam} is weg.`);
  },
  heel: d => wijzig(() => { B(d.b).kapot = false; }, `${B(d.b).naam} doet weer mee.`),
  motoraan: () => wijzig(() => st.boats.forEach(b => { if (b.type === 'motor') b.auto = true; }), 'De motorboten doen mee.'),
  welsamen: d => wijzig(() => { S(d.x).niet = S(d.x).niet.filter(i => i !== d.y); S(d.y).niet = S(d.y).niet.filter(i => i !== d.x); }),
  bewerk: d => bewerkCursist(d.s), bewerkboot: d => bewerkBoot(d.b), toonboot: d => kies ? zet(kies, d.b) : toonBoot(d.b),
  zicht: d => { wijzig(() => { st.opts.zicht = d.v; }); scrollTo(0, 0); },
  kiesuit: d => { kies = d.s; teken(); },
  slotvan: d => { wijzig(() => { if (st.draft.slot[d.s]) delete st.draft.slot[d.s]; else st.draft.slot[d.s] = true; }); toonBoot(P()[d.s]); },
  opties() {
    open(`<h2>Verdeelregels</h2><label class="veld"><span>Niveaus</span><select data-c="niveau">${[['mix', 'Sterk bij zwak'], ['gelijk', 'Gelijk niveau samen'], ['geen', 'Niveau maakt niet uit']].map(([v, t]) => `<option value="${v}" ${st.opts.niveau === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <p class="klein">Dit weegt het zwaarst, van boven naar beneden:</p><ol class="orde"><li>graag samen</li><li>de boot waar iemand het liefst in zit</li><li>niet weer met hetzelfde maatje, 6 lessen terug</li><li>niveaus</li></ol>
      <label class="vink"><input type="checkbox" data-c="wind" ${st.opts.wind ? 'checked' : ''}> Veel wind: vraag wie in de kielboot gaat</label><p></p>
      <div class="rij2"><button class="vol" value="x">Klaar</button>${klokAan() ? `<button class="los" data-a="klok">${st.draft.klok.loopt ? 'Pauzeer vaartijd' : 'Laat vaartijd weer lopen'}</button>` : ''}</div>`);
  },
  naargroep() { tab = 'groep'; teken(); $('#nieuwnaam').focus(); },
  opslaan: lesOpslaan,
  meer() {
    open(`<h2>Indeling</h2><div class="rij2"><button class="los" value="tekst">Kopieer als tekst</button><button class="los" value="les">${st.draft.les ? 'Les bijwerken' : 'Les opslaan'}</button><button class="los" value="nieuw">Nieuwe les, iedereen aan wal</button></div><p></p><button class="plain" value="x">Sluiten</button>`, v => {
      if (v === 'tekst') kopieer(alsTekst(momentopname()), 'De indeling');
      if (v === 'les') setTimeout(lesOpslaan);
      if (v === 'nieuw') wijzig(leegDraft, 'Iedereen staat aan wal voor een nieuwe les.');
    });
  },
  klok: () => wijzig(() => { const k = st.draft.klok; k.loopt = !k.loopt; k.pauze = !k.loopt; if (!k.dag) k.dag = vandaag(); }, st.draft.klok.loopt ? 'De vaartijd staat stil.' : 'De vaartijd loopt.'),
  wissel() {
    const r = st.boats.find(b => b.type === 'motor' && b.rust && !b.kapot), aan = E.members(P(), r.id);
    const varen = erbij().filter(s => vaart(s.id)).sort((a, b) => min(b.id, 'reeks') - min(a.id, 'reeks') || min(b.id, 'tot') - min(a.id, 'tot'));
    const eerst = varen.find(s => !st.draft.slot[s.id]);
    const gaat = [...aan].sort((a, b) => min(a, 'tot') - min(b, 'tot'))[0];
    const lijst = (naam, l, nu, t) => `<div class="keus los2 tijd">${l.map(id => `<label><input type="checkbox" name="${naam}" value="${esc(id)}" ${id === nu ? 'checked' : ''}><span>${esc(S(id).naam)}<small>${t(id)}</small></span></label>`).join('')}</div>`;
    open(`<h2>Wissel met ${esc(r.naam)}</h2>
      <fieldset><legend>Gaat uitrusten</legend><p class="klein">Wie het langst achter elkaar vaart, staat vooraan.</p>${lijst('eruit', varen.map(s => s.id), eerst?.id, id => `${min(id, 'reeks')} min`)}</fieldset>
      <fieldset><legend>Gaat weer varen</legend>${aan.length ? lijst('erin', aan, gaat, id => `vandaag ${min(id, 'tot')} min`) : `<p class="klein">Er zit nog niemand in ${esc(r.naam)}.</p>`}</fieldset>
      <div class="rij2"><button class="vol" value="ok">Wissel</button><button class="plain" value="x">Annuleren</button></div>`, (v, d) => {
      if (v !== 'ok') return;
      const eruit = d.getAll('eruit'), erin = d.getAll('erin'); if (!eruit.length && !erin.length) return;
      const w = E.wissel(st, P(), r.id, eruit, erin);
      if (!w.ok) return toast(w.regel === 'niet' ? `${S(w.wie).naam} en ${S(w.met).naam} mogen niet samen.` : w.regel === 'vol' ? `${r.naam} heeft maar ${r.plaatsen} plaatsen.` : w.regel === 'leeg' ? `Dat kan niet: dan blijft ${B(w.bid).naam} leeg.` : 'Dat kan niet: er is geen passende plek in de zeilboten.');
      wijzig(() => { st.draft.plaats = w.plaats; [...eruit, ...erin].forEach(i => delete st.draft.slot[i]); }, [eruit.length ? `${en(eruit.map(i => S(i).naam))} rust uit.`.replace(/ rust uit/, eruit.length > 1 ? ' rusten uit' : ' rust uit') : '', erin.map(i => `${S(i).naam} naar ${B(w.plaats[i]).naam}.`).join(' '), w.verplaatst.map(i => `${S(i).naam} stapt over naar ${B(w.plaats[i]).naam}.`).join(' ')].filter(Boolean).join(' '));
    });
  },
  kopieerles: d => kopieer(alsTekst(st.lessons.find(l => l.id === d.l).boten), 'De les'),
  wisles: d => wijzig(() => { st.lessons = st.lessons.filter(l => l.id !== d.l); if (st.draft.les === d.l) st.draft.les = null; }, 'De les is verwijderd. Tik op Ongedaan om die terug te halen.'),
  ruw() { let t = ''; try { t = localStorage.getItem(KEY + '-kapot') || ''; } catch {} kopieer(t, 'De beschadigde opslag'); },
  alleswissen() {
    open('<h2>Boten wissen?</h2><p>De vloot, de indeling, gewichten, wensen en bewaarde lessen verdwijnen van dit apparaat. Je leerlingen blijven in Voortgang staan. Dit kun je niet ongedaan maken.</p><div class="rij2"><button class="vol" value="ja">Alles wissen</button><button class="plain" value="x">Annuleren</button></div>', v => {
      if (v !== 'ja') return;
      stuk = false; st = Object.assign(Data.leeg(), { groep: '*', profiel: {} }); Groep.haal(st); terug = []; kies = blok = null; recent = [];
      try { localStorage.removeItem(KEY + '-kapot'); } catch {}
      bewaar(); tab = 'water'; teken(); toast('De boten zijn gewist.');
    });
  },
};

let sleepte = false;
document.addEventListener('click', e => {
  if (sleepte) { sleepte = false; e.preventDefault(); return; }
  const n = e.target.closest('[data-tab]');
  if (n && n.closest('nav')) { tab = n.dataset.tab; kies = null; teken(); scrollTo(0, 0); return; }
  const c = e.target.closest('.chip');
  if (c) {
    const id = c.dataset.s;
    if (kies && kies !== id && P()[id] && P()[kies] !== P()[id]) return zet(kies, P()[id], id);
    kies = kies === id ? null : id; return teken();
  }
  const a = e.target.closest('[data-a]');
  if (a) { const d = { ...a.dataset }; if (a.closest('dialog')) { e.preventDefault(); $('#sheet').close('x'); } return DOE[d.a](d); }
  if (e.target.closest('select,input,label,dialog')) return;
  const b = e.target.closest('.boot');
  if (b && kies) return zet(kies, b.dataset.b);
  if (b && b.matches('.klein-boot')) return toonBoot(b.dataset.b);
  if (kies && e.target.closest('[data-wal]') && P()[kies]) DOE.wal({ s: kies });
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (!d.c) return;
  if (d.c === 'groep') wijzig(() => { st.groep = t.value; Groep.haal(st); });
  if (d.c === 'niveau') wijzig(() => { st.opts.niveau = t.value; }, Object.keys(P()).length ? 'Tik op Hussel opnieuw om dit toe te passen.' : '');
  if (d.c === 'wind') wijzig(() => { st.opts.wind = t.checked; }, t.checked ? st.boats.some(b => b.type === 'kiel' && !b.kapot) ? 'Bij verdelen vraagt de app wie in de kielboot gaat.' : 'Voeg een kielboot toe als je beginners daarin wilt.' : '');
  if (d.c === 'kapot') wijzig(() => { B(d.b).kapot = t.checked; });
  if (d.c === 'aanwezig') wijzig(() => { S(d.s).aanwezig = t.checked; if (!t.checked) zetWal(d.s); });
  if (d.c === 'getal') {
    const p = d.p.split('.'), v = Number(t.value), k = p.at(-1);
    wijzig(() => { const o = st.types[p[1]]; if (t.value !== '' && Number.isFinite(v)) o[k] = Math.min(k === 'cap' ? 20 : 999, Math.max(0, Math.round(v))); t.value = o[k]; }, '', true);
  }
});
$('#view').addEventListener('submit', e => {
  e.preventDefault();
  const i = $('#nieuwnaam'), n = i.value.trim(); if (!n) return;
  if (st.students.some(s => s.naam.toLowerCase() === n.toLowerCase())) return toast(`Er is al een ${n}. Zet er een letter achter.`);
  // Nooit zelf een niveau invullen: eerst kiezen, dan pas komt de cursist in de groep.
  open(`<h2>Welk niveau heeft ${esc(n)}?</h2><div class="niveaus">${Object.entries(NIV).map(([v, t]) => `<button class="los" value="${v}">${t}</button>`).join('')}</div><button class="plain" value="x">Annuleren</button>`, v => {
    if (!NIV[v]) return;
    const id = Gedeeld.voegToe(n, +v, st.groep);
    if (!id) return toast('Toevoegen lukt niet. Open eerst Voortgang.');
    st.profiel[id] = { niveau: +v, doel: Gedeeld.doelVoor(+v) };
    Groep.haal(st); terug = []; bewaar(); teken(); toast(`${n} staat in de groep, ook bij Voortgang.`); $('#nieuwnaam').focus();
  });
});
$('#sheet').addEventListener('close', () => { const f = klaar; klaar = null; if (f) f($('#sheet').returnValue, new FormData($('#sheetin'))); });
$('#sheet').addEventListener('cancel', () => { klaar = null; });
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet')) $('#sheet').close('x'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && kies && !$('#sheet').open) { kies = null; teken(); } });

/* ---------- slepen: aan het greepje met de vinger, overal met de muis ---------- */
let sl = null;
// Zonder dit slikt Chrome op een telefoon de eerste tik na het slepen in.
document.addEventListener('touchmove', e => { if (sl) e.preventDefault(); }, { passive: false });
const doelVan = (x, y) => { const e = document.elementFromPoint(x, y); return { boot: e?.closest('.boot'), chip: e?.closest('.chip'), wal: e?.closest('[data-wal]') }; };
document.addEventListener('pointerdown', e => {
  sleepte = false;
  const c = e.target.closest('.chip'); if (!c || e.button || (e.pointerType !== 'mouse' && !e.target.closest('.grip'))) return;
  sl = { id: c.dataset.s, c, x: e.clientX, y: e.clientY, p: e.pointerId };
});
document.addEventListener('pointermove', e => {
  if (!sl || e.pointerId !== sl.p) return;
  if (!sl.g) {
    if (Math.hypot(e.clientX - sl.x, e.clientY - sl.y) < 7) return;
    sl.g = sl.c.cloneNode(true); sl.g.classList.add('geest'); sl.g.removeAttribute('data-k'); document.body.append(sl.g);
    sl.c.classList.add('bron'); document.body.classList.add('sleept');
    const loop = () => { if (!sl) return; const h = innerHeight - $('#onder').offsetHeight, top = $('#wal')?.getBoundingClientRect().bottom || 0;
      if (sl.ny > h - 50) scrollBy(0, 9); else if (sl.ny < Math.min(top, 200) + 10 && sl.ny > 0 && scrollY > 0 && !doelVan(sl.nx, sl.ny).wal) scrollBy(0, -9); else if (sl.ny < 24) scrollBy(0, -9);
      mik(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  sl.nx = e.clientX; sl.ny = e.clientY; sl.g.style.left = sl.nx + 'px'; sl.g.style.top = sl.ny + 'px'; mik();
});
const mik = () => { if (!sl?.g || sl.nx === undefined) return; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); const el = doelVan(sl.nx, sl.ny).boot, b = el && B(el.dataset.b), s = S(sl.id); el?.classList.add('over');
  const m = b ? E.members(P(), b.id).filter(i => i !== sl.id) : [], w = b && !b.kapot && (E.grens(st, b).max || E.grens(st, b).tot) && m.length < E.cap(st, b);
  sl.g.querySelector('.n').textContent = w ? `${Math.round(E.load(st, m) + E.kg(st, s))} kg in ${b.naam}` : s.naam; };
const klaarSlepen = (e, drop) => {
  if (!sl || e.pointerId !== sl.p) return;
  const { id, g } = sl; sl = null; if (!g) return;
  g.remove(); document.body.classList.remove('sleept'); sleepte = true; setTimeout(() => { sleepte = false; }, 60);
  const t = doelVan(e.clientX, e.clientY); kies = null; teken();
  document.querySelectorAll('.over,.bron').forEach(x => x.classList.remove('over', 'bron'));
  if (drop && t.boot) zet(id, t.boot.dataset.b, t.chip?.dataset.s);
  else if (drop && t.wal && P()[id]) DOE.wal({ s: id });
};
document.addEventListener('pointerup', e => klaarSlepen(e, true));
document.addEventListener('pointercancel', e => klaarSlepen(e, false));

setInterval(() => { if (st.draft.klok.loopt) document.querySelectorAll('[data-min]').forEach(e => { e.textContent = `${min(e.dataset.min, 'tot')} min`; }); }, 15000);

window.app = { get st() { return st; }, set(n) { st = normaal(n); kies = blok = null; bewaar(); teken(); } };
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Boten.defs}</svg>`);
Groep.haal(st); bewaar(); sluitOudeLes(); klokBij(); teken();
addEventListener('storage', e => { if (e.key !== Gedeeld.SLEUTEL) return; if (kies) kies = null; if (Groep.haal(st)) { terug = []; bewaar(); } if (!$('#sheet').open) teken(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#sheet').open && sluitOudeLes()) teken(); });
if (stuk) { $('#fout').hidden = false; $('#fout').innerHTML = '<p>Je gegevens konden niet worden gelezen. Je leerlingen komen weer uit Voortgang. Een back-up zet je terug via het logo onderaan.</p><button class="los" style="color:var(--ink)" data-a="ruw">Kopieer de beschadigde gegevens</button>'; }
try { navigator.storage?.persist?.().catch(() => {}); } catch {}
}
