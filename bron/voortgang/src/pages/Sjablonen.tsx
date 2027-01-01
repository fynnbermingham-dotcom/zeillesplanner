import { useState } from 'react';
import { useStore } from '../data/store';
import { Kop, KopKnop } from '../components/gedeeld';
import { Blad, Invoer, Kaart, Keuze, Knop, Leeg, SectieKop, Segment, Tekstvak, Veld, useUi } from '../components/ui';
import { IcoDiploma, IcoKopie, IcoOmhoog, IcoOmlaag, IcoPlus, IcoPrullenbak, IcoVerder } from '../components/iconen';
import { ga } from '../lib/route';
import { cx, uid } from '../lib/util';
import { CATEGORIE_NAMEN } from '../data/sjablonen';
import type { Categorie, DiplomaSjabloon, Discipline, Niveau, VaardigheidOnderdeel } from '../types';

export function niveauLabel(n: Niveau) {
  return n === 'eigen' ? 'Eigen' : `CWO ${'I'.repeat(n)}`;
}

// ---------- Overzicht ----------

export function Sjablonen() {
  const { data } = useStore();
  const [nieuwOpen, setNieuwOpen] = useState(false);
  const gebruik = (id: string) => data.leerlingen.filter((l) => l.doelSjabloonId === id).length;

  return (
    <>
      <Kop
        titel="Diploma-sjablonen"
        sub="Eisen per diploma en niveau"
        acties={<KopKnop label="Nieuw diploma" onClick={() => setNieuwOpen(true)}><IcoPlus size={26} /></KopKnop>}
      />
      <div className="max-w-3xl mx-auto px-4 pb-8">
        {(['kielboot', 'zwaardboot'] as Discipline[]).map((d) => {
          const lijst = data.sjablonen.filter((s) => s.discipline === d).sort((a, b) => (a.lijn ?? 'zz').localeCompare(b.lijn ?? 'zz') || String(a.niveau).localeCompare(String(b.niveau)) || a.naam.localeCompare(b.naam));
          return (
            <div key={d}>
              <SectieKop>{d === 'kielboot' ? 'Kielboot' : 'Zwaardboot'}</SectieKop>
              <Kaart vlak className="divide-y divide-line overflow-hidden">
                {lijst.length === 0 && <p className="px-4 py-3 text-muted text-sm">Geen sjablonen.</p>}
                {lijst.map((s) => {
                  const aantal = s.categorieen.reduce((n, c) => n + c.onderdelen.length, 0);
                  const n = gebruik(s.id);
                  return (
                    <button key={s.id} type="button" onClick={() => ga({ pagina: 'sjabloon', id: s.id })} className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-sunk/60">
                      <span className={cx('w-12 h-12 rounded-xl grid place-items-center font-cijfer font-extrabold text-[28px] leading-none shrink-0', s.niveau === 'eigen' ? 'bg-accent text-white' : 'bg-zee text-zeeInk')}>
                        {s.niveau === 'eigen' ? <IcoDiploma size={20} /> : 'I'.repeat(s.niveau)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold text-[17px] leading-tight truncate">{s.naam}</span>
                        <span className="block text-[14px] text-muted">
                          {aantal} onderdelen · {n} leerling{n === 1 ? '' : 'en'}{!s.standaard && ' · eigen sjabloon'}
                        </span>
                      </span>
                      <IcoVerder size={18} className="text-muted" />
                    </button>
                  );
                })}
              </Kaart>
            </div>
          );
        })}
        <p className="text-xs text-muted mt-5 px-1 leading-relaxed">
          De standaardsjablonen volgen de CWO-eisen I t/m III uit het CWO Handboek Opleidingen 2012 voor zwaardboot 1-mans, 2-mans en kielboot, toegespitst op Open Bic, Laser Pico en 16m².
          Controleer de actuele CWO-eisen en pas onderdelen aan of voeg clubspecifieke eisen toe.
        </p>
      </div>
      <NieuwSjabloonBlad open={nieuwOpen} onSluit={() => setNieuwOpen(false)} />
    </>
  );
}

function NieuwSjabloonBlad({ open, onSluit }: { open: boolean; onSluit: () => void }) {
  const store = useStore();
  const [naam, setNaam] = useState('');
  const [disc, setDisc] = useState<Discipline>('zwaardboot');
  const [basis, setBasis] = useState('__leeg');

  const maak = () => {
    const id = `eigen-${uid()}`;
    const bron = store.sjabloon(basis);
    const categorieen: Categorie[] = bron
      ? bron.categorieen.map((c) => ({
          id: `${id}.${uid()}`,
          naam: c.naam,
          onderdelen: c.onderdelen.map((o) => ({ ...o, id: `${id}.${uid()}` })),
        }))
      : Object.values(CATEGORIE_NAMEN).map((n) => ({ id: `${id}.${uid()}`, naam: n, onderdelen: [] }));
    store.bewaarSjabloon({
      id,
      naam: naam.trim() || 'Eigen diploma',
      discipline: bron?.discipline ?? disc,
      niveau: 'eigen',
      omschrijving: bron ? `Gebaseerd op ${bron.naam}` : '',
      categorieen,
      standaard: false,
    });
    onSluit();
    setNaam('');
    ga({ pagina: 'sjabloon', id });
  };

  return (
    <Blad open={open} onSluit={onSluit} titel="Nieuw diploma of vorderingenstaat" voet={<Knop variant="primair" className="w-full" onClick={maak}>Aanmaken</Knop>}>
      <div className="space-y-4">
        <Veld label="Naam">
          <Invoer value={naam} onChange={(e) => setNaam(e.target.value)} placeholder="Bijv. Clubdiploma Wedstrijdzeilen" />
        </Veld>
        <Veld label="Beginnen met">
          <Keuze value={basis} onChange={(e) => setBasis(e.target.value)}>
            <option value="__leeg">Lege lijst (alleen categorieën)</option>
            {store.data.sjablonen.map((s) => <option key={s.id} value={s.id}>Kopie van {s.naam}</option>)}
          </Keuze>
        </Veld>
        {basis === '__leeg' && (
          <Veld label="Bootcategorie">
            <Segment<Discipline> waarde={disc} onKies={setDisc} opties={[{ waarde: 'zwaardboot', label: 'Zwaardboot' }, { waarde: 'kielboot', label: 'Kielboot' }]} />
          </Veld>
        )}
      </div>
    </Blad>
  );
}

// ---------- Bewerken ----------

export function SjabloonBewerken({ id }: { id: string }) {
  const store = useStore();
  const { meld, bevestig } = useUi();
  const origineel = store.sjabloon(id);
  const [s, setS] = useState<DiplomaSjabloon | undefined>(() => (origineel ? structuredClone(origineel) : undefined));
  const [bewerk, setBewerk] = useState<{ catId: string; o: VaardigheidOnderdeel; nieuw: boolean } | null>(null);
  const gewijzigd = JSON.stringify(s) !== JSON.stringify(origineel);

  if (!s || !origineel) {
    return (
      <>
        <Kop titel="Sjabloon" terugNaar="#sjablonen" />
        <Leeg titel="Sjabloon niet gevonden" />
      </>
    );
  }
  const gebruikt = store.data.leerlingen.filter((l) => l.doelSjabloonId === id).length;

  const wijzigCat = (catId: string, fn: (c: Categorie) => Categorie) =>
    setS((x) => x && { ...x, categorieen: x.categorieen.map((c) => (c.id === catId ? fn(c) : c)) });

  const verschuif = <T,>(lijst: T[], i: number, r: number) => {
    const n = [...lijst];
    const j = i + r;
    if (j < 0 || j >= n.length) return n;
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  };

  const opslaan = () => {
    store.bewaarSjabloon(s);
    meld('Sjabloon opgeslagen');
  };

  const verwijder = async () => {
    if (gebruikt > 0) {
      meld(`Kan niet: ${gebruikt} leerling${gebruikt === 1 ? '' : 'en'} gebruiken dit sjabloon`);
      return;
    }
    if (!(await bevestig(`${s.naam} verwijderen?`, { ja: 'Verwijderen', gevaar: true }))) return;
    store.verwijderSjabloon(id);
    meld('Sjabloon verwijderd', { label: 'Ongedaan maken', doe: store.maakOngedaan });
    ga('#sjablonen');
  };

  const kopie = () => {
    const nid = `eigen-${uid()}`;
    store.bewaarSjabloon({
      ...structuredClone(s),
      id: nid,
      naam: `${s.naam} (kopie)`,
      niveau: 'eigen',
      standaard: false,
      categorieen: s.categorieen.map((c) => ({ ...c, id: `${nid}.${uid()}`, onderdelen: c.onderdelen.map((o) => ({ ...o, id: `${nid}.${uid()}` })) })),
    });
    meld('Kopie gemaakt');
    ga({ pagina: 'sjabloon', id: nid });
  };

  const bewaarOnderdeel = () => {
    if (!bewerk || !bewerk.o.naam.trim()) return;
    const o = { ...bewerk.o, naam: bewerk.o.naam.trim(), omschrijving: bewerk.o.omschrijving?.trim() || undefined };
    wijzigCat(bewerk.catId, (c) => ({
      ...c,
      onderdelen: bewerk.nieuw ? [...c.onderdelen, o] : c.onderdelen.map((x) => (x.id === o.id ? o : x)),
    }));
    setBewerk(null);
  };

  return (
    <>
      <Kop
        titel={s.naam || 'Sjabloon'}
        sub={`${s.discipline === 'kielboot' ? 'Kielboot' : 'Zwaardboot'} · ${niveauLabel(s.niveau)} · ${gebruikt} leerling${gebruikt === 1 ? '' : 'en'}`}
        terugNaar="#sjablonen"
        acties={<KopKnop label="Kopie maken" onClick={kopie}><IcoKopie /></KopKnop>}
      />
      <div className="max-w-3xl mx-auto px-4 pt-4 pb-8 space-y-4">
        <Kaart className="p-4 space-y-4">
          <Veld label="Naam">
            <Invoer value={s.naam} onChange={(e) => setS({ ...s, naam: e.target.value })} />
          </Veld>
          <div className="grid grid-cols-2 gap-3">
            <Veld label="Bootcategorie">
              <Keuze value={s.discipline} onChange={(e) => setS({ ...s, discipline: e.target.value as Discipline })}>
                <option value="zwaardboot">Zwaardboot</option>
                <option value="kielboot">Kielboot</option>
              </Keuze>
            </Veld>
            <Veld label="Niveau">
              <Keuze value={String(s.niveau)} onChange={(e) => setS({ ...s, niveau: (e.target.value === 'eigen' ? 'eigen' : Number(e.target.value)) as Niveau })}>
                <option value="1">CWO I</option>
                <option value="2">CWO II</option>
                <option value="3">CWO III</option>
                <option value="eigen">Eigen / vorderingenstaat</option>
              </Keuze>
            </Veld>
          </div>
          <Veld label="Omschrijving">
            <Tekstvak rows={2} value={s.omschrijving ?? ''} onChange={(e) => setS({ ...s, omschrijving: e.target.value })} />
          </Veld>
        </Kaart>

        {s.categorieen.map((c, ci) => (
          <section key={c.id}>
            <div className="flex items-center gap-1 mb-1.5">
              <input
                value={c.naam}
                onChange={(e) => wijzigCat(c.id, (x) => ({ ...x, naam: e.target.value }))}
                className="flex-1 min-w-0 bg-transparent kopje !text-[22px] min-h-[44px] px-1 rounded-lg focus:bg-surface focus:outline-none focus:ring-2 focus:ring-zee"
                aria-label="Categorienaam"
              />
              <button type="button" className="w-10 h-10 grid place-items-center rounded-lg hover:bg-sunk disabled:opacity-30" disabled={ci === 0} onClick={() => setS({ ...s, categorieen: verschuif(s.categorieen, ci, -1) })} aria-label="Categorie omhoog"><IcoOmhoog size={18} /></button>
              <button type="button" className="w-10 h-10 grid place-items-center rounded-lg hover:bg-sunk disabled:opacity-30" disabled={ci === s.categorieen.length - 1} onClick={() => setS({ ...s, categorieen: verschuif(s.categorieen, ci, 1) })} aria-label="Categorie omlaag"><IcoOmlaag size={18} /></button>
              <button
                type="button"
                className="w-10 h-10 grid place-items-center rounded-lg hover:bg-sunk text-red-600"
                aria-label="Categorie verwijderen"
                onClick={async () => {
                  if (c.onderdelen.length && !(await bevestig(`Categorie "${c.naam}" verwijderen?`, { tekst: `${c.onderdelen.length} onderdelen worden uit dit sjabloon gehaald.`, ja: 'Verwijderen', gevaar: true }))) return;
                  setS({ ...s, categorieen: s.categorieen.filter((x) => x.id !== c.id) });
                }}
              >
                <IcoPrullenbak size={18} />
              </button>
            </div>
            <Kaart vlak className="divide-y divide-line overflow-hidden">
              {c.onderdelen.map((o, oi) => (
                <div key={o.id} className="flex items-center gap-1 pl-4 pr-1 py-1.5">
                  <button type="button" className="flex-1 min-w-0 text-left py-1.5" onClick={() => setBewerk({ catId: c.id, o: { ...o }, nieuw: false })}>
                    <span className="block font-semibold text-[15px] leading-snug">
                      {o.naam}
                      {!o.verplicht && <span className="ml-1.5 text-[11px] font-bold text-muted border border-line rounded px-1 align-middle">aanvullend</span>}
                      {o.eigen && <span className="ml-1.5 text-[11px] font-bold text-accent [html.donker_&]:text-[#82b9ff] border border-accent/50 rounded px-1 align-middle">eigen</span>}
                    </span>
                    {o.omschrijving && <span className="block text-[14px] text-muted leading-snug">{o.omschrijving}</span>}
                  </button>
                  <button type="button" className="w-10 h-10 grid place-items-center rounded-lg hover:bg-sunk disabled:opacity-30" disabled={oi === 0} onClick={() => wijzigCat(c.id, (x) => ({ ...x, onderdelen: verschuif(x.onderdelen, oi, -1) }))} aria-label="Omhoog"><IcoOmhoog size={18} /></button>
                  <button type="button" className="w-10 h-10 grid place-items-center rounded-lg hover:bg-sunk disabled:opacity-30" disabled={oi === c.onderdelen.length - 1} onClick={() => wijzigCat(c.id, (x) => ({ ...x, onderdelen: verschuif(x.onderdelen, oi, 1) }))} aria-label="Omlaag"><IcoOmlaag size={18} /></button>
                </div>
              ))}
              <button
                type="button"
                className="w-full flex items-center gap-2 px-4 min-h-[48px] font-bold hover:bg-sunk/60"
                onClick={() => setBewerk({ catId: c.id, o: { id: `${s.id}.${uid()}`, naam: '', verplicht: true, eigen: true }, nieuw: true })}
              >
                <IcoPlus size={18} /> Onderdeel toevoegen
              </button>
            </Kaart>
          </section>
        ))}
        <Knop className="w-full" onClick={() => setS({ ...s, categorieen: [...s.categorieen, { id: `${s.id}.${uid()}`, naam: 'Nieuwe categorie', onderdelen: [] }] })}>
          <IcoPlus /> Categorie toevoegen
        </Knop>

        <div className="flex gap-2 sticky bottom-[calc(76px+env(safe-area-inset-bottom))] bg-bg/90 backdrop-blur py-3 -mx-4 px-4">
          <Knop onClick={verwijder} aria-label="Sjabloon verwijderen" className="!px-3 text-red-600"><IcoPrullenbak /></Knop>
          <Knop className="flex-1" disabled={!gewijzigd} onClick={() => setS(structuredClone(origineel))}>Herstel</Knop>
          <Knop variant="primair" className="flex-[2]" disabled={!gewijzigd} onClick={opslaan}>{gewijzigd ? 'Wijzigingen opslaan' : 'Opgeslagen'}</Knop>
        </div>
      </div>

      <Blad
        open={!!bewerk}
        onSluit={() => setBewerk(null)}
        titel={bewerk?.nieuw ? 'Onderdeel toevoegen' : 'Onderdeel bewerken'}
        voet={
          <div className="flex gap-2">
            {!bewerk?.nieuw && (
              <Knop
                className="!px-3 text-red-600"
                aria-label="Onderdeel verwijderen"
                onClick={() => {
                  if (!bewerk) return;
                  wijzigCat(bewerk.catId, (c) => ({ ...c, onderdelen: c.onderdelen.filter((x) => x.id !== bewerk.o.id) }));
                  setBewerk(null);
                }}
              >
                <IcoPrullenbak />
              </Knop>
            )}
            <Knop variant="primair" className="flex-1" disabled={!bewerk?.o.naam.trim()} onClick={bewaarOnderdeel}>Klaar</Knop>
          </div>
        }
      >
        {bewerk && (
          <div className="space-y-4">
            <Veld label="Naam">
              <Invoer autoFocus value={bewerk.o.naam} onChange={(e) => setBewerk({ ...bewerk, o: { ...bewerk.o, naam: e.target.value } })} placeholder="Bijv. Paalsteek met één hand" />
            </Veld>
            <Veld label="Toelichting / criterium">
              <Tekstvak rows={2} value={bewerk.o.omschrijving ?? ''} onChange={(e) => setBewerk({ ...bewerk, o: { ...bewerk.o, omschrijving: e.target.value } })} />
            </Veld>
            <label className="flex items-center justify-between gap-3 min-h-[48px]">
              <span>
                <span className="block font-semibold text-sm">Verplicht voor het diploma</span>
                <span className="block text-xs text-muted">Uit = aanvullend; telt niet mee voor het diploma-advies</span>
              </span>
              <input type="checkbox" className="schakelaar" checked={bewerk.o.verplicht} onChange={(e) => setBewerk({ ...bewerk, o: { ...bewerk.o, verplicht: e.target.checked } })} />
            </label>
          </div>
        )}
      </Blad>
    </>
  );
}
