# 吉日 JiRi

_English version: [README.md](../README.md)_

JiRi (吉日, _jí rì_, "geluksdag") is een kleine webapp: je vult je naam, geboortedatum en stad in
en krijgt het huidige weer in je stad, je Chinese dierenriemteken, het element en yin of yang van
je geboortejaar en een spreuk over je dier.

**Live app:** https://angular-app-china.vercel.app<br>
**Repository:** https://github.com/Wesley-dev-tech/angular-app-china

De app is responsive en gebouwd op een container van 1200 px. Vanaf 768 px (tablet en desktop)
staat het menu in een vaste header bovenaan, op een telefoon wordt het een zwevende glazen
tabbalk onderaan. Daar kun je ook zijwaarts vegen naar de volgende of vorige tab (niet op velden,
de kalender of de suggestielijst, en zonder beweging als "minder beweging" aanstaat). Er zijn
drie pagina's:

| Pagina     | Route         | Wat                                                                                     |
| ---------- | ------------- | --------------------------------------------------------------------------------------- |
| Start      | `/`           | Korte intro, een formulier met naam, geboortedatum en stad, en een live voorbeeld       |
| Mijn geluk | `/horoscoop`  | Je resultaat als dashboard: dier, weer met klok, wijsheid, element en kracht, delen     |
| Dierenriem | `/dierenriem` | De twaalf dieren in een raster, met het gekozen dier in een kaart eronder               |

- **Start:** op desktop staan de intro en de formulierkaart naast elkaar; op gsm en tablet eerst
  de kop, dan je gegevens, dan het voorbeeld. **"Wissen"** maakt het formulier leeg en vergeet
  het bewaarde profiel.
  - **Geboortedatum:** typ hem (`dd-mm-jjjj`; de streepjes komen er vanzelf bij, en ook
    `17/01/1987` of `17.01.1987` werkt) of kies hem in de eigen **kalender**
    (`<app-date-picker>`, in `src/app/ui/date-picker/`): eerst het jaar, dan de maand, dan de dag.
    Hij werkt volledig met het toetsenbord volgens het WAI-ARIA-patroon voor een datumkiezer en is
    een Signal Forms-`FormValueControl`, dus `[formField]` werkt erop.
  - **Stad:** suggesties terwijl je typt (`<app-city-field>`, uit `/api/places`), met de
    Nederlandse namen van de Taalunie en altijd het land erbij (`Aken, Duitsland`); een stad die
    niet voorgesteld wordt, kun je gewoon zelf typen.
  - Naast het formulier staat een **live voorbeeld van je resultaat** (`<app-result-preview>`):
    het weer van nu in je stad, je dier met het element van je geboortejaar (bv. Vuur-Tijger,
    Chinees jaar 1986), en je element en kracht. Het gebruikt dezelfde API-antwoorden als Mijn
    geluk, dus voorbeeld en resultaat kloppen altijd met elkaar.

  Eronder de **twaalf dieren** van de huidige cyclus op volgorde (bv. 2020 tot 2031), elk met een
  link naar zijn pagina. De pagina vult altijd het scherm tot aan de footer: geen lege banden.
- **Mijn geluk:** een dashboard van kaarten: je dier met zijn zegel, het teken voor de pinyin,
  het element en dier van je geboortejaar (bv. Vuur-Tijger), zijn plaats in de cyclus, het
  volgende jaar van je dier, zijn vaste element en kracht, jaren en eigenschappen; het weer (ook
  de minimum en maximum van vandaag, dauwpunt en windkracht in Beaufort) met eigen geanimeerde
  SVG-weericonen en een live klok met de datum in de tijdzone van de stad; een spreuk en een
  eigenschap, elk in een eigen vak met een knop voor een nieuwe; het element van je geboortejaar
  met zijn plaats in de cyclus van de vijf elementen, en je kracht (yin of yang), telkens met de
  regel erachter; **"Delen"** bovenaan en een kaart om te delen (deelmenu van de telefoon, link
  kopiëren, WhatsApp, Facebook of LinkedIn); en **"Opnieuw"**, dat het bewaarde profiel vergeet en
  terugkeert naar een lege start.
- **Dierenriem:** elk tegeltje in het raster toont zijn jaar in de huidige cyclus met het element
  en de kracht van dat jaar (Rat 2020: Metaal, Yang); wijs je een tegel aan, dan draait het zegel
  om naar het dier. Kies een dier voor zijn vaste element, kracht, eigenschappen,
  geluksgetallen, jaren, een spreuk en een eigenschap, in een kaart vlak onder het raster. Het
  gekozen dier staat in de URL (`?dier=snake`).
- **Footer** op elke pagina: het logo, wat de naam betekent en het copyright; op een gsm als
  kaart met de inhoud gecentreerd.

Het resultaat staat volledig in de URL (`/horoscoop?name=...&birthDate=JJJJ-MM-DD&city=...`), dus je
kunt een link gewoon delen. In `localStorage` (alleen op dit toestel) bewaart de app je laatste
profiel onder `jiri.profile`, zodat het startformulier en de tab "Mijn geluk" ook na herladen je
laatste gegevens en resultaat tonen (de oude sleutel `fuxin.profile` wordt nog gelezen). "Wissen"
op de start en "Opnieuw" op Mijn geluk verwijderen dat profiel, zodat beide weer leeg zijn.

## Techniek

- **Frontend:** Angular 22 met standalone componenten, signals en Signal Forms
  (`@angular/forms/signals`), lazy geladen routes. Tests met Vitest en jsdom via `ng test`.
- **API:** Express 5 in `server/`, op Node 24 of nieuwer met native TypeScript (geen build-stap: Node
  voert de `.ts`-bestanden rechtstreeks uit). Tests met `node --test`.
- **Weer:** de [Visual Crossing Timeline API](https://www.visualcrossing.com/weather-api). De
  sleutel blijft op de server; de Angular-app kent alleen `/api/weather`. Antwoorden per stad
  worden tien minuten in het geheugen bewaard. De stad wordt eerst opgezocht bij de
  [geocoder van Open-Meteo](https://open-meteo.com/en/docs/geocoding-api) (gratis, geen sleutel
  nodig, een dag bewaard), zodat ook Nederlandse namen als Aken en Luik werken. Vindt die niets,
  dan krijgt Visual Crossing de naam zelf.
- **Huisstijl:** het coolors.co-palet
  [Sunny Beach Day](https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51), met alle vijf de
  kleuren in gebruik. Een eigen logo en favicon (een zegel met het teken 吉, "geluk",
  `public/brand/jiri-mark.svg` en `public/brand/jiri-icon-512.png`), de dieren als zegels met hun
  teken in penseelschrift, liquid glass voor de kopbalk, het menu, de zwevende tabbalk en de
  knoppen, zelf meegeleverde lettertypes (Outfit voor titels, Nunito Sans voor tekst, Noto Serif
  SC en het penseel Ma Shan Zheng voor Chinees, via `@fontsource`, dus geen verzoek naar Google) en Font
  Awesome-iconen via `@fortawesome/angular-fontawesome`. Componenten gebruiken geen vaste kleuren
  maar kleurrollen (`--primary`, `--on-primary`, `--primary-ink` enzovoort). De rollen komen uit het palet
  en zijn aangepast tot ze WCAG AA halen; `themes.spec.ts` test elk kleurpaar. Alles
  staat beschreven in de [huisstijlgids](huisstijl.md).
- **Naam:** de naam van de app staat op één plek, `src/app/brand/brand.ts` (`BRAND`). Logo,
  paginatitels, footer en deelteksten lezen hem daar.
- **Dierenriem:** het Chinese jaar wordt bepaald met de Chinese kalender van `Intl` (ICU), zodat
  iemand die in januari of februari voor Chinees Nieuwjaar geboren is het juiste dier krijgt.

## Projectstructuur

```text
.
  src/app/
    app.ts / app.html        # shell: header met menu, skip link, <main>, footer
    app.routes.ts            # /, /horoscoop, /dierenriem (lazy)
    api/                     # API-client en modellen (zelfde vormen als de server)
    brand/                   # appnaam (BRAND), logo, weericonen, dierenafbeeldingen
    profile/                 # profiel, validatie en ProfileStore (localStorage)
    start/                   # Start: intro, formulier en voorbeeld
    fortune/                 # Mijn geluk
    pwa/                     # automatische updates van de geïnstalleerde app
    share/                   # deelpaneel en deellinks
    zodiac/                  # Dierenriem
    theme/                   # huisstijl: kleurrollen uit het palet, contrast
    ui/date-picker/          # het datumveld: typen of kiezen in de kalender
    ui/city-field/           # het stadveld met suggesties (combobox)
    ui/saying-box/           # een vak met een spreuk of een eigenschap
    ui/swipe-tabs/           # vegen tussen de tabs op een gsm
  public/brand/              # jiri-mark.svg, jiri-icon-512.png
  server/
    src/
      main.ts                # lokale server (poort 3000)
      app.ts                 # Express-app met alle routes
      validate.ts            # controle van query- en routeparameters
      geocode.ts             # geocoder van Open-Meteo: stadsnaam naar coördinaten, suggesties
      place-names-nl.ts      # Nederlandse namen van landen en steden (Taalunie)
      weather.ts             # Visual Crossing
      zodiac.ts              # berekeningen dierenriem
      zodiac-data.ts         # dieren, elementen, yin/yang, spreuken
      vercel.ts              # dezelfde app als Vercel-functie
    test/                    # API-tests (node --test)
    .env.example
  proxy.conf.json            # ng serve: /api naar http://localhost:3000
```

## Aan de slag

Nodig: Node 24 of nieuwer en een (gratis) sleutel van
[Visual Crossing](https://www.visualcrossing.com/sign-up).

```bash
# 1. Afhankelijkheden voor de app en de API
npm install
npm --prefix server install

# 2. Sleutel instellen
cp server/.env.example server/.env
#    en vul VISUAL_CROSSING_API_KEY in (PORT is optioneel, standaard 3000)

# 3. In twee terminals
npm run api     # Express-API op http://localhost:3000/api
npm start       # Angular op http://localhost:4200
```

`ng serve` stuurt alles onder `/api` door naar `http://localhost:3000` (zie `proxy.conf.json`).
Zonder sleutel start de API wel, maar `/api/weather` antwoordt dan met een fout (503).

Na `npm run build` serveert de Express-server ook de gebouwde app uit `dist/china-app/browser`,
met een fallback naar `index.html` voor alle niet-API-routes.

## Scripts

| Script             | Wat                                                             |
| ------------------ | --------------------------------------------------------------- |
| `npm start`        | Angular-ontwikkelserver op poort 4200 (met API-proxy)           |
| `npm run build`    | Productiebuild naar `dist/china-app/`                           |
| `npm test`         | Unit tests van de Angular-app (Vitest): 224 tests in 25 bestanden |
| `npm run api`      | Express-API in watch-modus, leest `server/.env`                 |
| `npm run test:api` | Tests van de API (`node --test`): 96 tests                      |
| `npm run build:vercel` | Build voor Vercel in `.vercel/output` (zie onder)           |

De API-tests roepen nooit de echte Visual Crossing of Open-Meteo aan, dus ze hebben geen sleutel
en geen netwerk nodig.

## REST-API

Alle routes staan onder `/api` en zijn `GET`. Fouten hebben altijd dezelfde vorm:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "\"city\" is verplicht en heeft minstens 2 tekens nodig."
  }
}
```

| Route                        | Parameters                                                                                                      | Antwoord                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `/api`                       |                                                                                                                 | Overzicht van alle endpoints                      |
| `/api/health`                |                                                                                                                 | `{ "status": "ok" }`                              |
| `/api/weather`               | `city`: 2 tot 80 tekens, alleen letters, spaties en `, . ' -`                                                   | Huidig weer in die stad, met de minimum- en maximumtemperatuur van vandaag in de eigen tijdzone (`todayMin`, `todayMax`, °C). `city` is de stad met haar land, in de Nederlandse namen van de Taalunie (`Aken, Duitsland`, `Balen, België`, `Shanghai, China`, zie `server/src/place-names-nl.ts`) |
| `/api/places`                | `q`: de getypte tekst, hoogstens 80 tekens; korter dan 2 geeft een lege lijst                                  | Hoogstens 5 steden als suggestie tijdens het typen, Belgische en Nederlandse eerst: `{ places: [{ label, name, country, countryCode, latitude, longitude }] }`, bv. `Aken, Duitsland` voor `q=Ake` |
| `/api/zodiac`                |                                                                                                                 | De twaalf dieren                                  |
| `/api/zodiac/:animal`        | `animal`: `rat`, `ox`, `tiger`, `rabbit`, `dragon`, `snake`, `horse`, `goat`, `monkey`, `rooster`, `dog`, `pig` | Eén dier                                          |
| `/api/zodiac/:animal/saying` | zoals hierboven                                                                                                 | Willekeurige spreuk of eigenschap (niet gecachet) |
| `/api/zodiac/:animal/sayings` | zoals hierboven, plus optioneel `kind`: `quote` of `feature`                                                   | Alle spreuken, dan alle eigenschappen (of één soort); de app schudt elke soort apart, zodat geen enkele terugkomt voor ze allemaal getoond zijn |
| `/api/horoscope`             | `birthDate`: `JJJJ-MM-DD`, bestaande datum, vanaf 1900, niet in de toekomst                                     | Dier, element, yin/yang en een spreuk             |

Voorbeelden:

```bash
curl "http://localhost:3000/api/health"
curl "http://localhost:3000/api/weather?city=Antwerpen"
curl "http://localhost:3000/api/places?q=Ake"
curl "http://localhost:3000/api/zodiac"
curl "http://localhost:3000/api/zodiac/snake"
curl "http://localhost:3000/api/zodiac/snake/saying"
curl "http://localhost:3000/api/zodiac/snake/sayings?kind=quote"
curl "http://localhost:3000/api/horoscope?birthDate=1990-05-12"
```

Een ongeldige parameter geeft `400` (`VALIDATION_ERROR`), een onbekend dier of een onbekende stad
`404` (`NOT_FOUND`). Een probleem bij de weerdienst geeft `UPSTREAM_ERROR`: `503` zonder of met
een ongeldige sleutel of als de daglimiet bereikt is, anders `502`.

## Toegankelijkheid

De app moet slagen voor alle AXE-controles en voldoet aan WCAG 2.2 AA:

- een skip link "Naar de inhoud" naar `<main id="inhoud">`; wat focus krijgt, verdwijnt nooit
  onder de header of de tabbalk;
- één menu, `<nav aria-label="Hoofdmenu">`; de actieve pagina krijgt `aria-current="page"`;
- elke pagina heeft een eigen `<h1>` en een eigen paginatitel;
- Chinese tekens hebben `lang="zh-Hans"`; decoratieve tekens en iconen zijn `aria-hidden`;
- formulierfouten zijn gekoppeld aan hun veld en worden voorgelezen, en de focus is altijd
  zichtbaar;
- het stadveld volgt het WAI-ARIA-patroon voor een combobox: pijltjes door de suggesties, Enter
  om te kiezen, Escape om te sluiten, en het aantal suggesties wordt voorgelezen;
- de datumkiezer volgt het WAI-ARIA-patroon: pijltjes, Page Up/Down, Home/End, Enter en Escape,
  en bij het sluiten gaat de focus terug naar de knop;
- kleurcontrast haalt minstens AA (elk kleurpaar is gemeten en getest, zie de
  [huisstijlgids](huisstijl.md));
- axe-core (WCAG 2.2 AA en best practices) vindt 0 overtredingen op `/`, `/horoscoop`,
  en `/dierenriem`, van telefoon (280 px) tot breed scherm;
- niets scrolt zijwaarts, tot 280 px breed;
- animaties stoppen als het systeem om minder beweging vraagt.

## PWA

JiRi is een installeerbare Progressive Web App, op desktop (Chrome, Edge: het installatie-icoon
in de adresbalk) en op mobiel (Android: _App installeren_; iOS Safari: _Deel_ en dan _Zet op
beginscherm_).

- **Manifest**: [`public/site.webmanifest`](../public/site.webmanifest) met de naam, de kleuren
  van de huisstijl (`#fcf8ed` als achtergrond- en themakleur), de zegel-iconen (`icon-192.png`,
  `icon-512.png` en een `icon-maskable-512.png` die tot in de randen gevuld is voor de ronde en
  afgeronde maskers van Android) en snelkoppelingen naar _Dierenriem_ en _Start_.
- **Service worker**: `@angular/service-worker` van Angular, ingesteld in
  [`ngsw-config.json`](../ngsw-config.json) en geregistreerd in `app.config.ts`. Hij draait alleen
  in productiebuilds, `ng serve` blijft gewoon.
  - De app-shell (HTML, JS, CSS, het manifest en de Latijnse delen van de eigen lettertypes)
    wordt vooraf geladen, zodat de app ook offline opent. Afbeeldingen en de Chinese delen van de
    lettertypes worden bewaard zodra ze voor het eerst nodig zijn.
  - `/api/weather` gebruikt _freshness_: eerst het netwerk (5 s wachten), offline het bewaarde
    antwoord, hoogstens een uur oud. Elke andere `/api`-aanroep: hetzelfde, hoogstens 7 dagen.
- **Updates**: de Vercel-build stuurt `ngsw-worker.js`, `ngsw.json`, `safety-worker.js`,
  `index.html` en `site.webmanifest` mee met `Cache-Control: no-cache`, zodat de browser altijd
  bij de server naar de nieuwste versie vraagt.

**Automatische updates van de geïnstalleerde app.** Na een deploy hoef je JiRi nooit opnieuw te
installeren. [`src/app/pwa/app-updates.ts`](../src/app/pwa/app-updates.ts) vraagt de service
worker om een nieuwe versie bij het starten, telkens als de app weer op de voorgrond komt, als het
toestel weer online is en elke 15 minuten zolang de app open staat. Een binnengehaalde versie
neemt de app zelf in gebruik, op een moment dat niets kost: meteen als ze binnen 3 seconden na de
start klaar is (voor je iets gedaan hebt), anders zodra de app naar de achtergrond gaat of bij de
volgende tik op een tab of link (die pagina laadt dan met de nieuwe versie). Tekst die je typte
maar nog niet verstuurde, gaat door een update nooit verloren, en het bewaarde profiel blijft
staan. Het manifest houdt een vaste `id` (`/`), zodat het icoon op je beginscherm dezelfde app
blijft.

Lokaal proberen: `ng build`, en serveer daarna `dist/china-app/browser` met een statische server
die terugvalt op `index.html` (een service worker heeft `localhost` of HTTPS nodig).

## Deployen naar Vercel

De app (Angular) en de API (Express) draaien samen op één Vercel-project: de Angular-bestanden als statische site, de API als één Vercel Function onder `/api`.

**Eenmalig instellen**

1. Importeer de repository in Vercel (_Add New_ en dan _Project_). Laat _Framework Preset_ op **Other** staan; `vercel.json` regelt de rest.
2. De eigenaar zet zelf in het Vercel-dashboard, bij _Project Settings_ onder _Environment Variables_, de variabele **`VISUAL_CROSSING_API_KEY`** (de eigen sleutel van Visual Crossing), voor Production én Preview. De sleutel komt nooit in de repository of in `vercel.json`. Zonder sleutel werkt alles behalve het weer.
3. Deploy daarna opnieuw (_Deployments_, dan _Redeploy_ bij de laatste deploy, of `vercel --prod`): een nieuwe of gewijzigde omgevingsvariabele geldt pas voor deploys die erna gemaakt worden. Elke push naar `main` geeft daarna een nieuwe productie-deploy, elke andere branch een preview.

**Wat de build doet** (`npm run build:vercel`, zie `scripts/vercel-build.mjs`)

- installeert de pakketten van de app én van `server/` (`npm ci` en `npm ci --prefix server --omit=dev`);
- bouwt de Angular-app (`ng build`);
- bundelt de API (`server/src/vercel.ts` + Express) met esbuild tot één bestand;
- schrijft alles in `.vercel/output` (Vercels Build Output API): statische bestanden, de functie en de routering. `/api/...` gaat naar de functie, elk ander pad zonder bestand (bv. `/horoscoop`) naar `index.html`, zodat de Angular-router het overneemt.

Je kunt de build lokaal nabootsen met `npm run build:vercel` (of `node scripts/vercel-build.mjs --skip-ng` om alleen de API opnieuw te bundelen). Het resultaat staat in `.vercel/output` en wordt niet ingecheckt.

Het weer van een stad wordt tien minuten in Vercels CDN bewaard, de lijst met dieren een dag; een nieuwe deploy leegt die cache.
