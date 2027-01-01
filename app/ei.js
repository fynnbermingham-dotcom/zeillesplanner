/* Verstopte foto's: Ei.toon(nummer) laat een foto het scherm in knallen, als in een stripboek. De geheime plekken:
   1 het woord Bakstag in Voortgang, 2 de titel van Lesplan, 3 de titel van Boten, 4 het logo in het menu, 5 de boot op de affiche van Wie wijkt,
   6 de titel van Zeiltrim, 7 het roze bootje op de kaart van Water. */
(function (root) {
  const VERH = [0, .75, .75, .75, .5625, 830 / 900, 682 / 802, .75], ALT = ['', 'Vriend met een feesthoed', 'Afwas in de hoek', 'Vriend in de boot met een oranje handdoek', 'Poster: stem op Sylke', 'Vriend die uit het water komt', 'Twee vrienden voor een zeil, met vlaggetjes op hun wangen', 'Motorboot vol water'];
  const geluid = new Audio();
  // Als blob, want Safari speelt geen geluid af dat uit een service worker komt.
  fetch('ei/knal.mp3').then(r => r.blob()).then(b => { geluid.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); geluid.preload = 'auto'; }).catch(() => {});
  const FOTO = []; addEventListener('load', () => setTimeout(() => { for (let n = 1; n < VERH.length; n++) { FOTO[n] = new Image(); FOTO[n].src = `ei/e${n}.jpg`; } }, 1500));
  let nu = null;
  const css = `
@font-face{font-family:Rubik;font-weight:900;src:url(fonts/rubik-latin-900-normal.woff2)}
.ei{position:fixed;inset:0;z-index:999;overflow:hidden;cursor:pointer;background:#ffd400;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Rubik,"Arial Black",sans-serif;font-weight:900}
.ei img{position:absolute;z-index:2;left:50%;top:50%;display:block;pointer-events:none}
.ei button{position:absolute;z-index:6;right:12px;top:max(12px,env(safe-area-inset-top));width:48px;height:48px;border:0;border-radius:50%;background:#fff;color:#111;font:900 24px/48px Rubik,sans-serif;padding:0;cursor:pointer}
.ei button:focus-visible{outline:4px solid #ffd400}
.ei:before{content:"";position:absolute;width:260vmax;height:260vmax;left:50%;top:50%;margin:-130vmax;background:repeating-conic-gradient(#ff9d00 0 7.5deg,#ffd400 7.5deg 15deg);animation:ei-draai 30s linear infinite}
.ei img{outline:9px solid #111;box-shadow:16px 18px 0 9px #111;animation:ei-plof .32s cubic-bezier(.2,1.8,.4,1) both}
.ei svg{position:absolute;overflow:visible;z-index:1;animation:ei-pop .34s var(--t) cubic-bezier(.2,1.8,.4,1) both}.ei svg.v{z-index:4}
.ei text{font:900 40px Rubik,"Arial Black",sans-serif;text-anchor:middle;dominant-baseline:central;fill:#fff;stroke:#111;stroke-width:9px;paint-order:stroke;stroke-linejoin:round}
@keyframes ei-plof{from{transform:translate(-50%,-50%) scale(.05) rotate(25deg)}to{transform:translate(-50%,-50%) rotate(-3deg)}}
@keyframes ei-pop{from{transform:scale(0) rotate(50deg)}to{transform:rotate(var(--h))}}
@keyframes ei-draai{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.ei *,.ei:before{animation:none!important}.ei img{transform:translate(-50%,-50%)}}`;

  const ster = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, r = (i % 2 ? r2 : r1) * (1 + (i * 3 % 5 - 2) * .05); return `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`; }).join(' ');

  function strip(el, v) {
    const W = ['WOW!', 'BOEM!', 'KNAL!'], K = [['#e3000f', '#ffd400'], ['#0a5cff', '#fff'], ['#ff5a00', '#ffe14a']], m = Math.min(v.W, v.H);
    const hoek = [[-.5, -.5], [.5, .5], [-.5, .5], [.5, -.5], [0, -.56], [0, .56], [-.56, 0], [.56, 0]];
    el.insertAdjacentHTML('beforeend', hoek.map(([x, y], i) => {
      const woord = i < 3 ? W[i] : '', s = m * (woord ? .44 : .5), k = K[i % 3], px = Math.max(s * .42, Math.min(v.W - s * .42, v.x + x * v.w)), py = v.y + (y + (y > 0 ? v.laag : 0)) * v.h;
      return `<svg class="${woord && i < 3 ? 'v' : ''}" style="--t:${(.12 + i * .13).toFixed(2)}s;--h:${[-12, 10, 8, -8][i % 4]}deg;left:${px - s / 2}px;top:${py - s / 2}px;width:${s}px;height:${s}px" viewBox="-100 -100 200 200" aria-hidden="true"><polygon points="${ster(11, 100, 62)}" fill="#111"/><polygon points="${ster(11, 90, 56)}" fill="${k[0]}"/><polygon points="${ster(11, 62, 40)}" fill="${k[1]}"/>${woord ? `<text>${woord}</text>` : ''}</svg>`;
    }).join(''));
  }

  function weg() { if (!nu) return; const { el, toets, terug } = nu; nu = null; removeEventListener('keydown', toets); el.remove(); geluid.pause(); terug && terug.focus && terug.focus({ preventScroll: true }); }
  function toon(n) {
    weg(); const el = document.createElement('div'), terug = document.activeElement; el.className = 'ei'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Verrassing');
    el.innerHTML = `<img src="ei/e${n}.jpg" alt="${ALT[n]}"><button aria-label="Sluiten">✕</button>`; document.body.append(el);
    const W = el.clientWidth, H = el.clientHeight, w = Math.min(W * .74, H * .64 * VERH[n]), v = { W, H, x: W / 2, y: H / 2, w, h: w / VERH[n], laag: n === 6 ? .16 : 0 };   // op foto 6 zitten de gezichten onderaan
    const i = el.querySelector('img'); i.style.width = v.w + 'px'; i.style.height = v.h + 'px';
    strip(el, v);
    const t0 = Date.now(), toets = e => { if (e.key === 'Escape') weg(); };
    nu = { el, toets, terug }; addEventListener('keydown', toets); el.onclick = () => { if (Date.now() - t0 > 700) weg(); };
    el.querySelector('button').focus({ preventScroll: true });
    try { if (geluid.src) { geluid.currentTime = 0; geluid.play().catch(() => {}); } } catch { /* zonder geluid werkt het ook */ }
    if (navigator.vibrate) navigator.vibrate([300, 60, 200]);
  }
  const s = document.createElement('style'); s.textContent = css; document.head.append(s);
  root.Ei = { toon, weg };
})(globalThis);
