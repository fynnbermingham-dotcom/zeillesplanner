import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { Kop, NotitieBlad } from '../components/gedeeld';
import { Kaart, Keuze, Knop, Leeg, Segment, StatusIcoon, StatusKiezer, STATUS_KLEUR, useUi, Chips } from '../components/ui';
import { IcoNotitie, IcoTerug, IcoVerder } from '../components/iconen';
import { berekenVoortgang, statusVan } from '../lib/voortgang';
import { STATUS_INFO, cx, volledigeNaam } from '../lib/util';
import { ga } from '../lib/route';
import { voorkeur, zetVoorkeur } from '../lib/voorkeur';
import type { VoortgangStatus } from '../types';

type Modus = 'matrix' | 'onderdeel';
const ALLE = '__alle';

export function Groepsmatrix() {
  const store = useStore();
  const { data } = store;
  const { meld } = useUi();

  const groepen = useMemo(
    () => [...new Set(data.leerlingen.filter((l) => l.actief).map((l) => l.lesgroep).filter(Boolean))].sort(),
    [data.leerlingen],
  );
  const [groep, setGroep] = useState(() => {
    const g = voorkeur('matrix-groep', '');
    if (g && (groepen.includes(g) || g === ALLE)) return g;
    // Anders de grootste groep.
    const tel = (x: string) => data.leerlingen.filter((l) => l.actief && l.lesgroep === x).length;
    return [...groepen].sort((a, b) => tel(b) - tel(a))[0] ?? ALLE;
  });
  const inGroep = useMemo(
    () => data.leerlingen.filter((l) => l.actief && (groep === ALLE || l.lesgroep === groep)),
    [data.leerlingen, groep],
  );

  // Standaard het meest voorkomende doeldiploma in de groep.
  const sjablonenInGroep = useMemo(() => {
    const tel = new Map<string, number>();
    inGroep.forEach((l) => tel.set(l.doelSjabloonId, (tel.get(l.doelSjabloonId) ?? 0) + 1));
    return [...tel.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ sj: store.sjabloon(id), n })).filter((x) => x.sj);
  }, [inGroep, store]);

  const [sjId, setSjId] = useState(voorkeur('matrix-sjabloon', ''));
  useEffect(() => {
    if (!sjablonenInGroep.some((x) => x.sj!.id === sjId)) setSjId(sjablonenInGroep[0]?.sj!.id ?? '');
  }, [sjablonenInGroep, sjId]);
  const sj = store.sjabloon(sjId);
  const leerlingen = inGroep
    .filter((l) => l.doelSjabloonId === sjId)
    .sort((a, b) => volledigeNaam(a).localeCompare(volledigeNaam(b), 'nl'));

  const [modus, setModus] = useState<Modus>(voorkeur('matrix-modus', 'matrix') as Modus);
  const [catId, setCatId] = useState(ALLE);
  const [onderdeelIdx, setOnderdeelIdx] = useState(0);
  const [selectie, setSelectie] = useState<Set<string>>(new Set());
  const [notitieOpen, setNotitieOpen] = useState(false);

  useEffect(() => {
    setCatId(ALLE);
    setOnderdeelIdx(0);
  }, [sjId]);
  useEffect(() => setSelectie(new Set(leerlingen.map((l) => l.id))), [groep, sjId]); // eslint-disable-line react-hooks/exhaustive-deps

  const kiesGroep = (g: string) => {
    zetVoorkeur('matrix-groep', g);
    setGroep(g);
  };
  const kiesSj = (id: string) => {
    zetVoorkeur('matrix-sjabloon', id);
    setSjId(id);
  };
  const kiesModus = (m: Modus) => {
    zetVoorkeur('matrix-modus', m);
    setModus(m);
  };

  const alleOnderdelen = sj?.categorieen.flatMap((c) => c.onderdelen.map((o) => ({ ...o, cat: c }))) ?? [];
  const zichtbaar = catId === ALLE ? alleOnderdelen : alleOnderdelen.filter((o) => o.cat.id === catId);
  const huidig = alleOnderdelen[Math.min(onderdeelIdx, alleOnderdelen.length - 1)];

  const cyclus = (leerlingId: string, onderdeelId: string) => {
    const l = store.leerling(leerlingId)!;
    const nieuw = ((statusVan(l, onderdeelId) + 1) % 4) as VoortgangStatus;
    store.zetStatus([leerlingId], onderdeelId, nieuw);
  };

  const bulk = (s: VoortgangStatus) => {
    if (!huidig || selectie.size === 0) return;
    store.zetStatus([...selectie], huidig.id, s, `${huidig.naam}: ${STATUS_INFO[s].kort}`);
    meld(`${selectie.size}× ${huidig.naam}: ${STATUS_INFO[s].kort.toLowerCase()}`, { label: 'Ongedaan maken', doe: store.maakOngedaan });
  };

  return (
    <>
      <Kop
        breed
        titel="Groepsmatrix"
        sub={sj ? `${sj.naam} · ${leerlingen.length} leerling${leerlingen.length === 1 ? '' : 'en'}` : 'Snel afvinken na de les'}
        acties={
          leerlingen.length > 0 && (
            <button type="button" className="w-11 h-11 grid place-items-center rounded-lg hover:bg-kopInk/10" aria-label="Notitie voor de groep" title="Notitie voor de groep" onClick={() => setNotitieOpen(true)}>
              <IcoNotitie />
            </button>
          )
        }
      />
      <div className="max-w-5xl mx-auto px-4 pt-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Keuze aria-label="Lesgroep" value={groep} onChange={(e) => kiesGroep(e.target.value)} className="text-sm">
            {groepen.map((g) => <option key={g}>{g}</option>)}
            <option value={ALLE}>Alle actieve leerlingen</option>
          </Keuze>
          <Keuze aria-label="Diploma" value={sjId} onChange={(e) => kiesSj(e.target.value)} className="text-sm">
            {sjablonenInGroep.map(({ sj: s, n }) => <option key={s!.id} value={s!.id}>{s!.naam} ({n})</option>)}
          </Keuze>
        </div>
        <Segment<Modus>
          waarde={modus}
          onKies={kiesModus}
          opties={[
            { waarde: 'matrix', label: 'Matrix' },
            { waarde: 'onderdeel', label: 'Per onderdeel' },
          ]}
        />
      </div>

      {!sj || leerlingen.length === 0 ? (
        <div className="max-w-3xl mx-auto px-4">
          <Kaart className="mt-4">
            <Leeg titel="Geen leerlingen in deze selectie" tekst="Kies een andere lesgroep, of geef leerlingen een lesgroep via hun gegevens." />
          </Kaart>
        </div>
      ) : modus === 'matrix' ? (
        <>
          <div className="max-w-5xl mx-auto px-4 mt-2">
            <Chips
              waarde={catId}
              onKies={setCatId}
              opties={[{ waarde: ALLE, label: 'Alles' }, ...sj.categorieen.map((c) => ({ waarde: c.id, label: c.naam }))]}
            />
            <p className="text-[14px] leading-snug text-muted mt-1 mb-2">Tik op een vakje om de status te wisselen: nog niet → oefenen → beheerst → zelfstandig. Tik op een kolomkop om dat onderdeel voor de hele groep in te vullen.</p>
          </div>
          <div className="max-w-5xl mx-auto overflow-x-auto pb-4 matrix-scroll">
            <table className="border-separate border-spacing-0 mx-4">
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 bg-bg min-w-[124px] align-bottom text-left text-xs text-muted font-semibold pb-2 pr-2">Leerling</th>
                  {zichtbaar.map((o) => (
                    <th key={o.id} className="align-bottom p-0 pb-1">
                      <button
                        type="button"
                        className="kolomkop w-11 h-[150px] flex items-end justify-center text-[13px] font-semibold leading-[1.1] px-1 hover:underline"
                        title={`${o.cat.naam}: ${o.naam}`}
                        onClick={() => {
                          setOnderdeelIdx(alleOnderdelen.findIndex((x) => x.id === o.id));
                          kiesModus('onderdeel');
                        }}
                      >
                        <span className="verticaal line-clamp-2">{o.naam}{!o.verplicht && ' *'}</span>
                      </button>
                    </th>
                  ))}
                  <th className="align-bottom text-xs text-muted font-semibold pb-2 pl-2">%</th>
                </tr>
              </thead>
              <tbody>
                {leerlingen.map((l) => {
                  const v = berekenVoortgang(l, sj, data.instellingen.bijnaKlaarDrempel);
                  return (
                    <tr key={l.id}>
                      <th className="sticky left-0 z-10 bg-bg text-left font-bold text-[16px] pr-2 py-0.5">
                        <button type="button" className="text-left leading-tight min-h-[40px] hover:underline max-w-[124px] truncate block" onClick={() => ga({ pagina: 'leerling', id: l.id })}>
                          {l.voornaam} <span className="text-muted">{l.achternaam.split(' ').at(-1)?.[0]}.</span>
                        </button>
                      </th>
                      {zichtbaar.map((o) => {
                        const st = statusVan(l, o.id);
                        return (
                          <td key={o.id} className="p-0.5">
                            <button
                              type="button"
                              onClick={() => cyclus(l.id, o.id)}
                              aria-label={`${volledigeNaam(l)}, ${o.naam}: ${STATUS_INFO[st].lang}`}
                              className={cx('w-10 h-10 rounded-lg border-2 grid place-items-center transition active:scale-90', STATUS_KLEUR[st])}
                            >
                              <StatusIcoon status={st} size={16} />
                            </button>
                          </td>
                        );
                      })}
                      <td className="pl-2 font-cijfer text-[24px] font-extrabold">{v.pctBeheerst}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="max-w-5xl mx-auto px-4 flex flex-wrap gap-x-4 gap-y-2 text-[14px] text-muted pb-6">
            {([0, 1, 2, 3] as VoortgangStatus[]).map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className={cx('w-5 h-5 rounded border-2 grid place-items-center', STATUS_KLEUR[s])}><StatusIcoon status={s} size={11} /></span>
                {STATUS_INFO[s].lang}
              </span>
            ))}
            <span>* = aanvullend</span>
          </div>
        </>
      ) : (
        huidig && (
          <div className="max-w-3xl mx-auto px-4 pb-6">
            <div className="flex items-center gap-2 mt-3">
              <Knop klein aria-label="Vorig onderdeel" className="!w-12 !min-h-[48px] !px-0" disabled={onderdeelIdx <= 0} onClick={() => setOnderdeelIdx((i) => Math.max(0, i - 1))}>
                <IcoTerug />
              </Knop>
              <Keuze aria-label="Onderdeel" value={huidig.id} onChange={(e) => setOnderdeelIdx(alleOnderdelen.findIndex((o) => o.id === e.target.value))} className="text-sm flex-1">
                {sj.categorieen.map((c) => (
                  <optgroup key={c.id} label={c.naam}>
                    {c.onderdelen.map((o) => <option key={o.id} value={o.id}>{o.naam}</option>)}
                  </optgroup>
                ))}
              </Keuze>
              <Knop klein aria-label="Volgend onderdeel" className="!w-12 !min-h-[48px] !px-0" disabled={onderdeelIdx >= alleOnderdelen.length - 1} onClick={() => setOnderdeelIdx((i) => Math.min(alleOnderdelen.length - 1, i + 1))}>
                <IcoVerder />
              </Knop>
            </div>
            <div className="mt-3">
              <p className="text-[14px] font-semibold text-muted">{huidig.cat.naam} · {onderdeelIdx + 1}/{alleOnderdelen.length}</p>
              <p className="kopje mt-0.5">{huidig.naam}</p>
              {huidig.omschrijving && <p className="text-[14px] text-muted">{huidig.omschrijving}</p>}
            </div>

            <Kaart className="mt-3 p-3 !border-rand border-2">
              <div className="flex items-center justify-between mb-2 gap-2">
                <span className="text-sm font-bold">Zet {selectie.size} geselecteerde op:</span>
                <button
                  type="button"
                  className="text-[15px] font-bold underline min-h-[44px] px-2"
                  onClick={() => setSelectie(selectie.size === leerlingen.length ? new Set() : new Set(leerlingen.map((l) => l.id)))}
                >
                  {selectie.size === leerlingen.length ? 'Niemand' : 'Iedereen'}
                </button>
              </div>
              <StatusKiezer waarde={-1 as VoortgangStatus} onKies={bulk} />
            </Kaart>

            <Kaart vlak className="mt-3 divide-y divide-line overflow-hidden">
              {leerlingen.map((l) => {
                const aan = selectie.has(l.id);
                return (
                  <div key={l.id} className="px-4 py-2.5">
                    <label className="flex items-center gap-3 min-h-[40px] mb-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        className="w-6 h-6 accent-[rgb(var(--zee))]"
                        checked={aan}
                        onChange={() => setSelectie((s) => {
                          const n = new Set(s);
                          if (n.has(l.id)) n.delete(l.id);
                          else n.add(l.id);
                          return n;
                        })}
                      />
                      <span className="font-bold text-[15px] flex-1">{volledigeNaam(l)}</span>
                    </label>
                    <StatusKiezer compact waarde={statusVan(l, huidig.id)} onKies={(s) => store.zetStatus([l.id], huidig.id, s)} />
                  </div>
                );
              })}
            </Kaart>
          </div>
        )
      )}
      <NotitieBlad open={notitieOpen} onSluit={() => setNotitieOpen(false)} leerlingIds={leerlingen.map((l) => l.id)} kiesbaar />
    </>
  );
}
