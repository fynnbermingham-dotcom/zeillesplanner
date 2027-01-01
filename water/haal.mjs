// Haalt waterstanden rond de Biesbosch op bij Rijkswaterstaat en schrijft ze naar één JSON-bestand.
// De browser kan dat niet zelf: Rijkswaterstaat staat geen verzoeken vanaf andere sites toe (geen CORS).
import { writeFile } from 'node:fs/promises';
const API = 'https://ddapi20-waterwebservices.rijkswaterstaat.nl/ONLINEWAARNEMINGENSERVICES/OphalenWaarnemingen';
// verwacht: Rijkswaterstaat geeft hier ook een verwachting en het berekende getij.
export const PUNTEN = [
  { code: 'hank.bergschemaas', naam: 'Keizersveer', verwacht: true },
  { code: 'moerdijk', naam: 'Moerdijk', verwacht: true },
  { code: 'werkendam.nieuwemerwede', naam: 'Werkendam, Nieuwe Merwede', verwacht: true },
  { code: 'werkendam.kleinezalm', naam: 'Kleine Zalm' },
  { code: 'werkendam.vogelenzang', naam: 'Vogelenzang' },
  { code: 'werkendam.steurgat', naam: 'Steurgat' },
];
const STROOM = 'dordrecht.hollandschdiep.045';
const nu = Date.now(), UUR = 36e5;

async function haal(code, grootheid, soort, van, tot) {
  const body = JSON.stringify({
    Locatie: { Code: code },
    AquoPlusWaarnemingMetadata: { AquoMetadata: { Compartiment: { Code: 'OW' }, Grootheid: { Code: grootheid }, ProcesType: soort } },
    Periode: { Begindatumtijd: new Date(nu + van * UUR).toISOString().replace('Z', '+00:00'), Einddatumtijd: new Date(nu + tot * UUR).toISOString().replace('Z', '+00:00') },
  });
  for (let poging = 1; ; poging++) {
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(30000) });
      if (r.status === 204) return [];
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json(), uit = new Map();
      for (const w of d.WaarnemingenLijst ?? []) {
        if (w.AquoMetadata?.Groepering?.Code) continue; // hoog- en laagwaters apart
        for (const m of w.MetingenLijst) {
          const v = m.Meetwaarde?.Waarde_Numeriek;
          if (Number.isFinite(v) && Math.abs(v) < 2000) uit.set(Date.parse(m.Tijdstip), v); // 999999999 = ontbreekt
        }
      }
      return [...uit].sort((a, b) => a[0] - b[0]).map(([t, v]) => [Math.round(t / 1000), v]);
    } catch (e) { if (poging === 3) throw e; await new Promise(k => setTimeout(k, 3000 * poging)); }
  }
}
const veilig = (...a) => haal(...a).catch(e => { console.error(a[0], a[1], a[2], e.message); return []; });

const punten = await Promise.all(PUNTEN.map(async p => ({
  code: p.code, naam: p.naam,
  gemeten: await veilig(p.code, 'WATHTE', 'meting', -12, 0.5),
  verwacht: p.verwacht ? await veilig(p.code, 'WATHTE', 'verwachting', -1, 24) : [],
  getij: p.verwacht ? await veilig(p.code, 'WATHTE', 'astronomisch', -12, 24) : [],
})));
const [richting, snelheid] = await Promise.all([veilig(STROOM, 'STROOMRTG', 'meting', -3, 0.5), veilig(STROOM, 'STROOMSHD', 'meting', -3, 0.5)]);
// Zonder één verse meting blijft het vorige bestand staan.
if (!punten.some(p => p.gemeten.length)) { console.error('Geen metingen ontvangen'); process.exit(1); }
await writeFile(process.argv[2] ?? 'water.json', JSON.stringify({ gemaakt: Math.round(nu / 1000), eenheid: 'cm NAP', bron: 'Rijkswaterstaat', punten, stroom: { naam: 'Moerdijkbrug', richting, snelheid } }));
for (const p of punten) console.log(p.naam, p.gemeten.length, p.verwacht.length, p.getij.length, p.gemeten.at(-1)?.[1]);
console.log('stroom', richting.length, snelheid.length);
