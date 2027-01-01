/* Losse quizzen over tekens: borden, bruggen en sluizen, lichten, dagtekens, geluidsseinen en tonnen.
   Elke kaart: [id, groep, antwoord, uitleg, bron, tekening]. Foute antwoorden komen eerst uit dezelfde groep.
   De nummers zijn die van BPR bijlage 7 (borden), 6 (geluid) en 8 (tonnen), versie 17 juni 2026. Alles is zelf getekend. */
(function (root) {
  const Q = root.Quiz, ROOD = '#d3202e', BLAUW = '#1d57b8', GROEN = '#14894a', GEEL = '#f6c21c', ZW = '#141414', WIT = '#fff';
  const r = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`, p = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`, c = (x, y, s, f, e = '') => `<circle cx="${x}" cy="${y}" r="${s}" fill="${f}" ${e}/>`;
  const lijn = (d, k, w, e = '') => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" ${e}/>`, txt = (x, y, s, f, t) => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle">${t}</text>`;

  /* ---- borden ---- */
  const paal = r(-2.5, 20, 5, 40, '#5c2412'), vlak = k => r(-30, -32, 60, 60, k, 'stroke="#fff" stroke-width="1.5"');
  const rand = (inh, streep) => paal + vlak(WIT) + inh + (streep ? lijn('M-27-29L27 25', ROOD, 6) : '') + `<rect x="-27" y="-29" width="54" height="54" fill="none" stroke="${ROOD}" stroke-width="7"/>`;
  const blauw = inh => paal + vlak(BLAUW) + inh;
  const pijl = (x, op) => `<g transform="translate(${x} -2) scale(1 ${op ? 1 : -1})">${p('M0-20L7-8H2.4V18H-2.4V-8H-7Z', ZW)}</g>`;
  const zeilb = k => p('M2-24V6H22Q16-12 2-24Z', k) + p('M-2-16V6H-17Z', k) + p('M-22 9H24L17 18H-15Z', k), golf = k => lijn('M-19-8q7-8 14 0t14 0t10-2M-19 6q7-8 14 0t14 0t10-2', k, 5);
  const pont = (k, kabel) => p('M-22 2H22L16 12H-16Z', k) + r(-7, -9, 14, 11, k) + (kabel ? r(-30, 18, 60, 4, WIT) : '');
  const BORDEN = [
    ['A1', 'rood', 'In-, uit- of doorvaren verboden', 'Rood-wit-rood betekent: hier mag je niet in of door.', 'A.1', paal + vlak(WIT) + r(-30, -32, 60, 19, ROOD) + r(-30, 9, 60, 19, ROOD)],
    ['A2', 'rood', 'Voorbijlopen verboden', 'Twee pijlen dezelfde kant op met een streep erdoor: je mag hier niemand inhalen.', 'A.2', rand(pijl(-9, 1) + pijl(11, 1), 1)],
    ['A4', 'rood', 'Ontmoeten en voorbijlopen verboden', 'De pijlen wijzen tegen elkaar in: je mag elkaar hier niet tegenkomen en niet inhalen. Het stuk telt als engte.', 'A.4', rand(pijl(-9, 0) + pijl(11, 1), 1)],
    ['A9', 'rood', 'Geen hinderlijke golfslag maken', 'Vaar rustig, want je golven geven last aan de oever, aan vogels of aan boten die vastliggen.', 'A.9', rand(golf(ZW), 1)],
    ['A13', 'rood', 'Verboden voor kleine schepen', 'Het woord sport staat hier voor kleine schepen. Jij mag er dus niet in.', 'A.13', rand(txt(0, 3, 17, ZW, 'sport'), 1)],
    ['A15', 'rood', 'Verboden voor zeilschepen', 'Zeilen mag hier niet. Dit bord staat vaak langs smal water met druk verkeer.', 'A.15', rand(zeilb(ZW), 1)],
    ['B5', 'rood', 'Voor dit bord stilhouden als dat nodig is', 'Wacht je bijvoorbeeld op een brug, dan blijf je vóór dit bord liggen. Eronder staat vaak wanneer het geldt.', 'B.5', rand(r(-17, -5, 34, 7, ZW))],
    ['B9', 'rood', 'Pas het hoofdvaarwater op als niemand voor jou hoeft te wijken', 'Je komt uit een nevenvaarwater en moet de schepen op het hoofdvaarwater voor laten gaan.', 'B.9', rand(r(-5, -24, 10, 44, ZW) + r(-22, -10, 44, 17, ZW))],
    ['C2', 'rood', 'Beperkte doorvaarthoogte', 'De punt komt van boven: let op je mast. Soms staat de hoogte in meters erbij.', 'C.2', rand(p('M-15-25H15L0-3Z', ZW))],
    ['C5', 'rood', 'Blijf 12 meter uit de oever', 'Het getal is de afstand in meters die je van de oever moet blijven.', 'C.5', rand(p('M25-25V21H6L-20-2L6-25Z', ZW) + txt(8, 5, 19, WIT, '12'))],
    ['E1', 'blauw', 'In-, uit- of doorvaren toegestaan', 'Groen-wit-groen is het tegenovergestelde van rood-wit-rood: je mag door.', 'E.1', paal + vlak(WIT) + r(-30, -32, 19, 60, GROEN) + r(11, -32, 19, 60, GROEN)],
    ['E4a', 'blauw', 'Veerpont die aan een kabel vaart', 'De streep onder de pont is de kabel. Vaar nooit vlak voor of achter zo\'n pont langs.', 'E.4a', blauw(pont(WIT, 1))],
    ['E4b', 'blauw', 'Veerpont die vrij vaart', 'Zonder streep eronder vaart de pont zonder kabel. Een klein schip laat een overstekende pont altijd voorgaan.', 'E.4b', blauw(pont(WIT, 0))],
    ['E9', 'blauw', 'Je vaart op hoofdvaarwater, er komt een nevenvaarwater op uit', 'De dikke streep is het water waarop jij vaart. De dunne is het nevenvaarwater.', 'E.9', blauw(r(-8, -26, 16, 48, WIT) + r(8, -5, 17, 6, WIT))],
    ['E10', 'blauw', 'Je vaart op nevenvaarwater en kruist een hoofdvaarwater', 'De dunne streep is het water waarop jij vaart. Je komt zo op het dikke hoofdvaarwater.', 'E.10', blauw(r(-3, -26, 6, 48, WIT) + r(-25, -10, 50, 16, WIT))],
    ['E16', 'blauw', 'Kleine schepen toegestaan', 'Wit op blauw betekent dat het mag. Je ziet dit bord waar kleine schepen daarvoor niet mochten komen.', 'E.16', blauw(txt(0, 3, 14.5, WIT, 'SPORT'))],
    ['E18', 'blauw', 'Zeilschepen toegestaan', 'Vanaf hier mag je weer zeilen.', 'E.18', blauw(zeilb(WIT))],
    ['G5', 'blauw', 'Hoogteschaal: zo veel ruimte is er onder de brug', 'Lees af bij het water. Het getal is de hoogte in meters tussen het water en de onderkant van de brug.', 'G.5.1', [7, 8, 9, 10].map((n, i) => r(-16, -40 + i * 18, 32, 18, i % 2 ? GEEL : ZW) + txt(5, -26 + i * 18, 15, i % 2 ? ZW : GEEL, n) + lijn(`M-16 ${-35.5 + i * 18}h9M-16 ${-31 + i * 18}h6M-16 ${-26.5 + i * 18}h9`, i % 2 ? ZW : GEEL, 1.6)).join('') + r(-200, 32, 400, 30, '#127686')],
    ['H3a', 'blauw', 'Er wordt gespuid', 'Er stroomt water uit een sluis of gemaal de vaarweg in. Let op de stroming.', 'H.3', r(-2.5, 10, 5, 50, '#5c2412') + r(-40, -18, 80, 30, BLAUW, 'stroke="#fff" stroke-width="1.5"') + txt(0, 3, 19, WIT, 'spuien')],
    ['H3b', 'blauw', 'Er wordt water ingelaten', 'Er stroomt water weg uit de vaarweg. Let op de stroming naar de inlaat.', 'H.3', r(-40, -28, 5, 90, '#5c2412') + p('M-36-26V20L44-3Z', BLAUW, 'stroke="#fff" stroke-width="1.5"') + txt(-10, 2, 14, WIT, 'inlaten')]
  ];

  /* ---- bruggen en sluizen ---- */
  const lamp = (x, y, k, knip) => c(x, y, 4.6, ZW) + c(x, y, 3.5, { r: '#ff3b3b', g: '#35e07a', y: '#ffd23e', w: '#fff' }[k]) + (knip ? lijn([0, 60, 120, 180, 240, 300].map(a => `M${x + 5.6 * Math.cos(a / 57.3)} ${y + 5.6 * Math.sin(a / 57.3)}L${x + 8.4 * Math.cos(a / 57.3)} ${y + 8.4 * Math.sin(a / 57.3)}`).join(''), '#35e07a', 1.2) : '');
  const stapel = (x, l, knip) => r(x - 6, -6, 12, l.length * 10 + 2, '#2b2b2b') + [...l].map((k, i) => lamp(x, i * 10, k, knip && k === 'g')).join('');
  const water = r(-200, 24, 400, 30, '#127686') + lijn('M-24 33h14M4 38h18M-16 43h12', '#ffca7d', 1.2);
  const brug = (dicht, l, geel, knip) => water + r(-200, -12, 172, 60, '#b98d5b') + r(28, -12, 172, 60, '#b98d5b') + (dicht ? r(-200, -22, 400, 10, '#7a3b1d') + lijn('M-200-28H200', '#7a3b1d', 2) : p('M-28-12L-36-48L-44-46L-38-12Z', '#7a3b1d') + r(-200, -22, 170, 10, '#7a3b1d') + r(30, -22, 170, 10, '#7a3b1d')) + stapel(-37, l, knip) + stapel(37, l, knip) + [...Array(geel || 0)].map((_, i) => lamp(geel === 2 ? -5 + i * 10 : 0, -17, 'y')).join('');
  const vast = m => water + p('M-200-30H200V-16H50Q0-34-50-16H-200Z', '#b98d5b') + r(-200, -22, 162, 70, '#9c7344') + r(38, -22, 162, 70, '#9c7344') + m;
  const ruit = (x, y, a, b = a) => p(`M${x} ${y - 8}L${x - 8} ${y}L${x} ${y + 8}Z`, a) + p(`M${x} ${y - 8}L${x + 8} ${y}L${x} ${y + 8}Z`, b);
  const sluis = l => water + r(-200, -14, 170, 64, '#8d8f93') + r(30, -14, 170, 64, '#8d8f93') + (l === 'gg' ? p('M-30 2L-24 6V40H-30ZM30 2L24 6V40H30Z', '#5c2412') : r(-30, 2, 29, 38, '#5c2412') + r(1, 2, 29, 38, '#5c2412')) + stapel(-40, l) + stapel(40, l);
  const BRUG = [
    ['b1', 'brug', 'Doorvaart verboden', 'Eén rood licht aan elke kant: wachten, de brug wordt nog niet bediend.', 'G.2', brug(1, 'r')],
    ['b2', 'brug', 'Onder de gesloten brug door mag, tegenliggers kunnen komen', 'Het ene gele licht geldt voor de gesloten brug. Pas je eronder, dan mag je door, maar let op verkeer van de andere kant.', 'G.2, D.1a', brug(1, 'r', 1)],
    ['b3', 'brug', 'Onder de gesloten brug door mag, tegenliggers mogen niet', 'Twee gele lichten: pas je eronder, dan mag je door. Van de andere kant mag niemand komen.', 'G.2, D.1b', brug(1, 'r', 2)],
    ['b4', 'brug', 'Nog niet doorvaren, het mag zo meteen', 'Rood met groen: maak je klaar, de brug gaat zo open.', 'G.2, A.11', brug(1, 'rg')],
    ['b5', 'brug', 'Doorvaart toegestaan', 'Groen aan beide kanten en de brug staat open: varen.', 'G.2', brug(0, 'g')],
    ['b6', 'brug', 'Niet meer doorvaren, tenzij je niet meer kunt stoppen', 'Het groene licht knippert: de brug gaat zo dicht. Alleen wie te dichtbij is om te stoppen, vaart door.', 'A.11.1', brug(0, 'rg', 0, 1)],
    ['b7', 'brug', 'Brug buiten bedrijf, niet doorvaren', 'Twee rode lichten boven elkaar: de brug wordt niet bediend. Wachten heeft nu geen zin.', 'G.2', brug(1, 'rr')],
    ['v1', 'vast', 'Door deze opening mag je niet varen', 'Het rood-wit-rode bord hangt boven een verboden opening.', 'G.1, A.1', vast(r(-11, -36, 22, 18, WIT) + r(-11, -36, 22, 6, ROOD) + r(-11, -24, 22, 6, ROOD))],
    ['v2', 'vast', 'Aanbevolen opening, tegenliggers kunnen komen', 'Eén gele ruit: neem deze opening, maar let op verkeer van de andere kant.', 'G.1, D.1a', vast(ruit(0, -28, GEEL))],
    ['v3', 'vast', 'Aanbevolen opening, tegenliggers mogen er niet door', 'Twee gele ruiten: de beste opening, want van de andere kant mag er niemand door.', 'G.1, D.1b', vast(ruit(-9, -28, GEEL) + ruit(9, -28, GEEL))],
    ['v4', 'vast', 'Blijf tussen de twee tekens varen', 'De groen-witte ruiten geven de grenzen aan. Het is een aanbeveling om ertussen te blijven.', 'G.1, D.2', vast(ruit(-22, -28, GROEN, WIT) + ruit(22, -28, WIT, GROEN))],
    ['s1', 'sluis', 'Invaart van de sluis verboden', 'Rood licht: blijf buiten wachten.', 'G.4', sluis('r')],
    ['s2', 'sluis', 'Sluis gaat zo open, nog even wachten', 'Rood met groen: invaren mag bijna. Maak je klaar.', 'G.4', sluis('rg')],
    ['s3', 'sluis', 'Je mag de sluis in', 'Groen licht: rustig naar binnen varen.', 'G.4', sluis('g').replace(r(-30, 2, 29, 38, '#5c2412') + r(1, 2, 29, 38, '#5c2412'), p('M-30 2L-24 6V40H-30ZM30 2L24 6V40H30Z', '#5c2412'))],
    ['s4', 'sluis', 'Sluis buiten bedrijf, invaart verboden', 'Twee rode lichten boven elkaar: de sluis wordt niet bediend.', 'G.4', sluis('rr')],
    ['s5', 'sluis', 'Sluis buiten bedrijf maar open, doorvaren mag', 'Twee groene lichten boven elkaar: beide kanten staan open en je kunt er zo door. Hij telt dan als engte.', 'G.4', sluis('gg')]
  ];

  /* ---- schepen van opzij, boeg naar rechts ---- */
  const zee = k => r(-200, 24, 400, 30, k) + lijn('M-40 31h16M-8 36h20M22 30h16M-30 42h22M10 44h16', '#ffffff55', 1.1);
  const ROMP = { boot: 'M-28 12H30Q26 25 20 26H-24Z', schip: 'M-42 12H36L44 6Q40 24 34 27H-40Z', bak: 'M-36 10H30L40 16L34 27H-36Z', vlot: 'M-36 14H36L30 25H-30Z' };
  const schip = (v, k, { zeil, hut, mast, anker } = {}) => lijn(mast ? `M${mast[0]} 14V${mast[1]}` : '', k, 1.3) + (zeil ? p('M2 9V-34Q-18-12-22 9Z', k) + p('M5 9V-30Q18-8 22 9Z', k) : '') + (hut ? r(hut, -1, 15, 14, k) + r(hut + 2.5, 2, 10, 4.5, '#ffffff40') : '') + p(ROMP[v], k) + (anker ? lijn(`M${anker} 14L${anker + 7} 26`, k, 1.2) : '');
  const L = (x, y, k) => { const q = { w: '#fff', r: '#ff4a3d', g: '#35e07a', y: '#ffd23e' }[k]; return c(x, y, 7, q, 'opacity=".28"') + c(x, y, 3.4, q); };
  const nacht = inh => r(-200, -50, 400, 100, '#0b1f3d') + zee('#0f3560') + inh, dag = inh => r(-200, -50, 400, 100, '#bfe3ea') + zee('#127686') + inh;
  const DONKER = '#3a4a63', boord = (x, y) => L(x, y, 'r') + L(x + 9, y + 2, 'g');
  /* Recht van voren of van achteren gezien */
  const voor = (inh, achter) => nacht(p('M-20 4H20L13 26H-13Z', DONKER) + (achter ? r(-13, -6, 26, 12, DONKER) : p('M0-34V2L17 2Z', DONKER)) + inh);
  const LICHT = [
    ['l1', 'soort', 'Motorschip dat alleen vaart', 'Wit toplicht voorop, rood en groen boordlicht en een wit heklicht. Het toplicht verraadt de motor.', 'art. 3.08 en 3.13', nacht(schip('boot', DONKER, { hut: -18, mast: [12, -20] }) + L(12, -20, 'w') + boord(14, 8) + L(-28, 8, 'w'))],
    ['l2', 'soort', 'Klein zeilschip', 'Wel boordlichten en een heklicht, maar geen wit toplicht. Dus geen motor.', 'art. 3.13 lid 5', nacht(schip('boot', DONKER, { zeil: 1 }) + boord(20, 9) + L(-27, 8, 'w'))],
    ['l3', 'soort', 'Klein zeilschip met één lantaarn in de mast', 'Rood, groen en wit zitten samen in één lantaarn bovenin de mast. Dat mag alleen bij een klein zeilschip.', 'art. 3.13 lid 5', nacht(schip('boot', DONKER, { zeil: 1, mast: [3, -38] }) + c(3, -38, 9, WIT, 'opacity=".2"') + p('M3-38L-2-38A5 5 0 0 0 3-33Z M3-38V-43A5 5 0 0 0-2-38Z', '#fff') + p('M3-38V-43A5 5 0 0 1 8-38Z', '#ff4a3d') + p('M3-38H8A5 5 0 0 1 3-33Z', '#35e07a'))],
    ['l4', 'soort', 'Roeiboot of kleine, langzame open motorboot', 'Eén wit licht rondom is genoeg voor een roeiboot en voor een open motorboot korter dan 7 meter die niet harder kan dan 13 km per uur.', 'art. 3.13 lid 2 en 6', nacht(p('M-20 14H22Q18 25 12 26H-14Z', DONKER) + lijn('M0 14V-4', DONKER, 1.3) + L(0, -5, 'w'))],
    ['l5', 'soort', 'Groot zeilschip', 'Rood boven groen in de mast, met boordlichten en een heklicht. Geen wit toplicht, dus het zeilt.', 'art. 3.12', nacht(schip('schip', DONKER, { zeil: 1, mast: [3, -40] }) + L(3, -41, 'r') + L(3, -31, 'g') + boord(28, 7) + L(-42, 8, 'w'))],
    ['l6', 'soort', 'Motorschip dat sleept', 'Twee witte toplichten boven elkaar en een geel heklicht. Er komt dus nog iets achteraan, vaar er niet tussendoor.', 'art. 3.09 lid 1', nacht(schip('boot', DONKER, { hut: -8, mast: [14, -30] }) + L(14, -31, 'w') + L(14, -20, 'w') + boord(14, 8) + L(-28, 8, 'y') + lijn('M-28 14L-50 18', DONKER, 1.4))],
    ['l7', 'soort', 'Snel schip', 'Twee gele, snel knipperende lichten boven elkaar. Die voert het ook overdag. Het komt hard op je af.', 'art. 3.08', nacht(schip('schip', DONKER, { hut: -10, mast: [-2, -24] }) + L(-2, -25, 'y') + L(-2, -14, 'y') + lijn('M-12-25h-5M8-25h5M-9-33l-3-4M5-33l3-4M-12-14h-5M8-14h5', '#ffd23e', 1.4) + boord(26, 7) + L(-42, 8, 'w') + L(30, -12, 'w'))],
    ['l8', 'soort', 'Veerpont aan een kabel', 'Groen boven wit, zonder boordlichten: een pont aan een kabel. Houd ruim afstand.', 'art. 3.16 lid 1', nacht(schip('vlot', DONKER, { mast: [0, -26] }) + L(0, -27, 'g') + L(0, -16, 'w') + lijn('M-50 20H-36M36 20H50', '#8fa3c0', 1))],
    ['l9', 'soort', 'Veerpont die vrij vaart', 'Groen boven wit, en daarbij boordlichten en een heklicht. Die laatste heeft een pont aan een kabel niet.', 'art. 3.16', nacht(schip('vlot', DONKER, { hut: -24, mast: [6, -26] }) + L(6, -27, 'g') + L(6, -16, 'w') + boord(22, 9) + L(-36, 11, 'w'))],
    ['l10', 'soort', 'Groot schip dat voor anker ligt', 'Twee witte lichten, voorop hoog en achterop lager. Geen rood of groen, dus het vaart niet.', 'art. 3.20', nacht(schip('schip', DONKER, { hut: -36, mast: [32, -18], anker: 42 }) + L(32, -19, 'w') + L(-28, -5, 'w'))],
    ['l11', 'soort', 'Werkschip: voorbijvaren aan de kant met twee groene lichten', 'Aan de kant van het rode licht mag je er niet langs. Aan de kant van de twee groene lichten wel.', 'art. 3.25', voor(lijn('M-24-22H24M0-22V4', DONKER, 1.5) + L(-24, -20, 'r') + L(24, -20, 'g') + L(24, -9, 'g'), 1)],
    ['k1', 'koers', 'Het schip komt recht op je af', 'Zie je rood en groen tegelijk, dan kijk je op de boeg. Jullie varen tegengestelde koersen.', 'art. 3.01', voor(L(-8, -2, 'g') + L(8, -2, 'r'))],
    ['k2', 'koers', 'Je ziet de stuurboordkant: het schip kruist je koers', 'Groen zit aan stuurboord. Zie je alleen groen, dan vaart het schip schuin of dwars voor je langs.', 'art. 3.01', nacht(schip('boot', DONKER, { zeil: 1 }) + L(20, 8, 'g'))],
    ['k3', 'koers', 'Je ziet de bakboordkant: het schip kruist je koers', 'Rood zit aan bakboord, de kant van je hart. Zie je alleen rood, dan vaart het schip schuin of dwars voor je langs.', 'art. 3.01', nacht(`<g transform="scale(-1 1)">${schip('boot', DONKER, { zeil: 1 })}</g>` + L(-20, 8, 'r'))],
    ['k4', 'koers', 'Je loopt het schip op, of het ligt stil', 'Zie je alleen een wit licht, dan is dat een heklicht of een ankerlicht. In beide gevallen blijf jij vrij.', 'art. 3.01', voor(L(0, 2, 'w'), 1)]
  ];

  const kegel = (x, y, k) => p(`M${x - 6} ${y - 5}H${x + 6}L${x} ${y + 6}Z`, k), HOUT = '#7a3b1d', STAAL = '#4b5563';
  const DAGT = [
    ['d1', 'dag', 'Zeilboot die ook de motor gebruikt', 'Met deze zwarte kegel, punt omlaag, telt de boot als motorboot. Ook al staan de zeilen erop.', 'art. 3.13 lid 7', dag(schip('boot', HOUT, { mast: [3, -36] }) + p('M2 9V-34Q-18-12-22 9Z', '#fff6e2') + p('M5 9V-30Q18-8 22 9Z', '#fff6e2') + lijn('M3-36L26 10', HOUT, .7) + kegel(21, -14, ZW))],
    ['d2', 'dag', 'Passagiersschip korter dan 20 meter', 'De gele ruit zegt: dit telt als groot schip, hoe klein het ook lijkt. Een klein schip wijkt ervoor.', 'art. 3.15', dag(p('M-26-4H20V12H-26Z', '#fff6e2') + lijn('M-20 1h6v6h-6zM-9 1h6v6h-6zM2 1h6v6h-6z', HOUT, 1.2) + schip('boot', HOUT, { mast: [8, -16] }) + ruit(8, -20, GEEL))],
    ['d3', 'dag', 'Schip dat voor anker ligt', 'De zwarte bol betekent: dit schip vaart niet en ligt niet aan de wal vast.', 'art. 3.20', dag(schip('boot', HOUT, { hut: -18, mast: [14, -22], anker: 28 }) + c(14, -18, 7, ZW))],
    ['d4', 'dag', 'Motorschip dat een ander schip sleept', 'De gele cilinder met zwart en wit aan de randen staat op het voorste schip van een sleep.', 'art. 3.09 lid 1', dag(schip('boot', STAAL, { hut: -14, mast: [14, -24] }) + r(9, -28, 10, 17, GEEL) + r(9, -28, 10, 2.4, WIT) + r(9, -25.6, 10, 2.4, ZW) + r(9, -15.8, 10, 2.4, ZW) + r(9, -13.4, 10, 2.4, WIT) + lijn('M-28 14L-50 18', ZW, 1.2))],
    ['d5', 'dag', 'Schip dat gesleept wordt', 'De gele bol hoort bij een groot schip in de sleep. Er zit dus een sleepboot voor.', 'art. 3.09 lid 3', dag(schip('bak', STAAL, { mast: [16, -20] }) + c(16, -17, 7, GEEL) + lijn('M38 16L50 13', ZW, 1.2))],
    ['d6', 'kegel', 'Vervoert brandbare stoffen', 'Eén blauwe kegel staat voor brandbaar. Houd afstand.', 'art. 3.14', dag(schip('schip', STAAL, { hut: -36, mast: [24, -26] }) + kegel(24, -20, BLAUW))],
    ['d7', 'kegel', 'Vervoert stoffen die slecht zijn voor je gezondheid', 'Twee blauwe kegels staan voor giftige of schadelijke stoffen.', 'art. 3.14', dag(schip('schip', STAAL, { hut: -36, mast: [24, -32] }) + kegel(24, -27, BLAUW) + kegel(24, -13, BLAUW))],
    ['d8', 'kegel', 'Vervoert ontplofbare stoffen', 'Drie blauwe kegels staan voor ontploffingsgevaar.', 'art. 3.14', dag(schip('schip', STAAL, { hut: -36, mast: [24, -42] }) + [-37, -23, -9].map(y => kegel(24, y, BLAUW)).join(''))],
    ['d9', 'dag', 'Groot schip dat stuurboord op stuurboord voorbij wil', 'Het blauwe bord met wit knipperlicht vraagt jou om naar bakboord (links) uit te wijken.', 'art. 6.04a', dag(schip('schip', STAAL, { hut: -36 }) + r(-25, -26, 20, 20, WIT) + r(-23.5, -24.5, 17, 17, '#4aa3df') + c(-15, -16, 3.5, WIT) + lijn('M-15-22.5v3M-15-12.5v3M-21.5-16h3M-11.5-16h3', WIT, 1.2) + r(-16, -6, 2, 8, STAAL))],
    ['d10', 'dag', 'Werkschip: voorbijvaren aan de kant met twee groene ruiten', 'Aan de kant van de rode bol mag je er niet langs. Aan de kant van de twee groene ruiten wel.', 'art. 3.25', dag(p('M-20 4H20L13 26H-13Z', STAAL) + r(-10, -8, 20, 13, '#fff6e2') + lijn('M-26-30H26M0-30V-8', ZW, 1.4) + c(-26, -23, 7, ROOD) + ruit(26, -22, GROEN) + ruit(26, -5, GROEN))]
  ];

  /* ---- geluid: duur in seconden, zoals BPR art. 1.01 ze noemt ---- */
  const K = 1, LA = 4, Z = .25;
  const noten = l => { const tot = l.reduce((a, b) => a + b, 0) + (l.length - 1), f = Math.min(5, 84 / tot); let x = -tot * f / 2; return l.map(d => { const u = r(x.toFixed(1), -6, (d * f).toFixed(1), 12, '#ffe9c4'); x += (d + 1) * f; return u; }).join(''); };
  const hoorn = l => r(-200, -50, 400, 100, '#0c4350') + noten(l) + p('M-9 27H-3L8 20V40L-3 33H-9Z', '#ffb65c') + lijn('M13 25q4 5 0 10M18 21q7 9 0 18', '#ffb65c', 2);
  const GELUID = [
    ['g1', 'sein', 'Attentie', 'Eén lange stoot: let op, hier ben ik. Geef hem ook voor een engte waar je niet doorheen kunt kijken.', [LA]],
    ['g2', 'sein', 'Ik ga stuurboord uit', 'Eén korte stoot: ik ga naar rechts.', [K]],
    ['g3', 'sein', 'Ik ga bakboord uit', 'Twee korte stoten: ik ga naar links.', [K, K]],
    ['g4', 'sein', 'Ik sla achteruit', 'Drie korte stoten: mijn motor draait achteruit.', [K, K, K]],
    ['g5', 'sein', 'Ik kan niet manoeuvreren', 'Vier korte stoten. Ezelsbrug: ik-kan-niet-weg.', [K, K, K, K]],
    ['g6', 'sein', 'Er dreigt gevaar voor aanvaring', 'Een reeks zeer korte stoten: doe nu iets, anders botsen we.', [Z, Z, Z, Z, Z, Z, Z, Z]],
    ['g7', 'sein', 'Blijf weg', 'Kort en lang, steeds opnieuw. Ezelsbrug: blijf-wéég. Er kunnen gevaarlijke stoffen vrijkomen, dus ga ervandaan.', [K, LA, K, LA]],
    ['g8', 'sein', 'Noodsein, help', 'Lange stoten die steeds herhaald worden: dit schip is in nood.', [LA, LA, LA, LA]],
    ['g9', 'sein', 'Verzoek om de brug of sluis te bedienen', 'Lang, kort, lang: wilt u de brug of sluis voor mij openen?', [LA, K, LA]]
  ].map(g => [...g.slice(0, 4), 'bijlage 6', hoorn(g[4]), g[4]]);

  /* ---- tonnen ---- */
  const zee2 = inh => r(-200, -50, 400, 100, '#bfe3ea') + inh + r(-200, 26, 400, 30, '#127686') + lijn('M-40 33h16M-8 38h20M22 32h16M-30 44h22', '#ffca7d', 1.2);
  const op = (x, y) => p(`M${x - 8} ${y + 6}H${x + 8}L${x} ${y - 7}Z`, ZW), neer = (x, y) => p(`M${x - 8} ${y - 6}H${x + 8}L${x} ${y + 7}Z`, ZW);
  const kard = (b, t) => zee2(r(-1, -22, 2, 12, ZW) + b.map((k, i) => `<clipPath id="k${i}${b.join('').length}${b.map(x => x[1]).join('')}"><rect x="-30" y="${-12 + i * 39 / b.length}" width="60" height="${39 / b.length + .3}"/></clipPath><path clip-path="url(#k${i}${b.join('').length}${b.map(x => x[1]).join('')})" d="M-7-12H7L18 27H-18Z" fill="${k}"/>`).join('') + t);
  const scheid = (a, b, top, br) => zee2(`<clipPath id="bol${br ? 1 : 0}"><circle cy="10" r="20"/></clipPath><g clip-path="url(#bol${br ? 1 : 0})">` + (br ? [0, 1, 2, 3].map(i => r(-22, -10 + i * 10, 44, 10.2, i % 2 ? GROEN : ROOD)).join('') : r(-22, -12, 44, 22, a) + r(-22, 10, 44, 22, b)) + '</g>' + r(-1, -18, 2, 9, ZW) + top);
  const cil = (y, k) => r(-8, y - 8, 16, 15, k), keg = (y, k) => p(`M-9 ${y + 7}H9L0 ${y - 9}Z`, k);
  const streep = (k, d) => { const id = 'st' + d.replace(/\W/g, '') + k.slice(1); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${r(-30, -50, 60, 90, WIT)}${[0, 1, 2, 3, 4].map(i => r(-30, -24 + i * 14, 60, 7, k)).join('')}</g>`; };
  const TON = [
    ['t1', 'zijde', 'Rand van het vaarwater, aan je rechterhand als je stroomafwaarts vaart', 'Rood, stomp en met een even nummer: de rechteroever, gezien vanaf de bron. Vaar je stroomopwaarts, dan ligt hij dus links.', 'bijlage 8', zee2(p('M-12-14H12L18 27H-18Z', ROOD) + txt(0, 14, 17, WIT, '4'))],
    ['t2', 'zijde', 'Rand van het vaarwater, aan je linkerhand als je stroomafwaarts vaart', 'Groen, spits en met een oneven nummer: de linkeroever, gezien vanaf de bron. Vaar je stroomopwaarts, dan ligt hij dus rechts.', 'bijlage 8', zee2(p('M0-24L20 27H-20Z', GROEN) + txt(0, 18, 17, WIT, '7'))],
    ['t3', 'zijde', 'Extra ton voor kleine schepen, aan de rode kant buiten de geul', 'Rood-wit gestreept: buiten de hoofdgeul is het hier nog diep genoeg voor kleine schepen. Kijk op de kaart hoe diep.', 'bijlage 8', zee2(streep(ROOD, 'M-12-16H12L18 27H-18Z'))],
    ['t4', 'zijde', 'Extra ton voor kleine schepen, aan de groene kant buiten de geul', 'Groen-wit gestreept: buiten de hoofdgeul is het hier nog diep genoeg voor kleine schepen. Kijk op de kaart hoe diep.', 'bijlage 8', zee2(streep(GROEN, 'M0-26L20 27H-20Z'))],
    ['n', 'kardinaal', 'Vaar er aan de noordkant langs', 'Noordton: beide punten omhoog en zwart boven geel. De ondiepte ligt ten zuiden van de ton.', 'bijlage 8', kard([ZW, GEEL], op(0, -40) + op(0, -25))],
    ['o', 'kardinaal', 'Vaar er aan de oostkant langs', 'Oostton: de toptekens vormen samen een soort O, met de punten van elkaar af. De ton is zwart-geel-zwart.', 'bijlage 8', kard([ZW, GEEL, ZW], op(0, -40) + neer(0, -25))],
    ['z', 'kardinaal', 'Vaar er aan de zuidkant langs', 'Zuidton: beide punten omlaag en geel boven zwart. De ondiepte ligt ten noorden van de ton.', 'bijlage 8', kard([GEEL, ZW], neer(0, -40) + neer(0, -25))],
    ['w', 'kardinaal', 'Vaar er aan de westkant langs', 'Westton: de punten wijzen naar elkaar, als een W op zijn kant. De ton is geel-zwart-geel.', 'bijlage 8', kard([GEEL, ZW, GEEL], neer(0, -40) + op(0, -25))],
    ['g', 'kardinaal', 'Los gevaar precies op deze plek, zoals een wrak', 'Zwart-rood-zwart met twee bollen: eromheen kun je varen, maar op deze plek niet.', 'bijlage 8', kard([ZW, ROOD, ZW], c(0, -41, 7, ZW) + c(0, -26, 7, ZW))],
    ['s1', 'splitsing', 'Splitsing van twee vaarwaters die even belangrijk zijn', 'Rood en groen in strepen met een bol erop: geen van beide is hoofdvaarwater.', 'bijlage 8', scheid(ROOD, GROEN, `<clipPath id="bt"><circle cy="-26" r="8"/></clipPath><g clip-path="url(#bt)">${r(-9, -35, 18, 9, ROOD)}${r(-9, -26, 18, 9, GROEN)}</g>`, 1)],
    ['s2', 'splitsing', 'Splitsing: hoofdvaarwater volgt de groene kant', 'De bovenkant hoort bij het hoofdvaarwater. Hier is die groen, met een spits topteken. De rode onderkant is het nevenvaarwater.', 'bijlage 8', scheid(GROEN, ROOD, keg(-25, GROEN))],
    ['s3', 'splitsing', 'Splitsing: hoofdvaarwater volgt de rode kant', 'De bovenkant hoort bij het hoofdvaarwater. Hier is die rood, met een stomp topteken. De groene onderkant is het nevenvaarwater.', 'bijlage 8', scheid(ROOD, GROEN, cil(-25, ROOD))],
    ['b', 'splitsing', 'Bijzonder gebied, bijvoorbeeld werk of een verboden stuk', 'Geel betekent altijd iets bijzonders: baggerwerk, een leiding, een zwemgebied of een afgesloten stuk.', 'bijlage 8', zee2(p('M-12-10H12L18 27H-18Z', GEEL) + r(-1, -20, 2, 12, ZW) + lijn('M-8-33L8-19M8-33L-8-19', GEEL, 5))],
    ['h1', 'haven', 'Haveningang: deze kant is bakboord als je naar binnen vaart', 'Rood-wit met een stomp topteken staat links van de haveningang, gezien bij het invaren.', 'bijlage 8', zee2(p('M-50 30V18H30V30Z', '#8d8f93') + streep(ROOD, 'M-5-22H5V20H-5Z') + cil(-29, ROOD))],
    ['h2', 'haven', 'Haveningang: deze kant is stuurboord als je naar binnen vaart', 'Groen-wit met een spits topteken staat rechts van de haveningang, gezien bij het invaren.', 'bijlage 8', zee2(p('M-30 30V18H50V30Z', '#8d8f93') + streep(GROEN, 'M-5-22H5V20H-5Z') + keg(-29, GROEN))]
  ];

  const QUIZ = {
    borden: ['Borden', 'Wat betekent dit bord?', BORDEN, 'bord '], bruggen: ['Bruggen en sluizen', 'Wat betekent dit teken?', BRUG, 'teken '], lichten: ['Lichten', 'Wat zie je hier in het donker?', LICHT, ''],
    dagtekens: ['Dagtekens', 'Wat vertelt dit dagteken?', DAGT, ''], geluid: ['Geluidsseinen', 'Wat betekent dit sein?', GELUID, ''], tonnen: ['Tonnen', 'Wat betekent deze markering?', TON, '']
  };
  function kaart(quiz, id, seed) {
    const [naam, vraag, lijst, voor] = QUIZ[quiz], k = lijst.find(x => x[0] === id), rnd = Q.rng(seed), rest = Q.schud(lijst.filter(x => x[0] !== id), rnd).sort((a, b) => (b[1] === k[1]) - (a[1] === k[1]));
    const opties = Q.schud([k, ...rest.slice(0, 3)], rnd).map(x => x[2]);
    return { quiz, id, naam, vraag: k[1] === 'koers' ? 'Je ziet in het donker alleen dit. Wat weet je?' : vraag, opties, goed: opties.indexOf(k[2]), antwoord: k[2], uitleg: k[3], bron: 'BPR ' + (quiz === 'borden' || quiz === 'bruggen' ? 'bijlage 7, ' + voor + k[4] : k[4]), svg: k[5], sein: k[6] || null, feit: quiz === 'lichten' && k[1] === 'soort' ? 'Alle lichten zijn getekend, ook die je van deze kant niet ziet.' : quiz === 'geluid' ? 'Een smal blokje is kort, een breed blokje is lang.' : '' };
  }
  const ronde = (quiz, seed) => { const rnd = Q.rng(seed); return Q.schud(QUIZ[quiz][2], rnd).slice(0, 10).map(k => ({ type: 'kennis', quiz, id: k[0], seed: Math.floor(rnd() * 4294967296) })); };
  root.Kennis = { QUIZ, kaart, ronde };
})(typeof globalThis !== 'undefined' ? globalThis : this);
