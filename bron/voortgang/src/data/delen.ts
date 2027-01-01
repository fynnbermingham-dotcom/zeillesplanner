import type { AppData, DiplomaSjabloon, Leerling } from '../types';

// Delen met een co-instructeur (stap 1 uit het advies van 20-12-2026).
//
// Werkt alleen als de app als Claude-artifact draait. De eigenaar (of later een
// collega met schrijfrechten) zet een kopie van zijn of haar lijst in een
// gedeelde map, met ALLEEN lesgegevens. Medische gegevens, contactgegevens,
// geboortedatum, zwemdiploma en bijzonderheden gaan nooit mee.
//
// Structuur in de artifact-database:
//   instructeurs/<id>                    -> GedeeldProfiel
//   instructeurs/<id>/leerlingen/<lid>   -> GedeeldeLeerling
//
// Regels (gedeclareerd bij het artifact):
//   {path:"instructeurs",        read:"view", write:"owner"}
//   {path:"instructeurs/{self}", read:"view", write:"interact"}
// Iedereen met wie het artifact gedeeld is mag lezen; schrijven kan alleen in
// de eigen map (en de eigenaar mag opruimen).

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Lesvelden die gedeeld worden. Bewust een witte lijst: nieuwe velden gaan niet vanzelf mee. */
export type GedeeldeLeerling = Pick<
  Leerling,
  | 'id'
  | 'voornaam'
  | 'achternaam'
  | 'leeftijdsgroep'
  | 'discipline'
  | 'bootType'
  | 'doelSjabloonId'
  | 'lesgroep'
  | 'actief'
  | 'voortgang'
  | 'notities'
  | 'behaald'
  | 'bijgewerkt'
>;

export interface GedeeldProfiel {
  /** Naam zoals de instructeur die zelf in de instellingen invulde. */
  naam: string;
  zeilschool: string;
  /** Alleen de sjablonen die de gedeelde leerlingen gebruiken, zodat de collega de voortgang kan tonen. */
  sjablonen: DiplomaSjabloon[];
  bijgewerkt: string;
}

export interface Collega {
  id: string;
  profiel: GedeeldProfiel;
  leerlingen: GedeeldeLeerling[];
}

export type DeelStatus = 'uit' | 'bezig' | 'actief' | 'geen-rechten' | 'niet-beschikbaar' | 'fout';

export function deelbareKopie(l: Leerling): GedeeldeLeerling {
  const k: GedeeldeLeerling = {
    id: l.id,
    voornaam: l.voornaam,
    achternaam: l.achternaam,
    discipline: l.discipline,
    bootType: l.bootType,
    doelSjabloonId: l.doelSjabloonId,
    lesgroep: l.lesgroep,
    actief: l.actief,
    voortgang: l.voortgang,
    notities: l.notities,
    bijgewerkt: l.bijgewerkt,
  };
  if (l.leeftijdsgroep) k.leeftijdsgroep = l.leeftijdsgroep;
  if (l.behaald?.length) k.behaald = l.behaald;
  return JSON.parse(JSON.stringify(k));
}

function profielVan(data: AppData): GedeeldProfiel {
  const gebruikt = new Set<string>();
  for (const l of data.leerlingen) {
    gebruikt.add(l.doelSjabloonId);
    for (const b of l.behaald ?? []) gebruikt.add(b.sjabloonId);
  }
  return JSON.parse(
    JSON.stringify({
      naam: data.instellingen.instructeurNaam,
      zeilschool: data.instellingen.zeilschool,
      sjablonen: data.sjablonen.filter((s) => gebruikt.has(s.id)),
      bijgewerkt: data.metaBijgewerkt ?? data.bijgewerkt,
    }),
  );
}

/** Een schrijfactie onder het toegestane niveau wordt geweigerd met `invalid_argument`. */
function isWeigering(e: unknown): boolean {
  return (e as { code?: string } | null)?.code === 'invalid_argument';
}

function foutTekst(e: unknown): string {
  if (e instanceof Error) return e.message;
  const m = (e as { message?: string } | null)?.message;
  return m ?? String(e);
}

export interface DeelSync {
  /** Zet de gedeelde kopie aan of uit en houdt hem bij. */
  bewaar(data: AppData, aan: boolean): void;
  /** Haalt de gedeelde lijsten van collega's op (niet de eigen). */
  collegas(): Promise<Collega[] | null>;
}

export function maakDeelSync(onStatus: (s: DeelStatus, melding?: string) => void): DeelSync | null {
  if (typeof window === 'undefined' || !window.claude?.use) return null;

  let db: any = null;
  let mijnId: string | null = null;
  let verbinding: Promise<boolean> | null = null;
  let gedeeld = new Map<string, string>(); // leerling-id -> bijgewerkt, zoals nu online
  let profielGedeeld = '';
  let geladen = false; // weten we wat er online staat?
  let wachtrij: { data: AppData; aan: boolean } | null = null;
  let bezig = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let laatsteAan: boolean | null = null;
  let pogingen = 0;

  function verbind(): Promise<boolean> {
    if (!verbinding) {
      verbinding = (async () => {
        const tijdslimiet = new Promise<null>((r) => setTimeout(() => r(null), 15000));
        const [d, u] = await Promise.all([
          Promise.race([window.claude!.use('db'), tijdslimiet]),
          Promise.race([window.claude!.use('user'), tijdslimiet]),
        ]);
        if (!d || !u) return false;
        const id = await u.id();
        if (!id) return false;
        db = d;
        mijnId = id;
        return true;
      })().catch(() => false);
      verbinding.then((ok) => {
        if (!ok) verbinding = null; // later opnieuw proberen
      });
    }
    return verbinding;
  }

  const pad = () => `instructeurs/${mijnId}`;

  /** Leest wat er nu online in de eigen map staat (nodig om weggehaalde leerlingen op te ruimen). */
  async function laadOnline() {
    const snap = await db.collection(`${pad()}/leerlingen`).get();
    if (snap.metadata?.fromCache) throw new Error('Online opslag nog niet bereikbaar');
    gedeeld = new Map(snap.docs.map((d: any) => [d.id as string, d.data().bijgewerkt as string]));
    const p = await db.doc(pad()).get();
    profielGedeeld = p.exists ? JSON.stringify(p.data()) : '';
    geladen = true;
  }

  async function zetAan(data: AppData) {
    if (!geladen) await laadOnline();
    const ops: Promise<unknown>[] = [];
    const profiel = profielVan(data);
    const profielJson = JSON.stringify(profiel);
    if (profielJson !== profielGedeeld) {
      // Profiel eerst, zodat een geweigerde schrijfactie snel duidelijk is.
      await db.doc(pad()).set(profiel);
      profielGedeeld = profielJson;
    }
    const nuIds = new Set<string>();
    for (const l of data.leerlingen) {
      nuIds.add(l.id);
      if (gedeeld.get(l.id) !== l.bijgewerkt) {
        ops.push(db.doc(`${pad()}/leerlingen/${l.id}`).set(deelbareKopie(l)));
        gedeeld.set(l.id, l.bijgewerkt);
      }
    }
    for (const id of [...gedeeld.keys()]) {
      if (!nuIds.has(id)) {
        ops.push(db.doc(`${pad()}/leerlingen/${id}`).delete());
        gedeeld.delete(id);
      }
    }
    await Promise.all(ops);
  }

  async function zetUit() {
    if (!geladen) await laadOnline();
    if (!gedeeld.size && !profielGedeeld) return;
    await Promise.all([...gedeeld.keys()].map((id) => db.doc(`${pad()}/leerlingen/${id}`).delete()));
    gedeeld = new Map();
    if (profielGedeeld) await db.doc(pad()).delete();
    profielGedeeld = '';
  }

  async function pomp() {
    if (bezig || !wachtrij) return;
    bezig = true;
    const { data, aan } = wachtrij;
    wachtrij = null;
    try {
      if (!(await verbind())) {
        onStatus(aan ? 'niet-beschikbaar' : 'uit');
        return;
      }
      if (aan) {
        onStatus('bezig');
        await zetAan(data);
        onStatus('actief');
      } else {
        await zetUit();
        onStatus('uit');
      }
      pogingen = 0;
    } catch (e) {
      geladen = false; // bij de volgende poging opnieuw kijken wat er online staat
      if (isWeigering(e)) {
        onStatus('geen-rechten');
      } else {
        onStatus('fout', foutTekst(e));
        // Tijdelijk probleem (bijv. nog niet online): een paar keer later opnieuw proberen.
        if (pogingen < 3) {
          pogingen++;
          setTimeout(() => {
            if (!wachtrij) {
              wachtrij = { data, aan };
              pomp();
            }
          }, 10000 * pogingen);
        }
      }
    } finally {
      bezig = false;
      if (wachtrij) pomp();
    }
  }

  return {
    bewaar(data, aan) {
      // Uit en nooit aan geweest in deze sessie: alleen opruimen als er iets online staat.
      // Dat vraagt één leesactie; die doen we alleen bij de eerste keer of na een wissel.
      if (!aan && laatsteAan === false && !gedeeld.size && !profielGedeeld && geladen) return;
      laatsteAan = aan;
      wachtrij = { data, aan };
      clearTimeout(timer);
      timer = setTimeout(pomp, aan ? 1200 : 300);
    },
    async collegas() {
      if (!(await verbind())) return null;
      const snap = await db.collection('instructeurs').get();
      const profielen = snap.docs
        .map((d: any) => ({ id: d.id as string, profiel: d.data() as GedeeldProfiel }))
        .filter((p: { id: string }) => p.id && p.id !== mijnId);
      const lijsten = await Promise.all(
        profielen.map(async (p: { id: string; profiel: GedeeldProfiel }) => {
          const ls = await db.collection(`instructeurs/${p.id}/leerlingen`).get();
          return {
            id: p.id,
            profiel: structuredClone(p.profiel),
            leerlingen: ls.docs.map((d: any) => structuredClone(d.data()) as GedeeldeLeerling),
          } satisfies Collega;
        }),
      );
      return lijsten;
    },
  };
}
