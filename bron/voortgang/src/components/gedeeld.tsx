import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Dagdeel, Leerling, LesNotitie } from '../types';
import { useStore } from '../data/store';
import { ADVIES_STIJL, berekenVoortgang, type Voortgang } from '../lib/voortgang';
import { BFT_OMSCHRIJVING, cx, dagdeelNu, formatDatum, lokaleDatum, relatieveDatum, volledigeNaam } from '../lib/util';
import { ga, terug } from '../lib/route';
import { Blad, Cijfer, Zeil, Keuze, Knop, Segment, Tekstvak, Invoer, Veld, useUi } from './ui';
import { IcoPrullenbak, IcoTerug, IcoWind } from './iconen';

// ---------- Paginakop ----------

export function Kop({
  titel, sub, terugNaar, acties, breed, doorlopend,
}: {
  titel: string; sub?: ReactNode; terugNaar?: string; acties?: ReactNode;
  /** Even breed als de groepsmatrix. */
  breed?: boolean;
  /** De gele kop loopt onder deze balk door, dus geen lijn. */
  doorlopend?: boolean;
}) {
  return (
    <header className={cx('sticky top-0 z-30 bg-kop text-kopInk pt-[env(safe-area-inset-top)]', !doorlopend && 'border-b-2 border-rand')}>
      <div className={cx(breed ? 'max-w-5xl' : 'max-w-3xl', 'mx-auto flex items-center gap-1 min-h-[64px] px-2')}>
        {terugNaar ? (
          <button
            type="button"
            onClick={() => terug(terugNaar)}
            className="w-11 h-11 grid place-items-center rounded-lg hover:bg-kopInk/10 shrink-0"
            aria-label="Terug"
          >
            <IcoTerug size={26} />
          </button>
        ) : (
          <span className="w-2" />
        )}
        <div className="flex-1 min-w-0 py-2">
          <h1 className="font-cijfer text-[30px] font-extrabold leading-none truncate">{titel}</h1>
          {sub && <div className="text-[14px] mt-0.5 truncate">{sub}</div>}
        </div>
        {acties && <div className="flex items-center gap-1 shrink-0 pr-1">{acties}</div>}
      </div>
    </header>
  );
}

export function KopKnop({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="w-11 h-11 grid place-items-center rounded-lg hover:bg-kopInk/10"
    >
      {children}
    </button>
  );
}

// ---------- Leerling in een lijst ----------

export function LeerlingRij({ l, zonderLabel }: { l: Leerling; /** Als het kopje al zegt dat iemand (bijna) klaar is. */ zonderLabel?: boolean }) {
  const { sjabloon, data } = useStore();
  const sj = sjabloon(l.doelSjabloonId);
  const v = berekenVoortgang(l, sj, data.instellingen.bijnaKlaarDrempel);
  return (
    <VoortgangRij
      naam={volledigeNaam(l)}
      sub={`${sj?.naam ?? 'Geen diploma'} · ${l.bootType}${l.actief ? '' : ' · inactief'}`}
      v={v}
      medisch={!!l.medisch}
      gedempt={!l.actief}
      zonderLabel={zonderLabel}
      onClick={() => ga({ pagina: 'leerling', id: l.id })}
    />
  );
}

export function VoortgangRij({
  naam, sub, v, medisch, gedempt, zonderLabel, onClick,
}: { naam: string; sub: string; v: Voortgang; medisch?: boolean; gedempt?: boolean; zonderLabel?: boolean; onClick: () => void }) {
  const niveau = v.advies.niveau;
  const stijl = ADVIES_STIJL[niveau];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx('w-full text-left flex items-center gap-3 px-4 py-2.5 hover:bg-sunk/60 active:bg-sunk', gedempt && 'opacity-60')}
    >
      <Zeil beheerst={v.pctBeheerst} oefenen={v.pctOefenen} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[17px] leading-tight truncate">{naam}</span>
          {medisch && <span className="shrink-0 w-2.5 h-2.5 rounded-full bg-red-600" role="img" aria-label="Medisch aandachtspunt" title="Medisch aandachtspunt" />}
        </div>
        <div className="text-[14px] text-muted truncate">{sub}</div>
        {!zonderLabel && (niveau === 'diploma' || niveau === 'bijna') && (
          <span className={cx('inline-block mt-1 text-[13px] leading-tight font-bold rounded-lg px-2 py-0.5', stijl.kleur)}>{stijl.label}</span>
        )}
      </div>
      <Cijfer pct={v.pctBeheerst} className="text-[42px] shrink-0" />
    </button>
  );
}

// ---------- Windkracht ----------

export function BftKiezer({ waarde, onKies }: { waarde?: number; onKies: (b?: number) => void }) {
  return (
    <div>
      <div className="grid grid-cols-8 gap-1">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => onKies(waarde === b ? undefined : b)}
            className={cx(
              'min-h-[44px] rounded-lg border-2 font-bold text-[15px] tabular-nums',
              waarde === b ? 'bg-zee text-zeeInk border-zee' : 'border-line bg-surface',
            )}
            aria-pressed={waarde === b}
          >
            {b === 7 ? '7+' : b}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-muted mt-1 h-5">{waarde !== undefined ? `${waarde} Bft · ${BFT_OMSCHRIJVING[waarde]}` : 'Tik om windkracht (Beaufort) te kiezen'}</p>
    </div>
  );
}

// ---------- Lesnotitie toevoegen ----------

export function NotitieBlad({
  open, onSluit, leerlingIds, kiesbaar,
}: {
  open: boolean;
  onSluit: () => void;
  /** Vooraf geselecteerde leerlingen. */
  leerlingIds: string[];
  /** Mag de instructeur leerlingen (bij)kiezen? */
  kiesbaar?: boolean;
}) {
  const { data, voegNotitieToe } = useStore();
  const { meld } = useUi();
  const [geselecteerd, setGeselecteerd] = useState<string[]>(leerlingIds);
  const [datum, setDatum] = useState(lokaleDatum());
  const [dagdeel, setDagdeel] = useState<Dagdeel>(dagdeelNu());
  const [bft, setBft] = useState<number | undefined>(undefined);
  const [boot, setBoot] = useState('');
  const [tekst, setTekst] = useState('');

  const eersteLeerling = data.leerlingen.find((l) => l.id === geselecteerd[0]);

  useEffect(() => {
    if (open) {
      setGeselecteerd(leerlingIds);
      setTekst('');
      setDatum(lokaleDatum());
      setDagdeel(dagdeelNu());
      const l = data.leerlingen.find((x) => x.id === leerlingIds[0]);
      setBoot(l?.bootType ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const boottypes = useMemo(
    () => [...new Set([...data.instellingen.boottypes.kielboot, ...data.instellingen.boottypes.zwaardboot, ...data.leerlingen.map((l) => l.bootType)].filter(Boolean))],
    [data],
  );
  const actieven = data.leerlingen.filter((l) => l.actief);

  const opslaan = () => {
    if (!tekst.trim() || geselecteerd.length === 0) return;
    voegNotitieToe(geselecteerd, { datum, dagdeel, windkracht: bft, bootType: boot || eersteLeerling?.bootType, tekst: tekst.trim() });
    meld(geselecteerd.length > 1 ? `Notitie opgeslagen bij ${geselecteerd.length} leerlingen` : 'Notitie opgeslagen');
    onSluit();
  };

  return (
    <Blad
      open={open}
      onSluit={onSluit}
      titel="Lesnotitie"
      voet={
        <Knop variant="primair" className="w-full" disabled={!tekst.trim() || geselecteerd.length === 0} onClick={opslaan}>
          Opslaan{geselecteerd.length > 1 ? ` bij ${geselecteerd.length} leerlingen` : ''}
        </Knop>
      }
    >
      <div className="space-y-4">
        {kiesbaar && (
          <div>
            <span className="block text-[15px] font-semibold mb-1.5">Voor wie?</span>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {actieven.map((l) => {
                const aan = geselecteerd.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setGeselecteerd((g) => (aan ? g.filter((x) => x !== l.id) : [...g, l.id]))}
                    className={cx(
                      'min-h-[44px] px-3 rounded-lg border-2 text-[15px] font-semibold',
                      aan ? 'bg-zee text-zeeInk border-zee' : 'border-line bg-surface',
                    )}
                  >
                    {l.voornaam} {l.achternaam.split(' ').at(-1)?.[0]}.
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <Veld label="Wat viel op?">
          <Tekstvak
            autoFocus={!kiesbaar}
            rows={4}
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
            placeholder="Bijv. Overstag bij 4 Bft gaat nu strak, gijpen nog aandachtspunt"
          />
        </Veld>
        <div>
          <span className="flex items-center gap-1.5 text-[15px] font-semibold mb-1.5">
            <IcoWind size={16} /> Windkracht
          </span>
          <BftKiezer waarde={bft} onKies={setBft} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Veld label="Datum">
            <Invoer type="date" value={datum} onChange={(e) => setDatum(e.target.value)} />
          </Veld>
          <Veld label="Boottype">
            <Keuze value={boot} onChange={(e) => setBoot(e.target.value)}>
              <option value="">–</option>
              {boottypes.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Keuze>
          </Veld>
        </div>
        <Segment<Dagdeel>
          waarde={dagdeel}
          onKies={setDagdeel}
          opties={[
            { waarde: 'ochtend', label: 'Ochtend' },
            { waarde: 'middag', label: 'Middag' },
            { waarde: 'avond', label: 'Avond' },
          ]}
        />
      </div>
    </Blad>
  );
}

// ---------- Notitie tonen ----------

export function NotitieKaart({ n, naam, onVerwijder }: { n: LesNotitie; naam?: string; onVerwijder?: () => void }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-2 text-[14px] text-muted flex-wrap">
        {naam && <span className="font-bold text-ink">{naam}</span>}
        <span title={formatDatum(n.datum, true)}>{relatieveDatum(n.datum)}</span>
        {n.dagdeel && <span>· {n.dagdeel}</span>}
        {n.windkracht !== undefined && (
          <span className="inline-flex items-center gap-1 rounded-md bg-zee text-zeeInk font-bold px-1.5 py-0.5">
            <IcoWind size={13} /> {n.windkracht} Bft
          </span>
        )}
        {n.bootType && <span className="rounded-md bg-sunk text-ink px-1.5 py-0.5 font-semibold">{n.bootType}</span>}
        {onVerwijder && (
          <button type="button" onClick={onVerwijder} className="ml-auto w-11 h-11 -my-2 grid place-items-center rounded-lg hover:bg-sunk" aria-label="Notitie verwijderen">
            <IcoPrullenbak size={17} />
          </button>
        )}
      </div>
      <p className="mt-1 text-[16px] leading-snug whitespace-pre-wrap">{n.tekst}</p>
    </div>
  );
}
