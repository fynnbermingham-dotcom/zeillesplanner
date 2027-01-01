# Bakstag

Mobielvriendelijke webapp (PWA) voor zeilinstructeurs om de voortgang van leerlingen
in kielboten en zwaardboten bij te houden, per CWO-diploma (I, II, III) of eigen diploma.

## Starten

```bash
npm install
npm run dev            # ontwikkelserver op http://localhost:5173
npm run build          # dist/        -> PWA (met service worker) voor eigen hosting
npm run build:single   # dist-single/ -> alles in één index.html
```

Geen API-keys of server nodig. Data staat in `localStorage` op het apparaat en werkt offline.
Draait de app als Claude-artifact, dan wordt de data daarnaast privé gesynchroniseerd met
je Claude-account (zie `src/data/cloud.ts`).

### Delen met een co-instructeur (alleen als Claude-artifact)
Onder Instellingen > Co-instructeur zet je "Mijn lijst delen" aan. De app zet dan een kopie met
alleen lesgegevens in `instructeurs/<id>/…` van de artifact-database (zie `src/data/delen.ts`).
Medische gegevens, contactgegevens, geboortedatum, zwemdiploma en bijzonderheden gaan nooit mee.
Nodig je collega in Claude uit per e-mail als Viewer (kijker); die ziet je lijst onder
Leerlingen > "Lijsten van collega's" (alleen lezen). Databaseregels bij het artifact:
`{path:"instructeurs",read:"view",write:"owner"}`, `{path:"instructeurs/{self}",read:"view",write:"interact"}`.

### Online versie
Elke push naar `main` bouwt de app en zet hem op GitHub Pages:
https://fynnbermingham-dotcom.github.io/bakstag/ (zie `.github/workflows/pages.yml`).
Leerlinggegevens staan alleen op het toestel van de gebruiker, nooit in deze repository.
Alle namen in `src/data/voorbeeld.ts` zijn verzonnen.

### Zelf hosten als installeerbare app
Upload de inhoud van `dist/` naar een HTTPS-host (bijv. Netlify Drop, GitHub Pages, Cloudflare Pages).
Open de URL op je telefoon en kies "Zet op beginscherm" (iPhone) of "App installeren" (Android).

## Structuur

```
src/
  types.ts                 Datamodellen: Leerling, DiplomaSjabloon, Categorie, VaardigheidOnderdeel,
                           VoortgangStatus (0–3), LesNotitie, Instellingen, AppData
  data/sjablonen.ts        CWO-eisen I–III (handboek 2012): zwaardboot 1-mans, 2-mans en kielboot
  data/migratie.ts         Overgang van de oude standaardlijsten, behoudt alle beoordelingen
  data/voorbeeld.ts        Nederlandse voorbeeldleerlingen
  data/opslag.ts           localStorage + validatie van back-ups
  data/cloud.ts            Optionele sync binnen Claude
  data/store.tsx           Centrale datalaag (React context) met ongedaan maken
  lib/voortgang.ts         Percentages per categorie en diploma-advies
  lib/export.ts            JSON/CSV-export, tekstsamenvatting, printbaar rapport
  lib/route.ts             Hash-router
  components/              UI-bouwstenen, iconen, gedeelde onderdelen
  pages/                   Vandaag, Leerlingen, Profiel, Formulier, Groepsmatrix,
                           Sjablonen, Instellingen, Rapport
public/                    Manifest, service worker, iconen
```

## Diploma-advies
- **Klaar voor diploma**: alle verplichte onderdelen op "beheerst" of "zelfstandig".
- **Bijna klaar**: ≥ drempel (standaard 75%) van de verplichte onderdelen, of nog ≤ 2 open.
- **Vorderingenstaat**: wel onderdelen beheerst, maar nog niet bijna klaar.
- Aanvullende (niet-verplichte) onderdelen tellen mee in het totaalpercentage, niet in het advies.

De standaardsjablonen volgen de CWO-eisen uit het CWO Handboek Opleidingen 2012, toegespitst op Open Bic, Laser Pico en 16m².
Controleer de actuele CWO-eisen en pas aan in het scherm "Diploma's".

## Naam en vormgeving

De app heet Bakstag (eerder Zeilvoortgang). Opslagsleutels en databasepaden heten bewust nog `zeilvoortgang`: hernoemen zou bestaande gegevens loskoppelen.
Kleuren en vormen staan als tokens in `src/index.css`, hoeken en letters in `tailwind.config.js`. Letters: Saira (SIL Open Font License, zie `src/fonts/OFL.txt`).
