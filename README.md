# 吉日 JiRi

Your weather and Chinese horoscope, for a lucky day. JiRi (吉日, _jí rì_, "lucky day") is a small installable web app (PWA): enter your name, birth date and city and you get the weather in your city right now, your Chinese zodiac animal, the element and the force (yin or yang) of your birth year, and a saying about your animal. It is built in Angular 22 with signals only (no RxJS). The app consumes its own REST API in Node and Express, and that API in turn consumes two external APIs: the [Visual Crossing weather API](https://www.visualcrossing.com/weather-api) for the weather and the [Open-Meteo geocoder](https://open-meteo.com/en/docs/geocoding-api) to find a city by its name.

The assignment started from one user story: "As a user I want to enter my name, birth date and city so that I can get personalised weather and fortune."

The interface is in Dutch (nl-BE).

**[Open the live app](https://angular-app-china.vercel.app)**

## What's in the app

- **Start:** three fields (name, birth date and city) and a GO button, with error messages in Dutch. Type the birth date or pick it in the calendar. The city field gives suggestions while you type, with Dutch names and always the country (`Aken, Duitsland`). Next to the form sits a live preview of your result, and below it the twelve animals of the current cycle.
- **Mijn geluk (My luck):** your result as a dashboard of cards. Your animal with its seal, element and force, the weather now with an animated weather icon and a live clock in the time zone of the city, a random quote and a characteristic of your animal, and the element and yin or yang of your birth year with the rule behind it. Born in January or February, before Chinese New Year? Then you get the animal of the year before.
- **Dierenriem (Zodiac):** the twelve animals in a grid, each with its year in the current cycle. Pick one to see its element, force, traits, lucky numbers, years, a quote and a characteristic.
- **Share:** everything is in the link (`/horoscoop?name=...&birthDate=YYYY-MM-DD&city=...`), so a link opens the same result. Share it with the share sheet of the phone, or send it straight to Messenger, WhatsApp, Facebook or LinkedIn. Messenger opens the app on a phone; on a computer it opens Facebook's send dialog with the link filled in.
- **Saved profile:** your last details are filled in again when you come back. _Wissen_ on Start and _Opnieuw_ on Mijn geluk forget them.
- **Phone and desktop:** from 768 px the menu sits in a sticky header. On a phone it is a floating glass tab bar at the bottom, and you swipe sideways from tab to tab.
- **Installable:** add it to the home screen of an iPhone or Android phone, or install it on desktop, and it opens like an app. An installed app updates itself after every deploy, without throwing away what you typed.

JiRi is responsive and has its own house style, see [docs/huisstijl.md](docs/huisstijl.md). The colour palette comes from [Coolors](https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51): charcoal, Persian green, saffron, sandy brown and burnt sienna, and all five are in use.

## Built with

- [Angular 22](https://angular.dev/) with signals only, standalone components, Signal Forms and the new control flow
- [Node](https://nodejs.org/) 24+ and [Express 5](https://expressjs.com/) for the REST API, in TypeScript that Node runs directly
- [Visual Crossing](https://www.visualcrossing.com) for the weather
- [Open-Meteo](https://open-meteo.com) to find cities (no key needed)
- Its own zodiac data in Dutch: animals, elements, yin and yang, and sayings
- [Font Awesome](https://fontawesome.com) Free icons, plus its own animated weather icons (SVG)
- Outfit, Nunito Sans, Noto Serif SC and Ma Shan Zheng, hosted with the app via [Fontsource](https://fontsource.org) (no request to Google)
- Colour palette from [Coolors](https://coolors.co)
- Angular service worker for the PWA
- [Vitest](https://vitest.dev/) for the app, the Node test runner for the API and [axe-core](https://github.com/dequelabs/axe-core) for the accessibility checks
- [Vercel](https://vercel.com/) for hosting, with esbuild to bundle the API

## Getting started

You need **Node 24 or newer** (the server runs TypeScript directly with Node).

```bash
git clone https://github.com/Wesley-dev-tech/angular-app-china.git
cd angular-app-china
npm install
npm --prefix server install
```

Set the API key:

```bash
cp server/.env.example server/.env
# VISUAL_CROSSING_API_KEY -> free at https://www.visualcrossing.com/sign-up
# PORT                    -> optional, 3000 by default
```

Start the API and the app in two terminals:

```bash
npm run api   # REST API on http://localhost:3000/api
npm start     # Angular on http://localhost:4200 (passes /api on to port 3000)
```

The key lives **only on the server** (`server/.env`, not in git). The browser never sees it. Without a key the API still starts: only `/api/weather` answers with an error (`503`), everything else works.

Other scripts:

```bash
npm run build              # production build in dist/china-app/
npm --prefix server start  # serves the API and the built app together
npm test                   # Angular unit tests (Vitest)
npm run test:api           # API tests (Node test runner, with a fake weather service and geocoder: no real requests)
npm run build:vercel       # the build for Vercel, in .vercel/output
```

The Angular tests also check every colour pair of the house style (`themes.spec.ts`), so a colour change cannot break the contrast.

## Online (Vercel)

The app runs on Vercel from this repository: the Angular build as static files and the Express API as one serverless function. When the Vercel project is connected to this repository, every push to `main` goes live automatically.

- `scripts/vercel-build.mjs` builds the app and bundles the API (`server/src/vercel.ts`) with esbuild.
- `/api/...` goes to the function. Any other path without a file (for example `/horoscoop`) goes to `index.html`, so the Angular router takes over.
- The key is an environment variable in the Vercel project: `VISUAL_CROSSING_API_KEY`, for Production. A new or changed variable only counts for deploys made after it was set. Without it everything but the weather works.
- The weather of a city is cached for ten minutes on the Vercel CDN, and the list of animals for a day (cleared on every deploy).

## REST API

All routes are `GET` and all answers are JSON. Errors always have the shape `{ "error": { "code", "message" } }`, with the message in Dutch.

| Path | Parameters | What |
| --- | --- | --- |
| `/api` | | Overview of all endpoints |
| `/api/health` | | `{ "status": "ok" }` |
| `/api/weather` | `city`: 2 to 80 characters | Current weather in that city, with the low and high of today in its own time zone |
| `/api/places` | `q`: what was typed, at most 80 characters | At most 5 cities as suggestions, Belgian and Dutch towns first |
| `/api/zodiac` | | The twelve animals |
| `/api/zodiac/:animal` | `animal`: `rat`, `ox`, `tiger`, `rabbit`, `dragon`, `snake`, `horse`, `goat`, `monkey`, `rooster`, `dog` or `pig` | One animal |
| `/api/zodiac/:animal/saying` | | A random quote or characteristic (never cached) |
| `/api/zodiac/:animal/sayings` | optional `kind`: `quote` or `feature` | Every quote and every characteristic, or one kind only |
| `/api/horoscope` | `birthDate`: `YYYY-MM-DD`, from 1900 and not in the future | Animal, element, yin or yang and a saying |

```bash
curl "http://localhost:3000/api/weather?city=Balen"
curl "http://localhost:3000/api/places?q=Ake"
curl "http://localhost:3000/api/zodiac/snake"
curl "http://localhost:3000/api/horoscope?birthDate=1990-05-12"
```

An invalid parameter gives `400` (`VALIDATION_ERROR`), an unknown animal or city `404` (`NOT_FOUND`). A problem with the weather service gives `UPSTREAM_ERROR`: `503` without a key, with an invalid key or when the daily limit is reached, `502` otherwise.

The Angular app never calls Visual Crossing or Open-Meteo directly: it only consumes these endpoints (`src/app/api/china-api.ts`). Why an API of its own between the app and those two?

- The **key** of Visual Crossing stays on the server.
- The answers have their **own shape**: one `kind` per kind of weather the app can draw, with a Dutch and a Chinese label, instead of the icon names of Visual Crossing.
- The server **caches** the weather of a city for ten minutes and a city lookup for a day. That keeps the app within the 1,000 records a day of the free plan.
- Cities are looked up with Open-Meteo first, so **Dutch names** such as Aken or Luik work too. The answer uses the names of the Taalunie, always with the country (`Aken, Duitsland`, see `server/src/place-names-nl.ts`).
- The **zodiac is computed in one place**: the year of the Chinese calendar comes from `Intl` (ICU), so someone born before Chinese New Year gets the right animal.

## Signals, no RxJS

All state and all async data run through signals:

| Needed for | Used |
| --- | --- |
| State | `signal`, `computed` |
| Fetching data | `resource()` with `fetch` and `AbortSignal`: old requests are cancelled |
| Query parameters (name, birth date, city) | `input()` via `withComponentInputBinding()` |
| The form | Signal Forms: `form()`, `validate()`, `maxLength()`, `submit()` and `[formField]` |
| The date picker | a Signal Forms `FormValueControl` with `model()`, so `[formField]` works on it |
| A new quote, a reset for a new horoscope | `linkedSignal` |
| The ticking clock | a `signal` that is set every whole second, cleaned up with `DestroyRef` |
| Services | `@Service()` (Angular 22) and `inject()` |
| Templates | only `@if`, `@for`, `@switch`, `@let` |

The code has no `import ... from 'rxjs'`, `subscribe`, `HttpClient` or `NgModule` anywhere. (The `rxjs` package is still in `package.json` because Angular needs it internally.)

## Accessibility

Every page is built to pass the AXE checks and WCAG 2.2 AA:

- A skip link (_Naar de inhoud_) to `<main>`, and focus is never hidden behind the sticky header or the tab bar.
- One menu (`<nav aria-label="Hoofdmenu">`) with `aria-current="page"` on the active page, and every page has its own `<h1>` and page title.
- Chinese characters carry `lang="zh-Hans"`. Decorative characters and icons are `aria-hidden`.
- Form errors are linked to their field (`aria-describedby`, `aria-invalid`) and announced.
- The city field follows the WAI-ARIA combobox pattern and the date picker the WAI-ARIA date picker dialog pattern, both fully usable with the keyboard.
- Colour contrast is at least AA: 4.5:1 for text and 3:1 for the borders of form fields. A unit test checks every pair.
- axe-core (WCAG 2.2 AA and best practices) finds 0 violations on `/`, `/horoscoop` and `/dierenriem`, from 280 px wide to a wide desktop.
- Nothing scrolls sideways, and animations stop when the system asks for reduced motion.

## Project structure

```text
src/app/
  app.ts, app.html  Shell: header with menu, skip link, main and footer
  app.routes.ts     /, /horoscoop and /dierenriem (lazy)
  api/              API client and models (the same shapes as the server)
  brand/            App name (BRAND), logo, animated weather icon, animal seals
  profile/          Profile, validation and ProfileStore (localStorage)
  start/            Start: intro, form and preview
  fortune/          Mijn geluk: animal, weather and clock, sayings, element and force
  zodiac/           Dierenriem: the twelve animals and the detail card
  share/            Share panel and share links
  pwa/              Automatic updates of the installed app
  theme/            House style: colour roles from the palette, contrast
  ui/               Date picker, city field, saying box, swipe between tabs
server/src/
  app.ts            Express routes and error handling
  validate.ts       Checks of query and route parameters
  geocode.ts        Open-Meteo: city name to coordinates, suggestions
  place-names-nl.ts Dutch names of countries and cities (Taalunie)
  weather.ts        Visual Crossing client
  zodiac.ts, zodiac-data.ts   Zodiac calculations and data
  main.ts           Local server (port 3000)
  vercel.ts         Entry point for the Vercel function
server/test/        API tests
scripts/            Vercel build
docs/               House style
```

The app name lives in one place, `src/app/brand/brand.ts` (`BRAND`): the logo, page titles, footer and share texts all read it.

## Privacy

There is no account and no login. Your last details (name, birth date and city) are kept in the browser (`localStorage`), on that device only, until you choose _Wissen_ or _Opnieuw_ or clear the browser data. Only these requests leave the device:

- **Weather and city suggestions:** the city, or what you typed so far, goes to the JiRi API on Vercel, which asks Open-Meteo and Visual Crossing. The API key is never sent to the browser.
- **Horoscope:** the birth date goes to the JiRi API, which computes the animal itself. Your name is not sent to the API.
- **Fonts and icons:** they come with the app. Nothing is loaded from Google or another service.

A link you share holds the name, birth date and city, so whoever gets the link can read them.

The site has the same in its [privacy policy](https://angular-app-china.vercel.app/privacy.html), in Dutch and English. It is a static page (`public/privacy.html`), so it reads without JavaScript.

## How it was made

I made the decisions and approved every step. The code was written together with Claude (Anthropic) as an AI assistant. Nothing was committed or published without my approval.

## Third-party licences

| Package | Licence | Used for |
| --- | --- | --- |
| Angular | MIT | the app |
| Express | MIT | the REST API |
| Font Awesome Free | icons CC BY 4.0, code MIT | icons |
| Outfit, Nunito Sans | SIL OFL 1.1 | headings and text |
| Noto Serif SC, Ma Shan Zheng | SIL OFL 1.1 | Chinese characters |

Weather data by [Visual Crossing](https://www.visualcrossing.com), place names by [Open-Meteo](https://open-meteo.com) (CC BY 4.0).

## Licence

The source can be read here, but it is not open source: nobody may use, copy or distribute it without my permission. The licences of the libraries, icons, fonts and data above still apply to those parts.

## Author

Wesley Bogaerts, Full Stack & AI automation student at SyntraPXL. JiRi is an assignment for that course.
See more of my work in my [portfolio](https://wesley-dev-tech.github.io/).
