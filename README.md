# 吉日 JiRi

> Your weather and Chinese horoscope, for a lucky day

JiRi (吉日, _jí rì_, "lucky day") is a small Dutch-language web app. You enter your name, birth
date and city and get the weather in your city right now, your Chinese zodiac animal, the element
and the force (yin or yang) of your birthday, and a saying about your animal. The frontend is
built with **Angular 22** using **signals only** (no RxJS in the app code) and talks to its own
**Express REST API**, which sits in front of the
[Visual Crossing weather API](https://www.visualcrossing.com/weather-api).

_Nederlandstalige versie: [docs/README.nl.md](docs/README.nl.md)_

> Screenshots will be added here (Start, Mijn geluk, Dierenriem).

**Live app:** https://angular-app-china.vercel.app<br>
**Repository:** https://github.com/Wesley-dev-tech/angular-app-china

## User story

> As a user I want to enter my name, birth date and city so that I can get personalised
> weather and fortune.

## Features

The layout is responsive and built on a 1200 px container. From 768 px wide (tablet and desktop)
the menu sits in a sticky header; on phones it becomes a floating glass tab bar at the bottom, and
you can swipe sideways to the next or previous tab (not on fields, the calendar or the suggestion
list, and without motion when "reduce motion" is on).

- **Start** (`/`): a short intro next to a form card on desktop; on phones and tablets the
  heading first, then your details, then the preview. Three fields (name, birth date, city) and a
  GO button. Signal Forms with Dutch error messages; after a failed GO the focus moves to the first
  field to fix. Your last details are filled in again when you come back, and **"Wissen"** (clear)
  empties the form and forgets the saved profile.
  - **Birth date**: type it (`dd-mm-jjjj`; the dashes are put in while you type, and `17/01/1987`
    or `17.01.1987` work too) or pick it in our own **calendar** (`<app-date-picker>`): a year, a
    month, then a day, fully usable with the keyboard (WAI-ARIA date picker pattern).
  - **City**: suggestions while you type (`<app-city-field>`, from `/api/places`), with the Dutch
    names of the Taalunie and always the country (`Aken, Duitsland`); a city that is not
    suggested can still be typed freely.
  - Next to the form, a **live preview of your result** (`<app-result-preview>`): the weather now
    in your city, your animal with the element of your birth year (e.g. Vuur-Tijger, Chinese year
    1986), and your element and force. It uses the same API answers as Mijn geluk, so the preview
    and the result always agree.

  Below, the **twelve animals** of the current cycle in order (e.g. 2020 to 2031), each a link to
  its page. The page always fills the screen up to the footer: no empty bands.
- **Mijn geluk** (`/horoscoop`), your result as a dashboard of cards:
  - "Welkom &lt;name&gt;" with your age, and your **Chinese animal** with its seal, its character
    before the pinyin, the element and animal of your birth year (e.g. Vuur-Tijger), its place in
    the cycle, the next year of your animal, its fixed element and force, its years and traits.
    Born in January or February before Chinese New Year? Then you get the animal of the year
    before;
  - the **current weather**: temperature, feels like, the low and high of today, humidity, dew
    point, wind and wind force (Beaufort), and our own **animated weather icon** (sun, clear night,
    partly cloudy by day and night, cloudy, rain, snow, fog, wind, storm) that stands still when
    "reduce motion" is on. With it a **live clock** and the date in the time zone of the city;
  - a random **quote** and a random **characteristic** of your animal, each in its own box with a
    button for a new one;
  - the **element** (wood, fire, earth, metal, water) of your birth year, with its place in the
    cycle of the five elements, and its **force** (yin or yang), each with the rule behind it;
  - **"Delen"** (share) at the top and a **share** card, and **"Opnieuw"** (again), which forgets
    the saved profile and goes back to an empty start.
- **Shareable link**: everything is in the URL
  (`/horoscoop?name=...&birthDate=YYYY-MM-DD&city=...`), so a link opens the same result. Share it
  with the phone's own share sheet (Web Share API), copy it, or send it straight to WhatsApp,
  Facebook or LinkedIn.
- **Dierenriem** (`/dierenriem`): a grid of the twelve animals, each tile with its year in the
  current cycle and the element and force of that year (Rat 2020: Metal, Yang). Pointing at a
  tile turns its seal over to show the animal. Pick one to see its fixed element, force, traits,
  lucky numbers, years, a quote and a characteristic, in a card right below the grid. The chosen
  animal is in the URL (`?dier=snake`).
- **Footer** on every page: the logo, what the name means and the copyright; on phones a card
  with its content centred.
- **Own house style** on the coolors.co palette
  [Sunny Beach Day](https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51), all five colours in
  use: a seal with the character 吉 ("luck") as logo and favicon, the zodiac animals as seals with
  their brush character, liquid glass for the header, menu, floating tab bar and buttons, colour
  roles instead of fixed colours (measured for WCAG AA), self-hosted fonts (Outfit for
  headings, Nunito Sans for text, Noto Serif SC and the Ma Shan Zheng brush for Chinese, no
  request to Google) and Font Awesome icons. Everything is documented in the
  [brand guide](docs/huisstijl.md).
- Fully **Dutch UI** (`nl-BE` formatting for dates and times).

## Tech stack

| Layer    | Technology                                                                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Angular 22: standalone components, signals, Signal Forms (`@angular/forms/signals`), lazy-loaded routes                                                          |
| Design   | Colour roles in CSS custom properties (house style Sunny Beach Day); self-hosted fonts via `@fontsource`, Font Awesome (`@fortawesome/angular-fontawesome`), `NgOptimizedImage` |
| Testing  | Vitest + jsdom (Angular), `node:test` (API), axe-core for AXE checks                                                                                             |
| Backend  | Node.js 24+ running TypeScript natively (no build step), Express 5                                                                                               |
| Data     | [Visual Crossing](https://www.visualcrossing.com) for the weather; the zodiac data (in Dutch) is our own                                                         |
| Hosting  | Vercel: the app as static files, the API as one function (Build Output API, bundled with esbuild)                                                                |
| Tooling  | TypeScript 6, Prettier                                                                                                                                           |

## Signals, no RxJS

All state and all asynchronous data in the frontend go through Angular signals:

| Need                                   | API used                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| State                                  | `signal`, `computed`                                                              |
| Fetching data                          | `resource()` with `fetch` and its `AbortSignal`, so stale requests are cancelled  |
| Query params (name, birth date, city)  | `input()` via `withComponentInputBinding()`                                       |
| The form                               | Signal Forms: `form()`, `validate()`, `maxLength()`, `submit()` and `[formField]` |
| The date picker                        | a Signal Forms `FormValueControl` with `model()`, so `[formField]` works on it    |
| "New quote", reset for a new horoscope | `linkedSignal`                                                                    |
| The ticking clock                      | a `signal` set every whole second, cleaned up with `DestroyRef`                   |
| Services                               | `@Service()` (Angular 22) and `inject()`                                          |
| Templates                              | built-in control flow only: `@if`, `@for`, `@switch`, `@let`                      |

There is no `import ... from 'rxjs'`, `subscribe`, `HttpClient` or `NgModule` in the app code.
`rxjs` is still listed in `package.json` only because Angular itself depends on it.

## Architecture

```
Browser
  Angular app (signals, resource + fetch)
    |  /api/*   (same origin; `ng serve` proxies to :3000 in development)
    v
  Express API (Node 24)
    + Open-Meteo        city name to coordinates, Dutch names, no key   (in-memory cache, 1 day)
    + Visual Crossing   current weather per city   (in-memory cache, 10 min)
    + zodiac-data.ts    animals, elements, yin/yang, sayings
```

Why an API in between instead of calling Visual Crossing from the browser?

- **The API key stays on the server** (`server/.env`, not in git). The browser never sees it.
- **Our own response shape**: one `kind` per kind of weather the app can draw, with a Dutch and
  a Chinese label, instead of Visual Crossing's icon names.
- **Fewer requests**: the weather of a city is cached for ten minutes, which helps with the free
  tier's 1,000 records a day.
- **The zodiac is computed once, in one place**: the year of the Chinese calendar comes from
  `Intl` (ICU), so someone born before Chinese New Year gets the right animal.

The browser keeps one thing in `localStorage`, on this device only: your last details
(`jiri.profile`; the old key `fuxin.profile` is still read). The start form and the "Mijn geluk"
tab always follow them, after a reload too. "Wissen" on the start and "Opnieuw" on Mijn geluk
remove them, so both are empty again.

## Project structure

```text
.
  src/app/
    app.ts / app.html        # shell: header with menu, skip link, <main>, footer
    app.routes.ts            # /, /horoscoop, /dierenriem (lazy)
    api/                     # API client and models (same shapes as the server)
    brand/                   # app name (BRAND), logo, animated weather icon, animal picture
    profile/                 # profile, validation and ProfileStore (localStorage)
    start/                   # Start: intro, form and preview
    fortune/                 # Mijn geluk: animal, weather and clock, wisdom, element and force
    pwa/                     # automatic updates of the installed app
    share/                   # share panel and share links
    zodiac/                  # Dierenriem: the twelve animals and the detail panel
    theme/                   # house style: colour roles from the palette, contrast
    ui/date-picker/          # the birth date field: type it or pick it in the calendar
    ui/city-field/           # the city field with suggestions (combobox)
    ui/saying-box/           # a box with a quote or a characteristic
    ui/swipe-tabs/           # swipe between the tabs on phones
  public/brand/              # jiri-mark.svg, jiri-icon-512.png
  server/
    src/
      main.ts                # local server (port 3000)
      app.ts                 # Express app with all routes
      validate.ts            # checks of query and route parameters
      geocode.ts             # Open-Meteo geocoder: city name to coordinates, suggestions
      place-names-nl.ts      # Dutch names of countries and cities (Taalunie)
      weather.ts             # Visual Crossing
      zodiac.ts              # zodiac calculations
      zodiac-data.ts         # animals, elements, yin/yang, sayings
      vercel.ts              # the same app as a Vercel function
    test/                    # API tests (node:test)
    .env.example
  docs/                      # Dutch README and the brand guide (huisstijl.md)
  scripts/vercel-build.mjs   # build for Vercel (Build Output API)
  vercel.json
  proxy.conf.json            # ng serve: /api to http://localhost:3000
```

The app name lives in one place, `src/app/brand/brand.ts` (`BRAND`): the logo, page titles, footer
and share texts all read it.

## Getting started

**Prerequisites:** Node.js 24 or newer (the server runs TypeScript directly with Node) and a
free [Visual Crossing](https://www.visualcrossing.com/sign-up) key.

```bash
# 1. Install dependencies (frontend and server)
npm install
npm --prefix server install

# 2. Configure the API key
cp server/.env.example server/.env
#    VISUAL_CROSSING_API_KEY   required for the weather
#    PORT                      optional, default 3000

# 3. Run (two terminals)
npm run api     # REST API on http://localhost:3000/api
npm start       # Angular on http://localhost:4200 (proxies /api to port 3000)
```

Then open <http://localhost:4200>. Without a key the API still starts, but `/api/weather`
answers with an error (`503`); everything else works.

**Production:** run `npm run build`, then `npm --prefix server start`. The Express server
serves both the API and the built app (with an SPA fallback) on one port.

## Scripts

| Script                 | What                                                 |
| ---------------------- | ---------------------------------------------------- |
| `npm start`            | Angular dev server on port 4200 (with the API proxy) |
| `npm run build`        | Production build to `dist/china-app/`                |
| `npm test`             | Angular unit tests (Vitest)                          |
| `npm run api`          | Express API in watch mode, reads `server/.env`       |
| `npm run test:api`     | API tests (`node:test`)                              |
| `npm run build:vercel` | Build for Vercel into `.vercel/output` (see below)   |

## Tests

```bash
npm test          # Angular unit tests (Vitest): 224 tests in 25 files
npm run test:api  # API tests (node:test) against a fake weather service and geocoder: 96 tests
```

The Angular tests include a check of every colour pair of the house style (`themes.spec.ts`),
so a colour change cannot break the contrast. The API tests never call the real Visual Crossing
or Open-Meteo, so they need no key and no network.

## REST API

All routes are `GET` under `/api` and answer with JSON. Errors always have the shape
`{ "error": { "code": "...", "message": "..." } }` (messages are in Dutch).

| Path                         | Parameters                                                                                                      | Response                                        |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `/api`                       |                                                                                                                 | `200` Overview of all endpoints                 |
| `/api/health`                |                                                                                                                 | `200` `{ "status": "ok" }`                      |
| `/api/weather`               | `city`: 2 to 80 characters, letters, spaces and `, . ' -` only                                                  | Current weather in that city, with the low and high of today in its own time zone (`todayMin`, `todayMax`, °C). The city is looked up first with the [Open-Meteo geocoder](https://open-meteo.com/en/docs/geocoding-api) (no key needed), so Dutch names such as Aken or Luik work too; `city` is the city and its country with the Dutch names of the Taalunie (`Aken, Duitsland`, `Balen, België`, `Shanghai, China`, see `server/src/place-names-nl.ts`) |
| `/api/places`                | `q`: the typed text, at most 80 characters; shorter than 2 gives an empty list                                 | At most 5 cities for suggestions while typing, Belgian and Dutch towns first: `{ places: [{ label, name, country, countryCode, latitude, longitude }] }`, e.g. `Aken, Duitsland` for `q=Ake` |
| `/api/zodiac`                |                                                                                                                 | The twelve animals                              |
| `/api/zodiac/:animal`        | `animal`: `rat`, `ox`, `tiger`, `rabbit`, `dragon`, `snake`, `horse`, `goat`, `monkey`, `rooster`, `dog`, `pig` | One animal                                      |
| `/api/zodiac/:animal/saying` | as above                                                                                                        | A random quote or characteristic (never cached) |
| `/api/zodiac/:animal/sayings` | as above, plus optional `kind`: `quote` or `feature`                                                           | Every quote, then every characteristic (or one kind only); the app shuffles each kind so none repeats before all were shown |
| `/api/horoscope`             | `birthDate`: `YYYY-MM-DD`, a real date, from 1900, not in the future                                            | Animal, element, yin/yang and a saying          |

Examples:

```bash
curl "http://localhost:3000/api/weather?city=Balen"
curl "http://localhost:3000/api/places?q=Ake"
curl "http://localhost:3000/api/zodiac/snake"
curl "http://localhost:3000/api/zodiac/snake/saying"
curl "http://localhost:3000/api/zodiac/snake/sayings?kind=quote"
curl "http://localhost:3000/api/horoscope?birthDate=1990-05-12"
```

An invalid parameter gives `400` (`VALIDATION_ERROR`), an unknown animal or city `404`
(`NOT_FOUND`). A problem with the weather service gives `UPSTREAM_ERROR`: `503` without a key,
with an invalid key or when the daily limit is reached, `502` otherwise.

## Accessibility

Built to pass the AXE checks and WCAG 2.2 AA:

- a "Naar de inhoud" skip link to `<main>`; focused items are never hidden behind the sticky
  header or the tab bar (`scroll-padding`);
- one menu, `<nav aria-label="Hoofdmenu">`; the active page gets `aria-current="page"`;
- every page has its own `<h1>` and page title;
- Chinese characters have `lang="zh-Hans"`; decorative characters and icons are `aria-hidden`;
- form errors are linked to their field (`aria-describedby`, `aria-invalid`) and announced;
- the city field follows the WAI-ARIA combobox pattern: arrow keys through the suggestions, Enter
  to choose, Escape to close, and the number of suggestions is announced;
- the date picker follows the WAI-ARIA date picker dialog pattern: arrow keys, Page Up/Down,
  Home/End, Enter and Escape, with focus back on the button when it closes;
- colour contrast is at least AA. Colours that carry text are adjusted
  until they reach 4.5:1, borders of form fields 3:1, and a unit test checks every pair (see the
  [brand guide](docs/huisstijl.md));
- axe-core (WCAG 2.2 AA + best practices) finds 0 violations on `/`, `/horoscoop`,
  and `/dierenriem`, from phone (280 px) to wide desktop sizes;
- nothing scrolls sideways, down to 280 px wide;
- animations stop when the system asks for reduced motion.

## PWA

JiRi is an installable Progressive Web App, on desktop (Chrome, Edge: the install icon in the
address bar) and on mobile (Android: _Install app_; iOS Safari: _Share_, then _Add to Home Screen_).

- **Manifest**: [`public/site.webmanifest`](public/site.webmanifest) with the name, the house
  style colours (`#fcf8ed` background and theme colour), the seal icons (`icon-192.png`,
  `icon-512.png` and a full-bleed `icon-maskable-512.png` for Android's round and squircle masks)
  and shortcuts to _Dierenriem_ and _Start_.
- **Service worker**: Angular's `@angular/service-worker`, configured in
  [`ngsw-config.json`](ngsw-config.json) and registered in `app.config.ts`. It only runs in
  production builds, so `ng serve` stays plain.
  - The app shell (HTML, JS, CSS, manifest and the Latin subsets of the self-hosted fonts) is
    prefetched, so the app opens offline. Images and the Chinese font subsets are cached the
    first time they are used.
  - `/api/weather` uses _freshness_: the network first (5 s timeout), the cached answer when
    offline, for at most one hour. Every other `/api` call: the same, for at most 7 days.
- **Updates**: the Vercel build sends `ngsw-worker.js`, `ngsw.json`, `safety-worker.js`,
  `index.html` and `site.webmanifest` with `Cache-Control: no-cache`, so the browser always asks
  the server for the newest version.

**Automatic updates of the installed app.** You never need to reinstall JiRi after a deploy.
[`src/app/pwa/app-updates.ts`](src/app/pwa/app-updates.ts) asks the service worker for a new
version when the app starts, every time it comes back to the foreground, when the device is
online again and every 15 minutes while it is open. A downloaded version is switched to on its
own, at a moment that costs nothing: right away when it is ready within 3 seconds after the start
(before you did anything), otherwise when the app goes to the background or at the next tap on a
tab or link (that page then loads with the new version). Text you typed but did not send yet is
never thrown away by an update, and the saved profile stays. The manifest keeps a fixed `id`
(`/`), so the home screen icon stays the same app.

Try it locally: `ng build`, then serve `dist/china-app/browser` with any static server that
falls back to `index.html` (a service worker needs `localhost` or HTTPS).

## Deploying to Vercel

The app (Angular) and the API (Express) run together in one Vercel project: the Angular files as
a static site, the API as one Vercel Function under `/api`.

**One-time setup**

1. Import the repository in Vercel (_Add New_, then _Project_), or run `vercel` in this folder. Leave
   the framework preset on **Other**; `vercel.json` does the rest.
2. The owner sets the environment variable **`VISUAL_CROSSING_API_KEY`** in the Vercel dashboard
   (_Project Settings_, then _Environment Variables_), for Production and Preview, with their own
   key from Visual Crossing. The key never goes into the repository or into `vercel.json`.
   Without it, everything but the weather works.
3. Redeploy (_Deployments_, then _Redeploy_ on the latest deploy, or `vercel --prod`): a new or
   changed environment variable only counts for deploys made after it was set. When the project
   is connected to the GitHub repository, every push to `main` gives a new production deploy.

**What the build does** (`npm run build:vercel`, see
[`scripts/vercel-build.mjs`](scripts/vercel-build.mjs))

- installs the packages of the app and of `server/`;
- builds the Angular app (`ng build`);
- bundles the API (`server/src/vercel.ts` + Express) into one file with esbuild;
- writes everything to `.vercel/output` (Vercel's Build Output API): static files, the function
  and the routing. `/api/...` goes to the function; any other path without a file (e.g.
  `/horoscoop`) goes to `index.html`, so the Angular router takes over.

The weather of a city is kept in Vercel's CDN for ten minutes and the list of animals for a day;
a new deploy clears that cache.

## Credits

Weather data by [Visual Crossing](https://www.visualcrossing.com), place names by
[Open-Meteo](https://open-meteo.com) (CC BY 4.0). Colour palettes from
[coolors.co](https://coolors.co). Designed and built by Wesley Bogaerts as a SyntraPXL assignment.
