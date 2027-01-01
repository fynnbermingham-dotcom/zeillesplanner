# Zeilschool de Biesbos

Eén app voor zeilinstructeurs met zes onderdelen: Voortgang, Lesplan, Boten, Wie wijkt, Zeiltrim en Water. Elk onderdeel heeft een eigen stijl; onderaan wissel je in de rode balk. Alles staat alleen op het toestel van de gebruiker. De namen in de voorbeelden zijn verzonnen.

- `app/index.html`, `schil.js`, `schil.css`: de rode balk en de back-up. Elk onderdeel draait in een eigen frame, zodat de stijlen elkaar niet raken.
- `app/gedeeld.js`: de gedeelde leerlingenlijst. Voortgang beheert die; Boten en Lesplan lezen hem.
- `app/plan`, `app/boten`, `app/wijkt`, `app/trim`, `app/water`: de vijf onderdelen zonder bouwstap. `app/boten/groep.js` koppelt leerlingen aan boten.
- `app/wijkt`: `engine.js` rekent de basisregels uit, `gevorderd.js` de gevorderde vaarregels van het BPR, `kennis.js` bevat de losse quizzen over borden, bruggen, lichten, dagtekens, seinen en tonnen.
- `bron/voortgang`: Voortgang (React). `bouw.sh` zet alles samen in `dist/`.
- `water/haal.mjs`: haalt met de workflow `water.yml` de standen van Rijkswaterstaat op en zet ze op de tak `waterdata`; Water leest ze daar. Dat is het enige verzoek dat de app naar buiten doet. `water/kaart/` tekent de kaart uit OpenStreetMap en ESA WorldCover.

- `app/johan`: een verstopt spel. Het opent met het kaasje op de kaart van Water.

Opslag in localStorage: `ezb:voortgang`, `ezb:plan-*`, `ezb:boten`, `ezb:wijkt-best`, `ezb:trim-opgelost`, `ezb:johan-best`, `ezb:water` (laatste waterstanden, niet in de back-up). Bij de eerste start neemt de app mee wat de vier losse apps op hetzelfde adres hadden bewaard.

Testen: `node --test test/boten.test.js test/water.test.js`, `node test/wijkt.test.js 40`, `node test/gevorderd.test.js 40` en, na `./bouw.sh`, `node test/app.test.js` (Playwright).
