import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { Kop } from '../components/gedeeld';
import { Invoer, Kaart, Keuze, Knop, Segment, Tekstvak, Veld, useUi } from '../components/ui';
import { IcoPrullenbak } from '../components/iconen';
import { ga } from '../lib/route';
import { leeftijd, volledigeNaam } from '../lib/util';
import type { Discipline, Leerling } from '../types';

type Formulier = Omit<Leerling, 'id' | 'aangemaakt' | 'bijgewerkt' | 'voortgang' | 'notities'>;

export function LeerlingFormulier({ id }: { id?: string }) {
  const store = useStore();
  const { data } = store;
  const { meld, bevestig } = useUi();
  const bestaand = id ? store.leerling(id) : undefined;

  const [f, setF] = useState<Formulier>(() => {
    if (bestaand) {
      const { id: _i, aangemaakt: _a, bijgewerkt: _b, voortgang: _v, notities: _n, ...rest } = bestaand;
      return rest;
    }
    const disc: Discipline = 'zwaardboot';
    return {
      voornaam: '', achternaam: '', discipline: disc,
      bootType: data.instellingen.boottypes[disc][0] ?? '',
      doelSjabloonId: data.sjablonen.find((s) => s.discipline === disc)?.id ?? '',
      lesgroep: '', actief: true,
    };
  });
  const [fout, setFout] = useState('');
  const zet = <K extends keyof Formulier>(k: K, v: Formulier[K]) => setF((o) => ({ ...o, [k]: v }));

  const sjablonen = data.sjablonen.filter((s) => s.discipline === f.discipline);
  const boottypes = data.instellingen.boottypes[f.discipline];
  const groepen = useMemo(() => [...new Set(data.leerlingen.map((l) => l.lesgroep).filter(Boolean))].sort(), [data.leerlingen]);
  const [andereBoot, setAndereBoot] = useState(!!f.bootType && !boottypes.includes(f.bootType));

  const wisselDiscipline = (d: Discipline) => {
    setF((o) => ({
      ...o,
      discipline: d,
      bootType: data.instellingen.boottypes[d][0] ?? '',
      doelSjabloonId:
        data.sjablonen.find((s) => s.discipline === d && s.niveau === store.sjabloon(o.doelSjabloonId)?.niveau)?.id ??
        data.sjablonen.find((s) => s.discipline === d)?.id ?? '',
    }));
    setAndereBoot(false);
  };

  const opslaan = () => {
    if (!f.voornaam.trim()) return setFout('Vul een voornaam in.');
    if (!f.doelSjabloonId) return setFout('Kies een doeldiploma.');
    const schoon: Formulier = {
      ...f,
      voornaam: f.voornaam.trim(),
      achternaam: f.achternaam.trim(),
      lesgroep: f.lesgroep.trim(),
    };
    if (bestaand) {
      store.wijzigLeerling(bestaand.id, schoon);
      meld('Gegevens opgeslagen');
      ga({ pagina: 'leerling', id: bestaand.id });
    } else {
      const nieuwId = store.voegLeerlingToe(schoon);
      meld(`${schoon.voornaam} toegevoegd`);
      history.replaceState(null, '', '#leerlingen');
      ga({ pagina: 'leerling', id: nieuwId });
    }
  };

  const verwijder = async () => {
    if (!bestaand) return;
    const ok = await bevestig(`${volledigeNaam(bestaand)} verwijderen?`, {
      tekst: 'Alle beoordelingen en notities van deze leerling worden verwijderd. Tip: zet de leerling liever op inactief om de geschiedenis te bewaren.',
      ja: 'Verwijderen',
      gevaar: true,
    });
    if (!ok) return;
    store.verwijderLeerling(bestaand.id);
    meld('Leerling verwijderd', { label: 'Ongedaan maken', doe: store.maakOngedaan });
    ga('#leerlingen');
  };

  const jaar = leeftijd(f.geboortedatum);

  return (
    <>
      <Kop titel={bestaand ? 'Gegevens bewerken' : 'Nieuwe leerling'} terugNaar={bestaand ? `#leerling-${bestaand.id}` : '#leerlingen'} />
      <form
        className="max-w-3xl mx-auto px-4 pt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          opslaan();
        }}
      >
        <Kaart className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Veld label="Voornaam *">
              <Invoer value={f.voornaam} onChange={(e) => zet('voornaam', e.target.value)} autoComplete="off" autoFocus={!bestaand} />
            </Veld>
            <Veld label="Achternaam">
              <Invoer value={f.achternaam} onChange={(e) => zet('achternaam', e.target.value)} autoComplete="off" />
            </Veld>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Veld label="Geboortedatum" hint={jaar !== undefined ? `${jaar} jaar` : undefined}>
              <Invoer type="date" value={f.geboortedatum ?? ''} onChange={(e) => zet('geboortedatum', e.target.value || undefined)} />
            </Veld>
            <Veld label="Leeftijdsgroep" hint="Optioneel, anders automatisch">
              <Invoer value={f.leeftijdsgroep ?? ''} onChange={(e) => zet('leeftijdsgroep', e.target.value || undefined)} placeholder="Bijv. 8–11 jaar" />
            </Veld>
          </div>
        </Kaart>

        <Kaart className="p-4 space-y-4">
          <Veld label="Bootcategorie">
            <Segment<Discipline>
              waarde={f.discipline}
              onKies={wisselDiscipline}
              opties={[
                { waarde: 'zwaardboot', label: 'Zwaardboot' },
                { waarde: 'kielboot', label: 'Kielboot' },
              ]}
            />
          </Veld>
          <div className="grid grid-cols-2 gap-3">
            <Veld label="Boottype">
              {andereBoot ? (
                <Invoer value={f.bootType} onChange={(e) => zet('bootType', e.target.value)} placeholder="Boottype" autoFocus />
              ) : (
                <Keuze
                  value={f.bootType}
                  onChange={(e) => {
                    if (e.target.value === '__anders') {
                      setAndereBoot(true);
                      zet('bootType', '');
                    } else zet('bootType', e.target.value);
                  }}
                >
                  {boottypes.map((b) => <option key={b}>{b}</option>)}
                  <option value="__anders">Anders…</option>
                </Keuze>
              )}
            </Veld>
            <Veld label="Doeldiploma *">
              <Keuze value={f.doelSjabloonId} onChange={(e) => zet('doelSjabloonId', e.target.value)}>
                {sjablonen.length === 0 && <option value="">Geen sjablonen</option>}
                {sjablonen.map((s) => <option key={s.id} value={s.id}>{s.naam}</option>)}
              </Keuze>
            </Veld>
          </div>
          <Veld label="Lesgroep / week" hint="Bijv. Zeilweek 1 · Optimist of Dinsdagavond Valk">
            <Invoer list="groepen" value={f.lesgroep} onChange={(e) => zet('lesgroep', e.target.value)} autoComplete="off" />
            <datalist id="groepen">{groepen.map((g) => <option key={g} value={g} />)}</datalist>
          </Veld>
          <label className="flex items-center justify-between gap-3 min-h-[48px]">
            <span>
              <span className="block font-semibold text-sm">Actief</span>
              <span className="block text-xs text-muted">Inactieve leerlingen verdwijnen uit de standaardlijsten</span>
            </span>
            <input type="checkbox" className="schakelaar" checked={f.actief} onChange={(e) => zet('actief', e.target.checked)} />
          </label>
        </Kaart>

        <Kaart className="p-4 space-y-4">
          <h2 className="kopje">Bijzonderheden</h2>
          <Veld label="Zwemdiploma">
            <Invoer value={f.zwemdiploma ?? ''} onChange={(e) => zet('zwemdiploma', e.target.value || undefined)} placeholder="Bijv. A, B en C" />
          </Veld>
          <Veld label="Medische aandachtspunten" hint="Zichtbaar als rode stip in de lijst">
            <Tekstvak rows={2} value={f.medisch ?? ''} onChange={(e) => zet('medisch', e.target.value || undefined)} placeholder="Bijv. astma, allergie, medicatie" />
          </Veld>
          <Veld label="Overige opmerkingen">
            <Tekstvak rows={2} value={f.bijzonderheden ?? ''} onChange={(e) => zet('bijzonderheden', e.target.value || undefined)} />
          </Veld>
        </Kaart>

        <Kaart className="p-4 space-y-4">
          <h2 className="kopje">Contact (ouder of cursist)</h2>
          <Veld label="Naam">
            <Invoer value={f.contactNaam ?? ''} onChange={(e) => zet('contactNaam', e.target.value || undefined)} autoComplete="off" />
          </Veld>
          <div className="grid grid-cols-2 gap-3">
            <Veld label="Telefoon">
              <Invoer type="tel" value={f.contactTelefoon ?? ''} onChange={(e) => zet('contactTelefoon', e.target.value || undefined)} autoComplete="off" />
            </Veld>
            <Veld label="E-mail">
              <Invoer type="email" value={f.contactEmail ?? ''} onChange={(e) => zet('contactEmail', e.target.value || undefined)} autoComplete="off" />
            </Veld>
          </div>
        </Kaart>

        {fout && <p className="text-red-600 font-semibold px-1" role="alert">{fout}</p>}

        <div className="flex gap-2 sticky bottom-[calc(76px+env(safe-area-inset-bottom))] bg-bg/90 backdrop-blur py-3 -mx-4 px-4">
          {bestaand && (
            <Knop variant="secundair" onClick={verwijder} aria-label="Leerling verwijderen" className="!px-3 text-red-600">
              <IcoPrullenbak />
            </Knop>
          )}
          <Knop variant="primair" type="submit" className="flex-1">
            {bestaand ? 'Opslaan' : 'Leerling toevoegen'}
          </Knop>
        </div>
      </form>
    </>
  );
}
