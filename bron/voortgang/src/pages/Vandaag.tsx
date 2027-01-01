import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { LeerlingRij, NotitieBlad, NotitieKaart } from '../components/gedeeld';
import { Cijfer, Kaart, Knop, Leeg, SectieKop, Zeil } from '../components/ui';
import { IcoMatrix, IcoNotitie, IcoPlus } from '../components/iconen';
import { berekenVoortgang, laatsteActiviteit } from '../lib/voortgang';
import { cx, formatDatum, lokaleDatum, parseDatum, volledigeNaam } from '../lib/util';
import { ga } from '../lib/route';
import { zetVoorkeur } from '../lib/voorkeur';

function groet() {
  const u = new Date().getHours();
  if (u < 6) return 'Goedenacht';
  if (u < 12) return 'Goedemorgen';
  if (u < 18) return 'Goedemiddag';
  return 'Goedenavond';
}

export function Vandaag() {
  const { data, sjabloon } = useStore();
  const [notitieOpen, setNotitieOpen] = useState(false);
  const actief = data.leerlingen.filter((l) => l.actief);

  const analyse = useMemo(() => {
    const met = actief.map((l) => ({ l, v: berekenVoortgang(l, sjabloon(l.doelSjabloonId), data.instellingen.bijnaKlaarDrempel) }));
    const klaar = met.filter((x) => x.v.advies.niveau === 'diploma');
    const bijna = met.filter((x) => x.v.advies.niveau === 'bijna').sort((a, b) => a.v.advies.open.length - b.v.advies.open.length);
    const weekGeleden = parseDatum(lokaleDatum());
    weekGeleden.setDate(weekGeleden.getDate() - 6);
    const grens = lokaleDatum(weekGeleden);
    const notities = data.leerlingen
      .flatMap((l) => l.notities.map((n) => ({ n, l })))
      .sort((a, b) => (b.n.datum + b.n.aangemaakt).localeCompare(a.n.datum + a.n.aangemaakt));
    const dezeWeek = notities.filter((x) => x.n.datum >= grens).length;
    const stil = met
      .filter((x) => {
        const la = laatsteActiviteit(x.l);
        return !la || la.slice(0, 10) < grens;
      })
      .slice(0, 5);

    const groepen = new Map<string, { aantal: number; som: number }>();
    for (const x of met) {
      const g = x.l.lesgroep || 'Zonder groep';
      const cur = groepen.get(g) ?? { aantal: 0, som: 0 };
      cur.aantal++;
      cur.som += x.v.pctBeheerst;
      groepen.set(g, cur);
    }
    return {
      klaar, bijna, dezeWeek, stil,
      recent: notities.slice(0, 5),
      groepen: [...groepen.entries()].map(([naam, g]) => ({ naam, aantal: g.aantal, gem: Math.round(g.som / g.aantal) })).sort((a, b) => a.naam.localeCompare(b.naam)),
    };
  }, [actief, data.leerlingen, data.instellingen.bijnaKlaarDrempel, sjabloon]);

  const naam = data.instellingen.instructeurNaam.split(' ')[0];
  const { klaar, bijna, dezeWeek } = analyse;

  return (
    <>
      <div className="sticky top-0 z-30 h-[env(safe-area-inset-top)] bg-kop" />
      <header className="bg-kop text-kopInk border-b-2 border-rand overflow-hidden">
        <div className="max-w-3xl mx-auto relative min-h-[196px] px-4 pt-5 pb-5">
          {/* Het zeil met het aantal actieve leerlingen als zeilnummer. */}
          <span className="absolute left-full inset-y-0 w-screen bg-doek" aria-hidden="true" />
          <svg className="absolute -right-px inset-y-0 h-full w-[min(194px,48%)]" viewBox="0 0 194 190" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 190C18 120 66 50 134 0H194V190Z" className="fill-doek" />
            <path d="M74 60 194 40M37 112 194 88M12 158 194 136" className="stroke-ink" strokeOpacity=".2" strokeWidth="1.3" fill="none" />
            <path d="M0 190C18 120 66 50 134 0" className="stroke-rand" strokeWidth="2.5" fill="none" />
          </svg>
          <a href="#leerlingen" className="absolute right-4 bottom-2 text-right text-ink font-cijfer font-extrabold leading-[.8] text-[118px] hover:underline decoration-4">
            <span className="block font-sans text-[14px] leading-none font-bold mb-2">Leerlingen</span>
            {actief.length}
          </a>
          <div className="relative max-w-[calc(100%-150px)] pointer-events-none">
            <p className="text-[15px] leading-none font-bold w-fit -m-2 p-2 mb-1 pointer-events-auto" onClick={() => (window.parent as { Ei?: { toon(n: number): void } }).Ei?.toon(1)}>Bakstag</p>
            <h1 className={cx('font-cijfer font-extrabold leading-[.95]', naam.length > 7 ? 'text-[34px]' : 'text-[38px]')}>{groet()}{naam && <>,<br />{naam}</>}</h1>
            <p className="mt-2 text-[15px]">{formatDatum(lokaleDatum(), true)}{data.instellingen.zeilschool && <><br />{data.instellingen.zeilschool}</>}</p>
            {actief.length > 0 && (
              <p className="mt-1 text-[15px] leading-snug max-w-[min(190px,46vw)]">
                <b>{klaar.length} klaar</b> voor diploma, <b>{bijna.length} bijna</b><br />
                <b>{dezeWeek}</b> notitie{dezeWeek === 1 ? '' : 's'} deze week
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="grid grid-cols-[2fr_1fr_1fr] gap-2">
          <Knop variant="primair" className="min-h-[60px]" onClick={() => ga('#matrix')}>
            <IcoMatrix /> Groep afvinken
          </Knop>
          <Knop className="flex-col !gap-0.5 !px-1 min-h-[60px]" onClick={() => setNotitieOpen(true)}>
            <IcoNotitie size={20} /> <span className="text-[14px] leading-tight">Notitie</span>
          </Knop>
          <Knop className="flex-col !gap-0.5 !px-1 min-h-[60px]" onClick={() => ga('#nieuw')}>
            <IcoPlus size={20} /> <span className="text-[14px] leading-tight">Leerling</span>
          </Knop>
        </div>

        {data.leerlingen.length === 0 && (
          <Kaart className="mt-6">
            <Leeg
              titel="Nog geen leerlingen"
              tekst="Voeg je eerste leerling toe, of laad voorbeeldleerlingen via Instellingen."
              actie={<Knop variant="primair" onClick={() => ga('#nieuw')}><IcoPlus /> Leerling toevoegen</Knop>}
            />
          </Kaart>
        )}

        {analyse.klaar.length > 0 && (
          <>
            <SectieKop>Klaar voor diploma</SectieKop>
            <Kaart vlak className="divide-y divide-line overflow-hidden">
              {analyse.klaar.map(({ l }) => <LeerlingRij key={l.id} l={l} zonderLabel />)}
            </Kaart>
          </>
        )}

        {analyse.bijna.length > 0 && (
          <>
            <SectieKop>Bijna klaar</SectieKop>
            <Kaart vlak className="divide-y divide-line overflow-hidden">
              {analyse.bijna.map(({ l, v }) => (
                <div key={l.id}>
                  <LeerlingRij l={l} zonderLabel />
                  <div className="pr-4 pb-3 -mt-1 pl-[74px] text-[14px] text-muted">
                    Nog: {v.advies.open.slice(0, 3).map((o) => o.naam).join(', ')}
                    {v.advies.open.length > 3 && ` +${v.advies.open.length - 3}`}
                  </div>
                </div>
              ))}
            </Kaart>
          </>
        )}

        {analyse.groepen.length > 0 && (
          <>
            <SectieKop>Lesgroepen</SectieKop>
            <Kaart vlak className="divide-y divide-line">
              {analyse.groepen.map((g) => (
                <button
                  key={g.naam}
                  type="button"
                  onClick={() => {
                    zetVoorkeur('matrix-groep', g.naam);
                    zetVoorkeur('matrix-sjabloon', '');
                    ga('#matrix');
                  }}
                  className="w-full text-left flex items-center gap-3 px-4 py-2.5 hover:bg-sunk/60 active:bg-sunk"
                >
                  <Zeil beheerst={g.gem} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-[17px] leading-tight truncate">{g.naam}</span>
                    <span className="block text-[14px] text-muted">{g.aantal} leerling{g.aantal === 1 ? '' : 'en'}, gemiddeld beheerst</span>
                  </span>
                  <Cijfer pct={g.gem} className="text-[42px] shrink-0" />
                </button>
              ))}
            </Kaart>
          </>
        )}

        {analyse.recent.length > 0 && (
          <>
            <SectieKop actie={<Knop variant="stil" klein onClick={() => setNotitieOpen(true)}><IcoPlus size={18} /> Notitie</Knop>}>
              Recente notities
            </SectieKop>
            <Kaart vlak className="divide-y divide-line overflow-hidden">
              {analyse.recent.map(({ n, l }) => (
                <button key={n.id + l.id} type="button" className="block w-full text-left hover:bg-sunk/60" onClick={() => ga({ pagina: 'leerling', id: l.id })}>
                  <NotitieKaart n={n} naam={volledigeNaam(l)} />
                </button>
              ))}
            </Kaart>
          </>
        )}

        {analyse.stil.length > 0 && (
          <>
            <SectieKop>Al een week niet beoordeeld</SectieKop>
            <Kaart vlak className="divide-y divide-line overflow-hidden">
              {analyse.stil.map(({ l }) => <LeerlingRij key={l.id} l={l} />)}
            </Kaart>
          </>
        )}
        <div className="h-6" />
      </div>

      <NotitieBlad open={notitieOpen} onSluit={() => setNotitieOpen(false)} leerlingIds={[]} kiesbaar />
    </>
  );
}
