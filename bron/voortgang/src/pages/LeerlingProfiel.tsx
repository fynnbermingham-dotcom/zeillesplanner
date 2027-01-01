import { useState } from 'react';
import { useStore } from '../data/store';
import { Kop, KopKnop, NotitieBlad, NotitieKaart } from '../components/gedeeld';
import { Balk, Cijfer, Kaart, Keuze, Knop, Leeg, SectieKop, StatusIcoon, StatusKiezer, StatusLabel, Segment, Zeil, useUi, STATUS_KLEUR } from '../components/ui';
import { IcoDelen, IcoDiploma, IcoKopie, IcoLetOp, IcoNotitie, IcoOmhoog, IcoOmlaag, IcoPotlood, IcoPrinter, IcoTelefoon } from '../components/iconen';
import { ADVIES_STIJL, berekenVoortgang, statusVan } from '../lib/voortgang';
import { STATUS_INFO, cx, formatDatum, leeftijd, leeftijdsgroep, lokaleDatum, volledigeNaam } from '../lib/util';
import { deel, kopieer, tekstSamenvatting } from '../lib/export';
import { ga } from '../lib/route';
import { voorkeur, zetVoorkeur } from '../lib/voorkeur';
import type { Leerling, VoortgangStatus } from '../types';

type Tab = 'overzicht' | 'beoordelen' | 'logboek' | 'gegevens';

export function LeerlingProfiel({ id }: { id: string }) {
  const store = useStore();
  const l = store.leerling(id);
  const [tab, setTab] = useState<Tab>(voorkeur('profiel-tab', 'overzicht') as Tab);
  const [notitieOpen, setNotitieOpen] = useState(false);

  if (!l) {
    return (
      <>
        <Kop titel="Leerling" terugNaar="#leerlingen" />
        <Leeg titel="Leerling niet gevonden" actie={<Knop onClick={() => ga('#leerlingen')}>Naar leerlingen</Knop>} />
      </>
    );
  }
  const sj = store.sjabloon(l.doelSjabloonId);
  const v = berekenVoortgang(l, sj, store.data.instellingen.bijnaKlaarDrempel);
  const kiesTab = (t: Tab) => {
    zetVoorkeur('profiel-tab', t);
    setTab(t);
  };

  return (
    <>
      <Kop
        doorlopend
        titel={volledigeNaam(l)}
        sub={`${sj?.naam ?? 'Geen doeldiploma'} · ${l.bootType}${l.lesgroep ? ` · ${l.lesgroep}` : ''}`}
        terugNaar="#leerlingen"
        acties={
          <>
            <KopKnop label="Lesnotitie" onClick={() => setNotitieOpen(true)}><IcoNotitie /></KopKnop>
            <KopKnop label="Gegevens bewerken" onClick={() => ga({ pagina: 'bewerk', id: l.id })}><IcoPotlood /></KopKnop>
          </>
        }
      />
      <div className="bg-kop text-kopInk border-b-2 border-rand">
        <div className="max-w-3xl mx-auto px-4 pb-2 pt-1 flex items-center gap-x-3 gap-y-1 flex-wrap">
          <Zeil beheerst={v.pctBeheerst} oefenen={v.pctOefenen} size={78} />
          <Cijfer pct={v.pctBeheerst} className="text-[68px]" />
          <div className="contents sm:block sm:flex-1">
            <span className={cx('inline-block text-[13px] font-bold rounded-lg px-2 py-0.5 mb-1', ADVIES_STIJL[v.advies.niveau].kleur)}>
              {ADVIES_STIJL[v.advies.niveau].label}
            </span>
            <p className="basis-full text-[15px] leading-snug">{v.advies.tekst}</p>
          </div>
        </div>
        {l.medisch && (
          <div className="max-w-3xl mx-auto px-4 pb-3">
            <div className="flex items-start gap-2 rounded-xl bg-red-600 text-white px-3 py-2 text-[14px] font-semibold">
              <IcoLetOp size={18} className="shrink-0 mt-0.5" /> {l.medisch}
            </div>
          </div>
        )}
        <div className="max-w-3xl mx-auto px-2 flex">
          {(['overzicht', 'beoordelen', 'logboek', 'gegevens'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => kiesTab(t)}
              className={cx(
                'flex-1 min-h-[48px] text-[15px] font-bold capitalize border-b-4 transition',
                tab === t ? 'border-kopInk' : 'border-transparent',
              )}
            >
              {t === 'logboek' ? `Logboek${l.notities.length ? ` (${l.notities.length})` : ''}` : t}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 pb-8">
        {tab === 'overzicht' && <Overzicht l={l} />}
        {tab === 'beoordelen' && <Beoordelen l={l} />}
        {tab === 'logboek' && (
          <>
            <div className="pt-4">
              <Knop variant="primair" className="w-full" onClick={() => setNotitieOpen(true)}>
                <IcoNotitie /> Nieuwe lesnotitie
              </Knop>
            </div>
            {l.notities.length === 0 ? (
              <Leeg titel="Nog geen notities" tekst="Leg na de les kort vast wat goed ging en wat aandacht nodig heeft." />
            ) : (
              <Kaart vlak className="mt-4 divide-y divide-line overflow-hidden">
                {[...l.notities]
                  .sort((a, b) => (b.datum + b.aangemaakt).localeCompare(a.datum + a.aangemaakt))
                  .map((n) => (
                    <NotitieKaart
                      key={n.id}
                      n={n}
                      onVerwijder={() => store.verwijderNotitie(l.id, n.id)}
                    />
                  ))}
              </Kaart>
            )}
          </>
        )}
        {tab === 'gegevens' && <Gegevens l={l} />}
      </div>
      <NotitieBlad open={notitieOpen} onSluit={() => setNotitieOpen(false)} leerlingIds={[l.id]} />
    </>
  );
}

// ---------- Overzicht ----------

function Overzicht({ l }: { l: Leerling }) {
  const store = useStore();
  const { data } = store;
  const { meld, bevestig } = useUi();
  const sj = store.sjabloon(l.doelSjabloonId);
  const v = berekenVoortgang(l, sj, data.instellingen.bijnaKlaarDrempel);
  const sjablonen = data.sjablonen.filter((s) => s.discipline === l.discipline);

  const volgende = sj && sj.niveau !== 'eigen'
    ? data.sjablonen.find((s) => s.discipline === sj.discipline && (s.lijn ?? '') === (sj.lijn ?? '') && s.niveau === (sj.niveau as number) + 1)
    : undefined;

  const reikUit = async () => {
    if (!sj) return;
    const ok = await bevestig(`${sj.naam} uitreiken aan ${l.voornaam}?`, {
      tekst: volgende
        ? `Het diploma wordt vastgelegd en het doel wordt ${volgende.naam}. De beoordelingen van ${sj.naam} blijven bewaard.`
        : 'Het diploma wordt vastgelegd bij de leerling.',
      ja: 'Uitreiken',
    });
    if (!ok) return;
    const behaald = [...(l.behaald ?? []), { sjabloonId: sj.id, naam: sj.naam, datum: lokaleDatum() }];
    store.wijzigLeerling(l.id, { behaald, ...(volgende ? { doelSjabloonId: volgende.id } : {}) });
    store.voegNotitieToe([l.id], { datum: lokaleDatum(), tekst: `Diploma ${sj.naam} behaald!`, bootType: l.bootType });
    meld(`Gefeliciteerd! ${sj.naam} vastgelegd`);
  };

  const samenvatting = () => tekstSamenvatting(l, sj, data);

  return (
    <>
      <div className="grid grid-cols-3 gap-2 pt-4">
        <Knop klein className="flex-col !gap-0.5 !min-h-[64px]" onClick={() => ga({ pagina: 'rapport', id: l.id })}>
          <IcoPrinter size={20} /> <span className="text-[14px]">Rapport</span>
        </Knop>
        <Knop klein className="flex-col !gap-0.5 !min-h-[64px]" onClick={async () => meld((await kopieer(samenvatting())) ? 'Samenvatting gekopieerd' : 'Kopiëren lukte niet')}>
          <IcoKopie size={20} /> <span className="text-[14px]">Kopieer</span>
        </Knop>
        <Knop
          klein
          className="flex-col !gap-0.5 !min-h-[64px]"
          onClick={async () => {
            if (!(await deel(`Voortgang ${volledigeNaam(l)}`, samenvatting()))) {
              meld((await kopieer(samenvatting())) ? 'Delen niet beschikbaar: samenvatting gekopieerd' : 'Delen lukte niet');
            }
          }}
        >
          <IcoDelen size={20} /> <span className="text-[14px]">Delen</span>
        </Knop>
      </div>

      {v.advies.niveau === 'diploma' && (
        <Kaart className="mt-4 p-4 border-st2 border-2">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-xl bg-st2 text-white grid place-items-center shrink-0"><IcoDiploma /></span>
            <div className="flex-1">
              <p className="font-bold">Alle verplichte onderdelen beheerst</p>
              <p className="text-sm text-muted">Leg het diploma vast{volgende ? ` en ga door naar ${volgende.naam}` : ''}.</p>
            </div>
          </div>
          <Knop variant="primair" className="w-full mt-3" onClick={reikUit}>{sj?.naam} uitreiken</Knop>
        </Kaart>
      )}

      <SectieKop>Voortgang per onderdeel</SectieKop>
      <Kaart className="p-4 space-y-3.5">
        {v.categorieen.map((c) => (
          <div key={c.categorie.id}>
            <div className="flex justify-between text-[14px] mb-1">
              <span className="font-semibold">{c.categorie.naam}</span>
              <span className="tabular-nums text-muted"><b className="text-ink">{c.per[2] + c.per[3]}</b>/{c.totaal}</span>
            </div>
            <Balk beheerst={c.pctBeheerst} oefenen={c.pctOefenen} />
          </div>
        ))}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted pt-1">
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-st2" /> Beheerst</span>
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-st1" /> In ontwikkeling</span>
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-sm bg-st0/40" /> Nog niet geoefend</span>
        </div>
      </Kaart>

      {v.aandacht.length > 0 && (
        <>
          <SectieKop>Aandachtspunten volgende les</SectieKop>
          <div className="flex flex-wrap gap-1.5">
            {v.aandacht.slice(0, 14).map((a) => (
              <span key={a.naam} className={cx('inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[14px] font-semibold', a.status === 1 ? STATUS_KLEUR[1] : 'border-line bg-surface')}>
                {a.status === 1 && <StatusIcoon status={1} size={12} />}
                {a.naam}
              </span>
            ))}
            {v.aandacht.length > 14 && <span className="text-sm text-muted self-center">+{v.aandacht.length - 14}</span>}
          </div>
        </>
      )}

      {v.sterk.length > 0 && (
        <>
          <SectieKop>Beheerst</SectieKop>
          <div className="flex flex-wrap gap-1.5">
            {v.sterk.map((s) => (
              <span key={s.naam} className={cx('inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[14px] font-semibold', STATUS_KLEUR[s.status])}>
                <StatusIcoon status={s.status} size={12} /> {s.naam}
              </span>
            ))}
          </div>
        </>
      )}

      <SectieKop>Doeldiploma</SectieKop>
      <Keuze value={l.doelSjabloonId} onChange={(e) => store.wijzigLeerling(l.id, { doelSjabloonId: e.target.value })} aria-label="Doeldiploma">
        {sjablonen.map((s) => <option key={s.id} value={s.id}>{s.naam}</option>)}
      </Keuze>
      <p className="text-xs text-muted mt-1 px-1">Beoordelingen per diploma blijven bewaard als je wisselt.</p>

      {(l.behaald?.length ?? 0) > 0 && (
        <>
          <SectieKop>Behaalde diploma's</SectieKop>
          <Kaart vlak className="divide-y divide-line">
            {l.behaald!.map((b, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <IcoDiploma className="text-st2" />
                <span className="font-semibold flex-1">{b.naam}</span>
                <span className="text-sm text-muted">{formatDatum(b.datum)}</span>
              </div>
            ))}
          </Kaart>
        </>
      )}
    </>
  );
}

// ---------- Beoordelen ----------

function Beoordelen({ l }: { l: Leerling }) {
  const store = useStore();
  const { meld } = useUi();
  const sj = store.sjabloon(l.doelSjabloonId);
  const [filter, setFilter] = useState<'alles' | 'open'>(voorkeur('beoordeel-filter', 'alles') as 'alles' | 'open');
  const [dicht, setDicht] = useState<Set<string>>(new Set());

  if (!sj) return <Leeg titel="Geen doeldiploma" tekst="Kies eerst een doeldiploma in het overzicht." />;

  const zet = (onderdeelId: string, naam: string, s: VoortgangStatus) => {
    store.zetStatus([l.id], onderdeelId, s, `${naam}: ${STATUS_INFO[s].kort}`);
  };

  const allesBeheerst = (catId: string) => {
    const c = sj.categorieen.find((x) => x.id === catId)!;
    const w: Record<string, VoortgangStatus> = {};
    c.onderdelen.forEach((o) => {
      if (statusVan(l, o.id) < 2) w[o.id] = 2;
    });
    store.zetStatussen(l.id, w, `${c.naam}: alles beheerst`);
    meld(`${c.naam}: alles op beheerst`, { label: 'Ongedaan maken', doe: store.maakOngedaan });
  };

  return (
    <>
      <div className="pt-4">
        <Segment<'alles' | 'open'>
          waarde={filter}
          onKies={(f) => {
            zetVoorkeur('beoordeel-filter', f);
            setFilter(f);
          }}
          opties={[
            { waarde: 'alles', label: 'Alle onderdelen' },
            { waarde: 'open', label: 'Nog niet beheerst' },
          ]}
        />
      </div>
      {sj.categorieen.map((c) => {
        const onderdelen = c.onderdelen.filter((o) => filter === 'alles' || statusVan(l, o.id) < 2);
        const isDicht = dicht.has(c.id);
        const klaar = c.onderdelen.filter((o) => statusVan(l, o.id) >= 2).length;
        return (
          <section key={c.id} className="mt-4">
            <button
              type="button"
              className="w-full flex items-center justify-between gap-3 min-h-[44px]"
              onClick={() => setDicht((d) => {
                const n = new Set(d);
                if (n.has(c.id)) n.delete(c.id);
                else n.add(c.id);
                return n;
              })}
              aria-expanded={!isDicht}
            >
              <span className="text-left">
                <span className="block kopje">{c.naam}</span>
                <span className="text-[14px] text-muted">{klaar} van {c.onderdelen.length} beheerst</span>
              </span>
              {isDicht ? <IcoOmlaag /> : <IcoOmhoog />}
            </button>
            {!isDicht && (
              <Kaart vlak className="divide-y divide-line overflow-hidden mt-1">
                {onderdelen.length === 0 && <p className="px-4 py-3 text-sm text-muted">Alles in deze categorie is beheerst.</p>}
                {onderdelen.map((o) => {
                  const st = statusVan(l, o.id);
                  const datum = l.voortgang[o.id]?.bijgewerkt;
                  return (
                    <div key={o.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[15px] leading-snug">
                            {o.naam}
                            {!o.verplicht && <span className="ml-1.5 text-[12px] font-bold text-muted border border-line rounded px-1 py-px align-middle">aanvullend</span>}
                          </p>
                          {o.omschrijving && <p className="text-[14px] text-muted leading-snug">{o.omschrijving}</p>}
                        </div>
                        {datum && <span className="text-[14px] text-muted shrink-0 pt-0.5">{formatDatum(lokaleDatum(new Date(datum))).replace(/ \d{4}$/, '')}</span>}
                      </div>
                      <StatusKiezer compact waarde={st} onKies={(s) => zet(o.id, o.naam, s)} />
                    </div>
                  );
                })}
                {onderdelen.length > 0 && c.onderdelen.some((o) => statusVan(l, o.id) < 2) && (
                  <div className="px-4 py-2 bg-sunk/50">
                    <Knop variant="stil" klein onClick={() => allesBeheerst(c.id)}>Alles in deze categorie op beheerst</Knop>
                  </div>
                )}
              </Kaart>
            )}
          </section>
        );
      })}
      <p className="text-xs text-muted mt-6 px-1 flex flex-wrap gap-2 items-center">
        Uitleg: {([0, 1, 2, 3] as VoortgangStatus[]).map((s) => <span key={s} className="inline-flex items-center gap-1"><StatusLabel status={s} klein /> {STATUS_INFO[s].uitleg.toLowerCase()}</span>)}
      </p>
    </>
  );
}

// ---------- Gegevens ----------

function Gegevens({ l }: { l: Leerling }) {
  const jaar = leeftijd(l.geboortedatum);
  const rijen: [string, React.ReactNode][] = [
    ['Geboortedatum', l.geboortedatum ? `${formatDatum(l.geboortedatum)}${jaar !== undefined ? ` (${jaar} jaar)` : ''}` : ''],
    ['Leeftijdsgroep', leeftijdsgroep(l)],
    ['Bootcategorie', l.discipline === 'kielboot' ? 'Kielboot' : 'Zwaardboot'],
    ['Boottype', l.bootType],
    ['Lesgroep', l.lesgroep],
    ['Status', l.actief ? 'Actief' : 'Inactief'],
    ['Zwemdiploma', l.zwemdiploma],
    ['Medisch', l.medisch && <span className="text-red-700 [html.donker_&]:text-red-400 font-semibold">{l.medisch}</span>],
    ['Bijzonderheden', l.bijzonderheden],
    ['Contact', l.contactNaam],
    ['Telefoon', l.contactTelefoon && (
      <a href={`tel:${l.contactTelefoon.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 text-ink font-semibold underline">
        <IcoTelefoon size={16} /> {l.contactTelefoon}
      </a>
    )],
    ['E-mail', l.contactEmail && <a href={`mailto:${l.contactEmail}`} className="text-ink font-semibold underline break-all">{l.contactEmail}</a>],
  ];
  return (
    <>
      <Kaart vlak className="mt-4 divide-y divide-line">
        {rijen.filter(([, w]) => w).map(([k, w]) => (
          <div key={k} className="flex gap-3 px-4 py-3">
            <span className="w-32 shrink-0 text-[14px] text-muted">{k}</span>
            <span className="flex-1 text-[15px] whitespace-pre-wrap">{w}</span>
          </div>
        ))}
      </Kaart>
      <Knop className="w-full mt-4" onClick={() => ga({ pagina: 'bewerk', id: l.id })}><IcoPotlood /> Gegevens bewerken</Knop>
    </>
  );
}
