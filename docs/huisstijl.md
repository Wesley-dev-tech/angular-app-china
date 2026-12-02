# 福信 FuXin · Huisstijl "Lak & Goud"

FuXin (福信, _fú xìn_, "geluksbericht") geeft je het weer van nu, je Chinese dier, je element en een
wijsheid. De huisstijl is modern en strak, met twee Chinese accenten: het lakrood van een zegel en het
goud van een geluksmunt. Veel rust en witruimte, één accentkleur per scherm.

## Logo

![FuXin-merkteken](../public/brand/fuxin-icon-512.png)

Het merkteken is een **zegel (印章)** in lakrood met daarin een **geluksmunt**: rond met een vierkant
gat. Volgens de traditie staat de cirkel voor de hemel en het vierkant voor de aarde (天圆地方). Zo'n
munt is in China een klassiek symbool voor voorspoed en sluit aan bij 福, het teken voor geluk.

| Bestand                           | Gebruik                                                                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| `public/brand/fuxin-mark.svg`     | Merkteken met details (fijne gouden rand, muntring, vier slagen). In de app via `<app-logo>`. |
| `public/favicon.svg`              | Vereenvoudigd merkteken voor 16–32 px (browsertab).                                           |
| `public/favicon.ico`              | 16, 32 en 48 px, voor browsers zonder SVG-favicon.                                            |
| `public/apple-touch-icon.png`     | 180 px, startscherm iOS (volle vlak, zonder transparante hoeken).                             |
| `public/brand/fuxin-icon-512.png` | 512 px, deelafbeelding (`og:image`) en documentatie.                                          |

**Woordmerk.** Naast het merkteken staat `福信` in penseelschrift (Ma Shan Zheng, lakrood) en `FuXin`
in Noto Serif SC Black (inkt). In Angular: `<app-logo />` (`src/app/brand/logo.ts`), met de inputs
`size`, `wordmark` en `priority`. Het merkteken wordt geladen met `NgOptimizedImage`.

**Regels.** Laat rond het logo minstens de helft van de merktekenbreedte vrij. Het merkteken komt altijd
op een lichte achtergrond (papier of wit). Niet uitrekken, draaien of hertekenen, en geen andere
kleuren gebruiken.

## Kleuren

Het palet is gemaakt met coolors.co:
**<https://coolors.co/1c1917-a4161a-e0a526-1f6f5c-fbf6ee>**

| Naam        | Hex       | Token                 | Rol                                                  |
| ----------- | --------- | --------------------- | ---------------------------------------------------- |
| Inkt        | `#1C1917` | `--ink`               | Tekst, titels                                        |
| Lakrood     | `#A4161A` | `--red` / `--primary` | Hoofdkleur: knoppen, links, actieve tab, focusring   |
| Keizersgoud | `#E0A526` | `--gold`              | Accent, alleen als vulkleur: logo, iconen, decoratie |
| Jade        | `#1F6F5C` | `--jade`              | Tweede accent, avatar "ik", rust                     |
| Rijstpapier | `#FBF6EE` | `--paper` / `--bg`    | Achtergrond van de pagina                            |

Afgeleide tinten: `--surface` (wit, kaarten), `--surface-2`, `--line`, `--field-border`, `--ink-2`
(secundaire tekst), `--red-deep` (hover), `--red-soft`, `--gold-soft`, `--gold-ink` (goud als tekst),
`--jade-soft`.

De vijf elementen (wu xing): `--el-wood` `#2F6B3A`, `--el-fire` `#A4161A`, `--el-earth` `#7A5600`,
`--el-metal` `#4A5560`, `--el-water` `#1D4F91`.

### Contrast (WCAG AA, gemeten)

| Voorgrond op achtergrond             | Verhouding                |
| ------------------------------------ | ------------------------- |
| Inkt op papier                       | 16.3 : 1                  |
| Inkt-2 op papier / wit               | 7.1 : 1 / 7.6 : 1         |
| Wit op lakrood                       | 7.8 : 1                   |
| Lakrood op papier                    | 7.2 : 1                   |
| Wit op jade                          | 6.0 : 1                   |
| Inkt op goud                         | 8.0 : 1                   |
| Goud-inkt op papier                  | 5.5 : 1                   |
| Wit op hout / aarde / metaal / water | 6.4 / 6.7 / 7.6 / 8.1 : 1 |
| Rand invoerveld op wit (1.4.11)      | 3.6 : 1                   |

Goud op wit haalt geen 4.5:1. Daarom staat er **nooit tekst in goud** op een lichte achtergrond. Gebruik
daarvoor `--gold-ink`.

## Typografie (Google Fonts)

| Font                              | Token                            | Gebruik                                              |
| --------------------------------- | -------------------------------- | ---------------------------------------------------- |
| **Plus Jakarta Sans** (400–800)   | `--font`                         | Lopende tekst, formulieren, knoppen, tabbalk         |
| **Noto Serif SC** (500, 700, 900) | `--font-display`, `--font-hanzi` | Titels (h1–h3), Chinese tekens, woordmerk            |
| **Ma Shan Zheng**                 | `--font-brush`                   | Grote decoratieve hanzi in penseelschrift (`.brush`) |

Schaal: h1 28–40 px (vloeiend), h2 20 px, h3 17 px, tekst 16 px, klein 13–14 px. Een sectiekop
(`.section-title`) staat in kleine, gespatieerde hoofdletters.

## Iconen (Font Awesome)

De iconen komen uit Font Awesome Free (solid, regular en brands) via `@fortawesome/angular-fontawesome`
(`<fa-icon [icon]="…" />`). Een decoratief icoon blijft `aria-hidden`. Draagt een icoon betekenis, dan
krijgt het ook een tekstlabel. Iconen hebben de kleur van de tekst ernaast of een merk-token. Voor het
weer krijgt elk weertype een eigen icoon: `faSun`, `faMoon`, `faCloudSun`, `faCloudRain`, `faSnowflake`
en zo verder.

## Vorm en ritme

- Raster van 8 px; kaarten hebben 20 px binnenruimte en tussen blokken staat 20 px.
- Hoeken: kaarten 16 px (`--radius`), velden 10 px (`--radius-sm`), knoppen en tags volledig rond (`--radius-pill`).
- Kaarten: wit, een rand van 1 px (`--line`) en een zachte, lage schaduw (`--shadow`).
- Knoppen: primair in lakrood met witte tekst, secundair wit met een rode tekst en rand. Minimaal 44 px hoog.
- Focus: een ring van 3 px in lakrood (`:focus-visible`) op elk interactief element.
- Beweging: kort en zacht (`--ease`), en uitgeschakeld bij `prefers-reduced-motion`.

## Toegankelijkheid

Elk scherm moet slagen voor AXE en voldoen aan WCAG AA: contrast zoals hierboven, zichtbare focus, een
skip-link naar de inhoud, `lang="zh-Hans"` op Chinese tekst en `aria-current` op de actieve tab.
Formulierfouten worden aangekondigd via `aria-live` en gekoppeld met `aria-describedby`.
