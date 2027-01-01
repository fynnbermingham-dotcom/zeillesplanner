// Datamodellen van de app. Alle namen in het Nederlands, zodat ze aansluiten
// bij de terminologie die instructeurs zelf gebruiken.

export type Discipline = 'kielboot' | 'zwaardboot';

/** CWO-niveau: 1, 2, 3 of een eigen/aangepast diploma of vorderingenstaat. */
export type Niveau = 1 | 2 | 3 | 'eigen';

/**
 * Beoordeling van één onderdeel.
 * 0 = nog niet geoefend, 1 = in ontwikkeling / oefenen,
 * 2 = voldoende / beheerst, 3 = uitstekend / zelfstandig.
 */
export type VoortgangStatus = 0 | 1 | 2 | 3;

export const STATUSSEN: readonly VoortgangStatus[] = [0, 1, 2, 3] as const;

export interface VaardigheidOnderdeel {
  id: string;
  naam: string;
  /** Korte toelichting of examencriterium. */
  omschrijving?: string;
  /** Verplicht voor het diploma (true) of extra/aanvullend (false). */
  verplicht: boolean;
  /** Door de instructeur of club toegevoegd. */
  eigen?: boolean;
}

export interface Categorie {
  id: string;
  naam: string;
  onderdelen: VaardigheidOnderdeel[];
}

export interface DiplomaSjabloon {
  id: string;
  naam: string;
  discipline: Discipline;
  niveau: Niveau;
  omschrijving?: string;
  categorieen: Categorie[];
  /** Standaardsjabloon dat met de app wordt meegeleverd. */
  standaard: boolean;
  /** Diplomalijn (bijv. "zwaardboot-1", "zwaardboot-2", "kielboot"); bepaalt het volgende diploma. */
  lijn?: string;
}

export interface OnderdeelVoortgang {
  status: VoortgangStatus;
  /** ISO-tijdstempel van de laatste wijziging. */
  bijgewerkt: string;
}

export type Dagdeel = 'ochtend' | 'middag' | 'avond';

export interface LesNotitie {
  id: string;
  /** Lokale datum, yyyy-mm-dd. */
  datum: string;
  dagdeel?: Dagdeel;
  /** Windkracht in Beaufort, 0–12. */
  windkracht?: number;
  bootType?: string;
  tekst: string;
  aangemaakt: string;
}

export interface Leerling {
  id: string;
  voornaam: string;
  achternaam: string;
  geboortedatum?: string;
  /** Vrij veld, bijv. "8–11 jaar" of "Volwassen". Wordt afgeleid als geboortedatum ontbreekt. */
  leeftijdsgroep?: string;
  discipline: Discipline;
  bootType: string;
  doelSjabloonId: string;
  lesgroep: string;
  actief: boolean;
  zwemdiploma?: string;
  medisch?: string;
  contactNaam?: string;
  contactTelefoon?: string;
  contactEmail?: string;
  bijzonderheden?: string;
  /** Voortgang per onderdeel-id (ids zijn uniek over alle sjablonen). */
  voortgang: Record<string, OnderdeelVoortgang>;
  notities: LesNotitie[];
  /** Behaalde diploma's (sjabloon-id + lokale datum). */
  behaald?: { sjabloonId: string; naam: string; datum: string }[];
  aangemaakt: string;
  bijgewerkt: string;
}

export type ThemaKeuze = 'auto' | 'licht' | 'donker';

export interface Instellingen {
  instructeurNaam: string;
  zeilschool: string;
  boottypes: Record<Discipline, string[]>;
  thema: ThemaKeuze;
  /** Percentage beheerste verplichte onderdelen vanaf wanneer "bijna klaar" getoond wordt. */
  bijnaKlaarDrempel: number;
  /** Lesgegevens delen met een co-instructeur (alleen binnen Claude). */
  delenMetCollega?: boolean;
}

export interface AppData {
  versie: 1;
  leerlingen: Leerling[];
  sjablonen: DiplomaSjabloon[];
  instellingen: Instellingen;
  bijgewerkt: string;
  /** Ids van verwijderde leerlingen (nodig om synchronisatie tussen apparaten te laten kloppen). */
  verwijderd?: string[];
  /** Laatste wijziging van sjablonen of instellingen. */
  metaBijgewerkt?: string;
  /** Versie van de meegeleverde standaardsjablonen in deze data (ontbreekt = 1). */
  sjabloonVersie?: number;
}
