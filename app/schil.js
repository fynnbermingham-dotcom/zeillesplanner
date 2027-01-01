// De schil: onderaan wissel je van onderdeel. Elk onderdeel draait in een eigen frame,
// zodat de stijlen elkaar niet raken en je terugkomt waar je gebleven was.
{
'use strict';
const $ = s => document.querySelector(s), PRE = 'ezb:';
const APPS = { voortgang: 'Voortgang', plan: 'Lesplan', boten: 'Boten', wijkt: 'Wie wijkt', trim: 'Zeiltrim', water: 'Water' };
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };

/* Eerste keer: neem mee wat er in de vier losse apps op ditzelfde adres stond. Die blijven zelf ongemoeid. */
if (!ls.get(PRE + 'begonnen')) {
  const over = (oud, nieuw, goed = () => true) => { const v = ls.get(oud); if (!v || ls.get(nieuw)) return; try { if (goed(JSON.parse(v))) ls.set(nieuw, v); } catch {} };
  over('zeilvoortgang:data:v1', PRE + 'voortgang'); over('zlp-data', PRE + 'plan-data'); over('wiewijkt-best', PRE + 'wijkt-best');
  over('bootindeling-v1', PRE + 'boten', d => !d.voorbeeld);
  ls.set(PRE + 'begonnen', '1');
}

/* ---------- wisselen ---------- */
const frame = k => {
  let f = document.getElementById('app-' + k);
  if (!f) { f = document.createElement('iframe'); f.id = 'app-' + k; f.title = APPS[k]; f.src = k + '/index.html'; $('#ramen').append(f); }
  return f;
};
function toon(k) {
  if (!APPS[k]) k = 'voortgang';
  const f = frame(k);
  document.querySelectorAll('iframe').forEach(x => { x.classList.toggle('aan', x === f); x.inert = x !== f; });
  document.querySelectorAll('[data-app]').forEach(b => { if (b.tagName !== 'BUTTON') return; if (b.dataset.app === k) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.body.dataset.app = k; document.title = APPS[k] + ' | Zeilschool de Biesbos'; ls.set(PRE + 'open', k);
}
$('#apps').onclick = e => { const b = e.target.closest('[data-app]'); if (b) toon(b.dataset.app); };
// Voortgang beheert de leerlingen en start daarom altijd mee.
frame('voortgang');
toon(location.hash.slice(1) || ls.get(PRE + 'open'));
addEventListener('hashchange', () => toon(location.hash.slice(1)));

/* ---------- back-up van alles ---------- */
const menu = $('#menu'), zeg = t => { $('#melding').textContent = t; };
const sleutels = () => { const l = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE) && !k.endsWith('-kapot') && ![PRE + 'begonnen', PRE + 'open', PRE + 'backup', PRE + 'water'].includes(k)) l.push(k); } return l.sort(); };
const datum = d => new Date(d).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
$('#logo').onclick = () => {
  const b = ls.get(PRE + 'backup'); $('#laatst').textContent = b ? `Laatste back-up: ${datum(+b)}.` : 'Je hebt nog geen back-up gemaakt.';
  $('#beginscherm').hidden = !/iPhone|iPad|Macintosh/.test(navigator.userAgent) || navigator.maxTouchPoints < 1 || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  $('#kapot').hidden = !kapot().length;
  $('#zeker').hidden = true; zeg(''); menu.showModal();
};
// Was iets onleesbaar, dan zet het onderdeel een kopie opzij; die kun je hier bewaren.
const kapot = () => Object.keys(localStorage).filter(k => k.startsWith(PRE) && k.endsWith('-kapot'));
$('#kapotknop').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(Object.fromEntries(kapot().map(k => [k, localStorage.getItem(k)])))], { type: 'application/json' })); a.download = 'biesbos-onleesbaar.json'; document.body.append(a); a.click(); a.remove();
};
$('#sluit').onclick = () => menu.close();
$('#menukop img').onclick = () => { menu.close(); Ei.toon(4); };
menu.onclick = e => { if (e.target === menu) menu.close(); };
/* Het verstopte spel van Johan ligt over alles heen. Je opent het met het kaasje op de kaart van Water. */
globalThis.Johan = {
  open() { if ($('#johan')) return; const f = document.createElement('iframe'); f.id = 'johan'; f.title = 'Ren, Johan!'; f.src = 'johan/index.html'; f.onload = () => f.contentWindow.focus(); document.body.append(f); $('#apps').inert = $('#ramen').inert = true; },
  dicht() { $('#johan')?.remove(); $('#apps').inert = $('#ramen').inert = false; },
};
$('#maak').onclick = async () => {
  const d = new Date(), z = n => String(n).padStart(2, '0'), naam = `biesbos-back-up-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.json`;
  const inhoud = JSON.stringify({ app: 'zeilschool-biesbos', versie: 1, gemaakt: d.toISOString(), gegevens: Object.fromEntries(sleutels().map(k => [k, localStorage.getItem(k)])) });
  const file = new File([inhoud], naam, { type: 'application/json' });
  try {
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = naam; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
    ls.set(PRE + 'backup', String(Date.now())); $('#laatst').textContent = ''; zeg('Back-up gemaakt. Er staan namen en gegevens van leerlingen in, dus bewaar hem op een plek die van jou is.');
  } catch (e) { zeg(e?.name === 'AbortError' ? 'Geen back-up gemaakt.' : 'Back-up maken lukt niet in deze browser.'); }
};
let binnen = null;
$('#terug').onclick = () => $('#bestand').click();
$('#bestand').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; zeg(''); $('#zeker').hidden = true;
  try {
    const d = JSON.parse(await f.text()), g = d.gegevens;
    if (d.app !== 'zeilschool-biesbos' || !g || typeof g !== 'object' || !Object.entries(g).every(([k, v]) => k.startsWith(PRE) && typeof v === 'string')) throw 0;
    for (const v of Object.values(g)) JSON.parse(v);
    const l = g[PRE + 'voortgang'] ? JSON.parse(g[PRE + 'voortgang']).leerlingen : [];
    if (!Array.isArray(l)) throw 0;
    binnen = g; $('#zekertekst').textContent = `Deze back-up is van ${datum(d.gemaakt)} en heeft ${l.length} leerlingen. Alles wat nu in de app staat wordt vervangen.`; $('#zeker').hidden = false; $('#ja').focus();
  } catch { binnen = null; zeg('Dit is geen back-up van deze app. Er is niets veranderd.'); }
};
$('#nee').onclick = () => { binnen = null; $('#zeker').hidden = true; };
$('#ja').onclick = () => {
  if (!binnen) return;
  // Eerst de onderdelen dicht, anders schrijven ze hun oude stand er weer overheen.
  document.querySelectorAll('iframe').forEach(f => f.remove());
  const oud = Object.fromEntries(sleutels().map(k => [k, localStorage.getItem(k)]));
  const zet = g => { sleutels().forEach(k => localStorage.removeItem(k)); for (const [k, v] of Object.entries(g)) localStorage.setItem(k, v); };
  try { zet(binnen); } catch { zet(oud); frame('voortgang'); toon(document.body.dataset.app); $('#zeker').hidden = true; return zeg('Terugzetten lukt niet: er is te weinig ruimte. Je oude gegevens staan er nog.'); }
  location.reload();
};

navigator.storage?.persist?.().catch(() => {});
/* Offline werken, en vanzelf overgaan op een nieuwe versie. Zonder dit bleef een telefoon de oude tonen tot de tweede keer openen.
   Kort na het openen ververst de app meteen; ben je al bezig, dan pas als je hem even weglegt. */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const sw = navigator.serviceWorker, had = !!sw.controller; let sinds = Date.now(), klaar = false;
  sw.addEventListener('controllerchange', () => { if (!had) return; if (Date.now() - sinds < 8000) location.reload(); else klaar = true; });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (klaar) location.reload(); } else { sinds = Date.now(); r.update().catch(() => {}); }
  })).catch(() => {});
}
}
