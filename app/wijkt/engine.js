/* Rekenhart van de quiz. Alles volgt uit posities, koersen en windrichting:
   oordeel() leidt uit de geometrie af wie wijkt, dezelfde geometrie wordt getekend.
   Assen: x = oost, y = noord. Koersen in graden met de klok mee. wind = richting waar de wind VANDAAN komt. */
(function (root) {
  const R = Math.PI / 180;
  const VIEW = 50, HOLD = 4, DT = 0.05, BANK = 30, FREE = 13.5;
  const norm = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };   // (-180,180]
  const dir = h => [Math.sin(h * R), Math.cos(h * R)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len = a => Math.hypot(a[0], a[1]);
  const rechts = h => dir(h + 90);
  const peiling = (van, naar) => norm(Math.atan2(naar.x - van.x, naar.y - van.y) / R - van.h);
  const twa = (h, wind) => norm(wind - h);                       // > 0: wind over stuurboord
  // Kant van het zeil in de romp: -1 = bakboord, +1 = stuurboord. Altijd tegenover de wind.
  const zeilkant = (h, wind) => (twa(h, wind) > 0 ? -1 : 1);
  const giek = (h, wind) => { const a = Math.abs(twa(h, wind)); return zeilkant(h, wind) * Math.min(82, Math.max(10, (a - 28) * 0.6)); };
  // Eindpunt van de giek, in rompmaat (x = stuurboord, y = naar achteren), mast op (0,-1)
  const zeilpunt = (h, wind, L = 6.2) => { const g = giek(h, wind) * R; return [L * Math.sin(g), -1 + L * Math.cos(g)]; };

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const dwars = (s, b) => dot([b.x, b.y], rechts(s.as));         // plaats dwars op het vaarwater
  // Volgt deze boot de stuurboordzijde? Alleen uit de tekening: evenwijdig varen, dicht langs de eigen rechteroever.
  function volgtWal(s, b) {
    if (s.as === null) return false;
    const mee = Math.abs(norm(b.h - s.as)) < 10, tegen = Math.abs(norm(b.h - s.as - 180)) < 10;
    if (!mee && !tegen) return false;
    return BANK - (mee ? dwars(s, b) : -dwars(s, b)) <= 10;
  }
  function ontmoeting(a, b) {
    const pa = Math.abs(peiling(a, b)), pb = Math.abs(peiling(b, a));
    if (pa > 112.5 && a.v < b.v) return { soort: 'oplopen', oploper: 1 };   // 6.01: meer dan 22°30' achterlijker dan dwars
    if (pb > 112.5 && b.v < a.v) return { soort: 'oplopen', oploper: 0 };
    if (Math.abs(norm(a.h - b.h)) > 160) return { soort: 'tegengesteld' };
    return { soort: 'kruisen' };
  }
  const loefhoogte = (s, b) => dot([b.x, b.y], dir(s.wind));
  const RANG = { motor: 0, spier: 1, zeil: 2 };                 // wie het makkelijkst stuurt, wijkt
  function soortregel(s) {                                       // 6.17 en 6.04, lid 3 en verder. wijkt 2 = allebei
    const [a, b] = s.boten;
    if (!!a.groot !== !!b.groot) return { regel: 'groot', wijkt: a.groot ? 1 : 0 };
    if (a.t !== b.t) return { regel: a.t === 'spier' || b.t === 'spier' ? 'spier' : 'motor', wijkt: RANG[a.t] < RANG[b.t] ? 0 : 1 };
    if (a.t !== 'zeil') return ontmoeting(a, b).soort === 'tegengesteld' ? { regel: 'beide', wijkt: 2 } : { regel: 'rechts', wijkt: peiling(a, b) > 0 ? 0 : 1 };
    const ka = zeilkant(a.h, s.wind), kb = zeilkant(b.h, s.wind);
    if (ka !== kb) return { regel: 'boeg', wijkt: ka === 1 ? 0 : 1 };
    return { regel: 'loef', wijkt: loefhoogte(s, a) > loefhoogte(s, b) ? 0 : 1 };
  }
  function oordeel(s) {
    const [a, b] = s.boten, o = ontmoeting(a, b);
    if (o.soort === 'oplopen') return { regel: 'oplopen', wijkt: o.oploper };
    const wa = volgtWal(s, a), wb = volgtWal(s, b);
    if (wa !== wb) return { regel: 'wal', wijkt: wa ? 1 : 0 };    // lid 2 gaat voor
    if (wa && wb) return { regel: null, wijkt: -1 };
    return soortregel(s);
  }

  // Speelt de scène af. m = manoeuvre van de wijkende boot, of null (niemand doet iets).
  function speel(s, wijkt, m, tot) {
    const B = s.boten.map(b => ({ ...b })), g = B[wijkt], v = B[1 - wijkt], h0 = g ? g.h : 0, v0 = g ? g.v : 0;
    const uit = []; let fase = 0; const n = Math.round(tot / DT);
    for (let i = 0; i <= n; i++) {
      const t = i * DT;
      uit.push(B.map(b => ({ x: b.x, y: b.y, h: b.h, v: b.v })));
      if (m && t >= HOLD) {
        const rel = sub([g.x, g.y], [v.x, v.y]), voor = dot(rel, dir(v.h)), opzij = dot(rel, rechts(v.h));
        let doel = h0, vaart = v0;
        if (m.soort === 'oplopen') {
          if (opzij * m.kant < 13) doel = v.h + m.kant * m.delta; else fase = 1;
          if (fase) doel = v.h;
        } else {
          if (!fase && voor < -(s.achter || 11)) fase = 1;
          if (m.soort === 'vaart') vaart = fase ? v0 : v0 * 0.15;
          else if (!fase || m.soort === 'overstag') doel = h0 + m.delta;
          if (fase && s.as !== null && m.soort !== 'overstag') {   // langs de oever verder, niet erin
            const d = norm(g.h - s.as); doel = Math.abs(d) < 90 ? s.as : s.as + 180;
          }
        }
        const d = norm(doel - g.h), st = 38 * DT; g.h += Math.abs(d) < st ? d : Math.sign(d) * st;
        g.v += Math.max(-3 * DT, Math.min(3 * DT, vaart - g.v));
      }
      for (const b of B) { const q = dir(b.h); b.x += q[0] * b.v * DT; b.y += q[1] * b.v * DT; }
    }
    return uit;
  }
  // Is de manoeuvre goed? Vrij blijven, niet voorlangs (6.03 lid 4), zeilbaar en in het water.
  function keur(s, wijkt, m, fr) {
    const g = s.boten[wijkt], w = 1 - wijkt; let min = 1e9, vorig = null, achter = false, langs = false;
    for (let i = 0; i < fr.length; i++) {
      const G = fr[i][wijkt], V = fr[i][w], rel = [G.x - V.x, G.y - V.y];
      const d = len(rel); min = Math.min(min, d);
      const voor = dot(rel, dir(V.h)), op = dot(rel, rechts(V.h));
      if (vorig !== null && Math.sign(op) !== Math.sign(vorig) && voor > 0) return null;
      if (vorig !== null && Math.sign(op) !== Math.sign(vorig)) langs = true;   // echt achter het andere schip langs, in beeld
      vorig = op; if (m.soort !== 'oplopen' && voor < -10 ) achter = true;
      if (g.t === 'zeil') {
        const a = twa(G.h, s.wind), a0 = twa(g.h, s.wind);
        if (m.soort === 'overstag') { if (Math.abs(a) > 170) return null; }
        else if (Math.abs(a) < 42 || Math.abs(a) > 168 || Math.sign(a) !== Math.sign(a0)) return null;
      }
      if (s.as !== null && Math.abs(dwars(s, G)) > BANK - 4) return null;
      if (Math.max(Math.abs(G.x), Math.abs(G.y)) > VIEW - 3) return null;
      if (i * DT < 13 && Math.max(Math.abs(V.x), Math.abs(V.y)) > VIEW - 3) return null;
    }
    return min >= (s.vrij || FREE) ? { min, achter, langs } : null;
  }
  // Ook na het einde van het filmpje mogen de boten niet alsnog naar elkaar toe varen.
  function blijftVrij(s, wijkt, m) {
    return m.soort === 'oplopen' || speel(s, wijkt, m, 40).every(f => len([f[0].x - f[1].x, f[0].y - f[1].y]) >= (s.vrij || FREE));
  }
  function manoeuvre(s, wijkt) {
    const g = s.boten[wijkt], a = s.boten[1 - wijkt], T = 15.5, lijst = [];
    if (oordeel(s).regel === 'oplopen') {
      // 6.10: in beginsel aan bakboord; zeil loopt zeil op aan loef.
      const loefKant = -zeilkant(a.h, s.wind), kant = g.t === 'zeil' && a.t === 'zeil' ? loefKant : -1;
      if (g.t === 'zeil' && kant !== loefKant) return null;        // alleen als bakboord ook de loefzijde is
      for (const delta of [30, 38, 46]) lijst.push({ soort: 'oplopen', kant, delta });
    } else {
      for (let d = 25; d <= 90; d += 5) lijst.push({ soort: 'koers', delta: d }, { soort: 'koers', delta: -d });
      if (g.t !== 'zeil') lijst.push({ soort: 'vaart' });
      else { const k = twa(g.h, s.wind); if (Math.abs(k) <= 62) lijst.push({ soort: 'overstag', delta: k + Math.sign(k) * 50 }); }   // alleen vanaf (bijna) aan de wind
    }
    let nood = null;
    for (const m of lijst) {
      const fr = speel(s, wijkt, m, T), k = keur(s, wijkt, m, fr);
      if (!k || !blijftVrij(s, wijkt, m)) continue;
      const r = { ...m, min: k.min, achter: k.achter, langs: k.langs, frames: fr };
      if (m.soort !== 'koers' || k.achter) return r;
      nood = nood || r;
    }
    return nood;
  }

  const hoekInWind = (r, lo, hi) => (lo + r() * (hi - lo)) * (r() < 0.5 ? -1 : 1);
  function kruis(s, r, C, T, ha, hb, ta, tb, va, vb) {
    const mk = (t, h, v) => { const d = dir(h); return { t, h: ((h % 360) + 360) % 360, v, x: C[0] - d[0] * v * T, y: C[1] - d[1] * v * T }; };
    s.boten = [mk(ta, ha, va), mk(tb, hb, vb)];
  }
  const MAKERS = {
    boeg(s, r) {
      kruis(s, r, [0, 0], 10.5, s.wind - (48 + r() * 85), s.wind + (48 + r() * 85), 'zeil', 'zeil', 3.6 + r() * .8, 3.6 + r() * .8);
    },
    loef(s, r) {
      const k = r() < .5 ? -1 : 1, a = 48 + r() * 25, b = a + 45 + r() * 45;
      kruis(s, r, [0, 0], 10.5, s.wind - k * a, s.wind - k * b, 'zeil', 'zeil', 3.6 + r() * .7, 3.6 + r() * .7);
    },
    motor(s, r) {
      const h = s.wind - hoekInWind(r, 48, 150);
      kruis(s, r, [0, 0], 10.5, h, h + hoekInWind(r, 50, 130), 'zeil', 'motor', 3.6 + r() * .7, 3.6 + r() * .8);
    },
    wal(s, r) {
      s.as = Math.floor(r() * 8) * 45; if (s.niveau === 1) s.as = r() < .5 ? 0 : 90;
      s.wind = Math.round(s.as + r() * 360);
      const lat = 23, along = -4 + r() * 12, q = rechts(s.as), d = dir(s.as);
      const ta = s.niveau === 1 ? 'zeil' : r() < .5 ? 'zeil' : 'motor', tb = ta === 'motor' ? 'zeil' : s.niveau === 1 ? 'zeil' : r() < .5 ? 'zeil' : 'motor';
      kruis(s, r, [q[0] * lat + d[0] * along, q[1] * lat + d[1] * along], 10.5, s.as, s.as + 45 + r() * 75, ta, tb, 3.4 + r() * .7, 3.6 + r() * .8);
    },
    oplopen(s, r) {
      const h = r() * 360, d = dir(h), q = rechts(h), z = (r() - .5) * 3;
      const par = s.niveau === 1 ? (r() < .5 ? 'zz' : 'mz') : ['zz', 'mz', 'zm'][Math.floor(r() * 3)];
      const t = c => (c === 'z' ? 'zeil' : 'motor');
      s.wind = Math.round(h + hoekInWind(r, 82, 140));
      s.boten = [{ t: t(par[0]), h: ((h % 360) + 360) % 360, v: 5.3, x: d[0] * -42 + q[0] * z, y: d[1] * -42 + q[1] * z },
                 { t: t(par[1]), h: ((h % 360) + 360) % 360, v: 1.9, x: d[0] * -5, y: d[1] * -5 }];
    }
  };
  function maak(type, niveau, seed) {
    const r = rng(seed);
    for (let poging = 1; poging <= 4000; poging++) {
      const s = { type, niveau, seed, as: null, wind: niveau === 1 ? 0 : Math.round(r() * 360), boten: [] };
      MAKERS[type](s, r);
      s.wind = ((s.wind % 360) + 360) % 360;
      if (r() < .5) s.boten.reverse();
      const [a, b] = s.boten;
      if (s.boten.some(q => Math.max(Math.abs(q.x), Math.abs(q.y)) > VIEW - 4)) continue;
      if (s.boten.some(q => q.t === 'zeil' && (Math.abs(twa(q.h, s.wind)) < 45 || Math.abs(twa(q.h, s.wind)) > 155))) continue;
      if (s.as !== null && s.boten.some(q => Math.abs(dwars(s, q)) > BANK - 5)) continue;
      if (type !== 'oplopen') {                                  // ruim binnen "kruisen": weg van oplopen en tegengesteld
        const dh = Math.abs(norm(a.h - b.h));
        if (dh < 40 || dh > 140 || Math.abs(peiling(a, b)) > 100 || Math.abs(peiling(b, a)) > 100) continue;
      }
      const u = oordeel(s); if (u.regel !== type) continue;
      if (type === 'loef' && Math.abs(loefhoogte(s, a) - loefhoogte(s, b)) < 14) continue;
      const naief = soortregel(s), wijker = s.boten[u.wijkt];
      const val = type === 'wal' || type === 'oplopen' ? naief.wijkt === 1 - u.wijkt : peiling(s.boten[1 - u.wijkt], wijker) > 0;
      if (niveau === 1 && (type === 'wal' || type === 'oplopen') && val) continue;
      if (niveau === 3 && !val && !(type === 'loef' && r() < .5)) continue;
      const st = speel(s, -1, null, HOLD)[Math.round(HOLD / DT)];
      if (len([st[0].x - st[1].x, st[0].y - st[1].y]) < 16) continue;     // twee losse tikvlakken
      const m = manoeuvre(s, u.wijkt); if (!m) continue;
      return { ...s, regel: u.regel, wijkt: u.wijkt, anders: val && (type === 'wal' || type === 'oplopen') ? naief.regel : null, man: m, frames: m.frames };
    }
    throw new Error('geen scène: ' + type + ' ' + niveau + ' ' + seed);
  }

  const MIX = { 1: ['boeg', 'loef', 'motor', 'oplopen', 'wal', 'boeg', 'loef', 'motor', 'oplopen', 'wal'],
                2: ['boeg', 'loef', 'motor', 'oplopen', 'wal', 'boeg', 'loef', 'motor', 'oplopen', 'wal'],
                3: ['wal', 'oplopen', 'wal', 'oplopen', 'wal', 'oplopen', 'boeg', 'loef', 'loef', 'motor'] };
  function ronde(niveau, seed) {
    const r = rng(seed), l = MIX[niveau].slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l.map(t => ({ type: t, niveau, seed: Math.floor(r() * 4294967296) }));
  }

  const NAAM = ['rode', 'witte'], hoofd = x => x[0].toUpperCase() + x.slice(1);
  const naam = i => 'de ' + NAAM[i] + ' boot';
  const wie = (s, i) => { const b = s.boten[i]; return b.vorm === 'pont' ? 'de ' + NAAM[i] + ' veerpont' : b.groot ? 'het ' + NAAM[i] + ' schip' : naam(i); };
  function artikel(s) {
    const o = s.boten[s.wijkt].t, a = s.boten[1 - s.wijkt].t;
    return { boeg: 'BPR art. 6.17 lid 6 onder a', loef: 'BPR art. 6.17 lid 6 onder b', motor: 'BPR art. 6.17 lid 9', wal: 'BPR art. 6.17 lid 2',
      oplopen: 'BPR art. 6.01, 6.09 lid 1 en 6.10 lid ' + (o === 'zeil' && a === 'zeil' ? '2' : '1') }[s.regel];
  }
  function uitleg(s) {
    const g = hoofd(wie(s, s.wijkt)), v = wie(s, 1 - s.wijkt);
    if (s.regel === 'boeg') return `${g} wijkt, want die heeft het zeil over stuurboord en ${v} heeft het zeil over bakboord.`;
    if (s.regel === 'loef') return `${g} wijkt, want beide boten hebben het zeil aan dezelfde kant en dan wijkt de boot aan loef, de kant waar de wind vandaan komt.`;
    if (s.regel === 'motor') return `${g} wijkt, want een kleine motorboot wijkt voor een kleine zeilboot als geen van beide de stuurboordzijde van het vaarwater volgt.`;
    if (s.regel === 'wal') return `${g} wijkt, want ${v} volgt de stuurboordzijde van het vaarwater, de oever aan de eigen rechterhand` + (s.anders ? `, en dat gaat voor ${{ boeg: 'de regel over de zeilen', loef: 'de regel over loef en lij', motor: 'de regel over zeil en motor' }[s.anders]}.` : '.');
    return `${g} moet vrij blijven, want die haalt ${v} van achteren in (oplopen)` + ({ motor: ', ook al zeilt die en vaart de ander op de motor.', loef: ', ook al vaart die aan lij.', boeg: ', hoe de zeilen ook staan.' }[s.anders] || ', en dat mag alleen als het zonder gevaar kan.');
  }
  function manTekst(s) {
    const g = hoofd(wie(s, s.wijkt)), v = wie(s, 1 - s.wijkt), b = s.boten[s.wijkt], m = s.man;
    const eind = m.langs ? ` en gaat achter ${v} langs.` : m.achter ? ` en blijft achter ${v}.` : ` en blijft vrij van ${v}.`;
    if (m.soort === 'oplopen') return `${g} gaat ${b.t === 'zeil' && s.boten[1 - s.wijkt].t === 'zeil' ? 'aan loef (de kant van de wind)' : 'aan bakboord (links)'} voorbij, met ruime afstand.`;
    if (m.soort === 'vaart') return `${g} mindert vaart en laat ${v} voorgaan.`;
    if (m.soort === 'overstag') return `${g} gaat overstag (met de boeg door de wind) en blijft vrij van ${v}.`;
    if (b.t !== 'zeil') return `${g} stuurt naar ${m.delta > 0 ? 'stuurboord' : 'bakboord'}${eind}`;
    return `${g} ${Math.sign(m.delta) === Math.sign(twa(b.h, s.wind)) ? 'loeft op (naar de wind toe)' : 'valt af (van de wind weg)'}${eind}`;
  }
  const soort = b => ({ vracht: 'vrachtschip, langer dan 20 meter', passagier: 'passagiersschip met een gele ruit', pont: 'veerpont' }[b.vorm] || { motor: 'motorboot', spier: 'roeiboot', zeil: 'zeilboot' }[b.t]);
  const zeilTekst = (s, i) => { const b = s.boten[i]; return b.t !== 'zeil' ? (b.t === 'spier' ? 'wordt geroeid' : 'vaart op de motor') : 'zeil over ' + (zeilkant(b.h, s.wind) < 0 ? 'bakboord' : 'stuurboord'); };
  root.Quiz = { soort, zeilTekst, hoofd, NAAM, maak, ronde, oordeel, ontmoeting, volgtWal, soortregel, speel, artikel, uitleg, manTekst, zeilpunt, zeilkant, twa, norm, dir, rng, naam, wie, manoeuvre, kruis, loefhoogte, dwars, peiling, HOLD, DT, BANK, VIEW, FREE, MIX };
})(typeof globalThis !== 'undefined' ? globalThis : this);
