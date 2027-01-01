// Zeiltrim: het beeld, de bediening en de opdrachten. Het rekenwerk staat in model.js.
{
const M = Model, { KN, RAD, clamp, smooth, wrap } = M, $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const norm = d => ((Math.round(d) % 360) + 360) % 360;
// ---------- state ----------
const S = { wind: 0, kn: 11, head: 270, sheet: 22 };
const vis = { air: true, force: true, parts: false, tell: true };
let v = 0, side = 1, boomNow = 0, heelNow = 0, dg = null, ch = null, passed = false, solved = [], autoT = 0;
try { solved = JSON.parse(localStorage.getItem('ezb:trim-opgelost') || '[]'); } catch (e) {}
const input = () => { const twa = wrap(S.wind - S.head); return { twa, tws: S.kn * KN, sheet: S.sheet, side }; };

// ---------- controls ----------
const NAMES = ['noord', 'noordoost', 'oost', 'zuidoost', 'zuid', 'zuidwest', 'west', 'noordwest'];
const compass = d => NAMES[Math.round(d / 45) % 8];
const CTL = [
  ['sheet', 'Grootschoot', 5, 90, 1, x => `giek tot hooguit ${x}°`, 'Aangetrokken', 'Gevierd'],
  ['head', 'Koers van de boot', 0, 359, 5, x => `${x}°, ${compass(x)}`],
  ['wind', 'Wind uit', 0, 359, 5, x => `${x}°, ${compass(x)}`],
  ['kn', 'Windsnelheid', 3, 20, 1, x => `${x} knopen`]
];
$('ctls').innerHTML = CTL.map(([k, n, a, b, , , l, r]) => `<div class="ctl"><label for="${k}">${n}<output id="${k}O" for="${k}"></output></label><button data-k="${k}" data-d="-1" aria-label="${n}: minder">−</button><input type="range" id="${k}" min="${a}" max="${b}" step="1"><button data-k="${k}" data-d="1" aria-label="${n}: meer">+</button>${l ? `<small><span>${l}</span><span>${r}</span></small>` : ''}</div>`).join('');
function set(k, x) {
  if (ch && ch.lock.includes(k)) return;
  const c = CTL.find(c => c[0] === k);
  S[k] = c[3] === 359 ? norm(x) : clamp(Math.round(x), c[2], c[3]);
  changed();
}
$('ctls').addEventListener('input', e => { autoT = 0; set(e.target.id, +e.target.value); });
$('ctls').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { autoT = 0; const c = CTL.find(c => c[0] === b.dataset.k); set(c[0], S[c[0]] + b.dataset.d * c[4]); } });
addEventListener('keydown', e => {
  if (e.target.matches('input,summary') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = { ArrowLeft: ['head', -3], ArrowRight: ['head', 3], ArrowUp: ['sheet', 2], ArrowDown: ['sheet', -2] }[e.key];
  if (k && $('view').getBoundingClientRect().bottom > 100) { e.preventDefault(); autoT = 0; set(k[0], S[k[0]] + k[1]); }
});
const PRE = [['In de wind', 0], ['Aan de wind', 45], ['Halve wind', 90], ['Ruime wind', 135], ['Voor de wind', 180]];
$('pre').innerHTML = PRE.map(([n, t]) => `<button data-t="${t}">${n}</button>`).join('');
$('pre').addEventListener('click', e => { if (e.target.dataset.t) { autoT = 0; set('head', S.wind - e.target.dataset.t * side); } });
const SHOW = [['air', 'Luchtstroom'], ['force', 'Lift'], ['parts', 'Vooruit'], ['tell', 'Telltales']];
$('show').innerHTML = SHOW.map(([k, n]) => `<button data-k="${k}" aria-pressed="${vis[k]}">${n}</button>`).join('');
$('show').addEventListener('click', e => { const k = e.target.dataset.k; if (k) { vis[k] = !vis[k]; e.target.setAttribute('aria-pressed', vis[k]); } });

// ---------- feedback ----------
function advice(d) {
  const gap = d.off === 'ok' ? 0 : d.off === 'tight' ? d.best.from - S.sheet : S.sheet - d.best.to;
  const much = gap > 20 ? 'flink' : gap > 7 ? 'een stuk' : 'een klein beetje';
  switch (d.kind) {
    case 'irons': return ['bad', 'In de wind: geen kracht', 'De wind waait recht langs het zeil, dus het klappert alleen maar. De schoot aantrekken helpt niet.', 'Draai de boot minstens 45° van de wind af.'];
    case 'nogo': return ['bad', 'Te hoog aan de wind', 'De boot wijst te dicht naar de wind, dus het zeil kan hem niet vooruit trekken. Dit is een stuurfout: aantrekken lost het niet op.', 'Val af tot de boeg buiten het rode vlak is.'];
    case 'pinch': return ['bad', 'Net iets te hoog aan de wind', 'Je vaart op de rand van het rode vlak en het zeil verliest zijn kracht.', 'Val een paar graden af voordat je iets aan de schoot doet.'];
    case 'luff': return ['bad', 'Het zeil killt: het staat te ver uit', 'De voorkant van het zeil klappert en de telltale aan loef fladdert. De wind raakt het zeil bijna op zijn kant, dus er is weinig lift.', `Trek de grootschoot ${much} aan, ${d.best.luffing ? 'tot alleen de voorkant nog fladdert. Met zoveel wind houdt dat de boot vlak' : 'tot het klapperen stopt, en dan nog een tikje'}.`];
    case 'loose': return ['bad', 'Het zeil staat iets te ver uit', 'Het zeil staat bol, maar de hoek met de wind is te klein voor alle lift.', `Trek de grootschoot ${much} aan.`];
    case 'runLoose': return ['bad', 'Het zeil staat iets te ver uit', 'Op deze koers kan het zeil meer wind vangen.', `Trek de grootschoot ${much} aan.`];
    case 'runTight': return ['bad', 'Het zeil staat te strak voor deze koers', 'Met de wind van achteren hoort het zeil dwars op de wind te staan. Aangetrokken vangt het minder wind en duwt het de boot opzij.', `Vier de grootschoot ${much}.${d.best.to >= 80 ? ' De giek mag bijna haaks op de boot.' : ''}`];
    case 'heel': return ['bad', 'Te veel kracht: de boot helt te ver', `Je hangt zo ver mogelijk buitenboord en toch helt de boot nog ${Math.round(d.now.heel)}°. Het zeil duwt harder opzij dan jij kunt tegenhouden.`, `Vier de grootschoot ${much}, tot de boot weer vlak ligt.`];
    case 'stall': return ['bad', 'Te strak: de luchtstroom laat los', 'De telltale aan lij hangt slap en achter het zeil ontstaan wervels. Er is minder lift en meer weerstand, ook al klappert er niets.', `Vier de grootschoot ${much}, tot de telltale aan lij weer strak staat.`];
    case 'tight': return ['bad', 'Het zeil staat iets te strak', 'Te veel kracht gaat opzij en te weinig vooruit.', `Vier de grootschoot ${much}.`];
    case 'goodSpill': return ['good', 'Goede stand voor zoveel wind', 'De voorkant van het zeil fladdert een beetje. Dat hoort hier zo: je laat wind lopen om de boot vlak te houden.', 'Blijf buitenboord hangen en speel met de schoot in de vlagen.'];
    case 'goodRun': return ['good', 'Goede stand voor deze koers', 'Het zeil staat dwars op de wind en werkt vooral door wind te vangen. De wervels erachter zijn nu normaal.', 'Let op het water op een giek die ineens overkomt.'];
    default: return ['good', 'Goede stand', 'De lucht stroomt langs beide kanten van het zeil en beide telltales staan strak naar achteren.', 'Verander de koers of de wind en trim opnieuw.'];
  }
}
function say([cls, a, b, c]) { $('coach').className = 'coach ' + cls; $('cTitle').textContent = a; $('cWhy').textContent = b; $('cFix').textContent = c || ''; }

// ---------- challenges ----------
const ALL = ['wind', 'kn', 'head', 'sheet'], but = (...k) => ALL.filter(x => !k.includes(x));
const CH = [
  { n: 'De beste stand op halve wind', d: 'De wind komt recht van opzij. Zoek de stand van de schoot waarmee je het hardst gaat.', s: { wind: 0, kn: 11, head: 270, sheet: 8 }, lock: but('sheet'), h: 'Vier het zeil tot de telltale aan loef fladdert. Trek aan tot dat stopt, en dan nog een klein beetje zolang de telltale aan lij strak blijft.' },
  { n: 'Stop het klapperen', d: 'Je vaart aan de wind en het zeil killt. Zorg dat het weer trekt.', s: { wind: 20, kn: 10, head: 65, sheet: 60 }, lock: but('sheet'), h: 'Het zeil staat te ver uit. Aan de wind hoort de schoot bijna helemaal aangetrokken.' },
  { n: 'Trimmen voor de wind', d: 'De wind komt recht van achteren en de boot voelt traag. Zet het zeil goed voor deze koers.', s: { wind: 200, kn: 10, head: 20, sheet: 25 }, lock: but('sheet'), h: 'Vergeet de telltales. Bij welke stand van de giek vang je de meeste wind?' },
  { n: 'Los komen uit de wind', d: 'De boot ligt stil met de boeg in de wind. Stuur eruit en trim het zeil voor je nieuwe koers.', s: { wind: 330, kn: 10, head: 330, sheet: 12 }, lock: but('sheet', 'head'), h: 'Stuur eerst. Er moet minstens 45° tussen de boeg en de wind zitten.' },
  { n: 'De wind draait', d: 'Je zeil stond goed voor halve wind. Toen draaide de wind 30° naar achteren. Trim opnieuw op dezelfde koers.', s: { wind: 300, kn: 11, head: 60, sheet: 35 }, lock: but('sheet'), h: 'De wind komt nu verder van achteren. Kijk naar de telltale aan lij.' },
  { n: 'Te veel wind', d: 'Het waait 18 knopen op halve wind en de boot helt ver over. Krijg hem vlak en snel.', s: { wind: 90, kn: 18, head: 0, sheet: 15 }, lock: but('sheet'), h: 'Je hangt al helemaal buitenboord. Met welke lijn haal je kracht uit het zeil?' }
];
function cards() {
  $('ch').innerHTML = CH.map((c, i) => `<button data-i="${i}"><h3>${c.n}</h3>${c.d}<em>${solved.includes(i) ? 'Opgelost. Nog een keer' : 'Beginnen'}</em></button>`).join('');
}
function start(i) {
  autoT = 0; ch = CH[i]; passed = false; Object.assign(S, ch.s);
  side = M.windSide(wrap(S.wind - S.head)); v = M.settle(input()).v; $('next').hidden = true; changed(); brief();
  $('hint').disabled = false; scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
}
const brief = () => say(['', ch.n, ch.d, 'Stel alles in en controleer dan je zeilstand.']);
$('ch').addEventListener('click', e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); });
$('start').onclick = () => { const i = CH.findIndex((c, i) => !solved.includes(i)); start(i < 0 ? 0 : i); };
$('next').onclick = () => start((CH.indexOf(ch) + 1) % CH.length);
$('leave').onclick = () => { ch = null; passed = false; changed(); };
$('hint').onclick = () => say(['', 'Hint', ch.h]);
$('check').onclick = () => {
  const d = M.diagnose(input()), a = advice(d), i = CH.indexOf(ch);
  if (a[0] === 'good') {
    const good = []; for (let s = d.best.from; s <= d.best.to; s++) if (M.diagnose({ ...input(), sheet: s }).kind.startsWith('good')) good.push(s);
    if (!solved.includes(i)) solved.push(i);
    try { localStorage.setItem('ezb:trim-opgelost', JSON.stringify(solved)); } catch (e) {}
    cards(); changed(); passed = true;
    say(['good', 'Opgelost: ' + a[1].toLowerCase(), a[2], `Je haalt ${Math.round(d.pct)}% van de topsnelheid op deze koers. Elke stand van ${good[0]}° tot ${good.at(-1)}° werkt hier.`]);
    $('next').hidden = false;
  } else say([a[0], a[1], a[2], `${a[3]} Je haalt ${Math.round(d.pct)}% van de topsnelheid op deze koers.`]);
};
$('auto').onclick = () => { if (dg.best.v > 0) autoT = dg.best.sheet; };

function changed() {
  side = M.windSide(wrap(S.wind - S.head), side);
  dg = M.diagnose(input());
  for (const [k, , , , , f] of CTL) {
    const off = !!ch && ch.lock.includes(k);
    $(k).value = S[k]; $(k).disabled = off; $(k + 'O').textContent = f(S[k]) + (off ? ', staat vast' : '');
    document.querySelectorAll(`button[data-k="${k}"][data-d]`).forEach(b => b.disabled = off);
  }
  $('chBar').hidden = !ch; $('freeBar').hidden = !!ch; $('auto').disabled = !(dg.best.v > 0);
  $('presets').hidden = !!ch && ch.lock.includes('head');
  const t = Math.min(dg.now.twa, 360 - dg.now.twa);
  $('course').textContent = `${M.course(t)}, ${Math.round(t)}° van de ware wind`;
  if (!ch) say(advice(dg)); else if (!passed && $('cTitle').textContent !== ch.n) brief();
  else if (passed) { passed = false; $('next').hidden = true; brief(); }
}

// ---------- picture ----------
const cv = $('view'), g = cv.getContext('2d'); let W = 0, H = 0;
const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
const ro = new ResizeObserver(fit); ro.observe(cv); fit();
const dir = b => [Math.sin(b * RAD), -Math.cos(b * RAD)];
const FONT = "700 15px Barlow, system-ui, sans-serif", AIRW = '#ffd08a', AIRL = '#a9ecff', LIFT = '#c8ff8f', DRAG = '#ff9d94';
function text(s, x, y, col = '#fff', al = 'center') {
  g.font = FONT; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(s).width, a = al === 'center' ? w / 2 : 0; x = clamp(x, a + 8, W - 8 - (w - a));
  g.strokeStyle = '#06393e'; g.lineWidth = 4; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
}
function arrow(x, y, dx, dy, col, w = 5) {
  const L = Math.hypot(dx, dy); if (L < 5) return;
  const ux = dx / L, uy = dy / L, h = Math.min(14, L * .6), ex = x + dx, ey = y + dy;
  for (const [c, k] of [['#06393e', 3], [col, 0]]) {
    g.strokeStyle = g.fillStyle = c; g.lineWidth = w + k; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x, y); g.lineTo(ex - ux * h, ey - uy * h); g.stroke();
    g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - ux * h - uy * h * .6, ey - uy * h + ux * h * .6); g.lineTo(ex - ux * h + uy * h * .6, ey - uy * h - ux * h * .6); g.closePath(); g.fill();
    if (k) { g.lineWidth = k; g.stroke(); }
  }
}
// Vortices along the sail: no flow through it, total circulation set by the lift coefficient.
const N = 22;
function solveFlow(pts, f, gam) {
  const A = [], n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], mx = (ax + bx) / 2, my = (ay + by) / 2, nx = -(by - ay), ny = bx - ax, row = [];
    for (let j = 0; j < n; j++) { const dx = mx - pts[j][0], dy = my - pts[j][1], q = dx * dx + dy * dy; row.push((-dy * nx + dx * ny) / q); }
    row.push(-(f[0] * nx + f[1] * ny)); A.push(row);
  }
  A.push([...Array(n).fill(1), gam]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-12) return Array(n).fill(0);
    for (let r = i + 1; r < n; r++) { const k = A[r][i] / A[i][i]; if (k) for (let c = i; c <= n; c++) A[r][c] -= k * A[i][c]; }
  }
  const x = Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  return x;
}
let water = [0, 0], tick = 0;
const crest = Array.from({ length: 70 }, (_, i) => [(i * .6180339) % 1, (i * .7548777) % 1, 10 + (i * 7) % 18]);
function draw(q, time) {
  g.clearRect(0, 0, W, H);
  const top = W < 600 ? 56 : 60, bot = W < 600 ? 50 : 66, R = Math.max(20, Math.min(W * .5 - 16, (H - top - bot) / 2)), cx = W / 2, cy = top + (H - top - bot) / 2, LOA = R * 1.02;
  // water moving past
  g.strokeStyle = '#ffffff2b'; g.lineWidth = 2; g.lineCap = 'round';
  for (const [a, b, l] of crest) {
    const x = (((a * 1.1 * W + water[0]) % (W * 1.1)) + W * 1.1) % (W * 1.1) - W * .05, y = (((b * 1.1 * H + water[1]) % (H * 1.1)) + H * 1.1) % (H * 1.1) - H * .05;
    g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x - l / 2, y - 5, x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke();
  }
  // no-go zone, around the true wind
  const w0 = (S.wind - 90) * RAD, z = M.P.noGo * RAD;
  g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, w0 - z, w0 + z); g.closePath(); g.fillStyle = '#c4202f99'; g.fill();
  g.strokeStyle = '#ffffff66'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();

  const f = dir(S.head), st = dir(S.head + 90), P = (fw, sb) => [cx + f[0] * fw + st[0] * sb, cy + f[1] * fw + st[1] * sb];
  const mast = P(LOA * .29, 0), c = LOA * .64, cb = S.head + 180 + boomNow, ch_ = dir(cb), lee = dir(cb + 90 * side);
  const flowB = S.head + side * q.awa + 180, fl = dir(flowB);
  const flap = Math.max(1 - smooth(4, 11, q.alpha), 1 - q.power), fill = 1 - flap, depth = c * .11 * fill;
  const sailPt = (s, live) => {
    const bulge = depth * 4 * s * (1 - s) * (1.25 - .5 * s), wob = live ? flap * c * .05 * s * Math.sin(time * 17 - s * 9) : 0, o = bulge + wob;
    return [mast[0] + ch_[0] * c * s + lee[0] * o, mast[1] + ch_[1] * c * s + lee[1] * o];
  };
  const mid = sailPt(.45), wake = q.power * smooth(22, 32, q.alpha);

  // boat
  const hull = k => { g.beginPath(); g.moveTo(...P(LOA * .5 * k, 0)); g.bezierCurveTo(...P(LOA * .3 * k, LOA * .15 * k), ...P(LOA * .02 * k, LOA * .19 * k), ...P(-LOA * .48 * k, LOA * .14 * k)); g.lineTo(...P(-LOA * .48 * k, -LOA * .14 * k)); g.bezierCurveTo(...P(LOA * .02 * k, -LOA * .19 * k), ...P(LOA * .3 * k, -LOA * .15 * k), ...P(LOA * .5 * k, 0)); g.closePath(); };
  if (v > .3) { // bow and stern wash
    g.strokeStyle = '#ffffff70'; g.lineWidth = 2.5; const k = clamp(v / 4, 0, 1);
    for (const s of [-1, 1]) for (const [a, b] of [[.44, .3], [-.46, .22]]) { g.beginPath(); g.moveTo(...P(LOA * a, s * LOA * (a > 0 ? .05 : .13))); g.quadraticCurveTo(...P(LOA * (a - b * k), s * LOA * .2), ...P(LOA * (a - 2 * b * k), s * LOA * (.22 + .1 * k))); g.stroke(); }
  }
  g.save(); g.translate(5, 8); hull(1); g.fillStyle = '#00000038'; g.fill(); g.restore();
  hull(1); g.fillStyle = '#f7f6f0'; g.fill(); g.strokeStyle = '#10292b'; g.lineWidth = 1.5; g.stroke();
  g.beginPath(); g.moveTo(...P(LOA * .12, LOA * .055)); g.lineTo(...P(-LOA * .3, LOA * .07)); g.lineTo(...P(-LOA * .3, -LOA * .07)); g.lineTo(...P(LOA * .12, -LOA * .055)); g.closePath(); g.fillStyle = '#c6d6d3'; g.fill();
  g.strokeStyle = '#7a5b33'; g.lineWidth = 5; g.beginPath(); g.moveTo(...P(-LOA * .47, 0)); g.lineTo(...P(-LOA * .57, 0)); g.stroke(); // rudder
  // sailor on the windward side, further out when hiking
  const hy = side * LOA * (.1 + .1 * q.hiking), hx = -LOA * .12, hd = P(hx, hy), ft = P(hx + LOA * .01, side * LOA * .03);
  g.strokeStyle = '#c4202f'; g.lineWidth = LOA * .065; g.lineCap = 'round'; g.beginPath(); g.moveTo(...ft); g.lineTo(...hd); g.stroke();
  g.beginPath(); g.arc(...P(hx, hy + side * LOA * .035), LOA * .03, 0, 7); g.fillStyle = '#ffd9b8'; g.fill(); g.strokeStyle = '#10292b'; g.lineWidth = 1; g.stroke();

  // airflow
  if (vis.air && q.aws > .3) {
    const pts = Array.from({ length: N }, (_, i) => sailPt(i / (N - 1)));
    const sgn = Math.sign(-lee[1] * fl[0] + lee[0] * fl[1]) || 1;
    const G = solveFlow(pts, fl, sgn * .5 * c * q.cl / (2 * Math.PI));
    const vel = (x, y) => { let a = fl[0], b = fl[1]; for (let j = 0; j < N; j++) { const dx = x - pts[j][0], dy = y - pts[j][1], r = dx * dx + dy * dy + 9; a -= G[j] * dy / r; b += G[j] * dx / r; } return [a, b]; };
    const px = -fl[1], py = fl[0], ext = R * 1.02, gap = c / 7.5, det = ch_[0] * fl[1] - ch_[1] * fl[0];
    // air that goes round the luff passes the leeward side; the rest leaves past the leech
    const tip = pts[N - 1], ls = (mast[0] - tip[0] + lee[0] * c * .2) * px + (mast[1] - tip[1] + lee[1] * c * .2) * py;
    g.lineWidth = 2.2; g.lineCap = 'round';
    for (let i = -8; i <= 8; i++) {
      const o = (i + .5) * gap; if (Math.abs(o) > ext * .98) continue;
      let x = mid[0] - fl[0] * ext * 1.05 + px * o, y = mid[1] - fl[1] * ext * 1.05 + py * o, near = 1e9, sd = 0; const line = [];
      for (let n = 0; n < 230; n++) {
        const [a, b] = vel(x, y), m = Math.hypot(a, b) || 1, h = 5 / Math.max(m, .5); x += a * h; y += b * h;
        const rx = x - mid[0], ry = y - mid[1], r2 = rx * rx + ry * ry;
        if (r2 < near) near = r2;
        if (!sd && (x - tip[0]) * fl[0] + (y - tip[1]) * fl[1] > 0) sd = Math.sign(((x - tip[0]) * px + (y - tip[1]) * py) * ls) || 1;
        let e = 0;
        if (wake > 0 && Math.abs(det) > .1) { // inside the separated air behind the sail?
          const mx = x - mast[0], my = y - mast[1], s = (mx * fl[1] - my * fl[0]) / det / c, d = (ch_[0] * my - ch_[1] * mx) / det;
          if (d > 0) e = wake * smooth(-.1, .15, s) * (1 - smooth(.85, 1.1, s)) * smooth(0, c * .25, d);
        }
        const k = e * 9 * Math.sin(n * .33 + i * 2 - time * 7);
        line.push([x + px * k, y + py * k, e]);
        if ((x - mid[0]) * fl[0] + (y - mid[1]) * fl[1] > ext) break;
      }
      const rel = clamp(1.15 - Math.sqrt(near) / (R * 1.05), .25, 1);
      g.strokeStyle = sd > 0 ? AIRL : AIRW;
      g.setLineDash(still.matches ? [] : [16, 9]); g.lineDashOffset = -tick * 14 - i * 11;
      const cut = line.findIndex(p => p[2] > .3);
      const seg = (a, b, al) => { if (b - a < 2) return; g.globalAlpha = al; g.beginPath(); for (let n = a; n < b; n++) n > a ? g.lineTo(line[n][0], line[n][1]) : g.moveTo(line[n][0], line[n][1]); g.stroke(); };
      seg(0, cut < 0 ? line.length : cut + 1, rel); if (cut >= 0) seg(cut, line.length, rel * .5);
    }
    g.setLineDash([]); g.globalAlpha = 1;
    if (wake > .05) for (let i = 0; i < 7; i++) { // eddies
      const u = still.matches ? (i * .37) % 1 : (i * .37 + time * .22) % 1, s = .15 + .7 * ((i * .618) % 1), d = c * (.1 + u * .75), r = c * (.04 + .06 * u);
      const x = mast[0] + ch_[0] * c * s + fl[0] * d, y = mast[1] + ch_[1] * c * s + fl[1] * d, a0 = time * 4 * (i % 2 ? 1 : -1) + i;
      g.globalAlpha = wake * Math.sin(Math.PI * clamp(u, .05, .95)); g.strokeStyle = AIRL; g.lineWidth = 2.4; g.beginPath();
      for (let k = 0; k <= 16; k++) { const an = a0 + (i % 2 ? 1 : -1) * k * .5, rr = r * k / 16; k ? g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : g.moveTo(x, y); }
      g.stroke(); g.globalAlpha = 1;
    }
  }
  // boom, sail, mast
  g.lineCap = 'round'; g.strokeStyle = '#06393e'; g.lineWidth = 5; g.beginPath(); g.moveTo(...mast); g.lineTo(mast[0] + ch_[0] * c, mast[1] + ch_[1] * c); g.stroke();
  const path = () => { g.beginPath(); for (let i = 0; i <= 24; i++) { const p = sailPt(i / 24, true); i ? g.lineTo(...p) : g.moveTo(...p); } };
  path(); g.strokeStyle = '#10292b'; g.lineWidth = 11; g.stroke(); path(); g.strokeStyle = '#fff'; g.lineWidth = 7.5; g.stroke();
  const so = P(-LOA * .44, 0), be = [mast[0] + ch_[0] * c * .95, mast[1] + ch_[1] * c * .95]; // mainsheet, straight when loaded
  g.strokeStyle = '#ff5d5d'; g.lineWidth = 2; g.beginPath(); g.moveTo(...so); q.boom < q.limit - .5 ? g.quadraticCurveTo((so[0] + be[0]) / 2 - f[0] * 18, (so[1] + be[1]) / 2 - f[1] * 18, ...be) : g.lineTo(...be); g.stroke();
  g.beginPath(); g.arc(...mast, 6, 0, 7); g.fillStyle = '#e9c58a'; g.fill(); g.strokeStyle = '#10292b'; g.lineWidth = 1.5; g.stroke();
  // telltales near the luff, one each side
  if (vis.tell) for (const [sd, bad, col] of [[-1, flap, '#ff9a1f'], [1, wake, '#38c6ff']]) {
    const a = sailPt(.22, true), len = c * .2, ox = lee[0] * sd * 8, oy = lee[1] * sd * 8;
    for (const [k, lw] of [['#06393e', 6], [col, 3.5]]) {
      g.strokeStyle = k; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0] + ox * .6, a[1] + oy * .6);
      for (let i = 1; i <= 8; i++) { const s = i / 8, o = sd * (4 * s + bad * s * (13 + 11 * Math.sin(time * 13 + s * 5))), l = len * s * (1 - .35 * bad); g.lineTo(a[0] + ox + ch_[0] * l + lee[0] * o, a[1] + oy + ch_[1] * l + lee[1] * o); }
      g.stroke();
    }
  }
  // forces, scaled to the wind strength
  const ce = sailPt(.42), qs = R * .24 / (.5 * M.P.rhoAir * (S.kn * KN) ** 2 * M.P.area), lb = [];
  let ld = dir(flowB - 90 * side); if (ld[0] * lee[0] + ld[1] * lee[1] < 0) ld = [-ld[0], -ld[1]];
  const F = (dx, dy, n, col, name, w) => { const l = n * qs; arrow(ce[0], ce[1], dx * l, dy * l, col, w); if (Math.abs(l) > 9) lb.push([name, ce[0] + dx * (l + 18 * Math.sign(l)), ce[1] + dy * (l + 16 * Math.sign(l)), col]); };
  if (vis.parts) { F(f[0], f[1], q.drive, '#fff', 'Vooruit'); F(-st[0] * side, -st[1] * side, q.sideF, '#d9c8ff', 'Opzij'); }
  if (vis.force) { F(fl[0], fl[1], q.D, DRAG, 'Weerstand'); F(ld[0], ld[1], q.L, LIFT, 'Lift'); }
  // winds at the rim
  const wd = dir(S.wind), r0 = R * .98; arrow(cx + wd[0] * r0, cy + wd[1] * r0, -wd[0] * R * .2, -wd[1] * R * .2, '#fff', 7);
  const ad = dir(S.head + side * q.awa), sep = Math.abs(wrap(S.wind - S.head - side * q.awa)), r1 = R * (sep < 14 ? .74 : .98), al = R * .2 * clamp(q.aws / (S.kn * KN), .3, 1.7);
  arrow(cx + ad[0] * r1, cy + ad[1] * r1, -ad[0] * al, -ad[1] * al, '#ffe45c', 5);
  lb.push(['Ware wind', cx + wd[0] * (R * .9) - wd[1] * 46, cy + wd[1] * (R * .9) + wd[0] * 20 , '#fff']);
  const far = side > 0 ? 1 : -1; // put the apparent label on the bow side of its arrow
  lb.push(['Schijnbare wind', cx + ad[0] * (r1 - 14) + ad[1] * far * 64, cy + ad[1] * (r1 - 14) - ad[0] * far * 22, '#ffe45c']);
  const nz = dir(S.wind - 25 * (Math.sign(wrap(S.head + side * q.awa - S.wind)) || -1)); lb.push(['Te hoog', cx + nz[0] * R * .66, cy + nz[1] * R * .66, '#ffe1e1']);
  const done = []; // nudge labels off each other
  for (const l of lb) { for (let k = 0; k < 6; k++) { const hit = done.find(o => Math.abs(o[1] - l[1]) < 84 && Math.abs(o[2] - l[2]) < 19); if (!hit) break; l[2] = hit[2] + (l[2] >= hit[2] ? 20 : -20); } l[2] = clamp(l[2], top - 6, H - bot + 6); done.push(l); text(...l); }
}

// ---------- panel pictures and numbers ----------
const yarn = (x, y, bad, droop, t) => { let d = `M${x} ${y}`; for (let i = 1; i <= 6; i++) { const s = i / 6; d += `L${(x + 32 * s * (1 - .45 * droop)).toFixed(1)} ${(y + droop * 20 * s * s + bad * 8 * s * Math.sin(t * 13 + s * 6)).toFixed(1)}`; } return d; };
const komma = k => Math.abs(k).toFixed(1).replace('.', ',');
let nextTxt = 0;
function panel(q, time, now) {
  const flap = Math.max(1 - smooth(4, 11, q.alpha), 1 - q.power), wk = q.power * smooth(22, 32, q.alpha);
  $('tW').setAttribute('d', yarn(56, 52, flap, flap * .3, time)); $('tL').setAttribute('d', yarn(56, 74, Math.max(wk * .5, flap * .4), wk, time)); $('tE').setAttribute('d', yarn(113, 92, Math.max(wk * .3, flap), wk, time));
  $('heelG').setAttribute('transform', `rotate(${(-side * heelNow).toFixed(1)})`);
  $('heelS').setAttribute('d', `M0-90Q${-side * 30}-50 ${-side * (10 + 34 * Math.sin(Math.abs(boomNow) * RAD))}-22L0-22Z`);
  $('crew').setAttribute('transform', `scale(${side} 1) translate(${(-16 + 14 * q.hiking).toFixed(1)} 0)`);
  if (now < nextTxt) return; nextTxt = now + 200;
  const k = v / KN; $('spd').textContent = komma(k);
  if (ch && !passed) { $('pct').textContent = 'Hoe goed dit is, zie je als je controleert.'; $('barI').style.width = clamp(k / 14 * 100, 0, 100) + '%'; }
  else { const p = dg.best.v > 0 ? clamp(100 * v / dg.best.v, 0, 100) : 0; $('barI').style.width = p + '%'; $('pct').textContent = dg.best.v > 0 ? `${Math.round(p)}% van de topsnelheid op deze koers${v < dg.now.v * .93 ? ', je versnelt nog' : ''}` : 'Op deze koers vaart de boot met geen enkele zeilstand.'; }
  $('ovS').textContent = `${komma(k)} knopen`; $('ovH').textContent = `Helling ${Math.round(heelNow)}°` + (ch && !passed || !(dg.best.v > 0) ? '' : `, ${Math.round(clamp(100 * v / dg.best.v, 0, 100))}% van de top`);
  $('ttTxt').textContent = q.power < .5 || flap > .5 ? 'Telltale aan loef (oranje) fladdert' : q.running ? 'Voor de wind zeggen de telltales weinig' : wk > .5 ? 'Telltale aan lij (blauw) hangt slap' : flap > .15 ? 'Telltale aan loef (oranje) wipt af en toe op' : 'Beide telltales staan strak';
  $('heelTxt').textContent = `Helling ${Math.round(heelNow)}°, ${q.hiking > .97 ? 'helemaal buitenboord' : q.hiking > .4 ? 'buitenboord' : 'binnenboord'}. Van achteren gezien`;
  $('nums').innerHTML = [['Schijnbare wind', `${(q.aws / KN).toFixed(0)} knopen, ${Math.round(q.awa > 180 ? 360 - q.awa : q.awa)}° van de boeg`], ['Stand van de giek', `${Math.round(q.boom)}°`], ['Hoek tussen zeil en wind', `${Math.round(q.alpha)}°`]].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
}

// ---------- loop ----------
let last = 0, clock = 0;
function step(dt) {
  if (autoT) { const d = autoT - S.sheet; if (Math.abs(d) < 1) { autoT = 0; } else { S.sheet += Math.sign(d) * Math.min(Math.abs(d), 1); S.sheet = Math.round(S.sheet); changed(); } }
  const o = input(); // twice real time, so the boat settles quickly
  for (let i = 0; i < 6; i++) v = clamp(v + 2 * dt / 6 * M.netForce({ ...o, v }) / M.P.mass, 0, 12);
  const q = M.sail({ ...o, v }), target = side * q.boom, e = 1 - Math.exp(-dt * 7);
  boomNow += (target - boomNow) * e; boomNow = clamp(boomNow, -q.limit, q.limit);           // the sheet limit always holds
  if (boomNow * side > q.awa) boomNow = side * q.awa;                                        // never against the wind
  heelNow += (q.heel - heelNow) * (1 - Math.exp(-dt * 3));
  const m = dir(S.head), px = v * dt * 26; if (!still.matches) { water[0] -= m[0] * px; water[1] -= m[1] * px; clock += dt; tick += dt * clamp(q.aws, 1, 12) * .8; }
  return q;
}
// Staat een ander onderdeel open, dan rust het beeld. Dat scheelt batterij.
const open = () => { try { return !frameElement || frameElement.classList.contains('aan'); } catch { return true; } };
function frame(now) {
  if (!open()) { last = 0; return void setTimeout(() => requestAnimationFrame(frame), 250); }
  const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
  const q = step(dt); draw(q, clock); panel(q, clock, now); requestAnimationFrame(frame);
}
window.sim = { S, set, start, advice, CH, get v() { return v; }, get boom() { return boomNow; }, get side() { return side; }, input };
const boot = () => {
  cards(); side = M.windSide(wrap(S.wind - S.head)); changed();
  v = M.settle(input()).v; const q = M.sail({ ...input(), v }); boomNow = side * q.boom; heelNow = q.heel; requestAnimationFrame(frame);
};
boot();
}
