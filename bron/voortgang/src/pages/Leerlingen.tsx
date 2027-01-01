import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { Kop, KopKnop, LeerlingRij } from '../components/gedeeld';
import { Chips, Kaart, Keuze, Knop, Leeg } from '../components/ui';
import { IcoLeerlingen, IcoPlus, IcoVerder, IcoZoek } from '../components/iconen';
import { berekenVoortgang } from '../lib/voortgang';
import { volledigeNaam } from '../lib/util';
import { ga } from '../lib/route';
import { voorkeur, zetVoorkeur } from '../lib/voorkeur';
import type { Discipline, Leerling } from '../types';

type DiscFilter = 'alle' | Discipline;
type NivFilter = 'alle' | '1' | '2' | '3' | 'eigen';
type ActiefFilter = 'actief' | 'inactief' | 'alle';
type Sortering = 'groep' | 'naam' | 'voortgang';

export function Leerlingen() {
  const { data, sjabloon, delen } = useStore();
  const [zoek, setZoek] = useState('');
  const [disc, setDisc] = useState<DiscFilter>(voorkeur('ll-disc', 'alle') as DiscFilter);
  const [niv, setNiv] = useState<NivFilter>(voorkeur('ll-niv', 'alle') as NivFilter);
  const [groep, setGroep] = useState(voorkeur('ll-groep', ''));
  const [actief, setActief] = useState<ActiefFilter>(voorkeur('ll-actief', 'actief') as ActiefFilter);
  const [sort, setSort] = useState<Sortering>(voorkeur('ll-sort', 'groep') as Sortering);

  const zet = <T extends string>(k: string, f: (v: T) => void) => (v: T) => {
    zetVoorkeur(k, v);
    f(v);
  };

  const groepen = useMemo(() => [...new Set(data.leerlingen.map((l) => l.lesgroep).filter(Boolean))].sort(), [data.leerlingen]);

  const gefilterd = useMemo(() => {
    const q = zoek.trim().toLowerCase();
    const lijst = data.leerlingen.filter((l) => {
      if (actief === 'actief' && !l.actief) return false;
      if (actief === 'inactief' && l.actief) return false;
      if (disc !== 'alle' && l.discipline !== disc) return false;
      if (niv !== 'alle' && String(sjabloon(l.doelSjabloonId)?.niveau) !== niv) return false;
      if (groep && l.lesgroep !== groep) return false;
      if (q && !`${volledigeNaam(l)} ${l.lesgroep} ${l.bootType}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const pct = new Map(lijst.map((l) => [l.id, berekenVoortgang(l, sjabloon(l.doelSjabloonId)).pctBeheerst]));
    const naam = (a: Leerling, b: Leerling) => volledigeNaam(a).localeCompare(volledigeNaam(b), 'nl');
    lijst.sort((a, b) =>
      sort === 'voortgang' ? pct.get(b.id)! - pct.get(a.id)! || naam(a, b)
        : sort === 'groep' ? (a.lesgroep || '~').localeCompare(b.lesgroep || '~', 'nl') || naam(a, b)
        : naam(a, b),
    );
    return lijst;
  }, [data.leerlingen, zoek, disc, niv, groep, actief, sort, sjabloon]);

  const telDisc = (d: DiscFilter) => data.leerlingen.filter((l) => (actief === 'alle' || l.actief === (actief === 'actief')) && (d === 'alle' || l.discipline === d)).length;

  // Bij sorteren op groep: kopjes per lesgroep.
  const blokken = useMemo(() => {
    if (sort !== 'groep') return [{ naam: '', leden: gefilterd }];
    const m = new Map<string, Leerling[]>();
    for (const l of gefilterd) {
      const g = l.lesgroep || 'Zonder lesgroep';
      m.set(g, [...(m.get(g) ?? []), l]);
    }
    return [...m.entries()].map(([naam, leden]) => ({ naam, leden }));
  }, [gefilterd, sort]);

  return (
    <>
      <Kop
        titel="Leerlingen"
        sub={`${gefilterd.length} van ${data.leerlingen.length}`}
        acties={<KopKnop label="Nieuwe leerling" onClick={() => ga('#nieuw')}><IcoPlus size={26} /></KopKnop>}
      />
      <div className="max-w-3xl mx-auto px-4 pt-3">
        <div className="relative">
          <IcoZoek className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={20} />
          <input
            type="search"
            value={zoek}
            onChange={(e) => setZoek(e.target.value)}
            placeholder="Zoek op naam, groep of boot"
            className="w-full min-h-[50px] rounded-xl border-2 border-muted bg-surface pl-11 pr-3 text-[16px] focus:border-accent focus:outline-none"
          />
        </div>
        <div className="mt-3 space-y-2">
          <Chips<DiscFilter>
            waarde={disc}
            onKies={zet<DiscFilter>('ll-disc', setDisc)}
            opties={[
              { waarde: 'alle', label: 'Alle', aantal: telDisc('alle') },
              { waarde: 'kielboot', label: 'Kielboot', aantal: telDisc('kielboot') },
              { waarde: 'zwaardboot', label: 'Zwaardboot', aantal: telDisc('zwaardboot') },
            ]}
          />
          <Chips<NivFilter>
            waarde={niv}
            onKies={zet<NivFilter>('ll-niv', setNiv)}
            opties={[
              { waarde: 'alle', label: 'Alle niveaus' },
              { waarde: '1', label: 'CWO I' },
              { waarde: '2', label: 'CWO II' },
              { waarde: '3', label: 'CWO III' },
              { waarde: 'eigen', label: 'Eigen' },
            ]}
          />
          <div className="grid grid-cols-3 gap-2">
            <Keuze aria-label="Lesgroep" value={groep} onChange={(e) => zet<string>('ll-groep', setGroep)(e.target.value)} className="text-[15px] !min-h-[44px] !pl-2.5 !pr-7 ">
              <option value="">Alle groepen</option>
              {groepen.map((g) => <option key={g}>{g}</option>)}
            </Keuze>
            <Keuze aria-label="Actief" value={actief} onChange={(e) => zet<ActiefFilter>('ll-actief', setActief)(e.target.value as ActiefFilter)} className="text-[15px] !min-h-[44px] !pl-2.5 !pr-7 ">
              <option value="actief">Actief</option>
              <option value="inactief">Inactief</option>
              <option value="alle">Iedereen</option>
            </Keuze>
            <Keuze aria-label="Sorteren" value={sort} onChange={(e) => zet<Sortering>('ll-sort', setSort)(e.target.value as Sortering)} className="text-[15px] !min-h-[44px] !pl-2.5 !pr-7 ">
              <option value="groep">Per groep</option>
              <option value="naam">Op naam</option>
              <option value="voortgang">Op voortgang</option>
            </Keuze>
          </div>
        </div>

        {gefilterd.length === 0 ? (
          <Kaart className="mt-4">
            <Leeg
              titel={data.leerlingen.length ? 'Geen leerlingen gevonden' : 'Nog geen leerlingen'}
              tekst={data.leerlingen.length ? 'Pas de filters of zoekterm aan.' : 'Voeg je eerste leerling toe.'}
              actie={<Knop variant="primair" onClick={() => ga('#nieuw')}><IcoPlus /> Leerling toevoegen</Knop>}
            />
          </Kaart>
        ) : (
          blokken.map((b) => (
            <div key={b.naam}>
              {b.naam && <h2 className="kopje mt-6 mb-1.5">{b.naam} <span className="font-sans text-[15px] font-semibold text-muted">{b.leden.length}</span></h2>}
              <Kaart vlak className={b.naam ? '' : 'mt-4'}>
                <div className="divide-y divide-line">
                  {b.leden.map((l) => <LeerlingRij key={l.id} l={l} />)}
                </div>
              </Kaart>
            </div>
          ))
        )}
        {delen && (
          <Kaart className="mt-5 p-2">
            <Knop variant="stil" className="w-full !justify-between" onClick={() => ga('#collegas')}>
              <span className="flex items-center gap-2"><IcoLeerlingen /> Lijsten van collega's bekijken</span>
              <IcoVerder size={18} className="text-muted" />
            </Knop>
          </Kaart>
        )}
        <div className="h-6" />
      </div>
    </>
  );
}
