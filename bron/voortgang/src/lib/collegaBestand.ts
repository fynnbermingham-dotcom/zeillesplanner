import type { AppData } from '../types';
import { deelbareKopie } from '../data/delen';
import { berekenVoortgang } from './voortgang';
import { bftLabel } from './export';
import { formatDatum, lokaleDatum, volledigeNaam } from './util';

// Een los HTML-bestand voor een co-instructeur zonder Claude-account.
// Momentopname, alleen lezen, opent in elke browser, zonder scripts.
// Gaat via deelbareKopie(), dus alleen lesvelden: nooit medische gegevens,
// contactgegevens, geboortedatum, zwemdiploma of bijzonderheden.

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const ADVIES_KLASSE = { diploma: 'ok', bijna: 'bijna', vorderingenstaat: 'vs', start: 'start' } as const;

export function collegaBestandHtml(data: AppData, ids: string[]): string {
  const kies = new Set(ids);
  const drempel = data.instellingen.bijnaKlaarDrempel;
  const leerlingen = data.leerlingen
    .filter((l) => kies.has(l.id))
    .sort(
      (a, b) =>
        (a.lesgroep || '~').localeCompare(b.lesgroep || '~', 'nl') || volledigeNaam(a).localeCompare(volledigeNaam(b), 'nl'),
    );

  const kaarten = leerlingen.map((orig) => {
    const l = deelbareKopie(orig);
    const sj = data.sjablonen.find((s) => s.id === l.doelSjabloonId);
    const v = berekenVoortgang({ ...l, aangemaakt: l.bijgewerkt }, sj, drempel);
    const cats = v.categorieen
      .map(
        (c) => `<div class="cat"><div class="rij"><span>${esc(c.categorie.naam)}</span><span>${c.pctBeheerst}%</span></div>` +
          `<div class="balk"><i class="b" style="width:${c.pctBeheerst}%"></i><i class="o" style="width:${c.pctOefenen}%"></i></div></div>`,
      )
      .join('');
    const open = v.advies.open.length
      ? `<p class="kop">Nog te doen (verplicht, ${v.advies.open.length})</p><ul>${v.advies.open
          .map((o) => `<li>${esc(o.naam)} <span class="grijs">· ${esc(o.categorie)}</span></li>`)
          .join('')}</ul>`
      : '';
    const behaald = l.behaald?.length ? `<p><b>Behaald:</b> ${l.behaald.map((b) => esc(b.naam)).join(', ')}</p>` : '';
    const notities = [...l.notities].sort((a, b) => b.datum.localeCompare(a.datum) || b.aangemaakt.localeCompare(a.aangemaakt));
    const notHtml = notities.length
      ? `<details${notities.length <= 3 ? ' open' : ''}><summary>Lesnotities (${notities.length})</summary>${notities
          .map((n) => {
            const meta = [formatDatum(n.datum, true), n.dagdeel, n.windkracht !== undefined ? bftLabel(n.windkracht) : '', n.bootType]
              .filter(Boolean)
              .map(esc)
              .join(' · ');
            return `<div class="notitie"><div class="grijs">${meta}</div><p>${esc(n.tekst)}</p></div>`;
          })
          .join('')}</details>`
      : '<p class="grijs">Nog geen lesnotities.</p>';
    const sub = [l.lesgroep, l.bootType, l.leeftijdsgroep, l.actief ? '' : 'inactief'].filter(Boolean).map(esc).join(' · ');
    return `<article>
<header><div><h2>${esc(volledigeNaam(l))}</h2><p class="grijs">${sub}</p></div><div class="pct">${v.pctBeheerst}%</div></header>
<p><b>${esc(sj?.naam ?? 'Geen doeldiploma')}</b> <span class="label ${ADVIES_KLASSE[v.advies.niveau]}">${esc(v.advies.titel)}</span></p>
${cats}${open}${behaald}${notHtml}
</article>`;
  });

  const naam = data.instellingen.instructeurNaam.trim();
  const school = data.instellingen.zeilschool.trim();
  const titel = `Voortgang leerlingen${naam ? ` van ${naam}` : ''}`;

  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(titel)} – ${esc(formatDatum(lokaleDatum()))}</title>
<style>
:root{color-scheme:light dark;--bg:#f3f5f4;--kaart:#fff;--ink:#14181a;--grijs:#4e5856;--lijn:#c3cac7;--zee:#14181a;--ok:#15803d;--oef:#be5400;--leeg:#d5dbd8}
@media (prefers-color-scheme:dark){:root{--bg:#101314;--kaart:#1b1f21;--ink:#f0f3f2;--grijs:#a4aeab;--lijn:#3e4648;--zee:#ffc400;--leeg:#3e4648}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.top{background:#ffc400;color:#14181a;border-bottom:2px solid #14181a;padding:20px 16px}.top h1{margin:0;font-size:24px;line-height:1.15}.top p{margin:6px 0 0;font-size:14px}
main{max-width:760px;margin:0 auto;padding:12px 12px 40px}
.uitleg{font-size:14px;color:var(--grijs);margin:4px 4px 12px}
article{background:var(--kaart);border:1px solid var(--lijn);border-radius:12px 12px 12px 3px;padding:14px 16px;margin:12px 0;break-inside:avoid}
article header{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
h2{margin:0;font-size:19px}.pct{font-size:24px;font-weight:800;color:var(--zee)}
p{margin:6px 0}.grijs{color:var(--grijs);font-size:14px}.kop{font-weight:700;margin-top:12px}
.label{display:inline-block;font-size:12px;font-weight:700;border-radius:8px 8px 8px 2px;padding:1px 8px;color:#fff;background:#626c6a}
.label.ok{background:var(--ok)}.label.bijna{background:var(--oef)}.label.vs{background:#14181a;border:1px solid var(--lijn)}
.cat{margin:8px 0}.rij{display:flex;justify-content:space-between;font-size:14px}
.balk{display:flex;height:8px;border-radius:2px;background:var(--leeg);overflow:hidden}.balk i{display:block}.balk .b{background:var(--ok)}.balk .o{background:var(--oef)}
ul{margin:4px 0;padding-left:20px;font-size:15px}
details{margin-top:12px;border-top:1px solid var(--lijn);padding-top:8px}summary{font-weight:700;cursor:pointer;min-height:32px}
.notitie{border-top:1px solid var(--lijn);padding:8px 0}.notitie p{white-space:pre-wrap;margin:2px 0 0}
footer{font-size:12px;color:var(--grijs);text-align:center;margin-top:24px}
@media print{body{background:#fff;color:#000}.top{background:none;color:#000;padding:0 0 8px}article{border-color:#bbb}details{display:block}}
</style></head><body>
<div class="top"><h1>${esc(titel)}</h1><p>${esc([school, `gemaakt op ${formatDatum(lokaleDatum(), true)}`, `${leerlingen.length} leerling${leerlingen.length === 1 ? '' : 'en'}`].filter(Boolean).join(' · '))}</p></div>
<main>
<p class="uitleg">Momentopname om te bekijken. Groen = beheerst, oranje = in ontwikkeling. Vraag om een nieuw bestand als de voortgang verandert. Niet verder doorsturen en wissen als je het niet meer nodig hebt.</p>
${kaarten.join('\n')}
<footer>Gemaakt met Bakstag</footer>
</main></body></html>`;
}
