import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from '../data/store';
import type { Collega, GedeeldeLeerling } from '../data/delen';
import { Kop, NotitieKaart, VoortgangRij } from '../components/gedeeld';
import { Balk, Blad, Cijfer, Kaart, Knop, Leeg, SectieKop, Zeil } from '../components/ui';
import { berekenVoortgang } from '../lib/voortgang';
import { volledigeNaam } from '../lib/util';
import { ga } from '../lib/route';
import type { DiplomaSjabloon, Leerling } from '../types';

// Alleen-lezen weergave van de lijsten die collega's met je delen (stap 1).

type Laden = { stand: 'laden' } | { stand: 'klaar'; lijsten: Collega[] } | { stand: 'traag' } | { stand: 'fout'; tekst: string };

function alsLeerling(g: GedeeldeLeerling): Leerling {
  return { ...g, notities: g.notities ?? [], voortgang: g.voortgang ?? {}, aangemaakt: g.bijgewerkt };
}

export function Collegas() {
  const store = useStore();
  const [laden, setLaden] = useState<Laden>({ stand: 'laden' });
  const [open, setOpen] = useState<{ collega: Collega; leerling: GedeeldeLeerling } | null>(null);

  const haal = useCallback(() => {
    let klaar = false;
    setLaden({ stand: 'laden' });
    const t = setTimeout(() => !klaar && setLaden({ stand: 'traag' }), 10000);
    store
      .collegas()
      .then((lijsten) => {
        klaar = true;
        clearTimeout(t);
        if (lijsten === null) setLaden({ stand: 'fout', tekst: 'Delen werkt alleen als je de app in Claude opent en bent ingelogd.' });
        else setLaden({ stand: 'klaar', lijsten });
      })
      .catch((e) => {
        klaar = true;
        clearTimeout(t);
        setLaden({ stand: 'fout', tekst: (e as { message?: string })?.message ?? String(e) });
      });
    // store.collegas verandert bij elke render; alleen bij openen en "Vernieuwen" ophalen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(haal, [haal]);

  return (
    <>
      <Kop
        titel="Lijsten van collega's"
        sub="Alleen bekijken"
        terugNaar="#leerlingen"
      />
      <div className="max-w-3xl mx-auto px-4 pt-3 pb-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-muted">Wat collega's met je delen. Je kunt hier niets wijzigen.</p>
          <Knop klein variant="stil" onClick={haal} disabled={laden.stand === 'laden'}>Vernieuwen</Knop>
        </div>
        {laden.stand === 'laden' && <p className="text-muted text-center py-10">Lijsten ophalen…</p>}
        {laden.stand === 'traag' && (
          <Kaart className="mt-2">
            <Leeg titel="De gedeelde lijsten zijn nog niet bereikbaar" tekst="Controleer je internetverbinding en probeer het opnieuw." actie={<Knop onClick={haal}>Opnieuw proberen</Knop>} />
          </Kaart>
        )}
        {laden.stand === 'fout' && (
          <Kaart className="mt-2">
            <Leeg titel="Ophalen lukte niet" tekst={laden.tekst} actie={<Knop onClick={haal}>Opnieuw proberen</Knop>} />
          </Kaart>
        )}
        {laden.stand === 'klaar' && laden.lijsten.length === 0 && (
          <Kaart className="mt-2">
            <Leeg
              titel="Nog geen gedeelde lijsten"
              tekst="Zodra een collega in deze app 'Mijn lijst delen' aanzet en jou heeft uitgenodigd, verschijnt de lijst hier."
              actie={<Knop onClick={() => ga('#instellingen')}>Naar delen-instellingen</Knop>}
            />
          </Kaart>
        )}
        {laden.stand === 'klaar' &&
          laden.lijsten.map((c) => <CollegaBlok key={c.id} c={c} eigen={store.data.sjablonen} onOpen={(l) => setOpen({ collega: c, leerling: l })} />)}
      </div>

      {open && (
        <LeerlingDetail
          collega={open.collega}
          g={open.leerling}
          eigen={store.data.sjablonen}
          drempel={store.data.instellingen.bijnaKlaarDrempel}
          onSluit={() => setOpen(null)}
        />
      )}
    </>
  );
}

function sjabloonZoeker(c: Collega, eigen: DiplomaSjabloon[]) {
  const m = new Map<string, DiplomaSjabloon>();
  for (const s of eigen) m.set(s.id, s);
  for (const s of c.profiel.sjablonen ?? []) m.set(s.id, s); // die van de collega gaan voor
  return (id: string) => m.get(id);
}

function CollegaBlok({ c, eigen, onOpen }: { c: Collega; eigen: DiplomaSjabloon[]; onOpen: (l: GedeeldeLeerling) => void }) {
  const { data } = useStore();
  const sj = useMemo(() => sjabloonZoeker(c, eigen), [c, eigen]);
  const groepen = useMemo(() => {
    const m = new Map<string, GedeeldeLeerling[]>();
    const actief = c.leerlingen.filter((l) => l.actief !== false);
    actief.sort((a, b) => (a.lesgroep || '~').localeCompare(b.lesgroep || '~', 'nl') || volledigeNaam(a).localeCompare(volledigeNaam(b), 'nl'));
    for (const l of actief) {
      const g = l.lesgroep || 'Zonder lesgroep';
      m.set(g, [...(m.get(g) ?? []), l]);
    }
    return [...m.entries()];
  }, [c.leerlingen]);
  const naam = c.profiel.naam?.trim() || 'Collega';
  const inactief = c.leerlingen.filter((l) => l.actief === false).length;

  return (
    <section className="mt-4">
      <SectieKop>
        {naam}
        {c.profiel.zeilschool ? ` · ${c.profiel.zeilschool}` : ''}
      </SectieKop>
      {groepen.length === 0 ? (
        <Kaart><Leeg titel="Geen actieve leerlingen in deze lijst" /></Kaart>
      ) : (
        groepen.map(([groep, leden]) => (
          <div key={groep}>
            <h3 className="text-[16px] font-bold mt-4 mb-1.5">{groep} · {leden.length}</h3>
            <Kaart vlak>
              <div className="divide-y divide-line">
                {leden.map((l) => {
                  const s = sj(l.doelSjabloonId);
                  const v = berekenVoortgang(alsLeerling(l), s, data.instellingen.bijnaKlaarDrempel);
                  return (
                    <VoortgangRij key={l.id} naam={volledigeNaam(l)} sub={`${s?.naam ?? 'Onbekend diploma'} · ${l.bootType}`} v={v} onClick={() => onOpen(l)} />
                  );
                })}
              </div>
            </Kaart>
          </div>
        ))
      )}
      {inactief > 0 && <p className="text-xs text-muted mt-2 px-1">{inactief} inactieve leerling{inactief === 1 ? '' : 'en'} niet getoond.</p>}
    </section>
  );
}

function LeerlingDetail({
  collega, g, eigen, drempel, onSluit,
}: { collega: Collega; g: GedeeldeLeerling; eigen: DiplomaSjabloon[]; drempel: number; onSluit: () => void }) {
  const sj = sjabloonZoeker(collega, eigen)(g.doelSjabloonId);
  const v = berekenVoortgang(alsLeerling(g), sj, drempel);
  const notities = [...(g.notities ?? [])].sort((a, b) => b.datum.localeCompare(a.datum) || b.aangemaakt.localeCompare(a.aangemaakt));
  return (
    <Blad open onSluit={onSluit} titel={volledigeNaam(g)}>
      <div className="flex items-center gap-4">
        <Zeil beheerst={v.pctBeheerst} oefenen={v.pctOefenen} size={64} />
        <Cijfer pct={v.pctBeheerst} className="text-[56px]" />
        <div className="min-w-0">
          <p className="font-bold">{sj?.naam ?? 'Onbekend diploma'}</p>
          <p className="text-sm text-muted">{[g.lesgroep, g.bootType, g.leeftijdsgroep].filter(Boolean).join(' · ')}</p>
          <p className="text-sm mt-1">{v.advies.titel}</p>
        </div>
      </div>

      {v.categorieen.length > 0 && (
        <div className="mt-5 space-y-3">
          {v.categorieen.map((c) => (
            <div key={c.categorie.id}>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">{c.categorie.naam}</span>
                <span className="tabular-nums text-muted">{c.pctBeheerst}%</span>
              </div>
              <Balk beheerst={c.pctBeheerst} oefenen={c.pctOefenen} />
            </div>
          ))}
        </div>
      )}

      {v.advies.open.length > 0 && (
        <div className="mt-5">
          <p className="text-sm font-bold mb-1">Nog te doen (verplicht)</p>
          <ul className="text-sm list-disc pl-5 space-y-0.5">
            {v.advies.open.slice(0, 12).map((o) => <li key={o.categorie + o.naam}>{o.naam}</li>)}
          </ul>
          {v.advies.open.length > 12 && <p className="text-xs text-muted mt-1">en nog {v.advies.open.length - 12}…</p>}
        </div>
      )}

      {g.behaald && g.behaald.length > 0 && (
        <p className="mt-4 text-sm"><b>Behaald:</b> {g.behaald.map((b) => b.naam).join(', ')}</p>
      )}

      <p className="text-sm font-bold mt-5 mb-1">Lesnotities</p>
      {notities.length === 0 ? (
        <p className="text-sm text-muted">Nog geen notities.</p>
      ) : (
        <Kaart className="divide-y divide-line -mx-1">
          {notities.map((n) => <NotitieKaart key={n.id} n={n} />)}
        </Kaart>
      )}
      <p className="text-xs text-muted mt-4">Gedeeld door {collega.profiel.naam?.trim() || 'een collega'}. Je kunt deze lijst alleen bekijken.</p>
    </Blad>
  );
}
