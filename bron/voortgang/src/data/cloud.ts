import type { AppData, DiplomaSjabloon, Instellingen, Leerling } from '../types';

// Optionele synchronisatie met de Claude-opslag wanneer de app als Claude-artifact
// draait. Buiten Claude (eigen hosting / PWA) bestaat `window.claude` niet en
// wordt deze module simpelweg niet actief: dan is localStorage de enige opslag.
//
// Structuur (privé per gebruiker):
//   data/users/<id>/meta                    -> { sjablonen, instellingen, verwijderd, metaBijgewerkt }
//   data/users/<id>/lists/leerlingen/<lid>  -> Leerling

/* eslint-disable @typescript-eslint/no-explicit-any */
type ClaudeGlobal = { use: (naam: string) => Promise<any> };
declare global {
  interface Window {
    claude?: ClaudeGlobal;
  }
}

interface Meta {
  sjablonen: DiplomaSjabloon[];
  instellingen: Instellingen;
  verwijderd: string[];
  metaBijgewerkt: string;
}

export type SyncStatus = 'uit' | 'verbinden' | 'actief' | 'fout';

export interface CloudSync {
  /** Haalt cloud-data op en voegt die samen met de lokale data. */
  start(huidig: () => AppData): Promise<AppData | null>;
  /** Schrijft wat er sinds de vorige keer veranderd is. */
  bewaar(data: AppData): void;
}

/** Leesbare foutmelding; fouten van de Claude-opslag zijn gewone objecten met code en message. */
function foutTekst(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  if (code === 'invalid_argument') return 'je kunt in deze gedeelde app niet opslaan in je Claude-account, alleen bekijken';
  if (e instanceof Error) return e.message;
  return (e as { message?: string } | null)?.message ?? String(e);
}

function metZonderUndefined<T>(o: T): T {
  return JSON.parse(JSON.stringify(o));
}

export function maakCloudSync(onStatus: (s: SyncStatus, melding?: string) => void): CloudSync | null {
  if (typeof window === 'undefined' || !window.claude?.use) return null;

  let db: any = null;
  let pad = '';
  let gesynct = new Map<string, string>(); // leerling-id -> bijgewerkt
  let metaGesynct = '';
  let verwijderdGesynct = new Set<string>();
  let wachtrij: AppData | null = null;
  let bezig = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function verbind(): Promise<boolean> {
    const tijdslimiet = new Promise<null>((r) => setTimeout(() => r(null), 15000));
    const [d, u] = await Promise.all([
      Promise.race([window.claude!.use('db'), tijdslimiet]),
      Promise.race([window.claude!.use('user'), tijdslimiet]),
    ]);
    if (!d || !u) return false;
    const id = await u.id();
    if (!id) return false;
    db = d;
    pad = `data/users/${id}`;
    return true;
  }

  async function schrijf(data: AppData) {
    const ops: Promise<unknown>[] = [];
    for (const l of data.leerlingen) {
      if (gesynct.get(l.id) !== l.bijgewerkt) {
        ops.push(db.doc(`${pad}/lists/leerlingen/${l.id}`).set(metZonderUndefined(l)));
        gesynct.set(l.id, l.bijgewerkt);
      }
    }
    for (const id of data.verwijderd ?? []) {
      if (!verwijderdGesynct.has(id)) {
        ops.push(db.doc(`${pad}/lists/leerlingen/${id}`).delete().catch(() => undefined));
        verwijderdGesynct.add(id);
        gesynct.delete(id);
      }
    }
    const mb = data.metaBijgewerkt ?? data.bijgewerkt;
    if (mb !== metaGesynct || ops.length) {
      const meta: Meta = {
        sjablonen: data.sjablonen,
        instellingen: data.instellingen,
        verwijderd: (data.verwijderd ?? []).slice(-500),
        metaBijgewerkt: mb,
      };
      ops.push(db.doc(`${pad}/meta`).set(metZonderUndefined(meta)));
      metaGesynct = mb;
    }
    await Promise.all(ops);
  }

  async function pomp() {
    if (bezig || !wachtrij || !db) return;
    bezig = true;
    const data = wachtrij;
    wachtrij = null;
    try {
      await schrijf(data);
      onStatus('actief');
    } catch (e) {
      // Bij een fout alles opnieuw markeren zodat de volgende poging alles meeneemt.
      gesynct = new Map();
      metaGesynct = '';
      onStatus('fout', foutTekst(e));
    } finally {
      bezig = false;
      if (wachtrij) pomp();
    }
  }

  return {
    async start(huidig) {
      onStatus('verbinden');
      try {
        if (!(await verbind())) {
          onStatus('uit');
          return null;
        }
        const [metaSnap, lijst] = await Promise.all([
          db.doc(`${pad}/meta`).get(),
          db.collection(`${pad}/lists/leerlingen`).get(),
        ]);
        const vanCache = metaSnap.metadata?.fromCache || lijst.metadata?.fromCache;
        const meta: Meta | null = metaSnap.exists ? (metaSnap.data() as Meta) : null;
        const cloudLeerlingen: Leerling[] = lijst.docs.map((d: any) => structuredClone(d.data()) as Leerling);

        if (!meta && cloudLeerlingen.length === 0) {
          if (vanCache) {
            onStatus('fout', 'Online opslag nog niet bereikbaar');
            return null;
          }
          // Eerste keer: lokale data omhoog zetten.
          await schrijf(huidig());
          onStatus('actief');
          return null;
        }

        const lokaal = huidig();
        // Samenvoegen: per leerling wint de nieuwste versie; verwijderingen tellen van beide kanten.
        const verwijderd = new Set([...(lokaal.verwijderd ?? []), ...(meta?.verwijderd ?? [])]);
        const perId = new Map<string, Leerling>();
        for (const l of [...cloudLeerlingen, ...lokaal.leerlingen]) {
          if (verwijderd.has(l.id)) continue;
          const bestaand = perId.get(l.id);
          if (!bestaand || l.bijgewerkt > bestaand.bijgewerkt) perId.set(l.id, l);
        }
        const metaNieuwer = meta && meta.metaBijgewerkt > (lokaal.metaBijgewerkt ?? '');
        const samengevoegd: AppData = {
          ...lokaal,
          leerlingen: [...perId.values()],
          sjablonen: metaNieuwer ? meta!.sjablonen : lokaal.sjablonen,
          instellingen: metaNieuwer ? { ...lokaal.instellingen, ...meta!.instellingen } : lokaal.instellingen,
          metaBijgewerkt: metaNieuwer ? meta!.metaBijgewerkt : lokaal.metaBijgewerkt,
          verwijderd: [...verwijderd].slice(-500),
          bijgewerkt: new Date().toISOString(),
        };
        // Wat al in de cloud staat hoeft niet opnieuw geschreven te worden.
        for (const l of cloudLeerlingen) gesynct.set(l.id, l.bijgewerkt);
        verwijderdGesynct = new Set(meta?.verwijderd ?? []);
        metaGesynct = meta?.metaBijgewerkt ?? '';
        wachtrij = samengevoegd;
        pomp();
        onStatus('actief');
        return samengevoegd;
      } catch (e) {
        db = null;
        onStatus('fout', foutTekst(e));
        return null;
      }
    },
    bewaar(data) {
      if (!db) return;
      wachtrij = data;
      clearTimeout(timer);
      timer = setTimeout(pomp, 800);
    },
  };
}
