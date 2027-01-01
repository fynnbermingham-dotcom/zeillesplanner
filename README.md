# Zeilschool de Biesbos

Eén app voor zeilinstructeurs met vijf onderdelen: Voortgang, Lesplan, Boten, Wie wijkt en Zeiltrim. Elk onderdeel heeft een eigen stijl; onderaan wissel je in de rode balk. Alles staat alleen op het toestel van de gebruiker. De namen in de voorbeelden zijn verzonnen.

- `app/index.html`, `schil.js`, `schil.css`: de rode balk en de back-up. Elk onderdeel draait in een eigen frame, zodat de stijlen elkaar niet raken.
- `app/gedeeld.js`: de gedeelde leerlingenlijst. Voortgang beheert die; Boten en Lesplan lezen hem.
- `app/plan`, `app/boten`, `app/wijkt`, `app/trim`: de vier onderdelen zonder bouwstap. `app/boten/groep.js` koppelt leerlingen aan boten.
- `bron/voortgang`: Voortgang (React). `bouw.sh` zet alles samen in `dist/`.

Opslag in localStorage: `ezb:voortgang`, `ezb:plan-*`, `ezb:boten`, `ezb:wijkt-best`, `ezb:trim-opgelost`. Bij de eerste start neemt de app mee wat de vier losse apps op hetzelfde adres hadden bewaard.

Testen: `node --test test/boten.test.js`, `node test/wijkt.test.js 40` en, na `./bouw.sh`, `node test/app.test.js` (Playwright).
