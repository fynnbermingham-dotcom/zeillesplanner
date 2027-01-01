import { useMemo, useState } from 'react';
import { useStore } from '../data/store';
import { Kop } from '../components/gedeeld';
import { Keuze, Knop, useUi } from '../components/ui';
import { IcoDownload, IcoKopie, IcoPrinter } from '../components/iconen';
import { RAPPORT_CSS, bestandsnaam, downloadBestand, kopieer, rapportHtml, rapportSecties, tekstSamenvatting } from '../lib/export';
import { slug } from '../data/sjablonen';
import { volledigeNaam } from '../lib/util';
import { voorkeur, zetVoorkeur } from '../lib/voorkeur';

const ALLE = '__alle';

/** Printvriendelijke weergave van één leerling (id) of een hele groep (id = "alle"). */
export function Rapport({ id }: { id: string }) {
  const store = useStore();
  const { data } = store;
  const { meld } = useUi();
  const groepen = useMemo(() => [...new Set(data.leerlingen.filter((l) => l.actief).map((l) => l.lesgroep).filter(Boolean))].sort(), [data.leerlingen]);
  const [groep, setGroep] = useState(voorkeur('rapport-groep', groepen[0] ?? ALLE));

  const enkel = id !== 'alle' ? store.leerling(id) : undefined;
  const leerlingen = enkel
    ? [enkel]
    : data.leerlingen
        .filter((l) => l.actief && (groep === ALLE || l.lesgroep === groep))
        .sort((a, b) => volledigeNaam(a).localeCompare(volledigeNaam(b), 'nl'));

  const naam = enkel ? `voortgang-${slug(volledigeNaam(enkel))}` : `voortgang-${slug(groep === ALLE ? 'alle-leerlingen' : groep)}`;
  // In Claude (ingesloten frame) werkt printen niet: dan een printbaar bestand aanbieden.
  const ingesloten = !!window.claude || window.self !== window.top;

  const print = async () => {
    if (!ingesloten) {
      window.print();
      return;
    }
    const ok = await downloadBestand(bestandsnaam(naam, 'html'), rapportHtml(leerlingen, data), 'text/html');
    meld(ok ? 'Rapport opgeslagen: open het bestand om te printen of als PDF te bewaren' : 'Opslaan lukte niet');
  };

  return (
    <>
      <div className="no-print">
        <Kop
          titel={enkel ? `Rapport ${enkel.voornaam}` : 'Groepsrapport'}
          sub={`${leerlingen.length} leerling${leerlingen.length === 1 ? '' : 'en'}`}
          terugNaar={enkel ? `#leerling-${enkel.id}` : '#instellingen'}
        />
        <div className="max-w-3xl mx-auto px-4 pt-3 space-y-2">
          {!enkel && (
            <Keuze
              aria-label="Lesgroep"
              value={groep}
              onChange={(e) => {
                zetVoorkeur('rapport-groep', e.target.value);
                setGroep(e.target.value);
              }}
            >
              {groepen.map((g) => <option key={g}>{g}</option>)}
              <option value={ALLE}>Alle actieve leerlingen</option>
            </Keuze>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Knop variant="primair" onClick={print} disabled={!leerlingen.length}>
              {ingesloten ? <IcoDownload /> : <IcoPrinter />} {ingesloten ? 'Printbestand' : 'Print / PDF'}
            </Knop>
            <Knop
              disabled={!leerlingen.length}
              onClick={async () => {
                const tekst = leerlingen.map((l) => tekstSamenvatting(l, store.sjabloon(l.doelSjabloonId), data)).join('\n\n— — —\n\n');
                meld((await kopieer(tekst)) ? 'Samenvatting gekopieerd' : 'Kopiëren lukte niet');
              }}
            >
              <IcoKopie /> Kopieer tekst
            </Knop>
          </div>
          <p className="text-xs text-muted px-1">
            {ingesloten
              ? 'Het printbestand opent in je browser; kies daar Afdrukken of "Bewaar als PDF".'
              : 'Kies bij afdrukken "Bewaar als PDF" om een PDF te maken.'}
          </p>
        </div>
      </div>
      <style>{RAPPORT_CSS}</style>
      <div className="max-w-3xl mx-auto sm:px-4 py-4 print:p-0">
        <div
          className="rapport sm:rounded-2xl sm:border border-line overflow-hidden print:border-0"
          dangerouslySetInnerHTML={{ __html: rapportSecties(leerlingen, data) }}
        />
      </div>
    </>
  );
}
