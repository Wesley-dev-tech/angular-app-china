# 福信 FuXin

_English version: [README.md](../README.md)_

FuXin (福信, _fú xìn_, "geluksbericht") is een kleine webapp: je vult je naam, geboortedatum en
stad in en krijgt het huidige weer in je stad, je Chinese dierenriemteken, het element en yin of
yang van je geboortejaar en een spreuk over je dier.

De app heeft drie pagina's, bereikbaar via de tabbalk onderaan:

| Pagina     | Route         | Wat                                                       |
| ---------- | ------------- | --------------------------------------------------------- |
| Start      | `/`           | Formulier met naam, geboortedatum en stad                 |
| Mijn lot   | `/horoscoop`  | Je resultaat: weer, dier, element, yin/yang en een spreuk |
| Dierenriem | `/dierenriem` | De twaalf dieren van de Chinese dierenriem                |

Het resultaat staat volledig in de URL (`/horoscoop?name=…&birthDate=JJJJ-MM-DD&city=…`), dus je
kunt een link gewoon delen. Het laatste profiel wordt in `localStorage` bewaard (sleutel
`fuxin.profile`, alleen op dit toestel), zodat de tab "Mijn lot" terug naar je laatste resultaat
gaat.

## Techniek

- **Frontend:** Angular 22 met standalone componenten, signals en Signal Forms
  (`@angular/forms/signals`), lazy geladen routes. Tests met Vitest en jsdom via `ng test`.
- **API:** Express 5 in `server/`, op Node ≥ 24 met native TypeScript (geen build-stap: Node
  voert de `.ts`-bestanden rechtstreeks uit). Tests met `node --test`.
- **Weer:** de [Visual Crossing Timeline API](https://www.visualcrossing.com/weather-api). De
  sleutel blijft op de server; de Angular-app kent alleen `/api/weather`. Antwoorden per stad
  worden tien minuten in het geheugen bewaard.
- **Huisstijl "Lak & Goud":** een eigen logo en favicon (een lakrood zegel met een gouden
  geluksmunt), een palet van [coolors.co](https://coolors.co/1c1917-a4161a-e0a526-1f6f5c-fbf6ee),
  zelf meegeleverde lettertypes (Plus Jakarta Sans, Noto Serif SC, Ma Shan Zheng, via `@fontsource`) en Font Awesome-iconen via
  `@fortawesome/angular-fontawesome`. Alles staat beschreven in de [huisstijlgids](huisstijl.md).
- **Dierenriem:** het Chinese jaar wordt bepaald met de Chinese kalender van `Intl` (ICU), zodat
  iemand die in januari of februari voor Chinees Nieuwjaar geboren is het juiste dier krijgt.

## Projectstructuur

```text
.
├── src/app/
│   ├── app.ts / app.html      # shell: header, skip link, <main>, footer, tabbalk
│   ├── app.routes.ts          # /, /horoscoop, /dierenriem (lazy)
│   ├── api/                   # API-client en modellen (zelfde vormen als de server)
│   ├── brand/                 # iconen en dierenafbeeldingen
│   ├── profile/               # profiel, validatie en ProfileStore (localStorage)
│   ├── start/                 # startpagina met het formulier
│   ├── fortune/               # Mijn lot
│   └── zodiac/                # Dierenriem
├── server/
│   ├── src/
│   │   ├── main.ts            # lokale server (poort 3000)
│   │   ├── app.ts             # Express-app met alle routes
│   │   ├── validate.ts        # controle van query- en routeparameters
│   │   ├── weather.ts         # Visual Crossing
│   │   ├── zodiac.ts          # berekeningen dierenriem
│   │   ├── zodiac-data.ts     # dieren, elementen, yin/yang, spreuken
│   │   └── vercel.ts          # dezelfde app als Vercel-functie
│   ├── test/                  # API-tests (node --test)
│   └── .env.example
└── proxy.conf.json            # ng serve: /api → http://localhost:3000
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

| Script             | Wat                                                   |
| ------------------ | ----------------------------------------------------- |
| `npm start`        | Angular-ontwikkelserver op poort 4200 (met API-proxy) |
| `npm run build`    | Productiebuild naar `dist/china-app/`                 |
| `npm test`         | Unit tests van de Angular-app (Vitest)                |
| `npm run api`      | Express-API in watch-modus, leest `server/.env`       |
| `npm run test:api` | Tests van de API (`node --test`)                      |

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
| `/api`                       | –                                                                                                               | Overzicht van alle endpoints                      |
| `/api/health`                | –                                                                                                               | `{ "status": "ok" }`                              |
| `/api/weather`               | `city`: 2–80 tekens, alleen letters, spaties en `, . ' -`                                                       | Huidig weer in die stad                           |
| `/api/zodiac`                | –                                                                                                               | De twaalf dieren                                  |
| `/api/zodiac/:animal`        | `animal`: `rat`, `ox`, `tiger`, `rabbit`, `dragon`, `snake`, `horse`, `goat`, `monkey`, `rooster`, `dog`, `pig` | Eén dier                                          |
| `/api/zodiac/:animal/saying` | zoals hierboven                                                                                                 | Willekeurige spreuk of eigenschap (niet gecachet) |
| `/api/horoscope`             | `birthDate`: `JJJJ-MM-DD`, bestaande datum, vanaf 1900, niet in de toekomst                                     | Dier, element, yin/yang en een spreuk             |

Voorbeelden:

```bash
curl "http://localhost:3000/api/health"
curl "http://localhost:3000/api/weather?city=Antwerpen"
curl "http://localhost:3000/api/zodiac"
curl "http://localhost:3000/api/zodiac/snake"
curl "http://localhost:3000/api/zodiac/snake/saying"
curl "http://localhost:3000/api/horoscope?birthDate=1990-05-12"
```

Een ongeldige parameter geeft `400` (`VALIDATION_ERROR`), een onbekend dier of een onbekende stad
`404` (`NOT_FOUND`). Een probleem bij de weerdienst geeft `UPSTREAM_ERROR`: `503` zonder of met
een ongeldige sleutel of als de daglimiet bereikt is, anders `502`.

## Toegankelijkheid

De app moet slagen voor alle AXE-controles en voldoet aan WCAG 2.1 AA:

- een skip link "Naar de inhoud" naar `<main id="inhoud">`;
- de tabbalk is een `<nav aria-label="Hoofdmenu">`, de actieve tab krijgt `aria-current="page"`;
- elke pagina heeft een eigen `<h1>` en een eigen paginatitel;
- Chinese tekens hebben `lang="zh-Hans"`; decoratieve tekens en iconen zijn `aria-hidden`;
- formulierfouten zijn gekoppeld aan hun veld, kleurcontrast haalt minstens AA (elk kleurpaar is
  gemeten, zie de [huisstijlgids](huisstijl.md)) en de focus is altijd zichtbaar;
- elke pagina slaagt voor axe-core (WCAG 2.2 AA en best practices) met 0 overtredingen.

## Deployen naar Vercel

De app (Angular) en de API (Express) draaien samen op één Vercel-project: de Angular-bestanden als statische site, de API als één Vercel Function onder `/api`.

**Eenmalig instellen**

1. Importeer de repository in Vercel (_Add New → Project_). Laat _Framework Preset_ op **Other** staan; `vercel.json` regelt de rest.
2. Voeg bij _Settings → Environment Variables_ de variabele **`VISUAL_CROSSING_API_KEY`** toe (je sleutel van Visual Crossing), voor Production én Preview. Zonder sleutel werkt alles behalve het weer.
3. Deploy. Elke push naar `main` geeft daarna een nieuwe productie-deploy, elke andere branch een preview.

**Wat de build doet** (`npm run build:vercel`, zie `scripts/vercel-build.mjs`)

- installeert de pakketten van de app én van `server/` (`npm ci` en `npm ci --prefix server --omit=dev`);
- bouwt de Angular-app (`ng build`);
- bundelt de API (`server/src/vercel.ts` + Express) met esbuild tot één bestand;
- schrijft alles in `.vercel/output` (Vercels Build Output API): statische bestanden, de functie en de routering. `/api/...` gaat naar de functie, elk ander pad zonder bestand (bv. `/horoscoop`, `/dierenriem`) naar `index.html`, zodat de Angular-router het overneemt.

Je kunt de build lokaal nabootsen met `npm run build:vercel` (of `node scripts/vercel-build.mjs --skip-ng` om alleen de API opnieuw te bundelen). Het resultaat staat in `.vercel/output` en wordt niet ingecheckt.

Het weer van een stad wordt tien minuten in Vercels CDN bewaard, de lijst met dieren een dag; een nieuwe deploy leegt die cache.
