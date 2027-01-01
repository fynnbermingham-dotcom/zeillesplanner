// CWO-eisen per opleiding (Handboek Opleidingen 2012), eigen samenvatting, met de oefeningen die erbij horen.
// Wat niet op de school is (spinnaker, trapeze, buitenboordmotor) is weggelaten.
const EISEN = {
  e_klaar:'Zeilklaar en nachtklaar maken', e_aanslaan:'Zeilen aan- en afslaan', e_water:'Te water laten, verhalen en eruit halen', e_verhalen:'Verhalen van het schip',
  e_hijsen:'Zeilen hijsen en strijken', e_stand:'Stand en bediening van de zeilen', e_sturen:'Sturen, roer, zwaard en schoot', e_overstag:'Overstag gaan', e_gijp:'Gijpen',
  e_vermijd:'Gijp vermijden (stormrondje)', e_kruisen:'Opkruisen in breed vaarwater', e_nauw:'Opkruisen in nauw vaarwater', e_bovenwinds:'Bovenwinds punt aanlopen',
  e_afhw:'Afvaren van hoger wal en langswal', e_aflw:'Afvaren van lager wal', e_aankhw:'Aankomen aan hoger wal en langswal', e_aanklw:'Aankomen aan lager wal',
  e_afmeren:'Afmeren', e_gewicht:'Gewichtsverdeling en hangen', e_stil:'Boot stilleggen en op gang brengen', e_omslaan:'Omslaan en oprichten',
  e_bijz:'Deinzen en stilliggen', e_achteruit:'Achteruitzeilen', e_planeren:'Planeren en varen op golven', e_boei:'Boei ronden', e_vlagen:'Veilig handelen bij windvlagen',
  e_trim:'Zeiltrim', e_sleep:'In de sleep: vast, varen en los', e_tocht:'Puzzel- of toertocht', e_wedstrijd:'Wedstrijdzeilen en driehoeksbaan', e_bemannen:'Bemannen: samenwerken en fok',
  e_mob:'Man-overboordmanoeuvre', e_reefnood:'Weten wanneer je moet reven', e_reven:'Reven', e_anker:'Eenvoudig ankeren', e_grond:'Loskomen van aan de grond',
  e_peiling:'Aanvarings- en achtergrondpeiling', e_opruimen:'Boot opruimen voor langere tijd', e_regels:'Reglementen toepassen op het water',
  t_schie:'Theorie: schiemanswerk (knopen)', t_termen:'Theorie: zeiltermen en onderdelen', t_regels:'Theorie: reglementen (BPR)', t_veilig:'Theorie: veiligheid',
  t_onderhoud:'Theorie: onderhoud van de boot', t_schepen:'Theorie: grote en andere schepen', t_krachten:'Theorie: krachten op de boot', t_gedrag:'Theorie: gedragsregels en vlaggen',
  t_weer:'Theorie: weer', t_wedstrijd:'Theorie: wedstrijdzeilen', t_reef2:'Theorie: twee andere reefsystemen'
};
const doelNaam = k => DOELEN[k] || EISEN[k] || k;
const raakt = (o,doel) => (o.doelen||[]).includes(doel) || (o.eisen||[]).includes(doel);

const OPL = {j1:'Jeugdzeilen 1-mans', j2:'Jeugdzeilen 2-mans', z1:'Zwaardboot 1-mans', z2:'Zwaardboot 2-mans', k:'Kielboot'};
const R = s => s.split(' ').map(x=>'e_'+x), TH = s => s.split(' ').map(x=>'t_'+x);
const J1 = [
  {p:R('klaar water hijsen stand sturen overstag kruisen gijp afhw aankhw'), t:TH('schie termen regels veilig')},
  {p:R('klaar water stand sturen overstag gijp kruisen bovenwinds afhw aankhw gewicht stil omslaan bijz vlagen sleep'), t:TH('schie termen regels onderhoud veilig')},
  {p:R('klaar aanslaan water stand sturen overstag gijp bovenwinds nauw afhw aflw aankhw aanklw gewicht stil omslaan planeren achteruit afmeren vlagen trim sleep tocht wedstrijd'), t:TH('schie termen regels onderhoud schepen')}
];
const J2 = J1.map((n,i)=>({p:[...n.p,'e_bemannen',...(i===2?['e_mob','e_bijz']:[])], t:n.t}));
const Z1 = [
  {p:R('klaar water hijsen stand sturen overstag kruisen gijp afhw aankhw vlagen gewicht omslaan sleep regels'), t:TH('schie termen regels veilig krachten')},
  {p:R('klaar water stand sturen overstag gijp nauw bovenwinds afhw aankhw gewicht stil omslaan bijz vlagen sleep wedstrijd opruimen peiling regels'), t:TH('schie termen regels veilig krachten gedrag weer schepen wedstrijd')},
  {p:R('klaar water stand sturen overstag gijp nauw bovenwinds afhw aflw aankhw aanklw gewicht stil omslaan planeren achteruit boei vlagen sleep wedstrijd opruimen peiling regels'), t:TH('schie termen regels veilig krachten gedrag weer schepen onderhoud wedstrijd')}
];
const Z2 = Z1.map((n,i)=>({p:i===1?[...n.p,'e_bemannen']:n.p, t:n.t}));
const KB = [
  {p:R('klaar verhalen hijsen stand sturen overstag kruisen gijp afhw aankhw afmeren reefnood regels'), t:TH('schie termen veilig regels krachten')},
  {p:R('klaar verhalen hijsen stand sturen overstag nauw gijp vermijd afhw aankhw afmeren reven regels mob grond'), t:TH('schie termen veilig regels krachten gedrag weer schepen')},
  {p:R('aanslaan klaar verhalen hijsen stand bovenwinds nauw gijp vermijd afhw aankhw mob aanklw afmeren reven anker trim grond peiling regels'), t:TH('schie termen veilig regels krachten gedrag weer schepen onderhoud reef2')}
];
const CWO = {j1:J1, j2:J2, z1:Z1, z2:Z2, k:KB};

// Welke CWO-opleidingen horen bij deze les? Een gemengde groep kan er twee hebben.
function opleidingen(inp){
  const uit=[], zw=(inp.boten||[]).some(b=>b!=='K');
  if(zw){const z=/Zwaard/.test(inp.opl||''), m=/1-mans/.test(inp.opl||'')?1:/2-mans/.test(inp.opl||'')?2:(+inp.crew===1||!inp.boten.includes('P')?1:2);uit.push((z?'z':'j')+m)}
  if((inp.boten||[]).includes('K'))uit.push('k');
  return uit;
}
// Eisen die voor elk gekozen CWO-niveau gelden.
function eisenVoor(inp){
  const niv=(inp.niveaus||[]).filter(n=>n>0), ops=opleidingen(inp);
  const per=niv.map(n=>new Set(ops.flatMap(o=>[...CWO[o][n-1].p,...CWO[o][n-1].t])));
  return new Set(per.length?[...per[0]].filter(e=>per.every(s=>s.has(e))):[]);
}

const N123=[1,2,3];
const w=(id,naam,niveaus,boten,min,max,eisen,schets,doel,opzet,fouten,makkelijker,moeilijker,letop,extra)=>
  ({id,naam,soort:'oefening',cwo:true,niveaus,boten,min,max,eisen,doelen:[],boeien:1,compact:true,schets,doel,opzet,fouten,makkelijker,moeilijker,letop,...extra});
OEFENINGEN.push(
w('c01','Hijsen en strijken op het water',N123,ALLE,1,3,['e_hijsen','e_klaar'],'stilliggen',
 'Zelf zeilen hijsen en strijken terwijl de boot in de wind ligt.',
 'Lig met de boeg in de wind, ruim vrij van wal en vaarweg. Bij de volgboot in de buurt: zeil strijken, netjes vastzetten en weer hijsen. Kielboot CWO 3 doet het ook varend: eerst de fok, dan het grootzeil.',
 ['Boot ligt niet in de wind','Grootschoot staat vast','Val niet vrij of door de war'],'Eerst aan de kant of aan de steiger.','Varend strijken en hijsen, of op tijd.','Controleer eerst de ruimte aan lij: je drijft weg.'),
w('c02','Verhalen met de kielboot',N123,['K'],1,4,['e_verhalen','e_afmeren'],'aanleggen',
 'De kielboot veilig met de hand of vaarboom naar een andere ligplaats brengen.',
 'Verplaats de boot langs de steiger naar een andere plek. Eén leerling is schipper, de anderen houden voor- en achterlijn en een stootwil. Alleen duwen en trekken, niemand springt.',
 ['Beide lijnen tegelijk los','Afhouden met voet of hand tussen boot en wal','Geen duidelijke schipper'],'Instructeur zegt elke stap voor.','Verhalen om een hoek of langs een andere boot.','Handen en voeten nooit tussen boot en steiger.'),
w('c03','Te water, verhalen en eruit',N123,Z,1,4,['e_water','e_klaar'],'afvaren',
 'De boot samen te water laten, verplaatsen en weer uit het water halen.',
 'Werk in tweetallen of viertallen: trailer of helling, boot te water, zwaard en roer klaar, een stukje verhalen aan de wal en weer eruit. Iedereen is een keer de aanwijzer.',
 ['Boot over de bodem slepen','Roer en zwaard al omlaag op ondiep water','Tillen met een kromme rug'],'Met extra helpers.','Op tijd, zonder dat de romp de kant raakt.','Tillen doe je met genoeg mensen en vanuit de benen.'),
w('c04','Zeilstanden-rondje',[0,1,2,3],ALLE,1,4,['e_stand','e_sturen'],'driehoek',
 'Op elke koers de juiste zeilstand en een rustige roerhand.',
 'Vaar rondjes om de volgboot. Bij elk fluitsignaal een nieuwe koers: aan de wind, halve wind, ruime wind. Leerling stelt eerst het zeil: vieren tot het klappert en dan iets aanhalen.',
 ['Zeil te strak op ruime wind','Te grote roerbewegingen','Niet naar het zeil kijken'],'Alleen halve wind en aan de wind.','Leerling noemt zelf de koers en vaart een stuk zonder roer.','Gijpen alleen als de leerling dat al kan.'),
w('c05','Kruisen in nauw vaarwater',[2,3],ALLE,2,4,['e_nauw','e_overstag'],'nauw',
 'Opkruisen tussen twee oevers: snelheid houden en op tijd overstag.',
 'Leg met boeien een strook van 30 tot 40 meter breed, recht in de wind. Kruis erdoorheen. Let op de lange en de korte slag als de wind scheef staat.',
 ['Te laat overstag bij de rand','In de korte slag niet genoeg snelheid maken','Te hoog sturen en stilvallen'],'Bredere strook.','Smallere strook en tegenliggers met voorrang.','Oefen met boeien, niet tussen echte oevers bij scheepvaart.'),
w('c06','Langswal aankomen en afvaren',N123,Z,1,4,['e_afhw','e_aankhw'],'aanleggen',
 'Aankomen en wegvaren als de wind langs de wal waait.',
 'Kies een steiger met de wind er langs. Aankomen: tegen de wind in op de steiger aan, vaart minderen door te vieren. Afvaren met gehesen zeilen kan alleen met de boeg in de wind: stootwil achteraan, iemand op de wal duwt schuin naar voren, grootschoot aan en zeilen. (Shell-boek blz. 64-65)',
 ['Met de wind mee aankomen','Te veel vaart','Boeg de verkeerde kant op duwen'],'Helper vangt de boot op.','Aankomen op een precies aangewezen plek.','Vooraf afspreken waar je heen vaart als het mislukt.'),
w('c07','Afvaren van lager wal',[3],Z,1,3,['e_aflw'],'lagerwal',
 'Wegkomen van een wal waar de wind op staat.',
 'Peddel of roei eerst een stuk van de wal, met of zonder gezet zeil, of laat een helper de boot in het verlengde van de giek afduwen. Zet zwaard en roer pas als het diep genoeg is.',
 ['Zwaard te vroeg omlaag','Zeil vastzetten en dwars liggen','Te weinig vaart voor de eerste slag'],'Volgboot sleept het eerste stuk.','Zonder helper van de wal komen.','Alleen bij een zachte, vrije wal.'),
w('c08','Aankomen aan lager wal',[3],ALLE,1,3,['e_aanklw'],'lagerwal',
 'Gecontroleerd aankomen terwijl de wind je naar de wal duwt.',
 'Zwaardboot: haal boven het water de schoot of het bovenste tuig los, haal op tijd zwaard en roer op. Kielboot: stootwillen klaar, grootzeil op aan de windse koers strijken, dan opdraaien of afstoppen met een lijn.',
 ['Zeil te laat strijken','Zwaard raakt de bodem','Met hand of voet afhouden'],'Eerst bij een boei doen alsof die de wal is.','Leerling is schipper en geeft de opdrachten.','Kies een zachte oever zonder obstakels. Niemand vooraan tussen boot en wal.',{maxK:4}),
w('c09','Afmeren',N123,ALLE,1,4,['e_afmeren'],'aanleggen',
 'De boot zo vastleggen dat hij lang veilig blijft liggen.',
 'Leg aan en meer af met zo min mogelijk lijnen, maar minstens drie. Eerst de lijn die wind of stroom tegenhoudt. Stootwillen goed hangen en de lijn op de kikker beleggen.',
 ['Lijnen te kort','Verkeerde lijn eerst','Rommel op de kikker'],'Voorbeeld naast de oefenplek.','Afmeren zonder hulp binnen drie minuten.','Controleer of de boot anderen niet kan raken.'),
w('c10','Vlagen opvangen',N123,ALLE,3,4,['e_vlagen','e_gewicht'],'gewicht',
 'Op tijd reageren op een vlaag: vieren, hangen en oploeven.',
 'Vaar aan de wind heen en weer. Leerlingen kijken op het water waar de vlaag aankomt en roepen "vlaag". Dan iets vieren, gewicht naar loef en een beetje oploeven.',
 ['Niet vooruit kijken naar het water','Schoot vastgeklemd','Te veel oploeven en stilvallen'],'Instructeur roept de vlaag.','Boot vlak houden zonder snelheid te verliezen.','Schoot altijd in de hand.',{maxK:5}),
w('c11','Hangen en gewicht',N123,Z,2,4,['e_gewicht'],'gewicht',
 'De boot vlak houden met je lichaam.',
 'Vaar halve en aan de wind. Bij elk signaal: iets meer aanhalen en meehangen, dan vieren en binnenboord. In tweetallen spreken ze af wie wanneer hangt.',
 ['Vanuit de knieën hangen in plaats van met je hele lichaam','Voeten niet onder de hangband','Te laat terugkomen'],'Zittend op de rand.','Boot vlak houden bij wisselende wind.','Niet hangen zonder reddingvest.'),
w('c12','Planeren en golven',[3],Z,4,5,['e_planeren'],'halfOver',
 'De boot in plané brengen en zonder duiken door golven sturen.',
 'Vaar ruime wind op een lang rak. Gewicht naar achteren, zwaard iets omhoog, zeil aantrekken in de vlaag. Tegen de golven in weer iets naar voren.',
 ['Achterin blijven zitten als de vlaag weg is','Boeg duikt in de golf','Zeil niet bijstellen'],'Alleen voelen hoe de boot versnelt.','Zo lang mogelijk in plané blijven.','Alleen met volgboot dichtbij en met genoeg ruimte aan lij.'),
w('c13','Sleepoefening',N123,Z,1,4,['e_sleep'],'sleep',
 'Een sleeplijn aannemen, in de sleep varen en weer loskomen.',
 'De volgboot komt langs en geeft de lijn aan. Leg hem met een slag om de mast en houd hem in de hand, nooit vastgeknoopt. Zeil strijken of los, zwaard half, achter de volgboot aan sturen en op teken loslaten.',
 ['Lijn vastknopen','Niet achter de volgboot aan sturen','Te laat loslaten'],'Eén boot, heel rustig varen.','Een sleep van meer boten vormen.','Motor uit of in vrij als iemand in het water ligt. Nooit een lijn om je hand.'),
w('c14','Drenkeling oppikken met de zwaardboot',[3],['P'],1,3,['e_mob','e_bemannen'],'mob',
 'Samen een pop uit het water halen zonder om te slaan.',
 'Gooi een pop of stootwil uit. Roep "man overboord" en blijf wijzen. Afvallen, afstand nemen, terugkomen op een aan de windse koers en stil naast de pop liggen. Loefzijde binnenhalen.',
 ['De pop uit het oog verliezen','Te hard aankomen','Aan de lage kant binnenhalen'],'Instructeur noemt elke stap.','Zonder aanwijzing, als verrassing.','Altijd met een pop, nooit met een mens.'),
w('c15','Ankeren',[3],['K'],1,3,['e_anker'],'anker',
 'In nood het anker goed kunnen gebruiken.',
 'Zoek een rustige plek buiten de vaarweg. Controleer dat er geen lijn om het anker zit. Boot in de wind, anker van voren laten zakken, ruim lijn uitgeven en beleggen. Kijk met twee punten aan de wal of je blijft liggen. Anker op: lijn inhalen tot boven het anker en dan breken.',
 ['Anker gooien in plaats van laten zakken','Te weinig lijn','Lijn niet vastgemaakt aan de boot'],'Eerst droog uitleggen met het echte anker.','Leerling kiest zelf de plek en noemt waarom.','Nooit in of bij de vaarweg. Voet en hand niet in een lus van de ankerlijn.'),
w('c16','Loskomen van aan de grond',[2,3],['K'],1,3,['e_grond'],'stilliggen',
 'Weten wat je doet als de kiel de bodem raakt, in de goede volgorde.',
 'Doe het als droge oefening op het water: instructeur roept "vast". Leerlingen doen de stappen: van de ondiepte afsturen, de boot schuin laten hangen, met de vaarboom door de wind draaien of een gijp maken, anders zeil strijken en via dezelfde weg terugduwen.',
 ['Doorvaren de ondiepte op','Meteen overboord stappen','Vaarboom niet klaar'],'Samen de volgorde opnoemen.','Leerling is schipper en verdeelt de taken.','Vaar niet expres vast.'),
w('c17','Peilen: ga je botsen?',[2,3],ALLE,1,4,['e_peiling'],'kruisrak',
 'Met een aanvarings- of achtergrondpeiling zien of je op ramkoers ligt.',
 'Vaar twee koersen die elkaar kruisen, ruim uit elkaar. Kijk naar de andere boot tegen de achtergrond: schuift de achtergrond niet, dan ga je botsen. Roep "voor", "achter" of "botsing" en handel volgens de regels.',
 ['Pas kijken als de boot al dichtbij is','Zelf van plek wisselen tijdens het peilen'],'Peilen op de volgboot die stilligt.','Peiling en voorrangsregel samen noemen.','Wijk altijd op tijd uit.'),
w('c18','Puzzeltocht',[3],Z,2,3,['e_tocht','e_bovenwinds'],'volg',
 'Zelfstandig een route varen en onderweg problemen oplossen.',
 'Geef elk duo een kaart met opdrachten: tel een boei, zoek een baken, kom op tijd terug. Vaar in een afgesproken gebied met de volgboot erbij.',
 ['Niet samen overleggen','Te ver uit elkaar varen','Tijd vergeten'],'Route met de volgboot voorop.','Leerlingen maken zelf de volgorde van de route.','Gebied ruim buiten de vaarweg en rustgebieden.'),
w('c19','Zeil trimmen',[3],ALLE,2,4,['e_trim','e_stand'],'gewicht',
 'De bolling van het zeil begrijpen en aanpassen.',
 'Vaar aan de wind. Verander steeds één ding: halstalie, neerhouder, schoot of de plek van de bemanning. Kijk naar tell-tales en snelheid en benoem wat er gebeurt.',
 ['Alles tegelijk veranderen','Niet naar de tell-tales kijken','Boot scheef laten hangen'],'Alleen de schoot en de neerhouder.','Twee boten naast elkaar en vergelijken.','',{maxK:5}),
w('c20','Wisselen van taak',N123,['P','K'],1,4,['e_bemannen'],'aanlegLus',
 'Stuurman en fokkenist werken samen met duidelijke commando\'s.',
 'Vaar een lus met overstag en gijp. Na elke ronde een andere taak. Commando en antwoord altijd hardop: "klaar om te wenden", "klaar", "ree".',
 ['Commando zonder antwoord','Fok te vroeg of te laat','Beiden aan dezelfde kant'],'Alleen overstag.','Zonder instructie van buiten, de fokkenist navigeert.','Boot stil bij het wisselen van plaats.')
);

const t=(id,naam,niveaus,eisen,min5,doel,opzet,fouten,makkelijker,moeilijker,extra)=>
  ({id,naam,soort:'wal',cwo:true,binnen:true,spel:true,theorie:true,niveaus,eisen,doelen:[],min5,doel,opzet,fouten,makkelijker,moeilijker,...extra});
WALLESSEN.push(
t('t01','Knopen-estafette met snoep',[0,1,2,3],['t_schie'],10,
 'Knopen leggen en weten waarvoor ze zijn.',
 'Twee teams. Per beurt rent er één naar de tafel, trekt een kaartje (achtknoop, slipsteek, paalsteek, mastworp, schootsteek, kikker beleggen) en legt de knoop. Goed én kunnen zeggen waarvoor: een snoepje in de teampot. Aan het eind verdelen.',
 ['Knoop leggen zonder te weten waarvoor','Alleen de snelste mag'],'Dropveters als touw: eerst leggen, dan opeten.','Blind of met één hand, of de schootsteek dubbel.'),
t('t02','Plak het onderdeel',[0,1,2,3],['t_termen'],10,
 'Onderdelen en zeiltermen kennen.',
 'Leg een boot of een grote tekening neer en geef elk team plakbriefjes met namen. Om de beurt rennen en plakken. Daarna roept jij een term (loefzijde, hoge zijde, killen) en iedereen doet hem na of wijst hem aan. Snoepje per goed antwoord.',
 ['Roepen zonder aanwijzen','Bakboord en stuurboord omdraaien'],'Zes onderdelen met een plaatje.','Twintig onderdelen, of termen uitbeelden zonder praten.'),
t('t03','Snoepboten: wie heeft voorrang?',N123,['t_regels','e_regels'],10,
 'De voorrangsregels uit het BPR toepassen.',
 'Teken een vaarwater op een vel. Snoepjes zijn boten: zuurtje is zeilboot, drop is motorboot, grote mars is vrachtschip. Leg een situatie, teams zeggen wie wijkt en waarom. Goed: je mag de boot houden.',
 ['De windrichting vergeten','Klein en groot schip verwarren','Antwoord zonder regel'],'Alleen twee zeilboten.','Vaarweg, stuurboordwal en oplopen erbij.'),
t('t04','Hoekenspel veiligheid',[0,1,2,3],['t_veilig'],10,
 'Weten wat je doet bij omslaan, onweer en kou.',
 'Elke hoek van de ruimte is een antwoord. Lees een situatie voor, iedereen rent naar een hoek en één uit de hoek legt uit waarom. Laat daarna één leerling op tijd een reddingvest goed aandoen.',
 ['Achter de groep aan rennen','Niet bij de boot blijven bij omslaan'],'Twee hoeken: waar of niet waar.','Leerlingen bedenken zelf de situaties.'),
t('t05','Dokter van de boot',N123,['t_onderhoud'],10,
 'Weten hoe je boot, zeil en touw onderhoudt, ook in de winter.',
 'Leg kapotte of vieze spullen neer (zandige schoot, nat zeil, geschaafde lijn, losse sluiting). Teams zijn dokters: wat is er mis, wat is het medicijn? Beste recept krijgt snoep.',
 ['Nat zeil opbergen','Zand in het touw niet zien','Zon en schavielen vergeten'],'Drie spullen.','Een winterklaar-plan maken in de goede volgorde.'),
t('t06','De dode hoek',N123,['t_schepen'],10,
 'Begrijpen dat een groot schip je niet ziet en niet kan uitwijken.',
 'Eén leerling is kapitein achter een stapel dozen of stoelen. De rest kruipt als bootje rond en bevriest bij "stop". Wie ziet de kapitein niet? Plak die plekken af met tape. Daarna kort: zuiging, diepgang, windvang.',
 ['Denken dat een schip kan remmen','Achter of vlak voor het schip denken dat het veilig is'],'Alleen de dode hoek.','Scheepstypen raden van een foto: wie vaart er op de Amer?'),
t('t07','Trek aan de boot',N123,['t_krachten'],10,
 'Voelen wat wind, zwaard en zeilen met de boot doen.',
 'Een leerling is de mast. Anderen duwen en trekken aan touwen: grootzeil, fok, wind en zwaard. Laat de groep voorspellen of de boot oploeft, afvalt of helt en test het. Goede voorspelling: snoepje.',
 ['Denken dat de wind alleen duwt','Helling en sturen los van elkaar zien'],'Alleen helling en gewicht.','Teken ware, vaart- en schijnbare wind erbij.'),
t('t08','Weerman-show',[2,3],['t_weer'],10,
 'Een weerbericht begrijpen en onweer en zware vlagen zien aankomen.',
 'Duo\'s krijgen een echt weerbericht of foto\'s van wolken en presenteren als weerman: windkracht, vlagen, onweer, wel of niet varen. De klas stemt met duimen. Beste show kiest het snoep.',
 ['Alleen de windkracht noemen','Vlagen vergeten'],'Kiezen uit drie foto\'s.','Ook zeggen wat je doet als het halverwege omslaat.'),
t('t09','Goed of fout, vlag omhoog',[2,3],['t_gedrag'],10,
 'Goede gewoontes op het water, vlaggen en zorg voor de natuur.',
 'Leerlingen spelen korte scènes: door een wedstrijd varen, afval overboord, hard langs een visser, een vlag verkeerd. De rest steekt rood of groen omhoog en zegt wat beter kan.',
 ['Alleen het eigen gelijk zien','Natuur en rustgebieden vergeten'],'Jij speelt de scènes.','Leerlingen bedenken zelf een twijfelgeval.'),
t('t10','Start met snoepboten',[2,3],['t_wedstrijd'],10,
 'Start, driehoeksbaan en voorrang bij de boei begrijpen.',
 'Zet een baan uit op tafel of vloer. Elk kind is een boot met een snoepje. Fluit de start af, zet om de beurt een stap volgens de wind en los de boeiruzies samen op. Winnaar deelt uit.',
 ['Te vroeg starten','Recht tegen de wind in varen'],'Alleen startlijn en één boei.','Vlagsignalen en strafrondje erbij.'),
t('t11','Reef-carrousel',[3],['t_reef2'],10,
 'Twee andere reefsystemen kennen dan die op de eigen boot.',
 'Drie tafels met foto\'s of modellen: bindrif, rolrif, steekrif of rolfok. Groepjes rouleren en leggen het systeem daarna aan de volgende groep uit. Goede uitleg: snoep.',
 ['Alleen de naam kennen','Niet weten wanneer je reeft'],'Alleen herkennen.','Voor- en nadelen tegen elkaar zetten.'),
t('t13','Wie wijkt? Zet de situatie neer',N123,['t_regels','e_regels'],10,
 'Weten wie voorrang verleent en waarom.',
 'Zet met speelgoedbootjes of snoep een situatie neer met windpijl en geef elk team een bordje. Een klein zeilschip wijkt als het oploopt, voor wie stuurboordwal houdt, voor grote schepen, bij het invaren van een hoofdvaarwater, met het zeil over stuurboord tegen zeil over bakboord, en met gelijke boeg als het de loefboot is. Een motorboot wijkt meestal voor zeil en spierkracht. Goed antwoord met reden: snoep. (Shell-boek blz. 96-101)',
 ['Denken dat je voorrang mag nemen','Vergeten dat je altijd een aanvaring moet voorkomen','Klein en groot schip (20 meter) verwarren'],'Alleen twee zeilboten.','Een team bedenkt de situatie, het andere lost op.'),
{...t('t12','Reven of niet?',N123,['e_reefnood','t_weer'],10,
 'Op tijd besluiten dat het zeil kleiner moet.',
 'Laat foto\'s of verhalen zien met boot, water, windkracht en bemanning. Iedereen kiest kant: reven of niet. Wie kan uitleggen krijgt een snoepje. Sluit af met reven aan de steiger.',
 ['Wachten tot het al te hard waait','Niet op de bemanning letten'],'Alleen windkracht.','Leerling is schipper en verdedigt de keuze.'),theorie:false},
t('c21','Optuigrace en nachtklaar',N123,['e_klaar','e_aanslaan'],15,
 'Boot vlot en goed op- en aftuigen, met zeil aan- en afslaan.',
 'Teams slaan het zeil aan, tuigen op en maken daarna nachtklaar. Jij keurt: elke fout is tien strafseconden. Materiaal: boten op de kant.',
 ['Haasten en iets vergeten','Zeil nat of los opbergen'],'Met een fotokaart van de stappen.','Zonder overleg, alleen gebaren.',{binnen:false,theorie:false}),
t('c22','Winterklaar',[2,3],['e_opruimen','t_onderhoud'],15,
 'De boot voor lange tijd opruimen.',
 'Verdeel taken: schoonmaken, drogen, opschieten, labelen en controleren op schade. Elk team levert een lijstje in van wat kapot is.',
 ['Iets nat wegleggen','Schade niet melden'],'Eén onderdeel per team.','Team maakt zelf de checklist.',{binnen:false,theorie:false})
);
// Aanvullingen uit het Shell-boek (J. Peter Hoefnagels, 7e druk, 2019), in eigen woorden.
const BOEK={
 o02:{fouten:['Nog niet aan de nieuwe loefkant zitten vóór je de schoot binnenhaalt','Doorsturen na de gijp, waardoor de boot oploeft','De helmstok loslaten','Niet vooraf controleren of je echt voor de wind vaart'],
  extra:'Voor de wind herken je aan: rimpels recht van achter, vaantje naar voren en de fok rustig te loevert. (Shell-boek blz. 80-83)'},
 o04:{extra:'Maak eerst de lange slag. Overstag als je het doel dwars peilt. (Shell-boek blz. 72-73)'},
 o09:{extra:'Aankomen doe je aan de wind, op de sliplijn: daar vangt een helemaal gevierd grootzeil geen wind. Eerst de fok vieren. Te veel vaart? Overstag en opnieuw. (Shell-boek blz. 88-95)',
  letop:'De walman stapt en springt niet, en houdt de boot vanaf de wal af, nooit vanaf de boot. Zeilend aankomen aan lager wal kan niet. Nooit aanleggen in het riet.'},
 o10:{opzet:'Hoger wal: kies over welke boeg je wegvaart en ga aan de toekomstige loefkant zitten. Grootschoot helemaal los, fokkenschoot klaar, roer recht. Kijk of het vrij is. De walman houdt de boot aan de voorstag, duwt de steven de goede kant op en stapt in. Fok bak tot de boot vrij is, dan zeilen. Waait de wind schuin, vaar dan weg in de grootste hoek met de wal. (Shell-boek blz. 62-65)',
  fouten:['Grootschoot niet helemaal los','Roer geven terwijl de boot nog geen vaart heeft','Niet kijken naar het andere verkeer','Bij schuine wind de verkeerde boeg kiezen en verderop de wal raken']},
 o07:{extra:'Ezelsbruggetje: het roerblad werkt als het voorwiel van een fiets, de boot volgt het roer. Houd de helmstok evenwijdig aan de giek. Bij weinig plek aan hoger wal: eerst recht achteruit deinzen, dan pas over de gekozen boeg wegvaren. (Shell-boek blz. 66-67)'},
 o16:{opzet:'Verdeel stuur, grootschoot, fok en uitkijk. Stuurman kijkt eerst dwars en achterom en kiest een punt op de wal. Commando\'s: "Klaar om te wenden?", "Ree!", zo nodig "Fok bak!", dan "Fok over!" en "Fok aan!". Vijf keer overstag en wisselen. (Shell-boek blz. 76-79)',
  fouten:['Fok te vroeg overhalen, waardoor de draai stopt','Te veel of te grof roer','Te weinig vaart vóór de overstag','Grootschoot niet aangetrokken, waardoor de boot terugvalt']},
 o17:{opzet:'Vaar voor de wind. Ga aan de toekomstige loefkant zitten, roep "Klaar voor de gijp!". Bij meer wind de rechte gijp: iets binnen de wind sturen (ongeveer 5 graden), "Gijp", grootschoot boven het grondblok binnenhalen, dan vlot helemaal vieren en koers houden. Stormrondje: oploeven, overstag (eventueel fok bak) en afvallen. Doe ze om en om. (Shell-boek blz. 84-87)'}
};
OEFENINGEN.forEach(o=>{const b=BOEK[o.id];if(!b)return;const {extra,...rest}=b;Object.assign(o,rest);if(extra)o.opzet+=' '+extra});

OEFENINGEN.push(
w('c27','Oploeven en afvallen',N123,ALLE,1,4,['e_sturen','e_stand'],'driehoek',
 'Van koers veranderen met roer en zeil samen.',
 'Kies eerst een punt aan de horizon en kijk of het vrij is. Oploeven: roer een beetje laten gaan en de schoot aanhalen, stoppen zodra de zeilen klapperen. Afvallen: eerst ruim vieren en dan sturen. Hangt de fok slap, stop dan met draaien: anders volgt een klapgijp. De fok volgt altijd het grootzeil. Snel uitwijken doe je door op te loeven. (Shell-boek blz. 68-71)',
 ['Afvallen zonder de schoot te vieren','Doordraaien tot in de wind','Doordraaien terwijl de fok doodvalt','Schoot om de hand of tussen de tanden'],'Alleen roer en grootschoot, tussen halve wind en aan de wind.','De leerling voorspelt eerst of het oploeven of afvallen wordt.','Bij het afvallen tot voor de wind: hoofd onder de giek vandaan.'),
w('c23','Zoek de sliplijn',N123,ALLE,2,4,['e_aankhw','e_stil'],'aanleggen',
 'De koers vinden waarop je met gevierde zeilen stil komt te liggen.',
 'Leg een gele boei bovenwinds als "de wal". Vaar erheen en vier het grootzeil helemaal. Klappert het hele zeil, dan zit je op de sliplijn. Vangt het nog wind: kort afvallen en weer oploeven. Regel de vaart met de schoot en leg de boeg stil bij de boei. (Shell-boek blz. 88-93)',
 ['Op halve wind of ruimer aankomen: dan stop je niet','Te vroeg alle snelheid kwijt en verlijeren','Doorzetten terwijl je te hard gaat'],'Eerst alleen de sliplijn zoeken, zonder boei.','Naar een punt dat niet bezeild is: met een dwarspeiling overstag en dan op de sliplijn.','Oefen bij een boei, niet bij een rode of groene ton.'),
w('c24','Hoog aan de wind: stuur op de fok',N123,ALLE,2,4,['e_kruisen','e_stand','e_sturen'],'kruisrak',
 'Zo hoog mogelijk varen zonder te knijpen.',
 'Zet de zeilen strak en loef op tot de fok net wil killen. Kilt de fok: vlot van de wind af. Kilt hij niet: rustig naar de wind toe. Zonder fok doe je hetzelfde met het voorste deel van het grootzeil. Laat de leerling voelen hoe de boot vertraagt bij knijpen. (Shell-boek blz. 72-75)',
 ['Knijpen: te hoog sturen, de boot valt stil','Zeilen als een plank aantrekken bij weinig wind','Naar het roer kijken in plaats van naar de fok'],'Instructeur zegt "hoger" en "lager".','Twee boten naast elkaar: wie wint de meeste hoogte?','Binnen 45 graden van de wind kom je niet: dat is de dode hoek.'),
w('c25','Dwarspeiling: wanneer overstag?',[2,3],ALLE,2,4,['e_bovenwinds','e_kruisen'],'kruisrak',
 'Op het juiste moment overstag om een punt in één slag te halen.',
 'Leg een boei recht in de wind. Vaar hoog aan de wind en kijk dwars op de boot. Ligt de boei dwars, dan overstag. Laat leerlingen eerst roepen wanneer zij denken dat het kan. Maak de lange slag eerst. (Shell-boek blz. 72-73 en 76-77)',
 ['Hoofd niet ver genoeg draaien en te vroeg overstag','Peilen terwijl je niet hoog aan de wind vaart','Na de draai de weg kwijt: geen punt op de horizon gekozen'],'Arm langs de doft uitsteken als peillijn.','Leerling kiest zelf het moment en legt uit waarom.','Eerst dwars en achterom kijken of het vrij is.'),
w('c26','S-gijp en rechte gijp',[2,3],['K'],1,3,['e_gijp'],'halfGijp',
 'Beide gijpen kennen en weten welke je kiest.',
 'Vaar voor de wind op een lang rak. S-gijp (licht weer): grootzeil helemaal binnen, naar de nieuwe loefkant sturen, na de klap vlot vieren en de draai eruit halen. Rechte gijp (meer wind): eerst iets binnen de wind, daarna zonder koersverandering het zeil overzetten. Om en om, en de leerling legt uit waarom. (Shell-boek blz. 80-87)',
 ['Te laat aan de nieuwe loefkant','Doorsturen na de gijp','Gaffel en giek komen niet tegelijk over'],'Instructeur houdt het roer mee vast.','Leerling kiest zelf welke gijp bij de wind past.','Fok die te loevert plotseling inzakt: je vaart te veel binnen de wind, direct iets oploeven.')
);
// Bestaande oefeningen en spellen aan de eisen koppelen.
const KOPPEL={o01:'overstag',o02:'gijp',o03:'wedstrijd gijp overstag',o04:'kruisen bovenwinds overstag',o05:'sturen gewicht stand',o06:'stil bijz',o07:'bijz achteruit',o08:'stil',o09:'aankhw',o10:'afhw',o11:'overstag wedstrijd',o12:'gijp wedstrijd',o13:'boei wedstrijd',o14:'wedstrijd',o15:'omslaan',o16:'overstag bemannen',o17:'gijp vermijd',o18:'mob',o19:'reven reefnood',o20:'aankhw afhw',s01:'sturen',s02:'overstag gijp stil',s05:'achteruit'};
OEFENINGEN.forEach(o=>{if(KOPPEL[o.id])o.eisen=KOPPEL[o.id].split(' ').map(x=>'e_'+x)});
const TKOPPEL={w01:'t_regels e_regels',w02:'t_schie',w03:'e_klaar t_veilig',w04:'e_overstag e_gijp',w06:'e_sleep',w07:'t_termen',w08:'e_stand',w09:'e_mob',w10:'t_krachten'};
WALLESSEN.forEach(o=>{if(TKOPPEL[o.id])o.eisen=TKOPPEL[o.id].split(' ')});
OEFENINGEN.forEach(o=>o.eigen=false);WALLESSEN.forEach(o=>o.eigen=false);

Object.assign(SCHETSEN,{
 nauw:{naam:'Nauw vaarwater',p:[['lijn',[[34,14],[34,80]]],['lijn',[[86,14],[86,80]]],['pad',[[60,76],[82,56],[38,32],[70,16]],{recht:1}],B(73,64,48),B(58,43,-48),T(18,50,'oever'),T(102,50,'oever')]},
 lagerwal:{naam:'Lager wal',p:[['walo',70],['pad',[[60,62],[48,48],[30,38]],{}],B(60,62,-40,'los'),T(94,40,'wind duwt naar de wal')]},
 anker:{naam:'Ankeren',p:[['pad',[[60,24],[60,48]],{streep:1,recht:1}],B(60,55,0,'los'),M(60,24),T(82,26,'anker'),T(84,54,'boeg in de wind')]},
 sleep:{naam:'Sleep',p:[['pad',[[36,46],[72,46]],{recht:1,streep:1}],V(78,46),B(30,46,90,'los'),T(56,34,'sleeplijn')]}
});
