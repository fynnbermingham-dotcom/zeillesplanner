import type { AppData, Leerling } from '../types';
import { SJABLOON_VERSIE, STANDAARD_SJABLONEN } from './sjablonen';
import { standaardData } from './voorbeeld';
import { migreer, moetMigreren } from './migratie';

// Lokale opslag (offline). Alles staat in localStorage onder één sleutel;
// IndexedDB is voor deze hoeveelheid data (enkele honderden kB) niet nodig.
// Werkt localStorage niet (bijv. privémodus), dan draait de app in het geheugen.

export const SLEUTEL = 'ezb:voortgang';

export interface Geladen {
  data: AppData;
  /** False als er nog niets lokaal was opgeslagen (eerste start). */
  bestond: boolean;
  opslagWerkt: boolean;
}

export function laadLokaal(): Geladen {
  let ruw: string | null = null;
  try {
    ruw = localStorage.getItem(SLEUTEL);
    if (ruw) {
      const json = JSON.parse(ruw);
      const oud = json && typeof json === 'object' && moetMigreren({ sjablonen: [], ...json } as AppData);
      const data = normaliseer(json);
      // Na een overgang naar nieuwe standaardsjablonen meteen bewaren.
      if (oud) bewaarLokaal(data);
      return { data, bestond: true, opslagWerkt: true };
    }
    return { data: standaardData(true), bestond: false, opslagWerkt: true };
  } catch {
    if (ruw) {
      // Onleesbaar: eerst een kopie opzij zetten, want de app schrijft hierna over het origineel heen.
      try {
        localStorage.setItem(`${SLEUTEL}-kapot`, ruw);
        return { data: standaardData(false), bestond: false, opslagWerkt: true };
      } catch {
        return { data: standaardData(false), bestond: true, opslagWerkt: false };
      }
    }
    return { data: standaardData(true), bestond: false, opslagWerkt: false };
  }
}

export function bewaarLokaal(data: AppData): boolean {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Controleert en repareert data uit opslag of een import. Gooit een fout als het geen geldige back-up is. */
export function normaliseer(ruw: unknown): AppData {
  if (!ruw || typeof ruw !== 'object') throw new Error('Geen geldig back-upbestand.');
  const r = ruw as Partial<AppData>;
  if (!Array.isArray(r.leerlingen) || !Array.isArray(r.sjablonen)) {
    throw new Error('Dit bestand bevat geen leerlingen en diploma-sjablonen.');
  }
  const basis = standaardData(false);
  const sjablonen = r.sjablonen.length ? r.sjablonen : STANDAARD_SJABLONEN;
  const leerlingen: Leerling[] = r.leerlingen
    .filter((l): l is Leerling => !!l && typeof l === 'object' && typeof (l as Leerling).id === 'string')
    .map((l) => ({
      ...l,
      voornaam: String(l.voornaam ?? ''),
      achternaam: String(l.achternaam ?? ''),
      discipline: l.discipline === 'kielboot' ? 'kielboot' : 'zwaardboot',
      bootType: String(l.bootType ?? ''),
      lesgroep: String(l.lesgroep ?? ''),
      actief: l.actief !== false,
      voortgang: l.voortgang && typeof l.voortgang === 'object' ? l.voortgang : {},
      notities: Array.isArray(l.notities) ? l.notities : [],
      aangemaakt: l.aangemaakt ?? new Date().toISOString(),
      bijgewerkt: l.bijgewerkt ?? new Date().toISOString(),
    }));
  return migreer({
    versie: 1,
    leerlingen,
    sjablonen,
    instellingen: {
      ...basis.instellingen,
      ...(r.instellingen ?? {}),
      boottypes: { ...basis.instellingen.boottypes, ...(r.instellingen?.boottypes ?? {}) },
    },
    bijgewerkt: r.bijgewerkt ?? new Date().toISOString(),
    verwijderd: Array.isArray(r.verwijderd) ? r.verwijderd : [],
    metaBijgewerkt: r.metaBijgewerkt ?? r.bijgewerkt ?? new Date().toISOString(),
    sjabloonVersie: r.sjablonen.length ? r.sjabloonVersie : SJABLOON_VERSIE,
  });
}
