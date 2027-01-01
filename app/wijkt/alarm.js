/* Het alarm bij een fout antwoord: de boot slaat om en het scherm loopt vol. Alarm.toon(klaar) */
(function (root) {
  let nu = null;

  /* Het geluid begint met een seconde stilte, zodat het gelijk valt met de woorden. Zo start het afspelen in de
     tik zelf, want later afspelen weigert een iPhone. Als blob, want Safari speelt geen geluid uit een service worker. */
  const geluid = new Audio();
  fetch('niet-doen.mp3').then(r => r.blob()).then(b => { geluid.src = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })); geluid.preload = 'auto'; }).catch(() => {});

  /* ---------- beeld ---------- */
  const boot = (zeil, romp) => `<path d="M-4-128V-12L-74-16Q-22-66-4-128Z" fill="${zeil}"/><path d="M5-112Q40-54 54-14L5-10Z" fill="${romp}"/><path d="M-4-134H2V0H-4Z" fill="#22060a"/><path d="M-88-4H92Q76 32 46 36H-58Q-80 28-88-4Z" fill="${zeil}"/><path d="M-82 14H84Q70 34 46 36H-58Q-76 30-82 14Z" fill="${romp}"/>`;
  const woord = `<div class="al-w" role="alert" aria-label="NIET DOEN!"><b class="al-r" aria-hidden="true">${[...'NIET'].map((l, i) => `<i style="--i:${i}">${l}</i>`).join('')}</b><b class="al-r" aria-hidden="true">${[...'DOEN!'].map((l, i) => `<i style="--i:${i + 4}">${l}</i>`).join('')}</b></div>`;
  const golf = (y, k) => `<path d="M0 ${y}${Array.from({ length: 14 }, () => 'q30-26 60 0t60 0').join('')}V1400H0Z" fill="${k}"/>`;
  const beeld = () => `<div class="al-lucht"></div>
      <div class="al-water"><svg class="al-golf" viewBox="0 -30 1680 300" preserveAspectRatio="none" aria-hidden="true">${golf(0, '#ff3b30')}${golf(34, '#d40016')}</svg><div class="al-diep"></div>
      <svg class="al-vin" viewBox="0 0 80 60" aria-hidden="true"><path d="M4 60Q20 10 66 0Q52 26 64 60Z" fill="#22060a"/></svg>
      <svg class="al-schip" viewBox="-110 -150 220 300" aria-hidden="true"><g class="al-rol">${boot('#fff6e2', '#ffb65c')}</g></svg>
      ${Array.from({ length: 14 }, (_, i) => `<u style="--x:${(i * 37) % 100}%;--s:${10 + (i * 7) % 26}px;--t:${(i * .23).toFixed(2)}s"></u>`).join('')}</div>${woord}`;

  const css = `
@font-face{font-family:Rubik;font-weight:900;src:url(../fonts/rubik-latin-900-normal.woff2)}@font-face{font-family:Rubik;font-weight:700;src:url(../fonts/rubik-latin-700-normal.woff2)}
.al{position:fixed;inset:0;z-index:99;overflow:hidden;background:#22060a;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Rubik,"Arial Black",Impact,sans-serif;font-weight:900;user-select:none;-webkit-user-select:none;cursor:pointer}
.al *{box-sizing:border-box}.al svg{display:block;position:absolute;overflow:visible}
.al-w{position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;color:#fff}
.al-r{display:block;white-space:nowrap;line-height:.84;font-weight:900}.al-r i{display:inline-block;font-style:normal}
.al-knop{position:absolute;z-index:5;left:50%;bottom:max(26px,env(safe-area-inset-bottom));transform:translateX(-50%);font:700 20px/1 Rubik,sans-serif;background:#fff;color:#160003;border:0;padding:18px 28px;min-height:56px;white-space:nowrap;cursor:pointer}
.al-knop:focus-visible{outline:4px solid #160003;outline-offset:3px}
.al-lucht{position:absolute;inset:0;background:linear-gradient(#22060a,#7c0010 60%,#ff5a2a)}
.al-water{position:absolute;left:0;right:0;top:0;height:120%;animation:al-vloed 1s .75s cubic-bezier(.3,0,.2,1) both;transform:translateY(22vh)}
.al-diep{position:absolute;inset:70px 0 0;background:linear-gradient(#d40016,#7c0010 75vh)}
.al-golf{top:-20px;left:0;width:1680px;min-width:200%;height:110px;animation:al-golf 2.4s linear infinite}
.al-schip{width:min(56vw,30vh);left:50%;margin-left:calc(min(56vw,30vh)/-2);top:calc(min(56vw,30vh)*-.68)}
.al-rol{animation:al-rol .95s cubic-bezier(.6,0,.5,1.25) both;transform:rotate(172deg);transform-origin:0 12px}
.al-vin{width:min(19vw,90px);top:calc(min(19vw,90px)*-.5);left:0;animation:al-vin 5s 1.5s linear infinite both}
.al .al-w{margin-top:14vh;animation:al-op .8s 1s cubic-bezier(.2,1.3,.4,1) both}
.al .al-r i{animation:al-dobber 1.5s calc(var(--i)*-.27s) ease-in-out infinite alternate}
.al .al-r{text-shadow:0 .05em 0 #22060a}
.al u{position:absolute;left:var(--x);top:105vh;width:var(--s);height:var(--s);border-radius:50%;border:3px solid #ffb0a0;animation:al-bel 2.6s calc(1s + var(--t)) linear infinite both}
@keyframes al-vloed{from{transform:translateY(62vh)}to{transform:translateY(22vh)}}
@keyframes al-golf{to{transform:translateX(-240px)}}
@keyframes al-rol{from{transform:rotate(0)}to{transform:rotate(172deg)}}
@keyframes al-vin{from{transform:translateX(-120px)}to{transform:translateX(110vw)}}
@keyframes al-op{from{transform:translateY(90vh)}to{transform:none}}
@keyframes al-dobber{from{transform:translateY(-.05em) rotate(-4deg)}to{transform:translateY(.05em) rotate(4deg)}}
@keyframes al-bel{from{transform:none;opacity:1}90%{opacity:1}to{transform:translateY(-80vh);opacity:0}}
@media(prefers-reduced-motion:reduce){.al,.al *{animation:none!important}.al u{top:60vh}}`;

  /* Elke regel zo groot als het scherm toelaat */
  function pas(el) {
    const b = el.clientWidth, max = el.clientHeight * .25;
    el.querySelectorAll('.al-r').forEach(r => { r.style.fontSize = '100px'; r.style.fontSize = Math.min(max, 86 * b / r.offsetWidth) + 'px'; });
  }
  function weg() {
    if (!nu) return; const { el, klaar, her, toets } = nu; nu = null;
    removeEventListener('resize', her); removeEventListener('keydown', toets); el.remove();
    geluid.pause();
    if (klaar) klaar();
  }
  function start(klaar) {
    weg();
    if (navigator.vibrate) navigator.vibrate([200, 80, 200, 80, 400]);
    const el = document.createElement('div'); el.className = 'al';
    el.innerHTML = beeld() + '<button class="al-knop">Waarom niet?</button>';
    document.body.append(el); pas(el);
    const t0 = Date.now(), her = () => pas(el), toets = e => { if (e.key === 'Escape') weg(); };
    nu = { el, klaar, her, toets }; addEventListener('resize', her); addEventListener('keydown', toets);
    el.addEventListener('click', () => { if (Date.now() - t0 > 900) weg(); });   // een dubbele tik sluit het alarm niet meteen
    el.querySelector('button').focus({ preventScroll: true });
    try { if (geluid.src) { geluid.currentTime = 0; geluid.play().catch(() => {}); } } catch { /* zonder geluid werkt het ook */ }
  }
  const stijl = document.createElement('style'); stijl.textContent = css; document.head.append(stijl);
  document.fonts.load('900 16px Rubik'); document.fonts.load('700 16px Rubik');
  root.Alarm = { toon: start, weg };
})(globalThis);
