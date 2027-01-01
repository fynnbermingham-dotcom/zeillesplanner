import type { AppData, DiplomaSjabloon, Leerling, LesNotitie, VoortgangStatus } from '../types';
import { SJABLOON_VERSIE, STANDAARD_BOOTTYPES, STANDAARD_SJABLONEN, slug } from './sjablonen';
import { lokaleDatum } from '../lib/util';

const VOORBEELD_STEMPEL = '2000-01-01T00:00:00.000Z';

// Voorbeeldleerlingen om de app direct te kunnen proberen.
// Alle namen en gegevens zijn verzonnen.

interface Opzet {
  voornaam: string;
  achternaam: string;
  leeftijd: number;
  sjabloon: string;
  boot: string;
  groep: string;
  /** 0..1, hoe ver de leerling is. */
  niveau: number;
  zwemdiploma?: string;
  medisch?: string;
  contactNaam?: string;
  contactTelefoon?: string;
  bijzonderheden?: string;
  actief?: boolean;
  notities?: [number, number, string, string][]; // [dagen geleden, Bft, dagdeel, tekst]
}

const OPZET: Opzet[] = [
  {
    voornaam: 'Sanne', achternaam: 'de Vries', leeftijd: 12, sjabloon: 'zb2', boot: 'Laser Pico', groep: 'Zeilweek 1 · Pico', niveau: 0.92,
    zwemdiploma: 'A, B en C', contactNaam: 'Marieke de Vries (moeder)', contactTelefoon: '06-12345678',
    notities: [
      [0, 3, 'ochtend', 'Opkruisen naar de bovenwindse ton gaat nu met 3 slagen. Gijpen strak.'],
      [2, 4, 'middag', 'Aanleggen aan lagerwal: zeil iets te laat gestreken, wel goed opgelost.'],
    ],
  },
  {
    voornaam: 'Daan', achternaam: 'Bakker', leeftijd: 11, sjabloon: 'zb2', boot: 'Laser Pico', groep: 'Zeilweek 1 · Pico', niveau: 0.62,
    zwemdiploma: 'A en B', medisch: 'Astma, puffer zit in de rugzak bij de steiger', contactNaam: 'Peter Bakker', contactTelefoon: '06-23456789',
    notities: [
      [0, 3, 'ochtend', 'Overstag bij 3 Bft gaat nu strak, gijpen nog aandachtspunt: giek niet begeleid.'],
      [1, 2, 'middag', 'Kenteren en oprichten zelfstandig gelukt. Trots!'],
    ],
  },
  {
    voornaam: 'Lotte', achternaam: 'Jansen', leeftijd: 10, sjabloon: 'zb1', boot: 'Open Bic', groep: 'Zeilweek 1 · Open Bic', niveau: 0.45,
    zwemdiploma: 'A en B', contactNaam: 'Ingrid Jansen', contactTelefoon: '06-34567890', bijzonderheden: 'Vindt kenteren spannend, rustig opbouwen.',
    notities: [[1, 2, 'ochtend', 'Halve wind heen en weer gaat goed. Overstag: vergeet nog van kant te wisselen.']],
  },
  {
    voornaam: 'Julia', achternaam: 'Willems', leeftijd: 9, sjabloon: 'zb1', boot: 'Open Bic', groep: 'Zeilweek 1 · Open Bic', niveau: 0.6,
    zwemdiploma: 'A en B', contactNaam: 'Sandra Willems', contactTelefoon: '06-13572468',
  },
  {
    voornaam: 'Sem', achternaam: 'Vermeulen', leeftijd: 10, sjabloon: 'zb1', boot: 'Open Bic', groep: 'Zeilweek 1 · Open Bic', niveau: 0.35,
    zwemdiploma: 'A en B', contactNaam: 'Rob Vermeulen', contactTelefoon: '06-24681357',
    notities: [[1, 3, 'middag', 'Gekenterd en zelf weer rechtop gekregen met hulp van de rib.']],
  },
  {
    voornaam: 'Tess', achternaam: 'Kok', leeftijd: 13, sjabloon: 'zb2', boot: 'Laser Pico', groep: 'Zeilweek 1 · Pico', niveau: 0.5,
    zwemdiploma: 'A, B en C', contactNaam: 'Ellen Kok', contactTelefoon: '06-98765432',
  },
  {
    voornaam: 'Mees', achternaam: 'van Dijk', leeftijd: 9, sjabloon: 'zb1', boot: 'Open Bic', groep: 'Zeilweek 1 · Open Bic', niveau: 0.2,
    zwemdiploma: 'A', contactNaam: 'Femke van Dijk', contactTelefoon: '06-45678901',
    notities: [[0, 2, 'middag', 'Eerste keer zelf gestuurd. Koers houden op de kerktoren lukt al aardig.']],
  },
  {
    voornaam: 'Noor', achternaam: 'Visser', leeftijd: 15, sjabloon: 'zb3', boot: 'Laser Pico', groep: 'Gevorderden · Pico', niveau: 0.55,
    zwemdiploma: 'A, B en C', contactNaam: 'Joost Visser', contactTelefoon: '06-56789012',
    notities: [[3, 5, 'middag', 'Planeren op ruime wind bij 5 Bft: goed gewicht naar achteren. Vlagen opvangen kan beter.']],
  },
  {
    voornaam: 'Bram', achternaam: 'Mulder', leeftijd: 34, sjabloon: 'kb1', boot: '16m²', groep: 'Volwassenen · 16m² avond', niveau: 0.88,
    contactTelefoon: '06-67890123',
    notities: [
      [0, 3, 'avond', 'Overstag als stuurman met duidelijke commando\'s. Klaar voor de diploma-afronding.'],
    ],
  },
  {
    voornaam: 'Eva', achternaam: 'Smit', leeftijd: 41, sjabloon: 'kb2', boot: '16m²', groep: 'Volwassenen · 16m² avond', niveau: 0.7,
    contactTelefoon: '06-78901234', bijzonderheden: 'Wil volgend seizoen met eigen Valk varen.',
    notities: [
      [0, 3, 'avond', 'Man-over-boord in 2 pogingen. Benadering met te veel snelheid.'],
      [7, 4, 'avond', 'Opkruisen naar de haven prima, gijpen nog onrustig bij 4 Bft.'],
    ],
  },
  {
    voornaam: 'Thijs', achternaam: 'de Boer', leeftijd: 16, sjabloon: 'kb2', boot: '16m²', groep: 'Zeilweek 1 · 16m²', niveau: 0.4,
    zwemdiploma: 'A, B en C', contactNaam: 'Anouk de Boer', contactTelefoon: '06-89012345',
    notities: [[1, 3, 'ochtend', 'Leiding geven aan bemanning is nog wennen: commando\'s te laat.']],
  },
  {
    voornaam: 'Fleur', achternaam: 'Meijer', leeftijd: 17, sjabloon: 'kb3', boot: '16m²', groep: 'Zeilweek 1 · 16m²', niveau: 0.78,
    zwemdiploma: 'A, B en C', medisch: 'Allergisch voor wespen (EpiPen in EHBO-koffer)', contactNaam: 'Hans Meijer', contactTelefoon: '06-90123456',
    notities: [[2, 4, 'middag', 'Reven op het water in 4 minuten. Box-aanleggen zeer netjes.']],
  },
  {
    voornaam: 'Jesse', achternaam: 'Hendriks', leeftijd: 52, sjabloon: 'kb1', boot: '16m²', groep: 'Volwassenen · 16m² avond', niveau: 0.3,
    contactTelefoon: '06-11223344', actief: false, bijzonderheden: 'Pauzeert tot volgend voorjaar.',
  },
];

/** Eenvoudige deterministische random zodat de voorbeelddata elke keer hetzelfde is. */
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function vulVoortgang(sjabloon: DiplomaSjabloon, niveau: number, seed: number, nu: Date) {
  const r = rng(seed);
  const voortgang: Leerling['voortgang'] = {};
  const alle = sjabloon.categorieen.flatMap((c) => c.onderdelen);
  alle.forEach((o, i) => {
    // Eerdere onderdelen in een categorie zijn vaker al beheerst.
    const positie = i / alle.length;
    const kans = niveau * 1.25 - positie * 0.35 + (r() - 0.5) * 0.5;
    let status: VoortgangStatus = 0;
    if (kans > 0.95) status = 3;
    else if (kans > 0.55) status = 2;
    else if (kans > 0.25) status = 1;
    if (status > 0) {
      const d = new Date(nu);
      d.setDate(d.getDate() - Math.floor(r() * 6));
      voortgang[o.id] = { status, bijgewerkt: d.toISOString() };
    }
  });
  return voortgang;
}

export function maakVoorbeeldLeerlingen(sjablonen: DiplomaSjabloon[] = STANDAARD_SJABLONEN): Leerling[] {
  const nu = new Date();
  return OPZET.map((o, idx) => {
    const sjabloon = sjablonen.find((s) => s.id === o.sjabloon)!;
    const geboorte = new Date(nu.getFullYear() - o.leeftijd, (idx * 3) % 12, 4 + idx * 2);
    const notities: LesNotitie[] = (o.notities ?? []).map(([dagen, bft, dagdeel, tekst]) => {
      const d = new Date(nu);
      d.setDate(d.getDate() - dagen);
      return {
        id: `vb-n${idx}-${dagen}`,
        datum: lokaleDatum(d),
        dagdeel: dagdeel as LesNotitie['dagdeel'],
        windkracht: bft,
        bootType: o.boot,
        tekst,
        aangemaakt: d.toISOString(),
      };
    });
    return {
      // Vaste ids en een oude wijzigingsdatum: zo botsen voorbeeldleerlingen niet
      // met al gesynchroniseerde data op een tweede apparaat.
      id: `vb-${slug(o.voornaam + '-' + o.achternaam)}`,
      voornaam: o.voornaam,
      achternaam: o.achternaam,
      geboortedatum: lokaleDatum(geboorte),
      discipline: sjabloon.discipline,
      bootType: o.boot,
      doelSjabloonId: sjabloon.id,
      lesgroep: o.groep,
      actief: o.actief ?? true,
      zwemdiploma: o.zwemdiploma,
      medisch: o.medisch,
      contactNaam: o.contactNaam,
      contactTelefoon: o.contactTelefoon,
      bijzonderheden: o.bijzonderheden,
      voortgang: vulVoortgang(sjabloon, o.niveau, idx * 7919 + 13, nu),
      notities,
      aangemaakt: VOORBEELD_STEMPEL,
      bijgewerkt: VOORBEELD_STEMPEL,
    };
  });
}

export function standaardData(metVoorbeelden = true): AppData {
  const sjablonen = structuredClone(STANDAARD_SJABLONEN);
  return {
    versie: 1,
    leerlingen: metVoorbeelden ? maakVoorbeeldLeerlingen(sjablonen) : [],
    sjablonen,
    instellingen: {
      instructeurNaam: '',
      zeilschool: '',
      boottypes: structuredClone(STANDAARD_BOOTTYPES),
      thema: 'auto',
      bijnaKlaarDrempel: 75,
    },
    bijgewerkt: new Date().toISOString(),
    verwijderd: [],
    metaBijgewerkt: VOORBEELD_STEMPEL,
    sjabloonVersie: SJABLOON_VERSIE,
  };
}
