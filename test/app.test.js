// Speelt de hele app door in een browser. Nodig: Playwright. Gebruik: ./bouw.sh && node test/app.test.js [map voor schermafbeeldingen]
const path = require('path'), http = require('http'), fs = require('fs'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const DIST = path.join(__dirname, '../dist'), UIT = process.argv[2], TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const WATER = 'https://raw.githubusercontent.com/fynnbermingham-dotcom/zeillesplanner/waterdata/water.json', K = Math.floor(Date.now() / 6e5) * 600, reeks = (a, b, f) => { const r = []; for (let t = a; t <= b; t += 600) r.push([K + t, Math.round(f(t))]); return r; }, golf = t => 90 + 30 * Math.sin(t / 7000);
const waterdata = JSON.stringify({ gemaakt: K, punten: [['hank.bergschemaas', 'Keizersveer', 1], ['moerdijk', 'Moerdijk', 1], ['werkendam.nieuwemerwede', 'Werkendam, Nieuwe Merwede', 1], ['werkendam.kleinezalm', 'Kleine Zalm'], ['werkendam.vogelenzang', 'Vogelenzang'], ['werkendam.steurgat', 'Steurgat']].map(([code, naam, v]) => ({ code, naam, gemeten: reeks(-36000, 0, golf), verwacht: v ? reeks(-3600, 86400, golf) : [], getij: v ? reeks(-36000, 86400, t => golf(t) - 20) : [] })), stroom: { richting: [[K, 250]], snelheid: [[K, .5]] } });
const stap = (n) => console.log('ok  ' + n);
(async () => {
  await new Promise(r => server.listen(0, r)); const URL_ = `http://localhost:${server.address().port}/`;
  const b = await pw.chromium.launch({ channel: 'chrome' }).catch(() => pw.chromium.launch());
  const fouten = [], opties = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5, acceptDownloads: true };
  const ctx = async (o = {}) => { const c = await b.newContext({ ...opties, ...o }); c.setDefaultTimeout(8000); await c.route(WATER, r => r.fulfill({ body: waterdata, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json' })); return c; };
  const pagina = async c => { const p = await c.newPage(); p.on('pageerror', e => fouten.push(e.message)); p.on('requestfailed', r => r.url() !== WATER && fouten.push('mislukt: ' + r.url())); p.on('request', r => { if (!r.url().startsWith(URL_) && !/^(blob|data):/.test(r.url()) && r.url() !== WATER) fouten.push('naar buiten: ' + r.url()); }); return p; };
  const c = await ctx(), p = await pagina(c);
  const F = k => p.frame({ url: new RegExp('/' + k + '/index.html') }), ga = async k => { await p.click(`[data-app=${k}]`); await p.waitForTimeout(500); };
  const shot = async n => { if (UIT) await p.screenshot({ path: path.join(UIT, n + '.png') }); };
  const V = () => p.evaluate(() => JSON.parse(localStorage['ezb:voortgang']));
  try {
    await p.goto(URL_); await F('voortgang').waitForSelector('nav a'); await p.waitForTimeout(600); await shot('1-voortgang');
    for (const k of ['plan', 'boten', 'wijkt', 'trim', 'water']) { await ga(k); await shot('2-' + k); } stap('zes onderdelen openen');

    await ga('boten'); let f = F('boten'); await f.click('nav [data-tab=groep]');
    const actief = (await V()).leerlingen.filter(l => l.actief);
    assert.equal(await f.locator('ul.lijst li').count(), actief.length); stap('Boten toont alle leerlingen uit Voortgang');
    const groep = 'Zeilweek 1 · Pico'; await f.selectOption('[data-c=groep]', groep); await p.waitForTimeout(200);
    const n0 = await f.locator('ul.lijst li').count(); assert.equal(n0, actief.filter(l => l.lesgroep === groep).length); await shot('3-boten-groep');
    await f.click('ul.lijst li >> nth=0 >> button'); await f.locator('input[name=gewicht][value="40"]').check({ force: true }); await shot('3-boten-bewerk'); await f.click('dialog button[value=ok]');
    await f.selectOption('[data-c=groep]', '*'); await f.selectOption('[data-c=groep]', groep);
    assert.match(await f.textContent('ul.lijst li >> nth=0'), /40 kg/); stap('gewicht blijft bij wisselen van groep');
    await f.click('ul.lijst li >> nth=0 >> button');
    await F('voortgang').evaluate(() => { const d = JSON.parse(localStorage['ezb:voortgang']); d.leerlingen.find(l => l.voornaam === 'Sanne').voornaam = 'Sanna'; localStorage['ezb:voortgang'] = JSON.stringify(d); });
    await p.waitForTimeout(200); await f.locator('input[name=gewicht][value="50"]').check({ force: true }); await f.click('dialog button[value=ok]'); await p.waitForTimeout(150);
    assert.match(await f.textContent('ul.lijst li >> nth=0'), /Sanna.*50 kg/s); stap('opslaan klopt ook als de lijst intussen verandert');
    await f.fill('#nieuwnaam', 'Finn Proef'); await f.click('#nieuw button'); await f.click('dialog button[value="2"]'); await p.waitForTimeout(400);
    assert.equal(await f.locator('ul.lijst li').count(), n0 + 1); await ga('voortgang');
    const v = F('voortgang'); await v.click('a[href="#leerlingen"] >> nth=0'); await v.waitForSelector('text=Finn Proef');
    const finn = (await V()).leerlingen.find(l => l.voornaam === 'Finn'); assert.equal(finn.lesgroep, groep); assert.equal(finn.doelSjabloonId, 'zb2'); stap('nieuwe leerling uit Boten staat in Voortgang');

    // Beoordelen in Voortgang mag de nieuwe leerling niet kwijtraken.
    await v.click('text=Finn Proef'); await p.waitForTimeout(300); await shot('4-leerling');
    await ga('plan'); const l = F('plan'); await l.click('nav a[href="#cwo"]'); await l.click('nav a[href="#plan"]'); await ga('voortgang');
    await v.click('button[aria-label*="erug"] >> nth=0'); await p.waitForTimeout(300); assert.match(v.url(), /#leerlingen$/); stap('terugknop blijft binnen Voortgang');

    await ga('plan'); await l.click('#instel summary'); await l.selectOption('#groep', groep); await p.waitForTimeout(200);
    assert.equal(await l.inputValue('#n'), String(n0 + 1)); assert.ok(await l.isChecked('#niv-2')); assert.ok(await l.isChecked('#boot-P')); assert.equal(await l.inputValue('#opl'), 'Zwaardboot 1-mans'); await shot('5-plan-groep');
    const knop = l.locator('#groepopen button'); assert.equal(await knop.count(), 5); const eis = await knop.first().getAttribute('data-eis'); await knop.first().click(); await p.waitForTimeout(300);
    assert.equal(await l.inputValue('#doel'), eis); assert.ok(await l.locator('#rol > *').count() > 1); await shot('6-plan-les'); stap('les uit open eisen: ' + eis);

    await ga('boten'); await f.click('nav [data-tab=water]'); await f.click('[data-a=verdeel]'); await p.waitForTimeout(400); await shot('7-indeling');
    assert.equal(Object.keys((await p.evaluate(() => JSON.parse(localStorage['ezb:boten']))).draft.plaats).length, n0 + 1); stap('indeling maken');

    // Uit Voortgang verwijderen: ook uit de boot.
    await ga('voortgang'); await v.click('text=Finn Proef'); await p.waitForTimeout(200); await v.click('button[aria-label="Gegevens bewerken"]'); await v.click('button[aria-label="Leerling verwijderen"]'); await v.click('button:text-is("Verwijderen")'); await p.waitForTimeout(400);
    assert.ok(!(await V()).leerlingen.some(x => x.id === finn.id)); const B = await p.evaluate(() => JSON.parse(localStorage['ezb:boten'])); assert.ok(!B.draft.plaats[finn.id] && !B.students.some(x => x.id === finn.id)); stap('verwijderen in Voortgang werkt door in Boten');

    await ga('wijkt'); await F('wijkt').click('#niveaus button >> nth=0'); await F('wijkt').locator('.boot').first().waitFor(); await p.waitForTimeout(4500); 
    const w = F('wijkt'); await w.evaluate(() => { window.gespeeld = []; const P = Audio.prototype.play; Audio.prototype.play = function () { gespeeld.push(this); return P.call(this); }; });
    const tik = async goed => { const i = await w.evaluate(() => quiz.scene.wijkt); await w.locator('#doek .boot').nth(goed ? i : 1 - i).click({ force: true }); await w.waitForSelector('#antwoord:not([hidden])'); };
    await tik(true); assert.equal(await w.locator('.al').count(), 0); await shot('8-wijkt'); stap('Wie wijkt spelen, goed antwoord zonder alarm');
    await w.click('#verder'); await p.waitForTimeout(4500); await tik(false); await w.waitForSelector('.al'); await p.waitForTimeout(2600); await shot('8-alarm');
    const g1 = await w.evaluate(() => [gespeeld.length, gespeeld[0].currentTime > 2, gespeeld[0].error]); assert.deepEqual(g1, [1, true, null]);
    await w.click('.al-knop'); assert.equal(await w.locator('.al').count(), 0); assert.equal(await w.textContent('#oordeel'), 'Niet goed'); assert.equal(await w.evaluate(() => document.activeElement.id), 'verder'); stap('fout antwoord geeft alarm met geluid');

    // Gevorderd: een hele ronde Grote vaart, elke regel en elke tekenquiz openen, en de score met een fout erin.
    const speel = async fout => { const n = await w.evaluate(() => quiz.st.ronde.length);
      for (let i = 0; i < n; i++) { const mis = i === fout;
        await w.evaluate(mis => { const s = quiz.scene, goed = s.opties ? s.goed : s.wijkt, k = mis ? (goed + 1) % 2 : goed; if (s.opties) document.querySelectorAll('#opties button')[k].click(); else if (k === 2) document.getElementById('allebei').click(); else document.querySelectorAll('#doek .boot')[k].onclick(); }, mis);
        if (mis) { await p.waitForTimeout(950); await w.click('.al-knop'); } assert.equal(await w.textContent('#oordeel'), mis ? 'Niet goed' : 'Goed gezien'); await w.click('#verder'); }
      assert.equal(await w.textContent('#score'), `${fout === undefined ? n : n - 1} van ${n} goed`); assert.equal(await w.locator('#fouten article').count(), fout === undefined ? 0 : 1); };
    await w.click('#stop'); await shot('8-start'); await w.click('#niveaus [data-n="4"]'); await w.waitForTimeout(3000); await shot('8-vaart'); await speel(2); await shot('8-score'); await w.click('#thuis');
    await w.click('#meer'); await shot('8-kiezer'); const keuzes = await w.evaluate(() => [...document.querySelectorAll('[data-k]')].map(b => b.dataset.k)); assert.equal(keuzes.length, 18);
    for (const k of keuzes) { await w.click(`[data-k="${k}"]`); await shot('8-' + k); await speel(k[0] === 't' ? 1 : undefined); await w.click('#ander'); assert.match(await w.textContent(`[data-k="${k}"] em`), /^Beste/); }
    await w.click('#terug'); await w.click('#niveaus [data-n="1"]'); stap('Grote vaart, oefenen per regel en zes tekenquizzen');

    // Zeven verstopte foto's, elk op een eigen plek.
    await p.evaluate(() => { window.gespeeld = 0; const P = Audio.prototype.play; Audio.prototype.play = function () { gespeeld++; return P.call(this); }; });
    const ei = async n => { await p.waitForSelector('.ei'); await p.waitForTimeout(1300); assert.ok(await p.evaluate(n => { const i = document.querySelector('.ei img'); return i.src.endsWith(`ei/e${n}.jpg`) && i.naturalWidth > 0; }, n), 'foto ' + n); await shot('ei-' + n); await p.click('.ei button'); assert.equal(await p.locator('.ei').count(), 0); };
    await ga('voortgang'); await F('voortgang').evaluate(() => { location.hash = ''; }); await F('voortgang').click('text=/^Bakstag$/'); await ei(1);
    await ga('plan'); await F('plan').evaluate(() => scrollTo(0, 0)); if (!await F('plan').isVisible('h1:text("Zeillesplanner")')) await F('plan').click('nav button >> nth=0'); await F('plan').click('h1:text("Zeillesplanner")'); await ei(2);
    await ga('boten'); await F('boten').click('#titel'); await ei(3);
    await p.click('#logo'); await p.click('#menukop img'); await ei(4);
    await ga('wijkt'); await F('wijkt').click('#stop'); const bt = await F('wijkt').locator('#affiche svg g').boundingBox(); await p.mouse.click(bt.x + bt.width / 2, bt.y + bt.height * .45); await ei(5);
    await ga('trim'); await F('trim').click('h1'); await ei(6);
    await ga('water'); await F('water').click('#geheim'); await ei(7);
    assert.equal(await p.evaluate(() => gespeeld), 7); stap('zeven verstopte foto\'s met knal');
    await ga('water'); await F('water').click('#kaas'); await p.waitForSelector('#johan'); await p.waitForTimeout(500); const jo = p.frame({ url: /johan/ }); await shot('j-1-start');
    await p.mouse.click(195, 400); await p.waitForTimeout(150); assert.equal(await jo.evaluate(() => spel.fase), 'ren');
    await jo.waitForFunction(() => spel.y === 0 && spel.t > .5); await p.mouse.move(195, 400); await p.mouse.down(); await p.waitForTimeout(250); assert.ok(await jo.evaluate(() => spel.y > 60)); await p.mouse.up();
    await jo.waitForFunction(() => spel.fase === 'boos', null, { timeout: 20000 }); await p.waitForTimeout(900); await shot('j-2-boos');
    const pt = await jo.evaluate(() => spel.punten); assert.ok(pt > 0); assert.equal(await p.evaluate(() => +localStorage['ezb:johan-best']), pt);
    await p.mouse.click(195, 400); await p.waitForTimeout(150); assert.equal(await jo.evaluate(() => spel.fase), 'ren'); await jo.click('#dicht'); assert.equal(await p.locator('#johan').count(), 0); await ga('trim'); stap('verstopt spel van Johan, met record');
    await ga('trim'); const z = F('trim'); await z.click('#start'); await shot('8-trim-opdracht'); await z.click('#check'); assert.match(await z.textContent('#cTitle'), /strak/);
    const beste = await z.evaluate(() => Model.diagnose(sim.input()).best.sheet); await z.evaluate(s => sim.set('sheet', s), beste); await z.click('#check'); assert.match(await z.textContent('#cTitle'), /^Opgelost/); await shot('8-trim-goed');
    assert.equal(await p.evaluate(() => localStorage['ezb:trim-opgelost']), '[0]'); await z.click('#leave');
    for (let i = 0; i < 5; i++) { await z.click(`#pre button >> nth=${i}`); await p.waitForTimeout(700); await shot('8-trim-koers' + i); }
    const teken = () => z.evaluate(() => new Promise(r => { let n = 0; const P = CanvasRenderingContext2D.prototype, o = P.clearRect; P.clearRect = function (...a) { n++; return o.apply(this, a); }; setTimeout(() => { P.clearRect = o; r(n); }, 600); }));
    assert.ok(await teken() > 3); await ga('wijkt'); assert.equal(await teken(), 0); stap('Zeiltrim: opdracht oplossen, koersen, en rust als hij dicht is');

    await ga('water'); const wa = F('water'); await wa.waitForSelector('.pt'); assert.equal(await wa.locator('.pt').count(), 6); assert.match(await wa.textContent('#info'), /Keizersveer.*90.*stijgt tot.*20 cm hoger.*richting zee, met 1,8 km/s);
    await wa.click('[data-code="werkendam.kleinezalm"]'); assert.match(await wa.textContent('#info'), /Kleine Zalm.*stijgt\..*geen verwachting/s); stap('Water: standen, verwachting en stroming');
    await p.click('#logo'); await shot('9-menu'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#maak')]); const bu = await d.path();
    const voor = await V(); await p.click('#sluit'); await p.evaluate(() => { document.querySelectorAll('iframe').forEach(f => f.remove()); localStorage.clear(); }); await p.reload(); await p.waitForTimeout(600);
    await p.click('#logo'); await p.setInputFiles('#bestand', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"x"}') }); await p.waitForFunction(() => /geen back-up/.test(document.querySelector('#melding').textContent));
    await p.setInputFiles('#bestand', bu); await p.waitForSelector('#zeker:not([hidden])'); await Promise.all([p.waitForEvent('load'), p.click('#ja')]); await p.waitForTimeout(700);
    assert.deepEqual((await V()).leerlingen, voor.leerlingen); assert.equal((await p.evaluate(() => JSON.parse(localStorage['ezb:boten']))).groep, groep); stap('back-up maken en terugzetten');

    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(800); await p.reload(); await c.setOffline(true); await p.reload(); await p.waitForTimeout(500);
    for (const [k, s] of [['voortgang', 'nav a'], ['plan', '#wind button'], ['boten', '.klein-boot'], ['wijkt', '#niveaus button'], ['trim', '#ctls input'], ['water', '.pt']]) { await ga(k); await F(k).waitForSelector(s); }
    assert.ok(await F('plan').evaluate(() => document.fonts.load('900 16px Rubik').then(x => x.length))); stap('werkt zonder internet');
    await c.close();

    // Meenemen uit de losse apps, en klein en groot scherm.
    const c2 = await ctx({ viewport: { width: 320, height: 568 } }), q = await pagina(c2); await q.goto(URL_ + 'logo.png');
    await q.evaluate(o => { localStorage['zeilvoortgang:data:v1'] = o; localStorage['wiewijkt-best'] = '{"1":7}'; }, JSON.stringify({ ...voor, leerlingen: voor.leerlingen.slice(0, 2) }));
    await q.goto(URL_ + '#boten'); await q.waitForTimeout(900); assert.equal((await q.evaluate(() => JSON.parse(localStorage['ezb:voortgang']))).leerlingen.length, 2); assert.equal(await q.evaluate(() => localStorage['ezb:wijkt-best']), '{"1":7}'); stap('gegevens uit de losse apps gaan mee');
    for (const k of ['voortgang', 'plan', 'boten', 'wijkt', 'trim', 'water']) { await q.click(`[data-app=${k}]`); await q.waitForTimeout(400); const fr = q.frame({ url: new RegExp('/' + k + '/') }); assert.ok(await fr.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), k + ' past niet op 320'); if (UIT) await q.screenshot({ path: path.join(UIT, 's-' + k + '.png') }); } stap('past op 320 pixels breed');
    await q.evaluate(() => { document.querySelectorAll('iframe').forEach(f => f.remove()); localStorage['ezb:voortgang'] = '{stuk'; }); await q.goto(URL_); await q.reload(); await q.waitForTimeout(700);
    assert.equal(await q.evaluate(() => localStorage['ezb:voortgang-kapot']), '{stuk'); await q.click('#logo'); assert.ok(await q.isVisible('#kapotknop')); stap('onleesbare gegevens blijven bewaard');
    const c3 = await ctx({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false }), g = await pagina(c3); await g.goto(URL_ + '#boten'); await g.waitForTimeout(900); if (UIT) { await g.screenshot({ path: path.join(UIT, 'd-boten.png') }); await g.click('[data-app=trim]'); await g.waitForTimeout(700); await g.screenshot({ path: path.join(UIT, 'd-trim.png') }); }
    assert.deepEqual(fouten, []); stap('geen fouten, geen verzoeken naar buiten');
  } catch (e) { console.error('FOUT', e.message, fouten); if (UIT) await p.screenshot({ path: path.join(UIT, 'fout.png') }).catch(() => {}); process.exitCode = 1; }
  await b.close(); server.close();
})();
