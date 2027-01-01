/* Sail trim model. Simplified and steady-state: see "Hoe het model werkt" in the page.
   Angles in degrees, speeds in m/s, forces in N. No DOM access, so it also runs in Node. */
(function (root) {
  const RAD = Math.PI / 180, KN = 0.514444;
  const P = {
    rhoAir: 1.225,      // kg/m3
    area: 7.06,         // m2, full-size single-handed dinghy sail
    noGo: 40,           // deg true wind angle: no drive below this (a rule, not a result)
    noGoFull: 45,       // full power from here
    boomMin: 5, boomMax: 90,
    cd0: 0.03, arEff: 3.3,
    luffAlpha: 10,      // below this the sail flaps
    stallAlpha: 25,     // above this the leeward flow has let go (normal on a run)
    lever: 2.8,         // m, sail force centre to centreboard force centre
    hike: 800,          // Nm, most the sailor can hold
    form: 900,          // Nm per unit tan(heel), hull stability
    drag: 11.5,         // hull resistance R = drag * V^2
    hump: 0.3, humpAt: 2.9, humpWidth: 0.7, // extra resistance around hull speed
    foil: 0.0025,       // drag from the centreboard holding side force
    mass: 165           // kg
  };
  // Lift coefficient against angle of attack. The shape after the peak is an assumption.
  const CL = [[0, 0], [5, 0.4], [10, 1.05], [15, 1.28], [20, 1.35], [25, 1.22], [30, 1.08], [45, 0.9], [60, 0.6], [75, 0.3], [90, 0]];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = d => { d = ((d + 180) % 360 + 360) % 360 - 180; return d === -180 ? 180 : d; };
  function lift(a) {
    if (a > 90) return -lift(180 - a);
    if (a <= 0) return 0;
    let i = 1; while (CL[i][0] < a) i++;
    const [x0, y0] = CL[i - 1], [x1, y1] = CL[i];
    return y0 + (y1 - y0) * (a - x0) / (x1 - x0);
  }
  function drag(a) {
    const c = lift(a), attached = P.cd0 + c * c / (Math.PI * P.arEff);
    const flap = 0.05 * (1 - smooth(0, 6, a));          // a flogging sail drags
    const s = Math.sin(a * RAD), stalled = 0.1 + 1.2 * s * s;
    return flap + attached + (Math.max(stalled, attached) - attached) * smooth(18, 30, a);
  }
  // Which side the wind comes from: 1 = starboard, -1 = port. Up to 10 deg by the lee keeps the old side.
  function windSide(twa, prev) {
    if (prev && Math.abs(twa) > 170) return prev;
    return twa < 0 ? -1 : 1;
  }
  // Everything about the sail at one moment. twa signed, tws and v in m/s, sheet = boom limit in deg.
  function sail(o) {
    const side = windSide(o.twa, o.side), t = ((o.twa * side) % 360 + 360) % 360; // 0..180, a little more by the lee
    const x = o.tws * Math.cos(t * RAD) + o.v, y = o.tws * Math.sin(t * RAD);
    const aws = Math.hypot(x, y);
    let awa = Math.atan2(y, x) / RAD; if (awa < -90) awa += 360;
    awa = Math.max(0, awa);
    const limit = clamp(o.sheet, P.boomMin, P.boomMax);
    const boom = Math.min(limit, awa);                            // sheet limit, and never against the wind
    const alpha = awa - boom;
    const power = smooth(P.noGo, P.noGoFull, Math.min(t, 360 - t));
    const cl = lift(alpha) * power, cd = power * drag(alpha) + (1 - power) * 0.08;
    const qA = 0.5 * P.rhoAir * aws * aws * P.area;
    let L = qA * cl, D = qA * cd;
    const s = Math.sin(awa * RAD), c = Math.cos(awa * RAD);
    let drive = L * s - D * c, sideF = L * c + D * s;
    // Heel: the sailor hikes first, the hull takes the rest; heel spills wind (cos^2).
    const need = Math.abs(sideF) * P.lever;
    let heel = 0;
    if (need > P.hike) {
      let lo = 0, hi = 80;
      for (let i = 0; i < 24; i++) {
        const m = (lo + hi) / 2, k = Math.cos(m * RAD);
        need * k * k > P.hike + P.form * Math.tan(m * RAD) ? lo = m : hi = m;
      }
      heel = lo;
    }
    const k = Math.cos(heel * RAD) ** 2;
    L *= k; D *= k; drive *= k; sideF *= k;
    return { side, twa: t, awa, aws, limit, boom, alpha, power, cl, cd, L, D, drive, sideF, heel,
      running: awa > 115, hiking: Math.min(1, need / P.hike), luffing: alpha < P.luffAlpha || power < 0.5, stalled: power >= 0.5 && alpha > P.stallAlpha && awa <= 115 };
  }
  function resistance(v, sideF, heel) {
    const hump = 1 + P.hump * Math.exp(-(((v - P.humpAt) / P.humpWidth) ** 2));
    return P.drag * v * Math.abs(v) * hump * (1 + (heel / 30) ** 2) + P.foil * sideF * sideF / Math.max(v * v, 6);
  }
  const netForce = o => { const s = sail(o); return s.drive - resistance(o.v, s.sideF, s.heel); };
  // Settled speed: first speed, going up from rest, where drive no longer beats resistance.
  function settle(o) {
    const at = v => netForce({ ...o, v });
    let lo = 0;
    if (at(0) <= 0) return { ...sail({ ...o, v: 0 }), v: 0 };
    while (lo < 12 && at(lo + 0.1) > 0) lo += 0.1;
    let hi = lo + 0.1;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; at(m) > 0 ? lo = m : hi = m; }
    return { ...sail({ ...o, v: lo }), v: lo };
  }
  // Best sheet for this course and wind, by trying every whole degree.
  let cache = {};
  function best(o) {
    const key = [Math.round(o.twa * 2), Math.round(o.tws * 20), o.side || 0].join();
    if (cache[key]) return cache[key];
    let b = null; const speeds = [];
    for (let s = P.boomMin; s <= P.boomMax; s++) {
      const r = settle({ ...o, sheet: s }); speeds.push(r.v);
      if (!b || r.v > b.v + 1e-6) b = { ...r, sheet: s };
    }
    // Good trim: within 5% of the best speed, and always at least 2 deg either side.
    const ok = s => s >= P.boomMin && s <= P.boomMax && speeds[s - P.boomMin] >= 0.95 * b.v;
    b.from = b.to = b.sheet;
    while (ok(b.from - 1)) b.from--;
    while (ok(b.to + 1)) b.to++;
    b.from = Math.max(P.boomMin, Math.min(b.from, b.sheet - 2));
    b.to = Math.min(P.boomMax, Math.max(b.to, b.sheet + 2));
    if (Object.keys(cache).length > 400) cache = {};
    return cache[key] = b;
  }
  function course(t) {
    t = Math.min(t, 360 - t);
    return t < 5 ? 'In de wind' : t < P.noGo ? 'Te hoog aan de wind' : t < 60 ? 'Aan de wind' : t < 80 ? 'Tussen aan de wind en halve wind' : t <= 100 ? 'Halve wind' : t < 165 ? 'Ruime wind' : 'Voor de wind';
  }
  // What is wrong with this trim, worst fault first. Uses settled speeds.
  function diagnose(o) {
    const now = settle(o), b = best(o), pct = b.v > 0.05 ? 100 * now.v / b.v : 0, sheet = now.limit;
    const t = Math.min(now.twa, 360 - now.twa), off = sheet < b.from ? 'tight' : sheet > b.to ? 'loose' : 'ok';
    let kind;
    if (t <= P.noGo) kind = t < 5 ? 'irons' : 'nogo';
    else if (now.power < 0.98) kind = 'pinch';
    else if (off !== 'loose' && !now.running && now.heel > 12 && now.heel > b.heel + 5) kind = 'heel';
    else if (off === 'ok') kind = now.luffing && (b.luffing || now.hiking >= 1) ? 'goodSpill' : now.running || now.stalled ? 'goodRun' : 'good';
    else if (off === 'loose') kind = now.luffing ? 'luff' : now.running ? 'runLoose' : 'loose';
    else if (now.running) kind = 'runTight';
    else kind = now.stalled ? 'stall' : 'tight';
    return { kind, pct, now, best: b, off };
  }
  const api = { diagnose, P, KN, RAD, clamp, smooth, wrap, lift, drag, windSide, sail, resistance, netForce, settle, best, course };
  if (typeof module !== 'undefined') module.exports = api; else root.Model = api;
})(typeof window !== 'undefined' ? window : globalThis);
