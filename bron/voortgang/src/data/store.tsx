import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData, DiplomaSjabloon, Instellingen, Leerling, LesNotitie, VoortgangStatus } from '../types';
import { SLEUTEL, bewaarLokaal, laadLokaal, normaliseer } from './opslag';
import { maakCloudSync, type SyncStatus } from './cloud';
import { maakDeelSync, type Collega, type DeelStatus } from './delen';
import { STANDAARD_SJABLONEN } from './sjablonen';
import { migreer } from './migratie';
import { maakVoorbeeldLeerlingen, standaardData } from './voorbeeld';
import { uid } from '../lib/util';

// Centrale datalaag. Componenten praten alleen via deze acties met de data,
// zodat opslag (lokaal + optionele sync) op één plek geregeld is.

interface Ongedaan {
  label: string;
  data: AppData;
}

export interface Store {
  data: AppData;
  sjabloon: (id: string) => DiplomaSjabloon | undefined;
  leerling: (id: string) => Leerling | undefined;
  opslagWerkt: boolean;
  sync: { status: SyncStatus; melding?: string };
  /** Delen met een co-instructeur; null buiten Claude. */
  delen: { status: DeelStatus; melding?: string } | null;
  collegas: () => Promise<Collega[] | null>;
  ongedaan: Ongedaan | null;
  maakOngedaan: () => void;
  wisOngedaan: () => void;

  voegLeerlingToe: (l: Omit<Leerling, 'id' | 'aangemaakt' | 'bijgewerkt' | 'voortgang' | 'notities'>) => string;
  wijzigLeerling: (id: string, patch: Partial<Leerling>) => void;
  verwijderLeerling: (id: string) => void;
  zetStatus: (leerlingIds: string[], onderdeelId: string, status: VoortgangStatus, label?: string) => void;
  zetStatussen: (leerlingId: string, wijzigingen: Record<string, VoortgangStatus>, label?: string) => void;
  voegNotitieToe: (leerlingIds: string[], n: Omit<LesNotitie, 'id' | 'aangemaakt'>) => void;
  verwijderNotitie: (leerlingId: string, notitieId: string) => void;

  bewaarSjabloon: (s: DiplomaSjabloon) => void;
  verwijderSjabloon: (id: string) => void;
  herstelStandaardSjablonen: () => void;
  wijzigInstellingen: (patch: Partial<Instellingen>) => void;

  importeer: (ruw: unknown, modus: 'vervangen' | 'samenvoegen') => { leerlingen: number };
  laadVoorbeelden: () => void;
  wisAlles: () => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore buiten StoreProvider');
  return s;
}

const nu = () => new Date().toISOString();

export function StoreProvider({ children }: { children: ReactNode }) {
  const eerste = useMemo(laadLokaal, []);
  const [data, setData] = useState<AppData>(eerste.data);
  const [opslagWerkt, setOpslagWerkt] = useState(eerste.opslagWerkt);
  const [ongedaan, setOngedaan] = useState<Ongedaan | null>(null);
  const [sync, setSync] = useState<{ status: SyncStatus; melding?: string }>({ status: 'uit' });
  const dataRef = useRef(data);
  dataRef.current = data;

  const cloud = useMemo(() => maakCloudSync((status, melding) => setSync({ status, melding })), []);
  const [delen, setDelen] = useState<{ status: DeelStatus; melding?: string }>({ status: 'uit' });
  const deel = useMemo(() => maakDeelSync((status, melding) => setDelen({ status, melding })), []);

  // Gedeelde kopie voor de co-instructeur bijhouden (alleen lesgegevens, zie delen.ts).
  useEffect(() => {
    deel?.bewaar(data, !!data.instellingen.delenMetCollega);
  }, [data, deel]);

  // Bewaren bij elke wijziging (localStorage is synchroon en snel genoeg).
  const eersteRender = useRef(true);
  useEffect(() => {
    if (eersteRender.current) {
      eersteRender.current = false;
      if (eerste.bestond) return;
    }
    setOpslagWerkt(bewaarLokaal(data));
    cloud?.bewaar(data);
  }, [data, cloud, eerste.bestond]);

  // Boten schrijft nieuwe leerlingen in dezelfde opslag: neem die hier meteen over.
  useEffect(() => {
    const over = (e: StorageEvent) => {
      if (e.key !== SLEUTEL || !e.newValue) return;
      try {
        setData(normaliseer(JSON.parse(e.newValue)));
        setOngedaan(null);
      } catch {
        /* onleesbaar: eigen stand houden */
      }
    };
    window.addEventListener('storage', over);
    return () => window.removeEventListener('storage', over);
  }, []);

  // Synchronisatie starten zodra de app geladen is (alleen binnen Claude).
  useEffect(() => {
    if (!cloud) return;
    let actief = true;
    cloud.start(() => dataRef.current).then((samen) => {
      if (actief && samen) setData(migreer(samen));
    });
    return () => {
      actief = false;
    };
  }, [cloud]);

  /** Wijzig data; met label wordt de vorige toestand bewaard voor "ongedaan maken". */
  const muteer = useCallback((fn: (d: AppData) => AppData, label?: string) => {
    setData((oud) => {
      const nieuw = fn(oud);
      if (label) setOngedaan({ label, data: oud });
      return { ...nieuw, bijgewerkt: nu() };
    });
  }, []);

  const wijzigLeerlingen = useCallback(
    (ids: Set<string>, fn: (l: Leerling) => Leerling, label?: string) =>
      muteer(
        (d) => ({
          ...d,
          leerlingen: d.leerlingen.map((l) => (ids.has(l.id) ? { ...fn(l), bijgewerkt: nu() } : l)),
        }),
        label,
      ),
    [muteer],
  );

  const store: Store = useMemo(
    () => ({
      data,
      sjabloon: (id) => data.sjablonen.find((s) => s.id === id),
      leerling: (id) => data.leerlingen.find((l) => l.id === id),
      opslagWerkt,
      sync,
      delen: deel ? delen : null,
      collegas: () => (deel ? deel.collegas() : Promise.resolve(null)),
      ongedaan,
      maakOngedaan: () => {
        if (!ongedaan) return;
        // Bij ongedaan maken krijgen leerlingen een nieuwe wijzigingsdatum, zodat de sync ze meeneemt.
        const t = nu();
        const huidig = new Map(dataRef.current.leerlingen.map((l) => [l.id, l]));
        setData({
          ...ongedaan.data,
          leerlingen: ongedaan.data.leerlingen.map((l) =>
            JSON.stringify(huidig.get(l.id)) === JSON.stringify(l) ? l : { ...l, bijgewerkt: t },
          ),
          verwijderd: (ongedaan.data.verwijderd ?? []).filter((id) => !ongedaan.data.leerlingen.some((l) => l.id === id)),
          metaBijgewerkt: t,
          bijgewerkt: t,
        });
        setOngedaan(null);
      },
      wisOngedaan: () => setOngedaan(null),

      voegLeerlingToe: (l) => {
        const id = uid();
        muteer((d) => ({
          ...d,
          leerlingen: [...d.leerlingen, { ...l, id, voortgang: {}, notities: [], aangemaakt: nu(), bijgewerkt: nu() }],
        }));
        return id;
      },
      wijzigLeerling: (id, patch) => wijzigLeerlingen(new Set([id]), (l) => ({ ...l, ...patch })),
      verwijderLeerling: (id) =>
        muteer(
          (d) => ({
            ...d,
            leerlingen: d.leerlingen.filter((x) => x.id !== id),
            verwijderd: [...(d.verwijderd ?? []), id],
          }),
          'Leerling verwijderd',
        ),
      zetStatus: (ids, onderdeelId, status, label) =>
        wijzigLeerlingen(
          new Set(ids),
          (l) => {
            const voortgang = { ...l.voortgang };
            if (status === 0) delete voortgang[onderdeelId];
            else voortgang[onderdeelId] = { status, bijgewerkt: nu() };
            return { ...l, voortgang };
          },
          label ?? 'Beoordeling aangepast',
        ),
      zetStatussen: (leerlingId, wijzigingen, label) =>
        wijzigLeerlingen(
          new Set([leerlingId]),
          (l) => {
            const voortgang = { ...l.voortgang };
            for (const [oid, st] of Object.entries(wijzigingen)) {
              if (st === 0) delete voortgang[oid];
              else voortgang[oid] = { status: st, bijgewerkt: nu() };
            }
            return { ...l, voortgang };
          },
          label ?? 'Beoordelingen aangepast',
        ),
      voegNotitieToe: (ids, n) =>
        wijzigLeerlingen(new Set(ids), (l) => ({
          ...l,
          notities: [{ ...n, id: uid(), aangemaakt: nu() }, ...l.notities],
        })),
      verwijderNotitie: (leerlingId, notitieId) =>
        wijzigLeerlingen(
          new Set([leerlingId]),
          (l) => ({ ...l, notities: l.notities.filter((n) => n.id !== notitieId) }),
          'Notitie verwijderd',
        ),

      bewaarSjabloon: (s) =>
        muteer((d) => {
          const bestaat = d.sjablonen.some((x) => x.id === s.id);
          return {
            ...d,
            sjablonen: bestaat ? d.sjablonen.map((x) => (x.id === s.id ? s : x)) : [...d.sjablonen, s],
            metaBijgewerkt: nu(),
          };
        }, 'Sjabloon aangepast'),
      verwijderSjabloon: (id) =>
        muteer((d) => ({ ...d, sjablonen: d.sjablonen.filter((s) => s.id !== id), metaBijgewerkt: nu() }), 'Sjabloon verwijderd'),
      herstelStandaardSjablonen: () =>
        muteer((d) => {
          const eigen = d.sjablonen.filter((s) => !STANDAARD_SJABLONEN.some((st) => st.id === s.id));
          return { ...d, sjablonen: [...structuredClone(STANDAARD_SJABLONEN), ...eigen], sjabloonVersie: d.sjabloonVersie, metaBijgewerkt: nu() };
        }, 'Standaardsjablonen hersteld'),
      wijzigInstellingen: (patch) =>
        muteer((d) => ({ ...d, instellingen: { ...d.instellingen, ...patch }, metaBijgewerkt: nu() })),

      importeer: (ruw, modus) => {
        const binnen = normaliseer(ruw);
        const t = nu();
        // Nieuwe wijzigingsdatum, zodat geïmporteerde data ook gesynchroniseerd wordt.
        const leerlingen = binnen.leerlingen.map((l) => ({ ...l, bijgewerkt: t }));
        muteer((d) => {
          if (modus === 'vervangen') {
            const weg = d.leerlingen.map((l) => l.id).filter((id) => !leerlingen.some((l) => l.id === id));
            return { ...binnen, leerlingen, metaBijgewerkt: t, verwijderd: [...(d.verwijderd ?? []), ...weg] };
          }
          const ids = new Set(leerlingen.map((l) => l.id));
          const sjIds = new Set(d.sjablonen.map((s) => s.id));
          return {
            ...d,
            leerlingen: [...d.leerlingen.filter((l) => !ids.has(l.id)), ...leerlingen],
            sjablonen: [...d.sjablonen, ...binnen.sjablonen.filter((s) => !sjIds.has(s.id))],
            verwijderd: (d.verwijderd ?? []).filter((id) => !ids.has(id)),
            metaBijgewerkt: t,
          };
        }, 'Import');
        return { leerlingen: leerlingen.length };
      },
      laadVoorbeelden: () =>
        muteer((d) => {
          const vb = maakVoorbeeldLeerlingen(d.sjablonen.some((s) => s.id === 'kb1') ? d.sjablonen : STANDAARD_SJABLONEN)
            .filter((v) => !d.leerlingen.some((l) => l.id === v.id))
            .map((l) => ({ ...l, bijgewerkt: nu() }));
          const ids = new Set(vb.map((l) => l.id));
          return {
            ...d,
            leerlingen: [...d.leerlingen, ...vb],
            verwijderd: (d.verwijderd ?? []).filter((id) => !ids.has(id)),
          };
        }, 'Voorbeeldleerlingen geladen'),
      wisAlles: () =>
        muteer((d) => {
          const leeg = standaardData(false);
          return {
            ...leeg,
            instellingen: d.instellingen,
            verwijderd: [...(d.verwijderd ?? []), ...d.leerlingen.map((l) => l.id)],
            metaBijgewerkt: nu(),
          };
        }, 'Alle leerlingen gewist'),
    }),
    [data, opslagWerkt, sync, delen, deel, ongedaan, muteer, wijzigLeerlingen],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
