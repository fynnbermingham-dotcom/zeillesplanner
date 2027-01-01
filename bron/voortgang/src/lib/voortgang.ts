import type { Categorie, DiplomaSjabloon, Leerling, VoortgangStatus } from '../types';

export interface Telling {
  totaal: number;
  /** Aantal per status 0..3 */
  per: [number, number, number, number];
  /** Percentage onderdelen op niveau beheerst of zelfstandig. */
  pctBeheerst: number;
  /** Percentage oefenen (voor de gestapelde balk). */
  pctOefenen: number;
}

export interface CategorieVoortgang extends Telling {
  categorie: Categorie;
}

export type AdviesNiveau = 'diploma' | 'bijna' | 'vorderingenstaat' | 'start';

export interface Advies {
  niveau: AdviesNiveau;
  titel: string;
  tekst: string;
  /** Verplichte onderdelen die nog niet beheerst zijn. */
  open: { categorie: string; naam: string; status: VoortgangStatus }[];
}

export interface Voortgang extends Telling {
  verplicht: Telling;
  categorieen: CategorieVoortgang[];
  advies: Advies;
  /** Onderdelen op beheerst/zelfstandig. */
  sterk: { naam: string; status: VoortgangStatus }[];
  /** Onderdelen die in ontwikkeling zijn, of verplicht en nog niet geoefend. */
  aandacht: { naam: string; status: VoortgangStatus; verplicht: boolean }[];
}

export function statusVan(l: Leerling, onderdeelId: string): VoortgangStatus {
  return l.voortgang[onderdeelId]?.status ?? 0;
}

function tel(statussen: VoortgangStatus[]): Telling {
  const per: [number, number, number, number] = [0, 0, 0, 0];
  statussen.forEach((s) => per[s]++);
  const totaal = statussen.length;
  return {
    totaal,
    per,
    pctBeheerst: totaal ? Math.round(((per[2] + per[3]) / totaal) * 100) : 0,
    pctOefenen: totaal ? Math.round((per[1] / totaal) * 100) : 0,
  };
}

export function berekenVoortgang(l: Leerling, sjabloon: DiplomaSjabloon | undefined, bijnaDrempel = 75): Voortgang {
  if (!sjabloon) {
    const leeg = tel([]);
    return {
      ...leeg, verplicht: leeg, categorieen: [], sterk: [], aandacht: [],
      advies: { niveau: 'start', titel: 'Geen doeldiploma', tekst: 'Kies een doeldiploma bij deze leerling.', open: [] },
    };
  }
  const alle: VoortgangStatus[] = [];
  const verplicht: VoortgangStatus[] = [];
  const open: Advies['open'] = [];
  const sterk: Voortgang['sterk'] = [];
  const aandacht: Voortgang['aandacht'] = [];

  const categorieen = sjabloon.categorieen.map((c) => {
    const st = c.onderdelen.map((o) => {
      const s = statusVan(l, o.id);
      alle.push(s);
      if (o.verplicht) {
        verplicht.push(s);
        if (s < 2) open.push({ categorie: c.naam, naam: o.naam, status: s });
      }
      if (s >= 2) sterk.push({ naam: o.naam, status: s });
      else if (s === 1 || o.verplicht) aandacht.push({ naam: o.naam, status: s, verplicht: o.verplicht });
      return s;
    });
    return { categorie: c, ...tel(st) };
  });

  const totaal = tel(alle);
  const v = tel(verplicht);
  // Eerst wat al geoefend wordt, dan de rest.
  aandacht.sort((a, b) => b.status - a.status);

  let advies: Advies;
  if (v.totaal > 0 && open.length === 0) {
    advies = {
      niveau: 'diploma',
      titel: `Klaar voor ${sjabloon.naam}`,
      tekst: `Alle ${v.totaal} verplichte onderdelen zijn beheerst. De leerling kan het diploma ${sjabloon.naam} krijgen.`,
      open,
    };
  } else if (v.pctBeheerst >= bijnaDrempel || open.length <= 2) {
    advies = {
      niveau: 'bijna',
      titel: 'Bijna klaar',
      tekst: `Nog ${open.length} verplicht${open.length === 1 ? ' onderdeel' : 'e onderdelen'} te gaan voor ${sjabloon.naam}. Plan deze in voor de volgende les.`,
      open,
    };
  } else if (v.per[2] + v.per[3] > 0) {
    advies = {
      niveau: 'vorderingenstaat',
      titel: 'Vorderingenstaat',
      tekst: `${v.per[2] + v.per[3]} van ${v.totaal} verplichte onderdelen beheerst. Geef een vorderingenstaat mee als de cursus nu eindigt.`,
      open,
    };
  } else {
    advies = {
      niveau: 'start',
      titel: 'Beginfase',
      tekst: `Nog geen verplichte onderdelen beheerst voor ${sjabloon.naam}.`,
      open,
    };
  }

  return { ...totaal, verplicht: v, categorieen, advies, sterk, aandacht };
}

export const ADVIES_STIJL: Record<AdviesNiveau, { kleur: string; label: string }> = {
  diploma: { kleur: 'bg-st2 text-white', label: 'Klaar voor diploma' },
  bijna: { kleur: 'bg-st1 text-white', label: 'Bijna klaar' },
  vorderingenstaat: { kleur: 'bg-zee text-zeeInk', label: 'Vorderingenstaat' },
  start: { kleur: 'bg-st0 text-white', label: 'Beginfase' },
};

export function laatsteActiviteit(l: Leerling): string | undefined {
  let laatste: string | undefined;
  for (const v of Object.values(l.voortgang)) if (!laatste || v.bijgewerkt > laatste) laatste = v.bijgewerkt;
  for (const n of l.notities) if (!laatste || n.aangemaakt > laatste) laatste = n.aangemaakt;
  return laatste;
}
