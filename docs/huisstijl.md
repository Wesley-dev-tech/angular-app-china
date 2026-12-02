# 吉日 JiRi · House style

JiRi (吉日, _jí rì_, "lucky day") shows the weather right now, your Chinese zodiac animal,
your element and a saying. The house style is **modern, clean and calm**: a responsive layout
built on a 1200 px container, white cards on a quiet background, big confident headings, one
accent colour per view and Chinese characters used sparingly, as accents.

The colours are not fixed: the app ships with **seven palettes from coolors.co**, and the user
picks one on the **Stijlen** page. The whole app follows at once.

> The name lives in one place, `src/app/brand/brand.ts` (`BRAND`): the logo, page titles and
> share texts all read it, so renaming the app is a one-line change.

## Logo

![The JiRi mark](../public/brand/jiri-icon-512.png)

The mark is a **seal (印章)** with a **lucky coin** inside: round with a square hole. In Chinese
tradition the circle stands for heaven and the square for earth (天圆地方). The coin is a classic
symbol of prosperity, a good fit for 吉 ("lucky").

- In the app the mark is inline SVG (`<app-logo>`, `src/app/brand/logo.ts`). It takes the colours
  of the active theme: the seal in `--primary`, the coin in `--accent`.
- The wordmark is the brand name in characters (Ma Shan Zheng brush script) followed by the Latin
  name (Noto Serif SC Black).
- Static files keep the original lacquer and gold colours, for places outside the app:

| File                              | Use                                                   |
| --------------------------------- | ----------------------------------------------------- |
| `public/brand/jiri-mark.svg`      | The detailed mark (gold rim, coin ring, four strokes) |
| `public/favicon.svg`              | Simplified mark for 16–32 px (browser tab)            |
| `public/favicon.ico`              | 16, 32 and 48 px, for browsers without SVG favicons   |
| `public/apple-touch-icon.png`     | 180 px, iOS home screen                               |
| `public/brand/jiri-icon-512.png ` | 512 px, share image (`og:image`) and docs             |

Rules: keep clear space of at least half the mark's width around the logo; do not stretch,
rotate or redraw it.

## Colour: roles, not colours

Components never use a colour directly. They use **roles**, and a theme fills in the roles.

| Role                                                       | Meaning                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| `--bg`                                                     | Page background                                             |
| `--surface`, `--surface-2`                                 | Cards and panels; a quiet second surface (hover, tiles)     |
| `--text`, `--text-2`                                       | Main text; secondary text                                   |
| `--line`, `--field-border`                                 | Dividers; borders of form fields (at least 3:1)             |
| `--primary`, `--on-primary`                                | Buttons, active navigation, the seal; text on that fill     |
| `--primary-hover`, `--primary-soft`                        | Hover fill; pale tint for quiet highlights                  |
| `--primary-ink`                                            | The primary colour **as text** (links, eyebrows)            |
| `--accent`, `--on-accent`, `--accent-soft`, `--accent-ink` | Highlights: badges, lucky numbers, the coin                 |
| `--secondary` (+ `on`, `soft`, `ink`)                      | A calm second colour                                        |
| `--danger`, `--danger-soft`                                | Errors and invalid fields                                   |
| `--focus`                                                  | Focus ring                                                  |
| `--el-wood` … `--el-water`                                 | The five elements; fixed in every theme, white text on them |

The rule of thumb: a fill `--x` gets its text in `--on-x`; coloured text uses `--x-ink`.

### How a palette becomes a theme

`src/app/theme/themes.ts` lists each palette as it is on coolors.co and picks six base colours from
it (background, surface, text, primary, accent, secondary). `themeVars()` derives all the roles:
tints are mixed, and every colour that carries text is darkened (light themes) or lightened (dark
theme) step by step until it reaches WCAG AA. So any palette stays readable, and a unit test
(`themes.spec.ts`) checks every pair for every theme.

`ThemeStore` (`src/app/theme/theme.store.ts`) sets the roles of the chosen theme on `<html>` and
remembers the choice in `localStorage` (key `jiri.theme`, on this device only).

### The palettes

All palettes come from [coolors.co trending](https://coolors.co/palettes/trending), plus our own.
Contrast as measured (WCAG AA asks 4.5:1 for text):

| Palette               | Scheme | Text on page | Button text | Primary as text | Accent as text | On coolors.co                                                    |
| --------------------- | ------ | ------------ | ----------- | --------------- | -------------- | ---------------------------------------------------------------- |
| Fiery Ocean (default) | light  | 15.5:1       | 6.2:1       | 6.2:1           | 5.3:1          | [palette](https://coolors.co/780000-c1121f-fdf0d5-003049-669bbc) |
| Black & Gold Elegance | light  | 19.3:1       | 16.0:1      | 16.0:1          | 5.2:1          | [palette](https://coolors.co/000000-14213d-fca311-e5e5e5-ffffff) |
| Dark Sunset           | light  | 12.8:1       | 7.4:1       | 7.4:1           | 5.3:1          | [palette](https://coolors.co/335c67-fff3b0-e09f3e-9e2a2b-540b0e) |
| Sunny Beach Day       | light  | 9.5:1        | 4.6:1       | 5.1:1           | 5.1:1          | [palette](https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51) |
| Rustic Charm          | light  | 15.1:1       | 4.6:1       | 5.3:1           | 5.2:1          | [palette](https://coolors.co/fffcf2-ccc5b9-403d39-252422-eb5e28) |
| Golden Twilight       | dark   | 18.4:1       | 12.5:1      | 10.5:1          | 12.0:1         | [palette](https://coolors.co/000814-001d3d-003566-ffc300-ffd60a) |
| Lak & Goud (our own)  | light  | 16.3:1       | 7.8:1       | 7.8:1           | 5.2:1          | [palette](https://coolors.co/1c1917-a4161a-e0a526-1f6f5c-fbf6ee) |

## Type

Self-hosted with `@fontsource` (no request to Google, see `angular.json`):

| Font                  | Token                            | Use                                         |
| --------------------- | -------------------------------- | ------------------------------------------- |
| **Plus Jakarta Sans** | `--font`                         | Body text, forms, buttons, navigation       |
| **Noto Serif SC**     | `--font-display`, `--font-hanzi` | Headings, Chinese characters, the wordmark  |
| **Ma Shan Zheng**     | `--font-brush`                   | Large decorative characters in brush script |

Scale: h1 32–52 px (fluid), h2 20–24 px, body 16 px with line height 1.6. Pages open with an
**eyebrow** (small capitals in `--primary-ink`), the h1 and a **lead** paragraph.

## Layout

- **Container** 1200 px, centred, with a fluid gutter of 16–40 px (`--container`, `--gutter`).
- **Breakpoints:** mobile below 768 px (one column, tab bar at the bottom), tablet 768–1023 px,
  desktop from 1024 px.
- **Navigation:** one `<nav>`. From 768 px it sits in the sticky header next to the logo; on
  mobile it becomes a bottom tab bar.
- **Cards:** `--surface`, 1 px `--line` border, 24 px radius, a soft shadow; interactive cards lift
  slightly on hover.
- **Rhythm:** spacing in steps of 8 px; 24 px between cards.
- Nothing scrolls sideways, down to 280 px wide.

## Icons

Font Awesome Free (solid, regular, brands) through `@fortawesome/angular-fontawesome`
(`<fa-icon [icon]="…" />`). Decorative icons stay `aria-hidden` and sit next to visible text. The
weather icons are our own hand-drawn, animated SVGs (`src/app/brand/weather-icon.ts`).

## Motion

Short and soft (`--ease`, 150–250 ms): hover lifts, theme cross-fade, the animated weather icon.
Everything stops when the system asks for reduced motion.

## Accessibility

Every page must pass AXE and WCAG 2.2 AA in **every** theme: measured contrast (see above), a
visible focus ring, focus never hidden under the header or tab bar, a skip link to the content,
`lang="zh-Hans"` on Chinese text, `aria-current` on the active page and form errors announced
with `aria-live` and linked with `aria-describedby`.
