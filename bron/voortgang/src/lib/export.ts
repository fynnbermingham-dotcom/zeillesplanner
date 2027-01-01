import type { AppData, DiplomaSjabloon, Leerling } from '../types';
import { berekenVoortgang, statusVan } from './voortgang';
import { BFT_OMSCHRIJVING, STATUS_INFO, formatDatum, leeftijd, lokaleDatum, volledigeNaam } from './util';

// ---------- Bestanden aanbieden ----------

/**
 * Biedt een bestand aan om te downloaden. Binnen Claude gaat dat via de
 * downloads-mogelijkheid van het artifact; daarbuiten via een gewone link.
 * Geeft false terug als downloaden niet lukte (gebruik dan "kopiëren").
 */
export async function downloadBestand(bestandsnaam: string, inhoud: string, mime: string): Promise<boolean> {
  try {
    if (window.claude?.use) {
      const dl = await window.claude.use('downloads');
      if (dl) {
        await dl.save({ filename: bestandsnaam, data: new Blob([inhoud], { type: mime }) });
        return true;
      }
      return false;
    }
    const url = URL.createObjectURL(new Blob([inhoud], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = bestandsnaam;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

export async function kopieer(tekst: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(tekst);
    return true;
  } catch {
    try {
      const t = document.createElement('textarea');
      t.value = tekst;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export async function deel(titel: string, tekst: string): Promise<boolean> {
  try {
    if (navigator.share) {
      await navigator.share({ title: titel, text: tekst });
      return true;
    }
  } catch {
    /* geannuleerd of niet toegestaan */
  }
  return false;
}

// ---------- JSON ----------

export function naarJson(data: AppData): string {
  return JSON.stringify({ ...data, exportDatum: new Date().toISOString(), app: 'Bakstag' }, null, 2);
}

export function bestandsnaam(basis: string, ext: string): string {
  return `${basis}-${lokaleDatum()}.${ext}`;
}

// ---------- CSV ----------

function csvCel(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Puntkomma als scheidingsteken: opent direct goed in Nederlandse Excel. */
function csv(rijen: unknown[][]): string {
  return '﻿' + rijen.map((r) => r.map(csvCel).join(';')).join('\r\n');
}

export function overzichtCsv(data: AppData): string {
  const kop = [
    'Voornaam', 'Achternaam', 'Geboortedatum', 'Leeftijd', 'Discipline', 'Boottype', 'Doeldiploma', 'Lesgroep',
    'Actief', 'Totaal beheerst %', 'Verplicht beheerst', 'Verplicht totaal', 'Advies', 'Zwemdiploma',
    'Medisch', 'Contact', 'Telefoon', 'E-mail', 'Bijzonderheden',
  ];
  const rijen = data.leerlingen.map((l) => {
    const sj = data.sjablonen.find((s) => s.id === l.doelSjabloonId);
    const v = berekenVoortgang(l, sj, data.instellingen.bijnaKlaarDrempel);
    return [
      l.voornaam, l.achternaam, l.geboortedatum, leeftijd(l.geboortedatum), l.discipline, l.bootType, sj?.naam ?? '',
      l.lesgroep, l.actief ? 'ja' : 'nee', v.pctBeheerst, v.verplicht.per[2] + v.verplicht.per[3], v.verplicht.totaal,
      v.advies.titel, l.zwemdiploma, l.medisch, l.contactNaam, l.contactTelefoon, l.contactEmail, l.bijzonderheden,
    ];
  });
  return csv([kop, ...rijen]);
}

export function detailCsv(data: AppData): string {
  const kop = ['Leerling', 'Lesgroep', 'Diploma', 'Categorie', 'Onderdeel', 'Verplicht', 'Status', 'Statuscode', 'Laatst beoordeeld'];
  const rijen: unknown[][] = [];
  for (const l of data.leerlingen) {
    const sj = data.sjablonen.find((s) => s.id === l.doelSjabloonId);
    if (!sj) continue;
    for (const c of sj.categorieen)
      for (const o of c.onderdelen) {
        const st = statusVan(l, o.id);
        rijen.push([
          volledigeNaam(l), l.lesgroep, sj.naam, c.naam, o.naam, o.verplicht ? 'ja' : 'nee', STATUS_INFO[st].lang, st,
          l.voortgang[o.id]?.bijgewerkt ? lokaleDatum(new Date(l.voortgang[o.id].bijgewerkt)) : '',
        ]);
      }
  }
  return csv([kop, ...rijen]);
}

export function notitiesCsv(data: AppData): string {
  const kop = ['Leerling', 'Datum', 'Dagdeel', 'Windkracht (Bft)', 'Boottype', 'Notitie'];
  const rijen = data.leerlingen.flatMap((l) =>
    l.notities.map((n) => [volledigeNaam(l), n.datum, n.dagdeel, n.windkracht, n.bootType, n.tekst]),
  );
  return csv([kop, ...rijen]);
}

// ---------- Samenvatting als tekst (voor WhatsApp / mail aan ouders) ----------

export function tekstSamenvatting(l: Leerling, sj: DiplomaSjabloon | undefined, data: AppData): string {
  const v = berekenVoortgang(l, sj, data.instellingen.bijnaKlaarDrempel);
  const regels: string[] = [];
  regels.push(`Voortgang ${volledigeNaam(l)}${sj ? ` – ${sj.naam}` : ''}`);
  regels.push(`${formatDatum(lokaleDatum())}${data.instellingen.zeilschool ? ` · ${data.instellingen.zeilschool}` : ''}`);
  regels.push('');
  regels.push(`Totaal: ${v.pctBeheerst}% beheerst (${v.verplicht.per[2] + v.verplicht.per[3]}/${v.verplicht.totaal} verplichte onderdelen)`);
  regels.push(`Advies: ${v.advies.titel}`);
  regels.push('');
  for (const c of v.categorieen) regels.push(`• ${c.categorie.naam}: ${c.pctBeheerst}%`);
  if (v.sterk.length) {
    regels.push('', 'Gaat goed:');
    v.sterk.forEach((s) => regels.push(`✓ ${s.naam}${s.status === 3 ? ' (zelfstandig)' : ''}`));
  }
  const open = v.aandacht.filter((a) => a.verplicht).slice(0, 8);
  if (open.length) {
    regels.push('', 'Volgende les aandacht voor:');
    open.forEach((a) => regels.push(`→ ${a.naam}`));
  }
  const laatste = l.notities[0];
  if (laatste) {
    regels.push('', `Laatste notitie (${formatDatum(laatste.datum)}${laatste.windkracht !== undefined ? `, ${laatste.windkracht} Bft` : ''}):`);
    regels.push(laatste.tekst);
  }
  if (data.instellingen.instructeurNaam) regels.push('', `Groet, ${data.instellingen.instructeurNaam}`);
  return regels.join('\n');
}

// ---------- Printbaar rapport als los HTML-bestand ----------

function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const KLEUR = ['#626c6a', '#be5400', '#15803d', '#064e3b'];

export const RAPPORT_CSS = `
.rapport{font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#14181a;background:#fff}
.rapport section{max-width:760px;margin:0 auto;padding:28px 24px;page-break-after:always;break-after:page}
.rapport section:last-child{page-break-after:auto;break-after:auto}
.rapport header{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;border-bottom:3px solid #14181a;padding-bottom:10px}
.rapport h1{margin:0;font-size:26px;font-weight:800;line-height:1.1;color:#14181a}.rapport header p{margin:4px 0 0;color:#4e5856}
.rapport .pct{text-align:right;flex:none;min-width:max-content}.rapport .pct b{display:block;font-size:32px;line-height:1;color:#14181a}.rapport .pct span{color:#4e5856}
.rapport .bar{display:flex;height:10px;background:#d5dbd8;border-radius:2px;overflow:hidden;margin:14px 0}
.rapport .advies{background:#f3f5f4;border-left:6px solid #ffc400;padding:10px 12px;margin:0}
.rapport h3{margin:18px 0 6px;font-size:15px;font-weight:700;color:#14181a}
.rapport table{width:100%;border-collapse:collapse}.rapport td{padding:5px 0;border-bottom:1px solid #d5dbd8;vertical-align:top}
.rapport td.st{text-align:right;white-space:nowrap;font-weight:600;padding-left:12px}.rapport small{color:#4e5856}
.rapport ul{padding-left:18px;margin:0}.rapport li{margin-bottom:6px}.rapport footer{margin-top:22px;color:#4e5856;font-size:12px}
.rapport .diplomas{margin:8px 0 0;color:#0f6b3a;font-weight:600}
@media print{.rapport section{padding:0 0 12px;max-width:none}}
`;

/** HTML van de rapportpagina's (alle waarden ge-escaped). */
export function rapportSecties(leerlingen: Leerling[], data: AppData): string {
  return leerlingen
    .map((l) => {
      const sj = data.sjablonen.find((s) => s.id === l.doelSjabloonId);
      const v = berekenVoortgang(l, sj, data.instellingen.bijnaKlaarDrempel);
      const cats = (sj?.categorieen ?? [])
        .map(
          (c) => `<h3>${esc(c.naam)}</h3><table>${c.onderdelen
            .map((o) => {
              const st = statusVan(l, o.id);
              return `<tr><td>${esc(o.naam)}${o.verplicht ? '' : ' <small>(aanvullend)</small>'}</td><td class="st" style="color:${KLEUR[st]}">● ${esc(STATUS_INFO[st].lang)}</td></tr>`;
            })
            .join('')}</table>`,
        )
        .join('');
      const notities = [...l.notities]
        .sort((a, b) => b.datum.localeCompare(a.datum))
        .slice(0, 6)
        .map((n) => `<li><b>${esc(formatDatum(n.datum))}</b>${n.windkracht !== undefined ? ` · ${n.windkracht} Bft` : ''}${n.bootType ? ` · ${esc(n.bootType)}` : ''}<br>${esc(n.tekst)}</li>`)
        .join('');
      const behaald = (l.behaald ?? []).map((b) => `${esc(b.naam)} (${esc(formatDatum(b.datum))})`).join(', ');
      return `<section>
<header><div><h1>${esc(volledigeNaam(l))}</h1><p>${esc(sj?.naam ?? 'Geen doeldiploma')} · ${esc(l.bootType)}${l.lesgroep ? ` · ${esc(l.lesgroep)}` : ''}</p></div>
<div class="pct"><b>${v.pctBeheerst}%</b><span>beheerst</span></div></header>
<div class="bar"><i style="width:${v.pctBeheerst}%;background:${KLEUR[2]}"></i><i style="width:${v.pctOefenen}%;background:${KLEUR[1]}"></i></div>
<p class="advies"><b>${esc(v.advies.titel)}.</b> ${esc(v.advies.tekst)}</p>
${behaald ? `<p class="diplomas">Behaald: ${behaald}</p>` : ''}
${cats}
${notities ? `<h3>Lesnotities</h3><ul>${notities}</ul>` : ''}
<footer>${esc(formatDatum(lokaleDatum()))}${data.instellingen.instructeurNaam ? ` · Instructeur: ${esc(data.instellingen.instructeurNaam)}` : ''}${data.instellingen.zeilschool ? ` · ${esc(data.instellingen.zeilschool)}` : ''}</footer>
</section>`;
    })
    .join('');
}

/** Los, printbaar HTML-bestand (opent en print zichzelf). */
export function rapportHtml(leerlingen: Leerling[], data: AppData): string {
  return `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voortgangsrapport</title><style>body{margin:0;background:#fff}${RAPPORT_CSS}</style></head><body><div class="rapport">${rapportSecties(leerlingen, data)}</div><script>setTimeout(function(){try{window.print()}catch(e){}},400)</script></body></html>`;
}

export function bftLabel(b?: number): string {
  if (b === undefined || b === null) return '';
  return `${b} Bft · ${BFT_OMSCHRIJVING[b] ?? ''}`;
}
