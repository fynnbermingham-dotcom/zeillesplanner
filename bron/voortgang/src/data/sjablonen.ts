import type { Categorie, DiplomaSjabloon, Discipline, Niveau } from '../types';

// Standaard diploma-sjablonen: CWO I t/m III voor Zwaardboot 1-mans, Zwaardboot 2-mans
// en Kielboot. De eisen volgen het CWO Handboek Opleidingen 2012 (hoofdstuk 2.1 en 3.1),
// toegespitst op de lesboten Open Bic, Laser Pico en 16m². Controleer de actuele
// eisen bij het CWO en pas waar nodig aan via het scherm "Diploma-sjablonen".
//
// Notatie per onderdeel:  "Naam | toelichting"
// Een "+" vooraan betekent: aanvullend (niet verplicht voor het diploma).

/** Versie van de standaardsjablonen. Ophogen als de lijsten inhoudelijk veranderen. */
export const SJABLOON_VERSIE = 2;

/** Standaardcategorieën voor een nieuw, leeg sjabloon. */
export const CATEGORIE_NAMEN = {
  tuig: 'Optuigen & Aftuigen',
  man: 'Manoeuvres onder zeil',
  aan: 'Aanleggen & Wegvaren',
  veil: 'Veiligheid & Zeemanschap',
  theo: 'Theorie',
} as const;

// De sleutels verschillen bewust van de vorige versie (tuig/man/aan/veil/theo), zodat de
// onderdeel-ids nooit botsen met die van de oude lijsten.
const CWO_CATEGORIEEN = {
  klaar: 'Boot klaarmaken & opruimen',
  varen: 'Manoeuvres onder zeil',
  wal: 'Afvaren, aankomen & afmeren',
  veilig: 'Veiligheid & bijzondere situaties',
  tweemans: 'Aanvullend tweemans',
  theorie: 'Theorie',
} as const;

type CatKey = keyof typeof CWO_CATEGORIEEN;
type Bron = Partial<Record<CatKey, string[]>>;

export function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

function bouw(
  id: string,
  naam: string,
  discipline: Discipline,
  niveau: Niveau,
  lijn: string,
  omschrijving: string,
  bron: Bron,
): DiplomaSjabloon {
  const categorieen: Categorie[] = (Object.keys(bron) as CatKey[]).map((key) => ({
    id: `${id}.${key}`,
    naam: CWO_CATEGORIEEN[key],
    onderdelen: bron[key]!.map((regel) => {
      const optioneel = regel.startsWith('+');
      const [n, oms] = regel.replace(/^\+/, '').split('|').map((x) => x.trim());
      return {
        id: `${id}.${key}.${slug(n)}`,
        naam: n,
        omschrijving: oms || undefined,
        verplicht: !optioneel,
      };
    }),
  }));
  return { id, naam, discipline, niveau, lijn, omschrijving, categorieen, standaard: true };
}

// ---------------------------------------------------------------------------
// Zwaardboot: gedeelde eisen voor 1-mans en 2-mans (handboek 2.1)
// ---------------------------------------------------------------------------

function zwaardI(tweemans: boolean): Bron {
  return {
    klaar: [
      tweemans
        ? 'Boot zeilklaar en nachtklaar maken | Mast en zeilkoker, fok aan het voorstag, schoten inscheren met achtknoop, luchtkastdoppen dicht; daarna opruimen en schoonmaken'
        : 'Boot zeilklaar en nachtklaar maken | Mast in elkaar, zeilkoker over de mast, mast borgen, giek, neerhouder en schoot; daarna zeil oprollen, zwaard en roer eruit, boot schoon',
      'Boot te water laten en verhalen | Samen tillen met rechte rug, roer in ondiep water; verhalen met peddel of lopend',
      'Hijsen en strijken van de zeilen | Optuigen/aftuigen, schoten bevestigen en borgen',
    ],
    varen: [
      tweemans
        ? 'Stand en bediening van de zeilen | Redelijke zeilstand; fok voor de wind te loevert, na de gijp overnemen'
        : 'Stand en bediening van het zeil | Steeds een redelijke zeilstand',
      'Sturen, roer- en zwaardbediening | Rechtuit en een aangegeven bocht, geen overmatig roer',
      'Overstag gaan | Aan de wind naar aan de wind, verzitten als de giek overkomt',
      'Opkruisen in breed vaarwater | Over beide boegen tegen de wind in werken',
      'Gijpen | Binnen de wind sturen, verzitten als de giek overkomt',
      'Opvangen van windvlagen | Eigen gewicht gebruiken, zo nodig schoot vieren',
      'Hangtechniek en gewichtsverdeling | Geen holle rug, hangband afstellen, juiste dwars- en lengtetrim',
    ],
    wal: [
      tweemans
        ? 'Afvaren van hogerwal en langswal | Zonder hulp (bemanning mag afduwen), zwaard omlaag, instappen aan de hoge kant'
        : 'Afvaren van hogerwal en langswal | Zonder hulp, zwaard omlaag, instappen aan de hoge kant, over de grootste hoek',
      'Onder toezicht aankomen aan hogerwal en langswal | In de wind of met killend zeil; iemand vangt op',
    ],
    veilig: [
      tweemans
        ? 'Omslaan en oprichten van de boot | Eén op het zwaard, de ander laat zich in de boot scheppen; boot niet laten wegdrijven'
        : 'Omslaan en oprichten van de boot | Doordraaien voorkomen, op het zwaard oprichten en instappen',
      'Gesleept worden | Zwaard op, achter de sleepboot aansturen',
      'Toepassing van de reglementen | BPR-regels van dit niveau op het water',
    ],
    theorie: [
      'Schiemanswerk | Twee halve steken (eerste slippend), achtknoop, paalsteek, platte knoop; lijn opschieten en beleggen op een kikker',
      'Zeiltermen | Hoger-/lagerwal, bakboord, stuurboord, loef/lij, koersen, oploeven, afvallen, overstag, gijpen, kruisrak, killen',
      'Onderdelen van de boot | 10 onderdelen noemen in de praktijk, op een tekening met 15 onderdelen',
      'Reglementen | BPR 1.01 (groot/klein schip), 1.04, 1.05, 6.04 lid 2-3, 6.17 lid 2, 3, 6 en 9',
      'Veiligheid | Wat te doen bij omslaan, bij de boot blijven, eisen aan zwemvest, wetsuit/droogpak en schoeisel',
      'Krachten op het schip | Effect van helling op het sturen',
    ],
  };
}

function zwaardII(tweemans: boolean): Bron {
  const bron: Bron = {
    klaar: [
      'Boot zeilklaar en nachtklaar maken | Zelfstandig',
      'Boot te water laten, uit het water halen en verhalen | Juiste tiltechniek, geen schade aan boot of wal',
      'Boot opruimen voor langere periode | Afwaterend en windvast, luchtkastdoppen eruit, lijnen opgeschoten',
    ],
    varen: [
      'Stand en bediening van het zeil | Redelijk juiste zeilstand, ook tijdens koerswijzigingen',
      'Sturen, roer- en zwaardbediening | Helmstokverlenger in bovenhandse greep; zwaard hoger op ruime koersen',
      'Overstag gaan | Hoog aan de wind naar hoog aan de wind met globale roltechniek',
      'Gijptechnieken | Draaigijp en S-gijp, zwaard bijna geheel op, vloeiende bocht',
      'Opkruisen in nauw vaarwater | Rekening houden met scheepvaart, lange en korte slag',
      'Aanlopen van een bovenwinds gelegen punt | Steeds hoog aan de wind, laatste slag met dwarspeiling',
      'Hangtechnieken en gewichtsverdeling | Boot nagenoeg vlak, spiegel vrij, bij weinig wind iets naar lij',
      'Boot stilleggen en weer op gang brengen | Hoog aan de wind op de plaats met schoot en wrikken, daarna vlot weg',
      'Deinzen en stilliggen | Recht in de wind achteruit, over de gekozen boeg volvallen',
      'Opvangen van windvlagen | Vlaag omzetten in snelheid, zo mogelijk planeren; hoog aan de wind iets opsturen',
      'Het varen van een driehoeksbaan | Twee kruisrakken, twee ruime rakken, een voor-de-windse rak',
    ],
    wal: [
      'Afvaren van hogerwal en langswal | Zonder hulp, zo nodig deinzen',
      'Zelfstandig aankomen aan hogerwal en langswal | Aan de wind of met een opschieter; landvast klaar, zelf afhouden',
    ],
    veilig: [
      'Omslaan en oprichten van de boot | Steven in de wind voor het oprichten',
      'Gesleept worden | Zeil weg bij achterlijke wind vóór de sleep, bij voorlijke wind in de sleep; zwaard op',
      'Aanvarings- en achtergrondpeiling maken | Over het andere schip peilen',
      'Toepassing van de reglementen | BPR-regels van dit niveau op het water',
    ],
    theorie: [
      'Schiemanswerk | Als I plus mastworp (met slipsteek) en enkele schootsteek, met functie',
      'Zeiltermen | Als I plus deinzen, opschieten en beleggen',
      `Onderdelen van de boot | 15 noemen, tekening met 20; o.a. mast, giek, helmstok, roer, zwaard, halshoek, schoothoek, grootzeil${tweemans ? ', fok' : ''}, val, schoot, landvast, blok`,
      'Reglementen | Als I plus definities (motorschip, zeilschip, zeilplank), 6.01, 6.03, 6.04 lid 6 en 8, 6.10; weten waar het BPR staat',
      'Veiligheid | Omslaan, bij de boot blijven, zwemvest, wetsuit/droogpak, schoeisel',
      'Krachten op het schip | Helling, te los of te strak zeil, zwaarddiepte en stabiliteit',
      'Gedragsregels | Goede gebruiken t.o.v. andere watersporters, milieu',
      'Weersinvloeden | Weerbericht interpreteren, onweer en zware vlagen herkennen',
      'Vaarproblematiek grote schepen | Dode hoek, zuiging, verlijeren, niet kunnen uitwijken',
      'Basisbegrippen wedstrijdzeilen | Olympische baan tekenen, startrichting en boeienvolgorde',
    ],
  };
  if (tweemans) {
    bron.tweemans = [
      'Hangtechniek met de trapeze | Bemanning zorgt steeds voor balans, vlot en vloeiend (niet mogelijk in de Pico)',
      'Varen met (a)symmetrische spinnaker | Hijsen, strijken, varen en gijpen (niet mogelijk in de Pico)',
      'Samenwerking bemanning | Zichtbaar bij overstag, gijpen, balans en spinnaker',
    ];
  }
  return bron;
}

function zwaardIII(tweemans: boolean): Bron {
  const bron: Bron = {
    klaar: [
      'Boot zeilklaar en nachtklaar maken | Inclusief mast plaatsen en strijken, volledig zelfstandig',
      'Boot te water laten, uit het water halen en verhalen | Juiste tiltechniek, geen schade',
      'Boot opruimen voor langere periode | Afwaterend en windvast, luchtkastdoppen eruit',
    ],
    varen: [
      'Stand en bediening van het zeil | Steeds een juiste zeilstand, ook tijdens koerswijzigingen',
      'Sturen, roer- en zwaardbediening | Bovenhandse greep, zwaard hoger op ruime koersen',
      'Overstag gaan | Hoog aan de wind naar hoog aan de wind met roltechniek, boot valt niet terug',
      'Gijpen met en zonder koerswijziging | Draaigijp, S-gijp, noodgijp en stormrondje',
      'Opkruisen in nauw vaarwater | Lange en korte slag, rekening met scheepvaart',
      'Aanlopen van een bovenwinds gelegen punt | Hoog aan de wind, dwarspeiling in de laatste slag',
      'Hangtechnieken en gewichtsverdeling | Juiste horizontale positie, spiegel vrij',
      'Boot stilleggen en weer op gang brengen | Op de plaats blijven en vlot wegvaren',
      'Planeren en varen op golven | Vlak varen, zeil op de schijnbare wind; oploeven en afvallen op de golf, gewicht achter tegen duiken',
      'Achteruitzeilen | Giek naar buiten duwen, recht achteruit, over de gekozen boeg volvallen',
      'Boei ronden | Boven- en benedenboei scherp ronden met juiste zwaard- en schootbediening',
      'Opvangen van windvlagen | Vlaag omzetten in snelheid, zo mogelijk planeren',
      'Wedstrijdje op een driehoeksbaan | Start met 5-, 4- en 1-minuutsein, boeien zonder achterstand ronden',
    ],
    wal: [
      'Afvaren van hogerwal en langswal | Zonder hulp, zo nodig deinzen',
      'Afvaren van lagerwal | Boot in de wind te water, roer daarna vast, goed afzetten',
      'Aankomen aan hogerwal en langswal | Aan de wind of met opschieter, zelf afhouden',
      'Aankomen aan lagerwal | Bovenwinds zeil weg of schoot uitscheren, zwaard en roer op, zo nodig uitstappen',
    ],
    veilig: [
      'Omslaan en oprichten van de boot | Ongeacht de koers, steven in de wind, zelfstandig',
      'In de sleep komen, gesleept worden en uit de sleep gaan | Hele sleep formeren en ontbinden',
      'Aanvarings- en achtergrondpeiling maken | Over het andere schip peilen',
      'Toepassing van de reglementen | BPR-regels van dit niveau op het water',
    ],
    theorie: [
      'Schiemanswerk | Als II plus mastworp op 2 manieren en dubbele schootsteek; touwsoorten, geslagen/gevlochten, schavielen',
      'Zeiltermen | Ruim 40 termen, o.a. bovenlangs, onderlangs, dwarspeiling, bezeild, opschieter, planeren, verlijeren, drift, bijliggen',
      `Onderdelen van de boot | 25 benoemen, o.a. steven, spiegel, joystick, roerblad, achterlijk, onderlijk, voorlijk${tweemans ? ', fok' : ''}, kous, schootblok`,
      'Reglementen | Volledige BPR-pakket: tekens, lichten, geluidsseinen, verkeerstekens, bruggen, sluizen; klein vaarbewijs',
      'Veiligheid | Zwemvest en zeilkleding (wanneer, hoe, drijfvermogen), warming-up, onderkoeling',
      'Krachten op het schip | Kracht en koppel, drift en voortstuwing, stabiliteit zwaardboot',
      'Gedragsregels | Ook op de wal, milieu',
      'Weersinvloeden | Weerbericht, voortekenen, Beaufort in m/s',
      'Vaarproblematiek grote schepen | Dode hoek, zuiging, verlijeren',
      'Dagelijks onderhoud | Luchtkasten aftappen, gelcoat- en zeilschade, beslag controleren',
      'Scheepstypen herkennen | 5 meest voorkomende zwaardboottypen in het eigen vaargebied',
      'Wedstrijdzeilen | Olympische baan tekenen, startrichting en boeienvolgorde',
    ],
  };
  if (tweemans) {
    bron.tweemans = [
      'Hangtechniek met de trapeze | Bemanning zorgt steeds voor balans (niet mogelijk in de Pico)',
      'Varen met (a)symmetrische spinnaker | Hijsen, strijken, varen, gijpen en halve wind (niet mogelijk in de Pico)',
      'Samenwerking bemanning | Duidelijk met twee man gevaren: overstag, gijpen, balans, spinnaker',
    ];
  }
  return bron;
}

const OMS = {
  zbI: 'CWO I: nooit gezeild; onder toezicht, regelmatige wind t/m 3 Bft, rustig en beschut water.',
  zbII: 'CWO II: niet te druk water op meren en plassen, overdag, t/m 4 Bft.',
  zbIII: 'CWO III: basis- en gevorderdenmanoeuvres en beginselen wedstrijdzeilen, meren en plassen t/m 5 Bft.',
};

// De ids zb1/zb2/zb3 blijven bestaan zodat leerlingen met dat doeldiploma gekoppeld blijven.
const zb1 = bouw('zb1', 'Zwaardboot 1-mans I', 'zwaardboot', 1, 'zwaardboot-1', `${OMS.zbI} Open Bic of Laser Pico solo.`, zwaardI(false));
const zb2 = bouw('zb2', 'Zwaardboot 1-mans II', 'zwaardboot', 2, 'zwaardboot-1', `${OMS.zbII} Open Bic of Laser Pico solo.`, zwaardII(false));
const zb3 = bouw('zb3', 'Zwaardboot 1-mans III', 'zwaardboot', 3, 'zwaardboot-1', `${OMS.zbIII} Laser Pico solo of Open Bic.`, zwaardIII(false));
const zt1 = bouw('zt1', 'Zwaardboot 2-mans I', 'zwaardboot', 1, 'zwaardboot-2', `${OMS.zbI} Laser Pico met fok.`, zwaardI(true));
const zt2 = bouw('zt2', 'Zwaardboot 2-mans II', 'zwaardboot', 2, 'zwaardboot-2',
  `${OMS.zbII} Trapeze en spinnaker zijn nodig voor twee eisen; die kunnen niet in de Pico.`, zwaardII(true));
const zt3 = bouw('zt3', 'Zwaardboot 2-mans III', 'zwaardboot', 3, 'zwaardboot-2',
  `${OMS.zbIII} Trapeze en spinnaker zijn nodig voor twee eisen; die kunnen niet in de Pico.`, zwaardIII(true));

// ---------------------------------------------------------------------------
// Kielboot (handboek 3.1), toegespitst op de 16m²
// ---------------------------------------------------------------------------

const kb1 = bouw('kb1', 'Kielboot I', 'kielboot', 1, 'kielboot',
  'CWO I: nooit gezeild; rustig water, t/m 3 Bft. Lesboot 16m².', {
  klaar: [
    'Het schip zeilklaar en nachtklaar maken | Zeilkleed eraf, kraanlijn doorzetten, fok aanslaan, schoten inscheren, vallen aanslaan; \'s avonds alles rammelvrij weg',
    'Verhalen van het schip | Zonder motor, met lijnen, vaarboom of peddel, vanuit de kuip',
    'Stilliggend hijsen en strijken van de zeilen | Kop in de wind, grootzeil en fok hijsen, strietsen, vallen opschieten',
  ],
  varen: [
    'Stand en bediening van de zeilen | Zo ver mogelijk gevierd zonder dat het voorlijk kilt',
    'Sturen, roer- en schootbediening | Aangewezen punt zonder omwegen aanzeilen',
    'Overstag gaan | Commando\'s klaar om te wenden, ree, fok bak, fok over, fok aan',
    'Opkruisen in breed vaarwater | Goed hoog aan de wind een bovenwinds punt halen',
    'Gijpen | Aankondigen, zeil pal voor de wind over, schoot snel vieren',
  ],
  wal: [
    'Afvaren van hogerwal | Kop in de wind, landvasten paraat, afzet over de grootste hoek',
    'Onder toezicht aankomen aan hogerwal | Aan de wind aankomen, snelheid met de zeilen',
    'Afmeren op de eigen ligplaats | Juiste knopen, stootkussens',
  ],
  veilig: [
    'De noodzaak van het reven onderkennen | Uitleggen aan de hand van boot, water, wind en bemanning',
    'Toepassing van de reglementen | Uitwijkregels eigen vaargebied, tijdig uitwijken',
  ],
  theorie: [
    'Schiemanswerk | Achtknoop, twee halve steken (eerste slippend), paalsteek, platte knoop; beleggen op klamp/kikker, tros opschieten',
    'Zeiltermen | Hoger-/lagerwal, bakboord, stuurboord, loef/lij, koersen, oploeven, afvallen, overstag, gijpen, kruisrak, killen',
    'Onderdelen | 15 onderdelen van de 16m² noemen, tekening met 20',
    'Veiligheid | Bij de boot blijven, eisen aan een reddingvest',
    'Reglementen | BPR 1.01, 1.04, 1.05, 6.04 lid 2-3, 6.17 lid 2, 3, 6 en 9',
    'Krachten op het schip | Effect van fok en grootzeil op het sturen, onjuiste zeilstand',
  ],
});

const kb2 = bouw('kb2', 'Kielboot II', 'kielboot', 2, 'kielboot',
  'CWO II: niet te druk water op meren en plassen, overdag, t/m 4 Bft. Lesboot 16m².', {
  klaar: [
    'Het schip zeilklaar en nachtklaar maken | Zelfstandig; goede kleding, reddingvest per persoon',
    'Verhalen van het schip | Zonder motor',
    'Stilliggend hijsen en strijken van de zeilen | Zelfstandig',
  ],
  varen: [
    'Stand en bediening van de zeilen | Zeilen ondersteunen het sturen',
    'Sturen, roer- en schootbediening | Aangewezen punt zonder omwegen',
    'Overstag gaan | Met commando\'s, weinig roer',
    'Opkruisen in nauw vaarwater | Korte slag met een knik in de schoot',
    'Gijpen en gijpen kunnen vermijden | Stormrondje of grootzeil strijken',
  ],
  wal: [
    'Afvaren van hogerwal | Inclusief deinzen',
    'Aankomen aan hogerwal onder alle omstandigheden | Zonder dwarspeiling, loodrecht op de wal, aan loef afstappen',
    'Afmeren van het schip | 3 tot 6 lijnen, eerst tegen wind of stroom in',
  ],
  veilig: [
    'Kunnen reven op het eigen schip | Zelf reven op de 16m²',
    'Man-over-boordmanoeuvre | Afvallen, ca. 4 bootlengtes, oploeven, man dwars, overstag, aan lij langs, aan loef binnenhalen',
    'Loskomen van aan de grond | Afsturen, krengen, vaarboom, zwaard op, zo nodig zeil weg en terugduwen',
    'Gebruik buitenboordmotor | Starten/stoppen, aanleggen, afvaren, afmeren, keren; toetsen op de volgboot',
    'Toepassing van de reglementen | Uitwijkregels eigen vaargebied',
  ],
  theorie: [
    'Schiemanswerk | Als I plus mastworp (met slipsteek) en enkele schootsteek, met functie',
    'Zeiltermen | Als I plus deinzen, opschieten en beleggen',
    'Onderdelen | 25 noemen, tekening met 30; o.a. blok, landvast, kiel, zwaard, helmstok, roer, mast, giek, val, schoot, grootzeil, fok',
    'Veiligheid | Bij de boot blijven, reddingvest',
    'Reglementen | Als I plus definities, 6.01, 6.03, 6.04 lid 6 en 8, 6.10; weten waar het BPR staat',
    'Krachten op het schip | Fok, grootzeil en helling op het sturen',
    'Gedragsregels | Andere watersporters, milieu',
    'Weersinvloeden | Weerbericht, onweer en zware vlagen herkennen',
    'Vaarproblematiek grote schepen | Dode hoek, zuiging, verlijeren',
  ],
});

const kb3 = bouw('kb3', 'Kielboot III', 'kielboot', 3, 'kielboot',
  'CWO III: zelfstandig een dagtocht varen op meren, plassen en kanalen, t/m 6 Bft (handboek 2012; cwo.nl noemt nu 5 Bft). Lesboot 16m².', {
  klaar: [
    'Het aanslaan van de zeilen | Grootzeil en fok aan de rondhouten van de 16m²',
    'Het schip zeilklaar maken en klaarmaken voor de nacht | Zelfstandig',
    'Verhalen van het schip | Zonder motor',
    'Hijsen en strijken, stilliggend en varend | Hoger dan halve wind eerst grootzeil; ruimer eerst fok',
  ],
  varen: [
    'Stand en bediening van de zeilen | Juiste zeilstand bij rechte koers en bochten',
    'Bovenwinds gelegen punt kunnen bezeilen | Zo min mogelijk slagen, achterlijker-dan-dwarspeiling',
    'Opkruisen in nauw vaarwater | Korte slag met een knik in de schoot',
    'Gijpen en gijpen kunnen vermijden | Stormrondje, grootzeil strijken',
    'Eenvoudige zeil- en scheepstrim | Bolling van het zeil aanpassen, boot licht naar lij',
    'Terminologie | Juiste termen aan boord en tussen schepen',
  ],
  wal: [
    'Afvaren van en aankomen aan hogerwal | Onder alle omstandigheden, zo nodig deinzen',
    'Aankomen aan lagerwal | Zeilen bovenwinds strijken, opdraai- of afstopmethode, bemanning laag',
    'Afmeren | 3 tot 6 lijnen, eerst tegen wind of stroom in',
    'Eenvoudig ankeren | Geen lijn om het anker, laten ingraven, boot in de wind',
  ],
  veilig: [
    'Man-over-boordmanoeuvre | Zelfstandig als schipper',
    'Kunnen reven op het eigen schip | Op de 16m²',
    'Loskomen van aan de grond | Afsturen, krengen, vaarboom, zwaard op',
    'Bedienen van een binnen- of buitenboordmotor | Als II plus stilliggen op open water; toetsen op de volgboot',
    'Schiemanswerk in de praktijk | Touwwerk gebruiken en onderhouden, tros beleggen op een bolder',
    'Aanvarings- en achtergrondpeiling maken | Over het andere schip peilen',
    'Toepassing van de reglementen | Uitwijkregels eigen vaargebied',
  ],
  theorie: [
    'Schiemanswerk | Als II plus mastworp en schootsteek op 2 manieren, bolder; touwsoorten, schavielen',
    'Zeiltermen | Ruim 40 termen, inclusief bak houden',
    'Onderdelen | 40 benoemen, o.a. voorsteven, spiegel, sluiting, kous, hoosvat, roerblad, halstalie, lijken',
    'Veiligheid | Bij de boot blijven, zwemvest/reddingvest',
    'Reglementen | Volledige BPR-pakket: tekens, lichten, geluidsseinen, verkeerstekens, bruggen, sluizen; klein vaarbewijs',
    'Krachten op het schip | Kracht en koppel, drift, gewichts- en vormstabiliteit',
    'Gedragsregels, vlagvoering en jachtetiquette | Vlagvoering eigen schip',
    'Weersinvloeden | Beaufort in m/s, waarschuwingen',
    'Vaarproblematiek grote schepen | Dode hoek, zuiging, verlijeren',
    'Dagelijks onderhoud | Beslag controleren, kleine schade, buitenboordmotor',
    'Reefsystemen | Reefsysteem van de 16m² en twee andere systemen',
  ],
});

export const STANDAARD_SJABLONEN: DiplomaSjabloon[] = [kb1, kb2, kb3, zb1, zb2, zb3, zt1, zt2, zt3];

export const STANDAARD_BOOTTYPES: Record<Discipline, string[]> = {
  kielboot: ['16m²', 'Valk', 'Randmeer', 'Tirion', 'Schakel'],
  zwaardboot: ['Open Bic', 'Laser Pico', 'Laser Pico (dubbel)', 'Optimist', 'RS Feva', 'Laser / ILCA'],
};
