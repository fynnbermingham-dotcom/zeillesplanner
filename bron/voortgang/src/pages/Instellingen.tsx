import { useMemo, useRef, useState } from 'react';
import { useStore } from '../data/store';
import { Kop } from '../components/gedeeld';
import { Blad, Invoer, Kaart, Knop, SectieKop, Segment, Tekstvak, Veld, useUi } from '../components/ui';
import { IcoDelen, IcoDownload, IcoKopie, IcoLeerlingen, IcoPrinter, IcoSluit, IcoUpload, IcoVerder } from '../components/iconen';
import { bestandsnaam, detailCsv, downloadBestand, kopieer, naarJson, notitiesCsv, overzichtCsv } from '../lib/export';
import { ga } from '../lib/route';
import { formatDatum, volledigeNaam } from '../lib/util';
import { collegaBestandHtml } from '../lib/collegaBestand';
import type { Discipline, Leerling, ThemaKeuze } from '../types';

export function Instellingen() {
  const store = useStore();
  const { data } = store;
  const { meld, bevestig } = useUi();
  const bestandRef = useRef<HTMLInputElement>(null);
  const [importTekst, setImportTekst] = useState<string | null>(null);
  const [plakOpen, setPlakOpen] = useState(false);
  const [plak, setPlak] = useState('');
  const ins = data.instellingen;

  const download = async (naam: string, inhoud: string, mime: string) => {
    const ok = await downloadBestand(naam, inhoud, mime);
    if (ok) meld(`${naam} opgeslagen`);
    else if (await kopieer(inhoud)) meld('Downloaden niet beschikbaar: inhoud gekopieerd naar klembord');
    else meld('Downloaden lukte niet');
  };

  const importeer = (tekst: string, modus: 'vervangen' | 'samenvoegen') => {
    try {
      const r = store.importeer(JSON.parse(tekst), modus);
      meld(`${r.leerlingen} leerlingen geïmporteerd`, { label: 'Ongedaan maken', doe: store.maakOngedaan });
      setImportTekst(null);
      setPlakOpen(false);
      setPlak('');
    } catch (e) {
      meld(e instanceof SyntaxError ? 'Dit is geen geldig JSON-bestand' : (e as Error).message);
    }
  };

  const syncTekst = {
    uit: ins && store.opslagWerkt ? 'Opgeslagen op dit apparaat. Werkt volledig offline.' : 'Let op: opslaan op dit apparaat lukt niet (privémodus?). Maak een back-up.',
    verbinden: 'Verbinden met je Claude-opslag…',
    actief: 'Opgeslagen op dit apparaat én in je Claude-account, zodat je data ook op je andere apparaten verschijnt.',
    fout: `Opgeslagen op dit apparaat. Synchroniseren lukte niet${store.sync.melding ? ` (${store.sync.melding})` : ''}.`,
  }[store.sync.status];

  return (
    <>
      <Kop titel="Instellingen & export" />
      <div className="max-w-3xl mx-auto px-4 pb-8">
        <SectieKop>Opslag</SectieKop>
        <Kaart className="p-4 flex items-start gap-3">
          <span className={`mt-1.5 w-3 h-3 rounded-full shrink-0 ${store.sync.status === 'fout' || !store.opslagWerkt ? 'bg-st1' : 'bg-st2'}`} />
          <div>
            <p className="text-[15px]">{syncTekst}</p>
            <p className="text-xs text-muted mt-1">
              {data.leerlingen.length} leerlingen · laatst gewijzigd {formatDatum(data.bijgewerkt)}
            </p>
          </div>
        </Kaart>

        <SectieKop>Instructeur</SectieKop>
        <Kaart className="p-4 space-y-4">
          <Veld label="Jouw naam" hint="Komt onder rapporten en samenvattingen">
            <Invoer value={ins.instructeurNaam} onChange={(e) => store.wijzigInstellingen({ instructeurNaam: e.target.value })} autoComplete="name" />
          </Veld>
          <Veld label="Zeilschool / vereniging">
            <Invoer value={ins.zeilschool} onChange={(e) => store.wijzigInstellingen({ zeilschool: e.target.value })} />
          </Veld>
        </Kaart>

        <DelenMetCollega />

        <SectieKop>Weergave</SectieKop>
        <Kaart className="p-4 space-y-4">
          <Segment<ThemaKeuze>
            waarde={ins.thema}
            onKies={(t) => store.wijzigInstellingen({ thema: t })}
            opties={[
              { waarde: 'licht', label: 'Zonlicht' },
              { waarde: 'auto', label: 'Automatisch' },
              { waarde: 'donker', label: 'Donker' },
            ]}
          />
          <p className="text-xs text-muted -mt-2">"Zonlicht" geeft maximaal contrast voor gebruik op het water.</p>
          <Veld label={`"Bijna klaar" vanaf ${ins.bijnaKlaarDrempel}% van de verplichte onderdelen`} hint="Of als er nog maximaal 2 verplichte onderdelen open staan">
            <input
              type="range" min={50} max={95} step={5} value={ins.bijnaKlaarDrempel}
              onChange={(e) => store.wijzigInstellingen({ bijnaKlaarDrempel: Number(e.target.value) })}
              className="w-full h-11 accent-[rgb(var(--zee))]"
            />
          </Veld>
        </Kaart>

        <SectieKop>Boottypes</SectieKop>
        <Kaart className="p-4 space-y-4">
          {(['kielboot', 'zwaardboot'] as Discipline[]).map((d) => (
            <BoottypeLijst key={d} discipline={d} />
          ))}
        </Kaart>

        <SectieKop>Rapporten</SectieKop>
        <Kaart className="p-2">
          <Knop variant="stil" className="w-full !justify-start" onClick={() => ga({ pagina: 'rapport', id: 'alle' })}>
            <IcoPrinter /> Printbaar overzicht van een groep
          </Knop>
        </Kaart>

        <SectieKop>Back-up & export</SectieKop>
        <Kaart className="p-2">
          <Knop variant="stil" className="w-full !justify-start" onClick={() => download(bestandsnaam('bakstag-backup', 'json'), naarJson(data), 'application/json')}>
            <IcoDownload /> Volledige back-up (JSON)
          </Knop>
          <Knop variant="stil" className="w-full !justify-start" onClick={async () => meld((await kopieer(naarJson(data))) ? 'Back-up gekopieerd naar klembord' : 'Kopiëren lukte niet')}>
            <IcoKopie /> Back-up kopiëren als tekst
          </Knop>
          <Knop variant="stil" className="w-full !justify-start" onClick={() => download(bestandsnaam('leerlingen-overzicht', 'csv'), overzichtCsv(data), 'text/csv')}>
            <IcoDownload /> Overzicht per leerling (CSV, Excel)
          </Knop>
          <Knop variant="stil" className="w-full !justify-start" onClick={() => download(bestandsnaam('voortgang-per-onderdeel', 'csv'), detailCsv(data), 'text/csv')}>
            <IcoDownload /> Voortgang per onderdeel (CSV)
          </Knop>
          <Knop variant="stil" className="w-full !justify-start" onClick={() => download(bestandsnaam('lesnotities', 'csv'), notitiesCsv(data), 'text/csv')}>
            <IcoDownload /> Lesnotities (CSV)
          </Knop>
          <hr className="border-line my-1" />
          <Knop variant="stil" className="w-full !justify-start" onClick={() => bestandRef.current?.click()}>
            <IcoUpload /> Back-up terugzetten (JSON-bestand)
          </Knop>
          <Knop variant="stil" className="w-full !justify-start" onClick={() => setPlakOpen(true)}>
            <IcoUpload /> Back-up terugzetten (tekst plakken)
          </Knop>
          <input
            ref={bestandRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) setImportTekst(await f.text());
            }}
          />
        </Kaart>

        <SectieKop>Gegevens</SectieKop>
        <Kaart className="p-2">
          <Knop variant="stil" className="w-full !justify-start" onClick={() => { store.laadVoorbeelden(); meld('Voorbeeldleerlingen toegevoegd', { label: 'Ongedaan maken', doe: store.maakOngedaan }); }}>
            Voorbeeldleerlingen toevoegen
          </Knop>
          <Knop
            variant="stil"
            className="w-full !justify-start"
            onClick={async () => {
              if (!(await bevestig('Standaardsjablonen herstellen?', { tekst: 'Aanpassingen aan de zes standaard CWO-sjablonen worden teruggezet. Eigen sjablonen en beoordelingen blijven bewaard.', ja: 'Herstellen' }))) return;
              store.herstelStandaardSjablonen();
              meld('Standaardsjablonen hersteld', { label: 'Ongedaan maken', doe: store.maakOngedaan });
            }}
          >
            Standaardsjablonen herstellen
          </Knop>
          <Knop
            variant="stil"
            className="w-full !justify-start !text-red-600"
            onClick={async () => {
              if (!(await bevestig('Alle leerlingen wissen?', { tekst: 'Alle leerlingen, beoordelingen en notities worden verwijderd. Maak eerst een back-up als je twijfelt.', ja: 'Alles wissen', gevaar: true }))) return;
              store.wisAlles();
              meld('Alles gewist', { label: 'Ongedaan maken', doe: store.maakOngedaan });
            }}
          >
            Alle leerlingen wissen
          </Knop>
        </Kaart>

        <SectieKop>Op je telefoon zetten</SectieKop>
        <Kaart className="p-4 text-[14px] space-y-2">
          <p><b>iPhone/iPad:</b> open de app in Safari, tik op Delen en kies "Zet op beginscherm".</p>
          <p><b>Android:</b> open de app in Chrome, tik op ⋮ en kies "App installeren" of "Toevoegen aan startscherm".</p>
          <p className="text-muted">Daarna werkt de app ook zonder internet op het water. Maak af en toe een back-up.</p>
        </Kaart>
        <p className="text-center text-xs text-muted mt-6">Bakstag · versie 1.1</p>
      </div>

      <Blad
        open={importTekst !== null}
        onSluit={() => setImportTekst(null)}
        titel="Back-up terugzetten"
        voet={
          <div className="flex gap-2">
            <Knop className="flex-1" onClick={() => importeer(importTekst!, 'samenvoegen')}>Samenvoegen</Knop>
            <Knop variant="gevaar" className="flex-1" onClick={() => importeer(importTekst!, 'vervangen')}>Alles vervangen</Knop>
          </div>
        }
      >
        <p className="text-[15px]"><b>Samenvoegen</b> voegt leerlingen uit de back-up toe en werkt bestaande bij. <b>Alles vervangen</b> zet de app precies terug naar de back-up.</p>
      </Blad>

      <Blad
        open={plakOpen}
        onSluit={() => setPlakOpen(false)}
        titel="Back-up plakken"
        voet={
          <div className="flex gap-2">
            <Knop className="flex-1" disabled={!plak.trim()} onClick={() => importeer(plak, 'samenvoegen')}>Samenvoegen</Knop>
            <Knop variant="gevaar" className="flex-1" disabled={!plak.trim()} onClick={() => importeer(plak, 'vervangen')}>Alles vervangen</Knop>
          </div>
        }
      >
        <Tekstvak rows={8} value={plak} onChange={(e) => setPlak(e.target.value)} placeholder='Plak hier de back-uptekst ({"versie":1,...})' className="font-mono text-xs" />
      </Blad>
    </>
  );
}

function BoottypeLijst({ discipline }: { discipline: Discipline }) {
  const store = useStore();
  const [nieuw, setNieuw] = useState('');
  const lijst = store.data.instellingen.boottypes[discipline];
  const zet = (l: string[]) => store.wijzigInstellingen({ boottypes: { ...store.data.instellingen.boottypes, [discipline]: l } });
  const voegToe = () => {
    const n = nieuw.trim();
    if (n && !lijst.includes(n)) zet([...lijst, n]);
    setNieuw('');
  };
  return (
    <div>
      <p className="text-sm font-semibold mb-1.5">{discipline === 'kielboot' ? 'Kielboten' : 'Zwaardboten'}</p>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {lijst.map((b) => (
          <span key={b} className="inline-flex items-center gap-1 rounded-lg bg-sunk pl-3 pr-1 min-h-[36px] text-sm font-semibold">
            {b}
            <button type="button" className="w-9 h-9 grid place-items-center rounded-lg hover:bg-line" aria-label={`${b} verwijderen`} onClick={() => zet(lijst.filter((x) => x !== b))}>
              <IcoSluit size={14} />
            </button>
          </span>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); voegToe(); }}>
        <Invoer value={nieuw} onChange={(e) => setNieuw(e.target.value)} placeholder="Boottype toevoegen" className="!min-h-[44px]" />
        <Knop type="submit" klein className="!min-h-[44px]" disabled={!nieuw.trim()}>Toevoegen</Knop>
      </form>
    </div>
  );
}

function DelenMetCollega() {
  const store = useStore();
  const { bevestig, meld } = useUi();
  const aan = !!store.data.instellingen.delenMetCollega;
  const delen = store.delen;

  if (!delen) {
    return (
      <>
        <SectieKop>Co-instructeur</SectieKop>
        <Kaart className="p-4 text-[14px]">
          <p>Live meekijken kan alleen als je de app in Claude opent. Een momentopname als bestand kan wel.</p>
        </Kaart>
        <BestandVoorCollega />
      </>
    );
  }

  const zet = async (nieuw: boolean) => {
    if (nieuw) {
      const ok = await bevestig('Je lijst delen met een co-instructeur?', {
        tekst:
          'Iedereen met wie je deze app in Claude deelt, kan dan je leerlingen, hun voortgang en je lesnotities lezen. ' +
          'Medische gegevens, contactgegevens, geboortedatum, zwemdiploma en bijzonderheden gaan nooit mee. ' +
          'Doe dit alleen als je zeilschool akkoord is en ouders weten dat instructeurs voortgang met elkaar delen.',
        ja: 'Delen aanzetten',
      });
      if (!ok) return;
      store.wijzigInstellingen({ delenMetCollega: true });
      meld('Delen staat aan');
    } else {
      store.wijzigInstellingen({ delenMetCollega: false });
      meld('Delen staat uit; de gedeelde kopie wordt verwijderd');
    }
  };

  const status = (() => {
    if (!aan) return { kleur: 'bg-line', tekst: 'Niet gedeeld. Je lijst is alleen voor jou.' };
    switch (delen.status) {
      case 'actief': return { kleur: 'bg-st2', tekst: 'Gedeeld. Collega’s met wie je de app deelt, zien je lesgegevens.' };
      case 'bezig': return { kleur: 'bg-st1', tekst: 'Gedeelde kopie bijwerken…' };
      case 'geen-rechten':
        return {
          kleur: 'bg-red-500',
          tekst: 'Je hebt geen schrijfrechten op deze app, dus je lijst kan niet gedeeld worden. Bekijken van andermans lijst werkt wel. Om ook zelf te delen moet de eigenaar je de rol Editor (bewerker) geven.',
        };
      case 'niet-beschikbaar': return { kleur: 'bg-st1', tekst: 'Delen is nu niet bereikbaar. Ben je ingelogd en online?' };
      case 'fout': return { kleur: 'bg-st1', tekst: `Bijwerken lukte nog niet${delen.melding ? ` (${delen.melding})` : ''}. Ik probeer het straks opnieuw.` };
      default: return { kleur: 'bg-st1', tekst: 'Gedeelde kopie klaarzetten…' };
    }
  })();

  return (
    <>
      <SectieKop>Co-instructeur</SectieKop>
      <Kaart className="p-4 space-y-3">
        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <span className="font-semibold text-[15px] flex items-center gap-2"><IcoDelen size={20} /> Mijn lijst delen</span>
          <input
            type="checkbox"
            role="switch"
            checked={aan}
            onChange={(e) => zet(e.target.checked)}
            className="w-6 h-6 accent-[rgb(var(--zee))]"
          />
        </label>
        <div className="flex items-start gap-3">
          <span className={`mt-1.5 w-3 h-3 rounded-full shrink-0 ${status.kleur}`} />
          <p className="text-[14px]">{status.tekst}</p>
        </div>
        <details className="text-[14px]">
          <summary className="font-semibold cursor-pointer min-h-[36px] flex items-center">Wat wordt gedeeld en hoe nodig ik iemand uit?</summary>
          <div className="space-y-2 mt-1">
            <p><b>Wel:</b> naam, lesgroep, leeftijdsgroep, boot, doeldiploma, voortgang per onderdeel, behaalde diploma's en lesnotities.</p>
            <p><b>Nooit:</b> medische gegevens, contactgegevens, geboortedatum, zwemdiploma en bijzonderheden.</p>
            <p><b>Uitnodigen:</b> open deze app in Claude, kies rechtsboven <i>Delen</i>, nodig je co-instructeur uit per e-mail en kies de rol <i>Viewer (kijker)</i>. Die heeft een Claude-account nodig en kan je lijst dan alleen lezen.</p>
            <p><b>Let op:</b> houd lesnotities feitelijk en over het zeilen. Stuur de uitnodigingslink niet door; wie de link heeft, kan hem accepteren. Stopt je collega, haal de uitnodiging dan weg in hetzelfde menu.</p>
          </div>
        </details>
      </Kaart>
      <Kaart className="p-2 mt-2">
        <Knop variant="stil" className="w-full !justify-between" onClick={() => ga('#collegas')}>
          <span className="flex items-center gap-2"><IcoLeerlingen /> Lijsten van collega's bekijken</span>
          <IcoVerder size={18} className="text-muted" />
        </Knop>
      </Kaart>
      <BestandVoorCollega />
    </>
  );
}

/** Los HTML-bestand voor een collega zonder Claude-account: zelf leerlingen aanvinken. */
function BestandVoorCollega() {
  const { data } = useStore();
  const { meld } = useUi();
  const [open, setOpen] = useState(false);
  const [gekozen, setGekozen] = useState<Set<string>>(new Set());
  const [ookInactief, setOokInactief] = useState(false);

  const groepen = useMemo(() => {
    const m = new Map<string, Leerling[]>();
    const lijst = data.leerlingen
      .filter((l) => ookInactief || l.actief)
      .sort((a, b) => (a.lesgroep || '~').localeCompare(b.lesgroep || '~', 'nl') || volledigeNaam(a).localeCompare(volledigeNaam(b), 'nl'));
    for (const l of lijst) {
      const g = l.lesgroep || 'Zonder lesgroep';
      m.set(g, [...(m.get(g) ?? []), l]);
    }
    return [...m.entries()];
  }, [data.leerlingen, ookInactief]);

  const wissel = (ids: string[], aan: boolean) =>
    setGekozen((oud) => {
      const n = new Set(oud);
      ids.forEach((id) => (aan ? n.add(id) : n.delete(id)));
      return n;
    });

  const maak = async () => {
    const ids = data.leerlingen.filter((l) => gekozen.has(l.id)).map((l) => l.id);
    if (!ids.length) return;
    const naam = bestandsnaam('voortgang-voor-collega', 'html');
    const ok = await downloadBestand(naam, collegaBestandHtml(data, ids), 'text/html');
    if (ok) {
      meld(`${naam} opgeslagen. Stuur het bestand via mail of WhatsApp.`);
      setOpen(false);
    } else meld('Opslaan lukte niet op dit apparaat');
  };

  return (
    <>
      <Kaart className="p-2 mt-2">
        <Knop variant="stil" className="w-full !justify-between" onClick={() => setOpen(true)}>
          <span className="flex items-center gap-2 text-left"><IcoDownload className="shrink-0" /> Bestand voor een collega zonder Claude</span>
          <IcoVerder size={18} className="text-muted" />
        </Knop>
      </Kaart>
      <Blad
        open={open}
        onSluit={() => setOpen(false)}
        titel="Bestand voor een collega"
        voet={
          <Knop variant="primair" className="w-full" disabled={!gekozen.size} onClick={maak}>
            <IcoDownload /> Bestand maken{gekozen.size ? ` (${gekozen.size})` : ''}
          </Knop>
        }
      >
        <p className="text-[14px]">
          Vink de leerlingen aan. Je krijgt één bestand dat je collega in elke browser kan openen, zonder account. Het bevat naam, lesgroep,
          boot, doeldiploma, voortgang per onderdeelgroep, wat nog moet en alle lesnotities. Medische gegevens, contactgegevens, geboortedatum,
          zwemdiploma en bijzonderheden gaan nooit mee. Het is een momentopname: maak een nieuw bestand als er iets verandert.
        </p>
        <label className="flex items-center gap-2 mt-3 text-[14px] min-h-[40px]">
          <input type="checkbox" checked={ookInactief} onChange={(e) => setOokInactief(e.target.checked)} className="w-5 h-5 accent-[rgb(var(--zee))]" />
          Ook inactieve leerlingen tonen
        </label>
        {groepen.length === 0 && <p className="text-muted text-[14px] mt-3">Geen leerlingen.</p>}
        {groepen.map(([groep, leden]) => {
          const ids = leden.map((l) => l.id);
          const alle = ids.every((id) => gekozen.has(id));
          return (
            <div key={groep} className="mt-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-bold">{groep} · {leden.length}</h3>
                <Knop klein variant="stil" onClick={() => wissel(ids, !alle)}>{alle ? 'Niets' : 'Hele groep'}</Knop>
              </div>
              <Kaart className="divide-y divide-line">
                {leden.map((l) => (
                  <label key={l.id} className="flex items-center gap-3 px-4 min-h-[48px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gekozen.has(l.id)}
                      onChange={(e) => wissel([l.id], e.target.checked)}
                      className="w-5 h-5 accent-[rgb(var(--zee))]"
                    />
                    <span className="flex-1 font-semibold text-[15px]">{volledigeNaam(l)}</span>
                    {!l.actief && <span className="text-xs text-muted">inactief</span>}
                  </label>
                ))}
              </Kaart>
            </div>
          );
        })}
      </Blad>
    </>
  );
}
