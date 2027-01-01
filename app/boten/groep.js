// Koppelt Boten aan de leerlingenlijst van Voortgang. Voortgang is de baas over wie er is en hoe iemand heet;
// gewicht, wensen, niveau in de boot en aanwezigheid horen bij Boten en staan per leerling in st.profiel.
globalThis.Groep = (() => {
'use strict';
const VELDEN = ['niveau', 'gewicht', 'voorkeur', 'aanwezig', 'samen', 'niet'];
const inGroep = (ids, lijst) => (lijst || []).filter(i => ids.has(i));
// Bewaart wat er over de huidige cursisten is ingevuld, ook als je van lesgroep wisselt.
function onthoud(st) {
  st.profiel ||= {};
  const ids = new Set(st.students.map(s => s.id));
  for (const s of st.students) {
    const p = st.profiel[s.id] || {};
    for (const v of VELDEN) p[v] = v === 'samen' || v === 'niet' ? [...(p[v] || []).filter(i => !ids.has(i)), ...s[v]] : s[v];
    st.profiel[s.id] = p;
  }
}
// Haalt de gekozen lesgroep op. Geeft true als er iets veranderd is.
function haal(st) {
  if (!Gedeeld.lees()) return false;
  const was = JSON.stringify([st.students, st.groep]);
  onthoud(st);
  let g = Gedeeld.groep(st.groep);
  if (!g) { st.groep = '*'; g = Gedeeld.groep('*'); }
  const ids = new Set(g.leerlingen.map(l => l.id)), namen = Gedeeld.roepnamen(g.leerlingen);
  const bestaat = new Set(Gedeeld.lees().leerlingen.map(l => l.id));
  for (const id of Object.keys(st.profiel)) if (!bestaat.has(id)) delete st.profiel[id];
  st.students = g.leerlingen.map(l => {
    const p = st.profiel[l.id] ||= {}, doel = l.doelSjabloonId;
    // Een nieuw doeldiploma betekent een nieuw niveau; anders blijft staan wat je zelf koos.
    if (!p.niveau || p.doel !== doel) p.niveau = p.niveau && !p.doel ? p.niveau : Gedeeld.niveauVan(l);
    p.doel = doel;
    return Object.assign(Data.student(l.id, namen[l.id], p.niveau, p.gewicht || null, p.voorkeur || '', inGroep(ids, p.samen), inGroep(ids, p.niet)), { aanwezig: p.aanwezig !== false });
  });
  for (const id of Object.keys(st.draft.plaats)) if (!ids.has(id) || st.profiel[id].aanwezig === false) { delete st.draft.plaats[id]; delete st.draft.slot[id]; }
  return JSON.stringify([st.students, st.groep]) !== was;
}
return { onthoud, haal };
})();
