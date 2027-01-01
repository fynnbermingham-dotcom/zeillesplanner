// Waterkaart: standen bij zes meetpunten van Rijkswaterstaat. Een GitHub-taak (water/haal.mjs) haalt ze op, want Rijkswaterstaat staat geen verzoeken uit de browser toe.
{
'use strict';
const BRON = 'https://raw.githubusercontent.com/fynnbermingham-dotcom/zeillesplanner/waterdata/water.json', SLEUTEL = 'ezb:water';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// Plek op de kaart (breedte, lengte) en waar het kaartje met de stand staat ten opzichte van het punt. Moerdijk ligt net buiten beeld.
const PLEK = {
  'hank.bergschemaas': [51.7191, 4.894, -14, 30], moerdijk: [51.7165, 4.7005, 40, -6], 'werkendam.nieuwemerwede': [51.806, 4.8768, -48, -22],
  'werkendam.kleinezalm': [51.7617, 4.821, -50, 8], 'werkendam.vogelenzang': [51.7692, 4.836, 46, 14], 'werkendam.steurgat': [51.7991, 4.8714, 44, 18],
};
const X = o => (o - 4.7) * 1852.732, Y = a => (51.831 - a) * 2992.981;
const naam = (x, y, t, o = {}) => `<text class="naam ${o.k || ''}" x="${x}" y="${y}" font-size="${o.s || 13}" text-anchor="middle"${o.r ? ` transform="rotate(${o.r} ${x} ${y})"` : ''}>${t}</text>`;
const boot = (x, y, s, zeil) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13 9q13 5 26 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/><path d="M-10 2h20l-4 6H-6z" fill="#fff"/><path d="M-1 0V-19L-10 0z" fill="#fff"/><path d="M1 0V-19Q12-9 11 0z" fill="${zeil}"/></g>`;
const zs = X(4.8095), zy = Y(51.7075);
const ONDER = `${naam(178, 101, 'Nieuwe Merwede', { s: 14, r: -5 })}${naam(128, 344, 'Amer', { s: 16, r: 14 })}${naam(196, 316, 'De Gijster', { k: 'licht' })}${naam(322, 158, 'Steurgat', { r: -78 })}
  ${naam(352, 50, 'Werkendam', { k: 'stad' })}${naam(352, 292, 'Hank', { k: 'stad' })}${naam(322, 404, 'Geertruidenberg', { k: 'stad' })}${naam(40, 112, 'Dordrecht', { k: 'stad' })}
  ${boot(262, 92, .8, '#ffd60a')}${boot(62, 262, .9, '#ff2e7e')}<circle id="geheim" cx="62" cy="256" r="24" fill="transparent"/>${boot(112, 228, .6, '#ff7a00')}
  <g id="kaas"><path d="M268 431q14 5 28 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/><path d="M270 420l22-9q4 4 4 9v8h-26z" fill="#ffc61a" stroke="#8a4b00" stroke-width="1.300" stroke-linejoin="round"/><path d="M270 420h26" stroke="#8a4b00" stroke-width="1.300"/><circle cx="277" cy="424" r="1.800" fill="#d98a00"/><circle cx="286" cy="425" r="2.200" fill="#d98a00"/><circle cx="283" cy="421" r="24" fill="transparent"/></g>
  <g transform="translate(${zs} ${zy})"><path d="M0 0V-24" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M0 0V-24" stroke="#cf2730" stroke-width="2.5"/><path d="M1-25h27l-7 7.500 7 7.500H1z" fill="#cf2730" stroke="#fff" stroke-width="1.500"/><circle r="4.500" fill="#cf2730" stroke="#fff" stroke-width="2"/></g>${naam(zs, zy + 20, 'Zeilschool', { k: 'school', s: 16 })}
  <g><rect x="10" y="10" width="150" height="48" rx="10" fill="#0a2f7a"/><text x="21" y="32" font-size="21" font-weight="800" style="fill:#fff">Waterstand nu</text><text x="21" y="49" font-size="14" style="fill:#ffe14a">cm boven NAP</text></g>
  <text class="naam" x="382" y="446" font-size="12" text-anchor="end">Niet om op te varen</text>`;
const PIJL = { stijgt: 'M12 22V4M4 12l8-8 8 8', zakt: 'M12 2v18M4 12l8 8 8-8', stil: 'M2 12h20' }, TREND = { stijgt: 'Het water stijgt', zakt: 'Het water zakt', stil: 'Het water staat bijna stil' };
const dag = t => new Date(t * 1000).toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'long', day: 'numeric', month: 'long' });
const uur = t => new Date(t * 1000).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' });
const nu = () => Date.now() / 1000;
let data = null, kies = 'hank.bergschemaas', mislukt = false, bezig = false;
const goed = d => d && Number.isFinite(d.gemaakt) && Array.isArray(d.punten) && d.punten.every(p => [p.gemeten, p.verwacht, p.getij].every(Array.isArray));
try { const d = JSON.parse(localStorage.getItem(SLEUTEL)); if (goed(d)) data = d; } catch {}

function teken() {
  const t = nu(), P = (data?.punten ?? []).filter(p => PLEK[p.code]).map(p => Water.punt(p, t)), focus = document.activeElement?.dataset?.code;
  if (P.length && !P.some(p => p.code === kies)) kies = P[0].code;
  $('#kaart').innerHTML = `<svg viewBox="0 0 390 453" role="group" aria-label="Kaart van de Biesbosch met meetpunten">${ONDER}${P.map(p => {
    const [a, o, dx, dy] = PLEK[p.code], x = X(o), y = Y(a), tx = Math.max(39, Math.min(351, x + dx)), ty = y + dy;
    return `<g class="pt" role="button" tabindex="0" data-code="${esc(p.code)}" aria-pressed="${p.code === kies}" aria-label="${esc(p.naam)}, ${p.cm == null ? 'geen stand' : p.cm + ' centimeter'}"><path d="M${x} ${y}L${tx} ${ty}" stroke="#0a2f7a" stroke-width="2.5"/>${p.code === 'moerdijk' ? `<path d="M3 ${y}l10-7v14z" fill="#0a2f7a"/>` : `<circle cx="${x}" cy="${y}" r="5.500" fill="#ffe14a" stroke="#0a2f7a" stroke-width="2.500"/>`}<rect x="${tx - 36}" y="${ty - 23}" width="72" height="46" fill="transparent"/><rect class="vak" rx="9" x="${tx - 35}" y="${ty - 17}" width="70" height="34"/><text x="${p.trend ? tx - 27 : tx}" y="${ty + 8}" font-size="23" font-weight="800"${p.trend ? '' : ' text-anchor="middle"'}>${p.cm ?? '?'}</text>${p.trend ? `<path class="pijl" transform="translate(${tx + 10} ${ty - 9}) scale(.75)" d="${PIJL[p.trend]}"/>` : ''}</g>`;
  }).join('')}</svg>`;
  if (focus) document.querySelector(`[data-code="${focus}"]`)?.focus();
  const p = P.find(x => x.code === kies), s = data && Water.stroom(data.stroom, t);
  let h = '';
  if (!p) h = `<h1>${mislukt ? 'Nog geen standen' : 'Standen ophalen'}</h1><p>${mislukt ? 'Zodra je internet hebt, staan hier de waterstanden.' : 'Een ogenblik.'}</p>`;
  else if (p.cm == null) h = `<h1>${esc(p.naam)}</h1><p>Dit meetpunt geeft nu geen stand door.</p>`;
  else {
    const wanneer = p.verwacht ? 'verwacht voor nu' : 'gemeten ' + (dag(p.tijd) === dag(t) ? '' : dag(p.tijd) + ' ') + uur(p.tijd);
    const k = p.keer, zin = p.oud ? '' : k ? `${TREND[p.trend]} tot ${uur(k.t)}, naar ${Math.round(k.cm)} cm.` : p.trend ? TREND[p.trend] + '.' : '';
    h = `<div class="kop"><h1>${esc(p.naam)}</h1><span>${wanneer}</span></div><div class="groot"><b>${Math.abs(p.cm)}</b><small>cm<br>${p.cm < 0 ? 'onder' : 'boven'} NAP</small>${p.trend ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PIJL[p.trend]}"/></svg>` : ''}</div>
    ${zin ? `<p><b>${zin}</b></p>` : ''}<p>${p.oud ? 'Deze meting is oud. Wat het water nu doet, is hier niet bekend.' : Water.zin(p) || 'Voor dit punt is er geen verwachting.'}</p>`;
  }
  if (s) h += `<p class="stroom">${s.kant === 'stil' ? 'Bij de Moerdijkbrug staat er nu bijna geen stroom.' : `Bij de Moerdijkbrug stroomt het water nu ${s.kant === 'in' ? 'de Biesbosch in' : 'richting zee'}, met ${s.kmu.toFixed(1).replace('.', ',')} km/u.`}</p>`;
  if (p) h += '<p class="bron">Standen: Rijkswaterstaat. Kaart: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, ESA WorldCover.</p>';
  if ($('#info').innerHTML !== h) $('#info').innerHTML = h;
  const m = $('#melding'), oud = data && t - data.gemaakt > Water.OUD;
  m.hidden = !(mislukt || oud);
  if (!m.hidden) m.innerHTML = `${mislukt ? 'Verversen lukt niet.' : 'Er zijn nog geen nieuwe standen.'}${data ? ` Laatst bijgewerkt: ${dag(data.gemaakt)} ${uur(data.gemaakt)}.` : ''} <button id="opnieuw">Opnieuw</button>`;
}
async function haal() {
  if (bezig) return; bezig = true;
  try {
    const r = await fetch(BRON, { cache: 'no-cache', signal: AbortSignal.timeout?.(15000) }); if (!r.ok) throw 0;
    const d = await r.json(); if (!goed(d)) throw 0;
    mislukt = false; if (!data || d.gemaakt >= data.gemaakt) { data = d; try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); } catch {} }
  } catch { mislukt = true; }
  bezig = false; teken();
}
const kiesPunt = e => { const g = e.target.closest?.('[data-code]'); if (g) { kies = g.dataset.code; teken(); } };
$('#kaart').onclick = e => { if (e.target.id === 'geheim') parent.Ei?.toon(7); else if (e.target.closest('#kaas')) parent.Johan?.open(); else kiesPunt(e); };
$('#kaart').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); kiesPunt(e); } };
$('#melding').onclick = e => { if (e.target.id === 'opnieuw') haal(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) haal(); });
addEventListener('online', haal);
setInterval(() => { if (!document.hidden) haal(); }, 5 * 60000);
teken(); haal();
}
