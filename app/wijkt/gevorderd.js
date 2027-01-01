/* Gevorderde vaarregels: grote schepen, tegengestelde koersen, hoofd- en nevenvaarwater, engtes, blauw bord en veerpont.
   Kruisende koersen op open water lopen via engine.js. De rest vaart een vaste baan langs een as:
   a = afstand langs de as, l = afstand rechts van de as. */
(function (root) {
  const Q = root.Quiz, { DT, HOLD, BANK, dir, norm, hoofd, wie } = Q, EIND = 15.5, R = 180 / Math.PI;
  const kies = (r, l) => l[Math.floor(r() * l.length)], h360 = h => ((h % 360) + 360) % 360;
  const KLEIN = ['motor', 'zeil', 'spier'];
  const groot = r => ({ t: 'motor', groot: true, vorm: r() < .7 ? 'vracht' : 'passagier' });
  const vracht = () => ({ t: 'motor', groot: true, vorm: 'vracht' });
  const TEMPO = { motor: 4, zeil: 3.8, spier: 3.2 };

  /* Een baan: k = 1 met de as mee, -1 ertegenin. schuif = [van tijd, tot tijd, nieuwe l]; stop = [vanaf tijd, a waar hij stilligt] */
  function baan(as, k, a, l, v, { schuif, stop } = {}) {
    const uit = [], n = Math.round(EIND / DT); let va = v;
    for (let i = 0; i <= n; i++) {
      const t = i * DT; let lat = l, dl = 0;
      if (schuif) { const [t0, t1, l1] = schuif, p = Math.max(0, Math.min(1, (t - t0) / (t1 - t0))); lat = l + (l1 - l) * p * p * (3 - 2 * p); dl = (l1 - l) * 6 * p * (1 - p) / (t1 - t0); }
      if (stop && t >= stop[0]) { const rest = Math.max(0, (stop[1] - a) * k); va = Math.min(v, rest * .9); }
      uit.push(punt(as, a, lat, as + (k > 0 ? 0 : 180) + k * Math.atan2(dl, v) * R, va)); a += k * va * DT;
    }
    return uit;
  }
  function punt(as, a, l, h, v) { const d = dir(as), q = dir(as + 90); return { x: d[0] * a + q[0] * l, y: d[1] * a + q[1] * l, h: h360(h), v }; }
  const zet = (s, b0, f0, b1, f1) => { s.boten = [{ ...b0, ...f0[0] }, { ...b1, ...f1[0] }]; s.frames = f0.map((f, i) => [f, f1[i]]); };
  const dwarswind = (r, as) => Math.round(as + (r() < .5 ? 1 : -1) * (80 + r() * 20));

  const M = {
    groot(s, r) { return kruis(s, r, groot(r), { t: kies(r, KLEIN) }); },
    spier(s, r) { const p = kies(r, [['motor', 'spier'], ['spier', 'zeil']]); return kruis(s, r, { t: p[0] }, { t: p[1] }); },
    rechts(s, r) { const t = kies(r, ['motor', 'motor', 'spier']); return kruis(s, r, { t }, { t }); },

    /* Recht tegen elkaar in op open water. De eerste boot wijkt. */
    tegen(s, r) {
      const as = r() * 360, p = kies(r, [['motor', 'motor'], ['motor', 'motor'], ['spier', 'spier'], ['motor', 'zeil'], ['spier', 'zeil'], ['motor', 'spier'], ['zeil', 'zeil'], ['zeil', 'G'], ['motor', 'G'], ['spier', 'G']]);
      const b = p[1] === 'G' ? groot(r) : { t: p[1] }, a = { t: p[0] }, beide = p[0] === p[1] && p[0] !== 'zeil', v = 3.6, ver = b.groot ? 20 : 15;
      s.wind = Math.round(as + (r() < .5 ? 1 : -1) * (101 + r() * 11));
      if (p[0] === 'zeil' && p[1] === 'zeil') s.wind = Math.round(as - (84 + r() * 12));   // zeil van de eerste boot over stuurboord
      zet(s, a, baan(as, 1, -46, 0, v, { schuif: [4.2, 10.6, beide ? 8 : ver] }), b, baan(as, -1, 46, 0, v, beide ? { schuif: [4.2, 10.6, -8] } : {}));
      s.regel = beide ? 'beide' : Q.soortregel(s).regel; s.wijkt = beide ? 2 : 0;
    },
    /* Tegen elkaar in, maar de een houdt stuurboordswal: die gaat voor, ook voor een groot schip (6.04 lid 2). */
    tegenwal(s, r) {
      s.as = kies(r, [0, 90, 180, 270]); const [wijker, volger] = kies(r, [['G', 'motor'], ['G', 'zeil'], ['G', 'spier'], ['zeil', 'motor'], ['spier', 'motor'], ['zeil', 'spier']]);
      s.wind = Math.round(s.as + (r() < .5 ? 1 : -1) * (68 + r() * 11));
      zet(s, wijker === 'G' ? vracht() : { t: wijker }, baan(s.as, -1, 45, 17, 3.5, { schuif: [4.1, 11.2, -3] }), { t: volger }, baan(s.as, 1, -45, 22.5, 3.5));
      s.regel = 'wal'; s.wijkt = 0;
    },
    /* Het nevenvaarwater komt van rechts in het hoofdvaarwater uit. */
    neven(s, r) {
      const geval = kies(r, ['klein', 'groot', 'bord', 'bord']), as = s.as = kies(r, [0, 90, 180, 270]); s.neven = true; s.bord = geval === 'bord';
      const n = geval === 'klein' ? { t: kies(r, KLEIN) } : geval === 'groot' ? vracht() : r() < .6 ? vracht() : { t: kies(r, KLEIN) };
      const h = geval === 'klein' ? vracht() : { t: kies(r, KLEIN) };
      s.wind = Math.round(as + (r() < .5 ? 62 : 130) + r() * 8);                          // voor allebei te bezeilen
      const start = n.groot ? 50 : 47, v = n.groot ? 4 : 3, uit = [];
      let l = start, a = 2, k = as - 90, va = v;
      for (let i = 0; i <= Math.round(EIND / DT); i++) {
        uit.push(punt(as, a, l, k, va));
        if (geval === 'groot') { if (l <= 17) k = Math.min(as, k + 20 * DT); } else if (i * DT >= HOLD) va = Math.min(v, Math.max(0, l - (n.groot ? 42 : 33)) * .9);
        else if (n.groot) va = 2;
        a += Math.cos((k - as) / R) * va * DT; l += Math.sin((k - as) / R) * va * DT;
      }
      zet(s, n, uit, h, baan(as, 1, -45, 6, geval === 'groot' ? 3 : 4.4, geval === 'groot' ? { stop: [HOLD, -28] } : {}));
      s.regel = { klein: 'nevenklein', groot: 'nevengroot', bord: 'nevenbord' }[geval]; s.wijkt = geval === 'groot' ? 1 : 0;
    },
    /* Engte: de eerste boot wacht, de tweede gaat voor. Volgorde van 6.07 lid 5, 6 en 8. */
    engte(s, r, welk) {
      const as = s.as = kies(r, [0, 90, 180, 270]); welk = welk || kies(r, ['stroom', 'stroom', 'groot', 'kruiser', 'soort', 'soort', 'zeil', 'hindernis']);
      let a, b; s.wind = dwarswind(r, as); s.engte = welk === 'hindernis' ? 'kant' : 'midden'; s.stroom = null;
      if (welk === 'stroom') { s.stroom = as + 180; [a, b] = kies(r, [['zeil', 'motor'], ['spier', 'motor'], ['G', 'motor'], ['G', 'zeil'], ['motor', 'motor'], ['motor', 'zeil']]).map(t => (t === 'G' ? vracht() : { t })); }
      if (welk === 'groot') { a = { t: kies(r, KLEIN) }; b = vracht(); }
      if (welk === 'kruiser') { a = { t: 'zeil' }; b = { t: kies(r, ['motor', 'spier']) }; s.wind = as; }
      if (welk === 'soort') [a, b] = kies(r, [['motor', 'zeil'], ['spier', 'zeil'], ['motor', 'spier']]).map(t => ({ t }));
      if (welk === 'zeil') { a = { t: 'zeil' }; b = { t: 'zeil' }; s.wind = Math.round(as - 80 - r() * 20); }
      if (welk === 'hindernis') { const t = kies(r, ['motor', 'motor', 'spier']); a = { t }; b = { t }; }
      const wl = s.engte === 'kant' ? 16 : 18, pas = s.engte === 'kant' ? baan(as, -1, 45, -18, 5) : baan(as, -1, 45, -3, 5, { schuif: [12.4, 15.5, -9] });
      let wacht = baan(as, 1, a.groot ? -47 : -45, wl, 3, { stop: [HOLD - .5, a.groot ? -32 : -27] });
      if (welk === 'kruiser') {                                                             // laverend, dus schuin op de as
        wacht = []; let x = -45, l = 4, v = 3.6;
        for (let i = 0; i <= Math.round(EIND / DT); i++) { wacht.push(punt(as, x, l, as + 46, v)); if (i * DT >= HOLD) v = Math.max(.12, v - 2 * DT); x += v * Math.cos(46 / R) * DT; l += v * Math.sin(46 / R) * DT; }
      }
      zet(s, a, wacht, b, pas); s.regel = 'engte' + welk; s.wijkt = 0;
    },
    /* Groot schip wil stuurboord op stuurboord voorbij en toont het blauwe bord (6.04a). */
    blauw(s, r) {
      const as = s.as = kies(r, [0, 90, 180, 270]); s.loswal = true; s.wind = Math.round(as + (r() < .5 ? 1 : -1) * (96 + r() * 12));
      zet(s, { t: kies(r, KLEIN) }, baan(as, 1, -45, 4, 3.6, { schuif: [4.1, 10.8, -14] }), { ...vracht(), blauw: true }, baan(as, -1, 45, -4, 3.5, { schuif: [3, 11, 14] }));
      s.regel = 'blauw'; s.wijkt = 0;
    },
    pont(s, r) {
      const as = s.as = kies(r, [0, 90, 180, 270]), k = r() < .5 ? 1 : -1; s.veer = true; s.wind = Math.round(as + (r() < .5 ? 1 : -1) * (60 + r() * 60));
      const over = []; for (let i = 0; i <= Math.round(EIND / DT); i++) over.push(punt(as, 8, k * (-21 + 2.9 * i * DT), as + k * 90, 2.9));
      zet(s, { t: kies(r, KLEIN) }, baan(as, 1, -45, 22.5, 3.6, { stop: [HOLD, -18] }), { t: 'motor', groot: true, vorm: 'pont' }, over);
      s.regel = 'pont'; s.wijkt = 0;
    }
  };
  function kruis(s, r, a, b) {
    s.wind = Math.round(r() * 360);
    const h = r() * 360, d = (r() < .5 ? 1 : -1) * (55 + r() * 70), va = a.groot ? 3.6 : TEMPO[a.t], vb = b.groot ? 3.6 : TEMPO[b.t];
    Q.kruis(s, r, [0, 0], 10.5, h, h + d, a.t, b.t, va, vb); s.boten = s.boten.map((q, i) => ({ ...[a, b][i], ...q }));
    if (a.groot || b.groot) { s.vrij = 20; s.achter = 20; }
    if (s.boten.some(q => q.t === 'zeil' && (Math.abs(Q.twa(q.h, s.wind)) < 45 || Math.abs(Q.twa(q.h, s.wind)) > 155))) return false;
    if (Math.abs(Q.peiling(s.boten[0], s.boten[1])) > 100 || Math.abs(Q.peiling(s.boten[1], s.boten[0])) > 100) return false;
    const u = Q.oordeel(s); if (u.wijkt < 0) return false;
    const st = Q.speel(s, -1, null, HOLD).at(-1); if (Math.hypot(st[0].x - st[1].x, st[0].y - st[1].y) < (s.vrij || 16)) return false;
    const m = Q.manoeuvre(s, u.wijkt); if (!m) return false;
    Object.assign(s, { regel: u.regel, wijkt: u.wijkt, man: m, frames: m.frames });
  }


  function maakGevorderd(type, seed) {
    const r = Q.rng(seed), [basis, soort] = type.split('-');
    for (let i = 0; i < 4000; i++) {
      const s = { type: basis, niveau: 4, seed, as: null, wind: 0, boten: [] };
      if (M[basis](s, r, soort) === false) continue;
      s.wind = h360(s.wind);
      if (r() < .5) { s.boten.reverse(); s.frames = s.frames.map(f => [f[1], f[0]]); if (s.wijkt < 2) s.wijkt = 1 - s.wijkt; }
      return s;
    }
    throw new Error('geen scène: ' + type + ' ' + seed);
  }

  const ART = { groot: 'art. 6.17 lid 3', wal: 'art. 6.04 lid 2', beide: 'art. 6.04 lid 7', nevenklein: 'art. 6.16 lid 3', nevengroot: 'art. 6.16 lid 2', nevenbord: 'art. 6.16 lid 8, bord B.9', engtestroom: 'art. 6.07 lid 5', engtegroot: 'art. 6.07 lid 6',
    engtekruiser: 'art. 6.07 lid 8 onder e', engtezeil: 'art. 6.07 lid 8 onder f', blauw: 'art. 6.04a lid 4', pont: 'art. 6.23 lid 3' };
  function artikel(s) {
    const t = s.wijkt < 2 && s.boten[s.wijkt].t, v = s.wijkt < 2 && s.boten[1 - s.wijkt].t;
    if (s.regel === 'beide') return 'BPR art. 6.04 lid ' + (s.boten[0].t === 'motor' ? 7 : 9);
    if (s.regel === 'rechts') return 'BPR art. 6.17 lid ' + (t === 'motor' ? 7 : 8);
    if (s.regel === 'engtesoort') return 'BPR art. 6.07 lid 8 onder ' + (v === 'zeil' ? 'c' : 'd');
    if (s.regel === 'engtehindernis') return 'BPR art. 6.07 lid 8 onder ' + (t === 'motor' ? 'a' : 'b');
    if (s.type === 'tegen') return 'BPR art. 6.04 lid ' + { groot: 3, boeg: 6, motor: 8, spier: 8 }[s.regel];
    if (s.regel === 'spier') return 'BPR art. 6.17 lid 9';
    return 'BPR ' + ART[s.regel];
  }
  const KORT = { motor: 'een kleine motorboot', spier: 'een roeiboot', zeil: 'een kleine zeilboot' };
  function uitleg(s) {
    if (s.regel === 'beide') return `Allebei wijken ze: twee ${s.boten[0].t === 'motor' ? 'kleine motorboten' : 'roeiboten'} die recht op elkaar af varen, gaan elk naar stuurboord (rechts).`;
    const b = s.boten[s.wijkt], o = s.boten[1 - s.wijkt], g = hoofd(wie(s, s.wijkt)), v = wie(s, 1 - s.wijkt);
    return {
      groot: () => `${g} wijkt, want een klein schip wijkt voor een groot schip` + (o.vorm === 'passagier' ? ', en een passagiersschip met een gele ruit telt altijd als groot, hoe kort het ook is.' : b.t === 'motor' ? '.' : ', ook als het kleine schip zeilt of geroeid wordt.'),
      spier: () => `${g} wijkt, want ${KORT[b.t]} wijkt voor ${KORT[o.t]}. Het rijtje is: motor wijkt voor spierkracht, spierkracht wijkt voor zeil.`,
      motor: () => `${g} wijkt, want een kleine motorboot wijkt voor een kleine zeilboot, ook als ze recht op elkaar af varen.`,
      boeg: () => `${g} wijkt, want die heeft het zeil over stuurboord en ${v} heeft het zeil over bakboord.`,
      rechts: () => `${g} wijkt, want ${v} komt van rechts. Dat geldt alleen tussen twee kleine motorboten of twee roeiboten.`,
      wal: () => `${g} wijkt, want ${v} houdt de stuurboordswal, de oever aan de eigen rechterhand. ` + (b.groot ? 'Dat gaat voor, zelfs als de ander een groot schip is.' : 'Dat gaat voor de regel over zeil, spierkracht en motor.'),
      nevenklein: () => `${g} wijkt, want een klein schip dat uit een nevenvaarwater of haven komt, geeft een groot schip voorrang.`,
      nevengroot: () => `${g} past vaart of koers aan, want een groot schip dat een nevenvaarwater uitvaart, mag medewerking verlangen. Er staat hier geen bord B.9.`,
      nevenbord: () => `${g} wacht, want die heeft bord B.9 voor zich: je mag het hoofdvaarwater pas op als niemand daar koers of vaart voor hoeft te veranderen.` + (b.groot ? ' Dat geldt ook voor een groot schip.' : ''),
      engtestroom: () => `${g} wacht, want die vaart tegen de stroom in. Wie met de stroom mee vaart, kan moeilijk stoppen en gaat eerst` + (b.groot || b.t === 'zeil' && o.t !== 'zeil' || b.t === 'spier' ? ', ook als de ander anders had moeten wijken.' : '.'),
      engtegroot: () => `${g} wacht, want zonder stroom laat een klein schip een groot schip eerst door de engte.`,
      engtekruiser: () => `${g} wacht, want die moet laveren en kan de engte niet in één keer bezeilen. Dan gaat elk ander klein schip eerst, ook een motorboot.`,
      engtesoort: () => `${g} wacht, want ook bij een engte laat ${KORT[b.t]} ${KORT[o.t]} voorgaan` + (o.t === 'zeil' ? ', zolang die de engte kan bezeilen.' : '.'),
      engtezeil: () => `${g} wacht, want beide boten kunnen de engte bezeilen en dan wacht het zeil over stuurboord op het zeil over bakboord.`,
      engtehindernis: () => `${g} wacht, want die heeft de versmalling aan stuurboord (rechts). ${hoofd(v)} heeft de doorgang recht voor zich.`,
      blauw: () => `${g} wijkt, want ${v} toont het blauwe bord en wil stuurboord op stuurboord voorbij. Een klein schip geeft dan ruimte.`,
      pont: () => `${g} wijkt, want een klein schip geeft een overstekende veerpont altijd voorrang, ook als het stuurboordswal houdt.`
    }[s.regel]();
  }
  function manTekst(s) {
    if (s.man) return Q._man(s);
    if (s.wijkt === 2) return 'Beide boten sturen naar rechts en varen elkaar bakboord op bakboord voorbij.';
    const g = hoofd(wie(s, s.wijkt)), v = wie(s, 1 - s.wijkt);
    if (s.engte) return `${g} wacht vrij van de doorgang tot ${v} erdoor is en vaart dan pas.`;
    if (s.regel === 'blauw') return `${g} stuurt naar bakboord (links), zodat ze elkaar aan stuurboord voorbijvaren.`;
    if (s.regel === 'nevengroot' || s.regel === 'pont') return `${g} mindert vaart en laat ${v} voorgaan.`;
    if (s.neven) return `${g} wacht in het nevenvaarwater tot ${v} voorbij is.`;
    return `${g} stuurt naar stuurboord (rechts) en gaat ruim langs ${v}.`;
  }
  const feit = s => [0, 1].map(i => `${['Rood', 'Wit'][i]}: ${Q.soort(s.boten[i])}.`).join(' ') + (s.stroom !== null && s.stroom !== undefined ? ' Let op de stroom.' : s.engte ? ' Er staat geen stroom.' : s.neven ? ' Nevenvaarwater komt uit op hoofdvaarwater.' : '');
  const vraag = s => (s.engte ? 'Welke boot moet wachten?' : 'Welke boot moet wijken?');

  Q._man = Q.manTekst; const oud = { maak: Q.maak, artikel: Q.artikel, uitleg: Q.uitleg, ronde: Q.ronde };
  Q.maak = (type, niveau, seed) => (niveau === 4 ? maakGevorderd(type, seed) : oud.maak(type, niveau, seed));
  Q.artikel = s => (s.niveau === 4 ? artikel(s) : oud.artikel(s)); Q.uitleg = s => (s.niveau === 4 ? uitleg(s) : oud.uitleg(s)); Q.manTekst = s => (s.niveau === 4 ? manTekst(s) : Q._man(s));
  Q.feit = feit; Q.vraagtekst = vraag;
  const schud = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  Q.schud = schud;
  const reeks = (types, niveau, seed) => { const r = Q.rng(seed); return schud(types, r).map(type => ({ type, niveau, seed: Math.floor(r() * 4294967296) })); };
  Q.MIX[4] = ['groot', 'tegen', 'tegenwal', 'neven', 'neven', 'engte-stroom', 'engte', 'engte', 'spier|rechts', 'blauw|pont'];
  Q.ronde = (n, seed) => (n === 4 ? reeks(Q.MIX[4].map((t, i) => kies(Q.rng(seed + i), t.split('|'))), 4, seed) : oud.ronde(n, seed));
  /* Oefenen per regel: [sleutel, naam, niveau, types] */
  Q.REGELS = [['oplopen', 'Oplopen', 2, ['oplopen']], ['wal', 'Stuurboordswal', 2, ['wal']], ['motor', 'Zeil en motor', 2, ['motor']], ['boeg', 'Zeil aan verschillende kanten', 2, ['boeg']], ['loef', 'Loef en lij', 2, ['loef']],
    ['groot', 'Klein en groot', 4, ['groot', 'groot', 'tegenwal']], ['neven', 'Hoofd- en nevenvaarwater', 4, ['neven']], ['engte', 'Engtes', 4, ['engte-stroom', 'engte-groot', 'engte-kruiser', 'engte-soort', 'engte-zeil', 'engte-hindernis', 'engte-stroom', 'engte-soort', 'engte-hindernis', 'engte']],
    ['spier', 'Roeiboten', 4, ['spier']], ['rechts', 'Motorboten van rechts', 4, ['rechts']], ['tegen', 'Recht tegen elkaar in', 4, ['tegen', 'tegen', 'tegenwal']], ['blauw', 'Blauw bord en veerpont', 4, ['blauw', 'pont']]];
  Q.regelronde = (sleutel, seed) => { const g = Q.REGELS.find(x => x[0] === sleutel); return reeks(Array.from({ length: 10 }, (_, i) => g[3][i % g[3].length]), g[2], seed); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
