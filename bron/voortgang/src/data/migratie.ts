import type { AppData, DiplomaSjabloon, Leerling } from '../types';
import { SJABLOON_VERSIE, STANDAARD_SJABLONEN, slug } from './sjablonen';

// Overgang van de eerste standaardlijsten (eigen woorden) naar de CWO-eisen uit het
// handboek (versie 2). Er gaat niets verloren:
//  - Een oude standaardlijst waarin leerlingen voortgang hebben, blijft bestaan als
//    "<naam> (oude lijst)" met dezelfde onderdeel-ids, dus alle oude beoordelingen blijven zichtbaar.
//  - Waar een oud onderdeel duidelijk dezelfde vaardigheid is als een nieuwe CWO-eis,
//    wordt de beoordeling overgenomen (alleen als die nieuwe eis nog leeg is).
//  - Doeldiploma's met id zb1..zb3 en kb1..kb3 blijven gekoppeld (die ids bestaan nog).
// De functie is idempotent: na de overgang verandert hij niets meer.

const OUDE_CATEGORIEEN = ['tuig', 'man', 'aan', 'veil', 'theo'];
const OUDE_IDS = ['zb1', 'zb2', 'zb3', 'kb1', 'kb2', 'kb3'];

/** [oude categorie, oude naam, nieuwe categorie, nieuwe naam] per sjabloon-id. */
const KOPPELING: Record<string, [string, string, string, string][]> = {
  zb1: [
    ['tuig', 'Boot optuigen met hulp', 'klaar', 'Boot zeilklaar en nachtklaar maken'],
    ['man', 'Sturen met de helmstok', 'varen', 'Sturen, roer- en zwaardbediening'],
    ['man', 'Zeil vieren en aanhalen', 'varen', 'Stand en bediening van het zeil'],
    ['man', 'Overstag gaan', 'varen', 'Overstag gaan'],
    ['man', 'Gijpen onder begeleiding', 'varen', 'Gijpen'],
    ['aan', 'Wegvaren van de steiger', 'wal', 'Afvaren van hogerwal en langswal'],
    ['aan', 'Aanleggen aan hogerwal', 'wal', 'Onder toezicht aankomen aan hogerwal en langswal'],
    ['veil', 'Kenteren en weer oprichten', 'veilig', 'Omslaan en oprichten van de boot'],
    ['veil', 'Weten wat te doen na omslaan', 'theorie', 'Veiligheid'],
    ['theo', 'Benamingen van de boot', 'theorie', 'Onderdelen van de boot'],
  ],
  zb2: [
    ['tuig', 'Zelfstandig optuigen en aftuigen', 'klaar', 'Boot zeilklaar en nachtklaar maken'],
    ['man', 'Overstag gaan zelfstandig', 'varen', 'Overstag gaan'],
    ['man', 'Gijpen gecontroleerd', 'varen', 'Gijptechnieken'],
    ['man', 'Opkruisen naar een punt', 'varen', 'Aanlopen van een bovenwinds gelegen punt'],
    ['man', 'Bijleggen / stilliggen', 'varen', 'Boot stilleggen en weer op gang brengen'],
    ['aan', 'Wegvaren van hogerwal', 'wal', 'Afvaren van hogerwal en langswal'],
    ['aan', 'Aanleggen aan hogerwal', 'wal', 'Zelfstandig aankomen aan hogerwal en langswal'],
    ['veil', 'Kenteren en zelfstandig oprichten', 'veilig', 'Omslaan en oprichten van de boot'],
    ['veil', 'Gesleept worden', 'veilig', 'Gesleept worden'],
    ['veil', 'Wind en weer inschatten', 'theorie', 'Weersinvloeden'],
  ],
  zb3: [
    ['man', 'Opkruisen in smal vaarwater', 'varen', 'Opkruisen in nauw vaarwater'],
    ['man', 'Ruime wind en planeren', 'varen', 'Planeren en varen op golven'],
    ['man', 'Varen in vlagen', 'varen', 'Opvangen van windvlagen'],
    ['aan', 'Aanleggen aan lagerwal onder zeil', 'wal', 'Aankomen aan lagerwal'],
    ['veil', 'Weerbericht interpreteren', 'theorie', 'Weersinvloeden'],
  ],
  kb1: [
    ['tuig', 'Zeilen hijsen en strijken met hulp', 'klaar', 'Stilliggend hijsen en strijken van de zeilen'],
    ['man', 'Sturen met de helmstok', 'varen', 'Sturen, roer- en schootbediening'],
    ['man', 'Overstag als stuurman', 'varen', 'Overstag gaan'],
    ['man', 'Gijpen onder begeleiding', 'varen', 'Gijpen'],
    ['aan', 'Wegvaren van de steiger met hulp', 'wal', 'Afvaren van hogerwal'],
    ['aan', 'Aanleggen aan hogerwal', 'wal', 'Onder toezicht aankomen aan hogerwal'],
    ['theo', 'Benamingen van de boot', 'theorie', 'Onderdelen'],
  ],
  kb2: [
    ['tuig', 'Zelfstandig optuigen en aftuigen', 'klaar', 'Het schip zeilklaar en nachtklaar maken'],
    ['tuig', 'Reven', 'veilig', 'Kunnen reven op het eigen schip'],
    ['man', 'Overstag gaan als schipper', 'varen', 'Overstag gaan'],
    ['man', 'Gijpen gecontroleerd', 'varen', 'Gijpen en gijpen kunnen vermijden'],
    ['man', 'Man-over-boord manoeuvre', 'veilig', 'Man-over-boordmanoeuvre'],
    ['aan', 'Afvaren van hogerwal en lagerwal', 'wal', 'Afvaren van hogerwal'],
    ['aan', 'Aanleggen aan hogerwal als schipper', 'wal', 'Aankomen aan hogerwal onder alle omstandigheden'],
    ['veil', 'Wind en weer inschatten', 'theorie', 'Weersinvloeden'],
  ],
  kb3: [
    ['tuig', 'Tuig trimmen bij verschillende windkracht', 'varen', 'Eenvoudige zeil- en scheepstrim'],
    ['tuig', 'Reven op het water', 'veilig', 'Kunnen reven op het eigen schip'],
    ['man', 'Man-over-boord als schipper', 'veilig', 'Man-over-boordmanoeuvre'],
    ['man', 'Ankeren en anker op', 'wal', 'Eenvoudig ankeren'],
    ['aan', 'Aanleggen aan lagerwal onder zeil', 'wal', 'Aankomen aan lagerwal'],
    ['aan', 'Afmeren met spring en landvasten', 'wal', 'Afmeren'],
  ],
};

/** Paren [oud onderdeel-id, nieuw onderdeel-id]. */
export const ONDERDEEL_KOPPELING: [string, string][] = Object.entries(KOPPELING).flatMap(([tid, rijen]) =>
  rijen.map(([oc, on, nc, nn]) => [`${tid}.${oc}.${slug(on)}`, `${tid}.${nc}.${slug(nn)}`] as [string, string]),
);

const NIEUWE_BOOTTYPES = {
  zwaardboot: ['Open Bic', 'Laser Pico', 'Laser Pico (dubbel)'],
  kielboot: ['16m²'],
};

/** Is dit een standaardlijst uit de eerste versie van de app? */
function isOudeStandaard(s: DiplomaSjabloon): boolean {
  return (
    OUDE_IDS.includes(s.id) &&
    s.categorieen.some((c) => OUDE_CATEGORIEEN.some((k) => c.id === `${s.id}.${k}`))
  );
}

export function moetMigreren(data: AppData): boolean {
  return (data.sjabloonVersie ?? 1) < SJABLOON_VERSIE || data.sjablonen.some(isOudeStandaard);
}

export function migreer(data: AppData): AppData {
  if (!moetMigreren(data)) return data;
  const t = new Date().toISOString();
  const metOudeVersie = (data.sjabloonVersie ?? 1) < SJABLOON_VERSIE;

  // 1. Oude standaardlijsten: bewaren als "oude lijst" als er voortgang in staat, anders weg.
  const sjablonen: DiplomaSjabloon[] = [];
  for (const s of data.sjablonen) {
    if (!isOudeStandaard(s)) {
      sjablonen.push(s);
      continue;
    }
    const ids = new Set(s.categorieen.flatMap((c) => c.onderdelen.map((o) => o.id)));
    const inGebruik = data.leerlingen.some((l) => Object.keys(l.voortgang).some((k) => ids.has(k)));
    if (inGebruik && !data.sjablonen.some((x) => x.id === `oud-${s.id}`)) {
      sjablonen.push({
        ...s,
        id: `oud-${s.id}`,
        naam: `${s.naam} (oude lijst)`,
        standaard: false,
        lijn: 'oud',
        omschrijving: 'Vorige versie van de app. Beoordelingen blijven bewaard; de nieuwe CWO-lijst heeft dezelfde naam zonder "(oude lijst)".',
        categorieen: s.categorieen.map((c) => ({ ...c, id: `oud-${c.id}` })),
      });
    }
  }
  // 2. Nieuwe CWO-lijsten toevoegen waar ze ontbreken.
  for (const st of STANDAARD_SJABLONEN) {
    if (!sjablonen.some((s) => s.id === st.id)) sjablonen.push(structuredClone(st));
  }

  // 3. Beoordelingen overnemen naar de overeenkomende nieuwe eis.
  const leerlingen: Leerling[] = data.leerlingen.map((l) => {
    let gewijzigd = false;
    const voortgang = { ...l.voortgang };
    for (const [oud, nieuw] of ONDERDEEL_KOPPELING) {
      const v = l.voortgang[oud];
      if (v && v.status > 0 && !voortgang[nieuw]) {
        voortgang[nieuw] = { ...v };
        gewijzigd = true;
      }
    }
    return gewijzigd ? { ...l, voortgang, bijgewerkt: t } : l;
  });

  // 4. Lesboten toevoegen aan de keuzelijsten (alleen bij de eerste overgang).
  const boottypes = { ...data.instellingen.boottypes };
  if (metOudeVersie) {
    for (const d of ['zwaardboot', 'kielboot'] as const) {
      const lijst = [...(boottypes[d] ?? [])];
      for (const b of [...NIEUWE_BOOTTYPES[d]].reverse()) if (!lijst.includes(b)) lijst.unshift(b);
      boottypes[d] = lijst;
    }
  }

  return {
    ...data,
    sjablonen,
    leerlingen,
    instellingen: { ...data.instellingen, boottypes },
    sjabloonVersie: SJABLOON_VERSIE,
    metaBijgewerkt: t,
    bijgewerkt: t,
  };
}
