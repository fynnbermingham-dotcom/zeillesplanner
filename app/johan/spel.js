/* Ren, Johan! Tik of spatie is springen, lang drukken is hoger. Spring over de muren en verzamel mystery girlfriends.
   Het record staat alleen op dit toestel, in ezb:johan-best. */
'use strict';
{
const $ = s => document.querySelector(s), doek = $('#doek'), c = doek.getContext('2d'), SLEUTEL = 'ezb:johan-best', R = Math.random;
const kop = new Image(); kop.src = 'johan.webp';
const best = () => { try { return +localStorage.getItem(SLEUTEL) || 0; } catch { return 0; } };
const ZWAAR = 2600, SPRONG = 900, X = 64, KOP = 82, STAP = 1 / 120, WIE = ['Mevrouw X!', 'De Onbekende!', 'Madame Mist!', 'Geheim nr. 7!', 'Wie is dat?', 'Lady Schoot!', 'Juffrouw Fok!', 'Dame Anoniem!'];
let W, H, G, schaal, s, vorig = 0, rest = 0;

/* ---------- spelregels ---------- */
function nieuw(fase = 'klaar') { s = { fase, t: 0, weg: 0, y: 0, vy: 0, druk: false, muren: [], dames: [], rook: [], tekst: [], hart: 0, volgend: 620, punten: 0, record: best(), nieuwRecord: false, dood: 0 }; globalThis.spel = s; }
const tempo = () => Math.min(570, 300 + s.t * 4.2);
function zetNeer() {
  const v = tempo(), x = s.weg + W + 60, h = 42 + R() * Math.min(52, 14 + s.t * 1.6), b = 32 + R() * 24;
  s.muren.push({ x, b, h, z: R() });
  const ruimte = v * (.95 + R() * .8), dame = (dx, y) => s.dames.push({ x: x + dx, y, soort: Math.floor(R() * 4), z: R() * 6 });
  if (R() < .45) dame(b / 2, 158 + R() * 14);                                  // boven de muur: pak je met een hoge sprong
  if (R() < .6) { const hoog = R() < .35 ? 120 : 34; dame(b + ruimte * .52, hoog); if (R() < .3) dame(b + ruimte * .52 + 58, hoog); }
  s.volgend = s.weg + b + ruimte;
}
function spring() {
  if (s.fase === 'klaar') { s.fase = 'ren'; s.volgend = s.weg + 120; }
  if (s.fase === 'boos') { if (s.dood > .7) nieuw('ren'); else return; }
  s.wil = .12; s.druk = true;
}
function los() { s.druk = false; }
function tik(dt) {
  s.rook = s.rook.filter(p => (p.t += dt) < p.d); s.tekst = s.tekst.filter(p => (p.t += dt) < 1);
  if (s.fase === 'boos') { s.dood += dt; return; }
  const v = s.fase === 'ren' ? tempo() : 120; s.weg += v * dt; s.t += s.fase === 'ren' ? dt : 0;
  if (s.fase !== 'ren') return;
  s.wil = (s.wil || 0) - dt;
  if (s.y <= 0 && s.wil > 0) { s.vy = SPRONG; s.y = .01; s.wil = 0; toon(420, 620, .09); }
  if (s.y > 0) { s.vy -= ZWAAR * (s.vy > 0 && !s.druk ? 1.9 : 1) * dt; s.y += s.vy * dt; if (s.y <= 0) { s.y = 0; s.vy = 0; stof(5); } }
  if (s.weg > s.volgend) zetNeer();
  const px = s.weg + X;
  for (const m of s.muren) if (px + 20 > m.x && px - 20 < m.x + m.b && s.y < m.h - 5) return boos();
  s.dames = s.dames.filter(d => {
    if (Math.abs(d.x - px) < 46 && Math.abs(d.y - (s.y + 46)) < 58) {
      s.hart++; s.tekst.push({ x: d.x, y: d.y + 40, t: 0, w: WIE[Math.floor(R() * WIE.length)] }); toon(660, 1320, .16);
      for (let i = 0; i < 9; i++) s.rook.push({ x: d.x, y: d.y, vx: (R() - .5) * 300 + v, vy: 60 + R() * 240, t: 0, d: .7, hart: 1, g: 5 + R() * 6 }); return false;
    } return d.x > s.weg - 80; });
  s.muren = s.muren.filter(m => m.x + m.b > s.weg - 40);
  s.punten = Math.floor((s.t * 10)) + s.hart * 25;
}
function stof(n) { for (let i = 0; i < n; i++) s.rook.push({ x: s.weg + X - 10 + R() * 20, y: 2, vx: R() * 120, vy: 20 + R() * 60, t: 0, d: .35, g: 3 + R() * 4 }); }
function boos() {
  s.fase = 'boos'; s.dood = 0; toon(240, 60, .5, 'sawtooth'); navigator.vibrate?.(120);
  if (s.punten > s.record) { s.record = s.punten; s.nieuwRecord = true; try { localStorage.setItem(SLEUTEL, String(s.punten)); } catch { /* dan zonder record */ } }
  $('#stand').textContent = `Johan is boos. ${s.punten} punten, record ${s.record}.`;
}
let ac; function toon(a, b, d, soort = 'square') {
  try { ac ??= new AudioContext(); if (ac.state !== 'running') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = soort; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch { /* zonder geluid kan het ook */ }
}

/* ---------- tekenen ---------- */
const vlak = (x, y, b, h, k) => { c.fillStyle = k; c.fillRect(x, y, b, h); }, rond = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const hart = (x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.9, y - r * .2, x - r * .9, y - r * 1.5, x, y - r * .5); c.bezierCurveTo(x + r * .9, y - r * 1.5, x + r * 1.9, y - r * .2, x, y + r); c.fill(); };
const herhaal = (stap, deel, f) => { const o = s.weg * deel, a = Math.floor(o / stap) - 1; for (let i = a; i * stap - o < W + stap; i++) f(i * stap - o, i); };
const toeval = i => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
const tekst = (t, x, y, g, k, rand, font = st.font) => { c.font = `900 ${g}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (rand) { c.lineJoin = 'round'; c.lineWidth = g * .22; c.strokeStyle = rand; c.strokeText(t, x, y); } c.fillStyle = k; c.fillText(t, x, y); };

/* Een mystery girlfriend: een silhouet met een vraagteken, vier kapsels. */
function dame(x, y, soort, k, vraag) {
  c.fillStyle = k; c.beginPath(); c.ellipse(x, y + 25, 19, 13, 0, Math.PI, 0); c.fill(); c.fillRect(x - 5, y + 4, 10, 12); c.beginPath(); c.ellipse(x, y - 4, 12, 14, 0, 0, 7); c.fill();
  c.beginPath();
  if (soort === 0) { c.arc(x, y - 23, 7, 0, 7); c.ellipse(x, y - 9, 14, 12, 0, 0, 7); }
  if (soort === 1) { c.moveTo(x - 13, y - 8); c.bezierCurveTo(x - 13, y - 26, x + 13, y - 26, x + 13, y - 8); c.quadraticCurveTo(x + 13, y + 10, x + 23, y + 18); c.lineTo(x + 8, y + 16); c.lineTo(x - 8, y + 16); c.lineTo(x - 23, y + 18); c.quadraticCurveTo(x - 13, y + 10, x - 13, y - 8); }
  if (soort === 2) for (const [a, b] of [[-12, -8], [-9, -17], [0, -20], [9, -17], [12, -8], [-13, 2], [13, 2]]) { c.moveTo(x + a + 7, y + b); c.arc(x + a, y + b, 7, 0, 7); }
  if (soort === 3) { c.ellipse(x, y - 8, 15, 13, 0, 0, 7); c.moveTo(x + 12, y - 14); c.quadraticCurveTo(x + 32, y - 14, x + 22, y + 12); c.quadraticCurveTo(x + 20, y - 4, x + 10, y - 4); }
  c.fill(); tekst('?', x, y - 3, 23, vraag);
}
function johan(x, y, boos) {
  const loop = s.weg / 17, lucht = s.y > 0, tril = boos && s.dood < .6 ? Math.sin(s.dood * 70) * 4 : 0, w = KOP * kop.width / kop.height || 56, kleur = st.broek;
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const p of [0, Math.PI]) {
    const h = lucht ? (p ? -.7 : .8) : boos ? (p ? .25 : -.25) : Math.sin(loop + p) * .9, kn = lucht ? .9 : boos ? 0 : Math.max(0, Math.cos(loop + p)) * 1.1, kx = x + Math.sin(h) * 11, ky = y - 22 + Math.cos(h) * 11, vx = kx + Math.sin(h - kn) * 11, vy = ky + Math.cos(h - kn) * 11;
    c.strokeStyle = p ? kleur[0] : kleur[1]; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y - 24); c.lineTo(kx, ky); c.lineTo(vx, vy - 3); c.stroke();
    c.fillStyle = st.schoen; c.beginPath(); c.ellipse(vx + 4, vy - 3, 8, 4, 0, 0, 7); c.fill();
  }
  c.save(); c.translate(x + tril, y - 20 - (lucht || boos ? 0 : Math.abs(Math.sin(loop)) * 3)); c.rotate(boos ? -.12 : lucht ? -s.vy / 7000 : .05);
  if (kop.complete && kop.width) c.drawImage(st.kop(), -w / 2 - 4, -KOP - 4, w + 8, KOP + 8);
  c.restore();
  if (boos) {   // stoom uit de oren en een boos teken, zoals in een stripboek
    const t = s.dood * 2; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const f = (t + i / 3) % 1; c.globalAlpha = 1 - f; rond(x + k * (30 + f * 26), y - 58 - f * 22, 5 + f * 8, st.stoom); } c.globalAlpha = 1;
    c.save(); c.translate(x + 32, y - 106); c.scale(1 + Math.sin(t * 6) * .12, 1 + Math.sin(t * 6) * .12); c.strokeStyle = st.woede; c.lineWidth = 5; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(4, 13); c.quadraticCurveTo(4, 4, 13, 4); c.stroke(); } c.restore();
  }
}
// Het uitgeknipte hoofd met een rand eromheen, één keer gemaakt.
const sticker = rand => { let d; return () => { if (d) return d; const z = kop.height / KOP, w = kop.width + 8 * z, h = kop.height + 8 * z, t = document.createElement('canvas'), q = t.getContext('2d'); d = document.createElement('canvas'); d.width = t.width = w; d.height = t.height = h;
  q.drawImage(kop, 4 * z, 4 * z); q.globalCompositeOperation = 'source-in'; q.fillStyle = rand; q.fillRect(0, 0, w, h); const e = d.getContext('2d'); for (let a = 0; a < 6.28; a += .2) e.drawImage(t, Math.cos(a) * 2.6 * z, Math.sin(a) * 2.6 * z);
  e.drawImage(kop, 4 * z, 4 * z); return d; }; };

const st = {
    font: 'Rubik,sans-serif', inkt: '#fff', rand: '#12324f', knop: '#ff6a13', knopt: '#fff', broek: ['#173b66', '#21518a'], schoen: '#ffb300', stoom: '#fff', woede: '#e3000f', hart: '#ff2f7d', stof: '#e9f7c8', kop: sticker('#fff'),
    lucht() { vlak(0, 0, W, H, '#35b4ef'); rond(W * .2, Math.max(95, G - 410), 34, '#ffe14a'); herhaal(230, .12, (x, i) => { const y = G - 135 - toeval(i) * 50; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, 92, 24, 12); c.roundRect(x + 20, y - 16, 44, 36, 18); c.fill(); });
      vlak(0, G - 58, W, 60, '#8ed04b'); vlak(0, G - 30, W, 9, '#2479c9');
      herhaal(330, .3, (x, i) => { const y = G - 54; c.fillStyle = '#7a3b1d'; c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x - 12, y - 66); c.lineTo(x + 12, y - 66); c.lineTo(x + 20, y); c.fill(); c.fillStyle = '#12324f'; c.beginPath(); c.arc(x, y - 66, 13, Math.PI, 0); c.fill(); c.save(); c.translate(x, y - 70); c.rotate(s.weg / 190 + i); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); vlak(-2, 0, 4, 52, '#5b2a12'); vlak(2, 12, 11, 38, '#fff'); } c.restore(); }); },
    grond() { vlak(0, G, W, H - G, '#3f9b2f'); vlak(0, G, W, 9, '#6cc63f'); herhaal(46, 1, (x, i) => { const y = G + 24 + toeval(i) * 70, k = ['#ff3b30', '#ffd400', '#ff6ab0'][((i % 3) + 3) % 3]; vlak(x, y, 3, 16, '#246b1b'); c.fillStyle = k; c.beginPath(); c.moveTo(x - 6, y - 9); c.lineTo(x - 2, y - 4); c.lineTo(x + 1.5, y - 11); c.lineTo(x + 5, y - 4); c.lineTo(x + 9, y - 9); c.lineTo(x + 7, y + 3); c.lineTo(x - 4, y + 3); c.fill(); }); },
    muur(x, y, b, h, m) { c.fillStyle = '#c96f00'; c.beginPath(); c.roundRect(x - 2, y - 2, b + 4, h + 2, [8, 8, 0, 0]); c.fill(); c.fillStyle = '#ffc61a'; c.beginPath(); c.roundRect(x + 1, y + 1, b - 2, h - 1, [6, 6, 0, 0]); c.fill(); vlak(x + 1, y + 5, 6, h - 5, '#ffe37a'); for (let i = 0; i < Math.floor((h - 8) / 15); i++) { const r = 3 + toeval(m.z * 99 + i) * 4; rond(x + 13 + toeval(m.z * 50 + i * 7) * (b - 24), y + 12 + i * 15, r, '#e39400'); } },
    dame(x, y, d) { hart(x, y + 3, 34, '#fff'); hart(x, y + 3, 30, '#ff2f7d'); c.save(); c.translate(x, y - 2); c.scale(.72, .72); dame(0, 0, d.soort, '#5a0a3a', '#ffe14a'); c.restore(); },
};

function maat() { const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; schaal = Math.min(w / 430, h / 400); W = w / schaal; H = h / schaal; G = Math.round(Math.min(H - 70, H * .66)); doek.width = w * d; doek.height = h * d; c.setTransform(d * schaal, 0, 0, d * schaal, 0, 0); }
function teken() {
  st.lucht(); st.grond();
  for (const m of s.muren) st.muur(m.x - s.weg, G - m.h, m.b, m.h + 1, m);
  for (const d of s.dames) st.dame(d.x - s.weg, G - d.y + Math.sin(performance.now() / 260 + d.z) * 4, d);
  const b = s.fase === 'boos'; c.globalAlpha = .18; c.fillStyle = '#000'; c.beginPath(); c.ellipse(X, G + 3, Math.max(8, 24 - s.y / 12), 4, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  johan(X, G - s.y, b);
  for (const p of s.rook) { const x = p.x + p.vx * p.t - s.weg, y = G - p.y - p.vy * p.t + (p.hart ? 300 : 0) * p.t * p.t; c.globalAlpha = 1 - p.t / p.d; if (p.hart) hart(x, y, p.g, st.hart); else rond(x, y, p.g, st.stof); } c.globalAlpha = 1;
  for (const p of s.tekst) { c.globalAlpha = Math.min(1, 3 - p.t * 3); c.font = `900 21px ${st.font}`; const hw = c.measureText(p.w).width / 2 + 6; tekst(p.w, Math.max(hw, X + 30), Math.min(G - p.y, G - s.y - 84) - 30 - p.t * 40, 21, st.inkt, st.rand); } c.globalAlpha = 1;
  const boven = Math.max(36, G - 300);
  if (s.fase !== 'klaar') { c.textAlign = 'left'; tekst(String(s.punten), W / 2, 42, 46, st.inkt, st.rand); hart(32, 38, 12, st.hart); c.font = `900 24px ${st.font}`; tekst(String(s.hart), 50 + c.measureText(String(s.hart)).width / 2, 40, 24, st.inkt, st.rand); }
  if (s.fase === 'klaar') { tekst('Ren, Johan!', W / 2, boven, 54, st.inkt, st.rand); tekst('Spring over de muren en', W / 2, boven + 50, 20, st.inkt, st.rand); tekst('verzamel mystery girlfriends', W / 2, boven + 76, 20, st.inkt, st.rand); if (s.record) tekst('Record: ' + s.record, W / 2, boven + 112, 24, st.inkt, st.rand); knop('Tik om te rennen', G + Math.min(64, (H - G) / 2)); }
  if (b) { tekst('Johan is boos!', W / 2, boven + 10, 48, st.inkt, st.rand); tekst(s.nieuwRecord ? 'Nieuw record!' : 'Record: ' + s.record, W / 2, boven + 58, 28, st.inkt, st.rand); if (s.dood > .7) knop('Nog een keer', G + Math.min(64, (H - G) / 2)); }
}
function knop(t, y) { c.font = `900 23px ${st.font}`; const w = c.measureText(t).width + 44; c.fillStyle = st.knop; c.beginPath(); c.roundRect(W / 2 - w / 2, y - 25, w, 50, 25); c.fill(); tekst(t, W / 2, y + 1, 23, st.knopt); }

function beeld(nu) { const d = Math.min(.1, (nu - vorig) / 1000); vorig = nu; if (!spel.pauze) { rest += d; while (rest >= STAP) { tik(STAP); rest -= STAP; } } teken(); requestAnimationFrame(beeld); }
doek.onpointerdown = e => { e.preventDefault(); spring(); }; addEventListener('pointerup', los); addEventListener('pointercancel', los);
const SPRING = ['Space', 'ArrowUp'];
addEventListener('keydown', e => { if (e.key === 'Escape') return dicht(); if (SPRING.includes(e.code) && e.target.id !== 'dicht') { e.preventDefault(); if (!e.repeat) spring(); } }); addEventListener('keyup', e => { if (SPRING.includes(e.code)) los(); });
const dicht = () => { if (parent !== window && parent.Johan) parent.Johan.dicht(); else history.back(); }; $('#dicht').onclick = dicht;
addEventListener('resize', maat); maat(); nieuw(); document.fonts.load('900 20px Rubik').catch(() => {}); requestAnimationFrame(t => { vorig = t; beeld(t); });
}
