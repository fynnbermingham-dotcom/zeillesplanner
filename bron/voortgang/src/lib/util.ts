import type { Dagdeel, Leerling, VoortgangStatus } from '../types';

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID().slice(0, 12);
  return Math.random().toString(36).slice(2, 14);
}

/** Lokale datum als yyyy-mm-dd (niet toISOString, dat is UTC). */
export function lokaleDatum(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Parseert yyyy-mm-dd als lokale datum. */
export function parseDatum(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];

export function formatDatum(s?: string, metDag = false): string {
  if (!s) return '';
  const d = s.length === 10 ? parseDatum(s) : new Date(s);
  if (isNaN(d.getTime())) return s;
  const base = `${d.getDate()} ${MAANDEN[d.getMonth()]} ${d.getFullYear()}`;
  return metDag ? `${DAGEN[d.getDay()]} ${base}` : base;
}

export function relatieveDatum(s: string): string {
  const d = s.length === 10 ? parseDatum(s) : new Date(s);
  const vandaag = parseDatum(lokaleDatum());
  const dag = parseDatum(lokaleDatum(d));
  const diff = Math.round((vandaag.getTime() - dag.getTime()) / 86400000);
  if (diff === 0) return 'vandaag';
  if (diff === 1) return 'gisteren';
  if (diff > 1 && diff < 7) return `${diff} dagen geleden`;
  return formatDatum(lokaleDatum(d));
}

export function leeftijd(geboortedatum?: string): number | undefined {
  if (!geboortedatum) return undefined;
  const g = parseDatum(geboortedatum);
  if (isNaN(g.getTime())) return undefined;
  const nu = new Date();
  let l = nu.getFullYear() - g.getFullYear();
  if (nu.getMonth() < g.getMonth() || (nu.getMonth() === g.getMonth() && nu.getDate() < g.getDate())) l--;
  return l;
}

export function leeftijdsgroep(l: Leerling): string {
  if (l.leeftijdsgroep) return l.leeftijdsgroep;
  const j = leeftijd(l.geboortedatum);
  if (j === undefined) return '';
  if (j < 8) return 'Tot 8 jaar';
  if (j <= 11) return '8–11 jaar';
  if (j <= 14) return '12–14 jaar';
  if (j <= 17) return '15–17 jaar';
  return 'Volwassen';
}

export function volledigeNaam(l: Pick<Leerling, 'voornaam' | 'achternaam'>): string {
  return `${l.voornaam} ${l.achternaam}`.trim();
}

export function initialen(l: Pick<Leerling, 'voornaam' | 'achternaam'>): string {
  const delen = l.achternaam.split(' ').filter((w) => w && w[0] === w[0].toUpperCase());
  return ((l.voornaam[0] ?? '') + (delen.at(-1)?.[0] ?? l.achternaam[0] ?? '')).toUpperCase();
}

export function dagdeelNu(): Dagdeel {
  const u = new Date().getHours();
  if (u < 12) return 'ochtend';
  if (u < 17) return 'middag';
  return 'avond';
}

export const STATUS_INFO: Record<VoortgangStatus, { kort: string; lang: string; uitleg: string }> = {
  0: { kort: 'Nog niet', lang: 'Nog niet geoefend', uitleg: 'Nog niet aan bod geweest' },
  1: { kort: 'Oefenen', lang: 'In ontwikkeling', uitleg: 'Geoefend, nog niet stabiel' },
  2: { kort: 'Beheerst', lang: 'Voldoende / beheerst', uitleg: 'Gaat goed, voldoet aan de eis' },
  3: { kort: 'Zelfstandig', lang: 'Uitstekend / zelfstandig', uitleg: 'Zelfstandig en ook onder lastige omstandigheden' },
};

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ');
}

export const BFT_OMSCHRIJVING = [
  'Windstil', 'Zwak', 'Zwak', 'Matig', 'Matig', 'Vrij krachtig', 'Krachtig',
  'Hard', 'Stormachtig', 'Storm', 'Zware storm', 'Zeer zware storm', 'Orkaan',
];
