// De boten van opzij. Boeg rechts, waterlijn op y = 220.
(function (root) {
'use strict';
const PETTEN = ['#1463ad', '#ffd23f', '#c2230c', '#f7f8f6', '#2d7d46', '#20303a'], VESTEN = ['#f05a28', '#1d5fb0', '#ffb01f', '#d8344a'];
const hash = t => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
// Iedere cursist houdt eigen pet en zwemvest, in welke boot hij of zij ook zit.
const kind = (x, id) => { const h = hash(id); return `<g transform="translate(${x} 122)"><path d="M-15 34Q-15 10 0 10Q15 10 15 34Z" fill="${VESTEN[h % 4]}"/><path d="M-5 11V34M5 11V34" stroke="#0003" stroke-width="2"/><circle r="10" cy="1" fill="#e9b78f"/><path d="M-10 -1Q-10 -12 0 -12Q9 -12 10 -3L17 -2V1H-10Z" fill="${PETTEN[(h >>> 3) % 6]}" stroke="#0003"/></g>`; };
const kids = (ids, van, tot) => { const s = Math.min(34, (tot - van) / Math.max(1, ids.length - 1)); return ids.map((id, i) => kind(van + i * s, id)).join(''); };
const romp = (d, x = '') => `<path d="${d}" fill="url(#gRomp)" stroke="#6f7f86" stroke-width="2.5"/>${x}`;
const geel = d => romp(d).replace('gRomp', 'gGeel').replace('#6f7f86', '#a87a00');
const roer = kl => `<path d="M4 160v48h12l4-48z" fill="${kl}"/>`;
const defs = '<defs><linearGradient id="gRomp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".65" stop-color="#f3f4f1"/><stop offset="1" stop-color="#b9c4c8"/></linearGradient><linearGradient id="gGeel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe45c"/><stop offset=".6" stop-color="#ffd21f"/><stop offset="1" stop-color="#dba200"/></linearGradient></defs>';
// romp: vorm waar de namen op komen, vak = [x, y, breedte, hoogte] daarvan.
const T = {
  pico: { vak: [24, 157, 188, 60],
    tuig: '<path d="M157 6V150" stroke="#cdd5d8" stroke-width="6"/><path d="M155 8Q86 74 36 142L155 136Z" fill="#1583d8"/><path d="M154 26Q122 90 84 139.500L138 137Q150 90 154 26Z" fill="#f7f8f6"/><path d="M36 146L156 140" stroke="#aeb9bd" stroke-width="5" stroke-linecap="round"/>',
    romp: roer('#22292d') + geel('M14 153L214 150Q233 150 234 157Q228 198 202 222H26Q14 192 14 153Z') },
  bic: { vak: [24, 172, 184, 48],
    tuig: '<path d="M157 8V150" stroke="#2a3337" stroke-width="5"/><path d="M155 8L132 4Q92 74 46 138L155 134Z" fill="#fafaf7" stroke="#2a3337" stroke-width="2"/><path d="M113 38L156 32M92 72L156 66M70 105L156 100" stroke="#b6c1c5" stroke-width="2.500"/><path d="M117 71l28 -3v24l-28 3z" fill="#f5711c"/><path d="M151 6L145 134L160 150V6Z" fill="#1b2226"/>',
    romp: roer('#1b2226') + romp('M14 156L198 150Q226 150 228 157Q224 198 198 222H22Q14 192 14 156Z', '<path d="M16 163L227 159L225 167L17 171Z" fill="#1b2226"/>') },
  kiel: { vak: [22, 165, 196, 55],
    tuig: '<path d="M228 156L158 18L166 142Z" fill="#fbfbf8" stroke="#b9c4c8" stroke-width="2"/><path d="M152 6V156" stroke="#a8672c" stroke-width="6"/><path d="M149 52L88 4Q60 74 26 136L149 132Z" fill="#fbfbf8" stroke="#b9c4c8" stroke-width="2"/><path d="M149 54L88 3M24 141L150 136" stroke="#a8672c" stroke-width="5"/><text x="82" y="66" font-size="24" style="fill:#1b2226">16</text>',
    romp: roer('#b3223a') + romp('M8 150Q120 160 238 145Q228 198 198 222H30Q10 198 8 150Z', '<path d="M8 150Q120 160 238 145L236 155Q120 170 9 160Z" fill="#b3223a"/>') },
  motor: { vak: [30, 163, 182, 56], licht: true,
    tuig: '', voor: '<path d="M164 152V122H194L204 152Z" fill="#f7f8f6" stroke="#6f7f86" stroke-width="2.500"/>',
    romp: '<path d="M2 128h26v24h-6v56h-12v-56h-8z" fill="#22292d"/><path d="M24 151H190Q226 149 238 136Q234 192 198 222H36Q22 192 24 151Z" fill="#4b5a62" stroke="#26343b" stroke-width="2.500"/><path d="M30 157H192Q220 155 232 147" fill="none" stroke="#a9b5ba" stroke-width="5"/>' },
};
const VAK = [0, 0, 248, 258];
// Tekst krimpt tot hij past, en wordt pas daarna afgekapt.
const naam = (t, maat, breed) => { const g = Math.max(maat * .68, Math.min(maat, breed / (t.length * .55))), n = Math.floor(breed / (g * .53)); return [t.length > n ? t.slice(0, n - 1) + '…' : t, g]; };
const golf = '<path class="golf" d="M-4 222q14 -8 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#fff" stroke-width="3.500"/>';
root.Boten = { defs, T, VAK, naam,
  // o: ids van wie erin zit, stuur = begeleider aan boord, op = tekst op de romp, extra = tekst eromheen, dicht = lage uitsnede met klein zeil
  teken(t, kapot, o = {}) {
    const q = T[t], motor = t === 'motor', zeil = kapot ? (motor ? '' : '<path d="M157 96V150" stroke="#cdd5d8" stroke-width="6"/>') : q.tuig, ids = o.ids || [];
    return `<svg class="echt" viewBox="${o.dicht ? '0 54 248 176' : VAK.join(' ')}" aria-hidden="true"><g class="deint">${o.dicht ? `<g transform="translate(50 48) scale(.68)">${zeil}</g>` : zeil}${o.stuur ? (motor ? kind(180, 'stuur') : kind(36, 'docent')) : ''}${q.voor || ''}${kids(ids, motor ? 52 : t === 'kiel' ? (o.stuur ? 66 : 40) : t === 'bic' ? 84 : 66, motor ? 144 : t === 'pico' ? 134 : 138)}${q.romp}${o.op || ''}</g>${golf}${o.extra || ''}</svg>`;
  } };
})(globalThis);
