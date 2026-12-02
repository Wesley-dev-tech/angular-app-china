# 吉日 JiRi: house style

JiRi (吉日, _jí rì_, "lucky day") shows the weather right now, your Chinese zodiac animal, your
element and a saying. The house style is **sunny, clean and tight**: the coolors.co palette
**Sunny Beach Day**, round geometric headings, white cards that line up on one grid, liquid glass
for everything that floats, and Chinese characters used as real seals and accents.

> The name lives in one place, `src/app/brand/brand.ts` (`BRAND`): the logo, page titles and
> share texts all read it, so renaming the app is a one-line change.

## Logo

![The JiRi mark](../public/brand/jiri-icon-512.png)

The mark is a **seal (印章)** with the character **吉** ("luck"), the first character of the
name. The character is drawn in even seal-script strokes (士 above 口), like the carving of a real
Chinese seal stamp, inside a fine Saffron rim.

- In the app the mark is inline SVG (`<app-logo>`, `src/app/brand/logo.ts`). It takes the colours
  of the active theme: the seal in `--primary`, the rim in `--accent`, the character in
  `--on-primary`.
- The wordmark is 吉日 in Ma Shan Zheng brush script followed by **JiRi** in Outfit ExtraBold.
- The zodiac animals use the same seal: a flat square in `--primary` with an `--accent` rim and
  the animal's character in brush script (`src/app/brand/animal-picture.ts`).
- Files for places outside the app, all in the house style colours:

| File                            | Use                                                      |
| ------------------------------- | -------------------------------------------------------- |
| `public/brand/jiri-mark.svg`    | The mark as SVG                                          |
| `public/favicon.svg`            | Browser tab                                              |
| `public/favicon.ico`            | 16, 32 and 48 px, for browsers without SVG favicons      |
| `public/apple-touch-icon.png`   | 180 px, iOS home screen (seal colour to the edges)       |
| `public/icon-192.png`, `-512`   | PWA icons                                                |
| `public/icon-maskable-512.png`  | PWA icon for Android masks (mark inside the safe zone)   |
| `public/brand/jiri-icon-512.png`| Share image (`og:image`) and docs                        |

Rules: keep clear space of at least half the mark's width around the logo; do not stretch,
rotate or redraw it.

## Colour: Sunny Beach Day

The house palette is [Sunny Beach Day](https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51)
from coolors.co. Every one of its five colours has a job:

| Colour       | Hex       | Role in the app                                                  |
| ------------ | --------- | ---------------------------------------------------------------- |
| Charcoal     | `#264653` | Text (`--text`), the water element                               |
| Persian Green| `#2a9d8f` | Primary: buttons, active page, seals, links, focus ring, wood   |
| Saffron      | `#e9c46a` | Accent: seal rims, lucky numbers, highlights, metal              |
| Sandy Brown  | `#f4a261` | Secondary: quiet badges and tiles, earth                         |
| Burnt Sienna | `#e76f51` | Errors and invalid fields, fire                                  |

Fills that carry white text are darkened just enough to reach 4.5:1 (Persian Green becomes
`#238276` on buttons). The page background is Saffron mixed with white (`#fcf8ed`).

Contrast as measured (WCAG AA asks 4.5:1 for text and 3:1 for borders and focus):

| Pair                                     | Ratio  |
| ---------------------------------------- | ------ |
| Text `#264653` on the page               | 9.5:1  |
| Secondary text `#61737a`                 | 4.6:1  |
| White on a primary button `#238276`      | 4.6:1  |
| Primary as text `#217a6f`                | 4.6:1  |
| Accent as text `#806c3a`                 | 4.7:1  |
| Charcoal on Saffron                      | 6.0:1  |
| Charcoal on Sandy Brown                  | 4.9:1  |
| Error text `#ad533d`                     | 4.7:1  |
| Focus ring `#2a9d8f`, field border       | 3.1:1, 3.0:1 |

### Roles, not colours

Components never use a colour directly. They use **roles**, and a theme fills them in.

| Role                                                       | Meaning                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------- |
| `--bg`                                                     | Page background                                         |
| `--surface`, `--surface-2`                                 | Cards and panels; a quiet second surface (tiles)        |
| `--text`, `--text-2`                                       | Main text; secondary text                               |
| `--line`, `--field-border`                                 | Dividers; borders of form fields (at least 3:1)         |
| `--primary`, `--on-primary`                                | Buttons, seals; text on that fill                       |
| `--primary-hover`, `--primary-soft`, `--primary-ink`       | Hover fill; pale tint; the primary colour as text       |
| `--accent`, `--on-accent`, `--accent-soft`, `--accent-ink` | Highlights: rims, lucky numbers                         |
| `--secondary` (+ `on`, `soft`, `ink`)                      | The second colour                                       |
| `--danger`, `--danger-soft`                                | Errors and invalid fields                               |
| `--focus`                                                  | Focus ring                                              |
| `--el-wood` to `--el-water`, `--on-element`                | The five elements, one palette colour each, white text  |
| `--glass-*`                                                | Liquid glass (see below)                                |

The rule of thumb: a fill `--x` gets its text in `--on-x`; coloured text uses `--x-ink`.

`src/app/theme/themes.ts` derives every role from the palette (`themeVars(HOUSE_STYLE)`),
darkening text colours until they reach WCAG AA; `themes.spec.ts` checks every pair. The
results are written out in the `:root` of `src/styles.css`, so the colours are there from the
first paint. Sunny Beach Day is the only palette: the other coolors.co palettes were only used to
choose it.

## Type

Self-hosted with `@fontsource` (no request to Google, see `angular.json`):

| Font              | Token            | Use                                          |
| ----------------- | ---------------- | -------------------------------------------- |
| **Outfit**        | `--font-display` | Headings, big numbers, the wordmark          |
| **Nunito Sans**   | `--font`         | Body text, forms, buttons, navigation        |
| **Noto Serif SC** | `--font-hanzi`   | Chinese characters in running text           |
| **Ma Shan Zheng** | `--font-brush`   | Characters on seals and large accents        |

Pages open with a **card label** or eyebrow (small capitals), the h1 and a **lead** paragraph.

## Layout

- **Container** 1200 px, centred, with a fluid gutter of 16 to 40 px.
- **One grid:** every page uses 12 columns with one gap (`--gap`: 24 px, 16 px on phones), so
  card edges line up from row to row.
- **No empty space, ever:** cards in a row have the same height and there is no empty space
  inside a card. Where a card or the page has room left, it is filled with useful content (your
  animal in the form, next year's animal, the twelve animals of the cycle) or the layout is
  changed. A page fills the screen up to the footer, with the same space above and below.
- **Equal boxes:** cards in a row have the same height.
  Every card is a flex column with one padding (`--card-pad`), a `.card-label` on top and its
  buttons in `.card-actions`, pinned to the bottom.
- **Breakpoints:** phones below 768 px (one column, floating tab bar), tablet 768 to 1023 px,
  desktop from 1024 px.
- Nothing scrolls sideways, down to 280 px wide.

## Liquid glass

Everything that floats is glass, as on iOS: the sticky header, the menu capsule, the floating
tab bar on phones. Glass is a translucent surface (`--glass-panel`, `--glass-bg`) with a
backdrop blur (`--glass-blur`), a thin light edge and a brighter top line (`--glass-edge`,
`--glass-shadow`). The navigation in the header keeps its glass: at rest a menu link has no fill,
the raised glass appears on hover and for the current page. Content scrolls visibly underneath
the header and the tab bar.

Buttons are not glass. They are flat, 40px high with 10px corners, 15px bold text and a 15px
icon 8px from it; icon-only buttons are 40 by 40 with an 18px icon. Form fields have the same
40px height, so a form and its button are one size. The primary button is solid Persian Green;
every other button is white with a 1px border in `--field-border`. Focus is a 3px ring in
`--focus`, 2px away from the button. On touch screens an invisible hit area makes every button
at least 44 by 44px without making it look bigger.

## Icons

Font Awesome Free (solid, regular, brands) through `@fortawesome/angular-fontawesome`.
Decorative icons stay `aria-hidden` and sit next to visible text. The weather icons are our own
hand-drawn, animated SVGs (`src/app/brand/weather-icon.ts`).

## What we never use

- Em-dashes and en-dashes as a pause, in the app, the docs or the code. Use a full stop, a
  comma, a colon or brackets.
- Middle dots as separators. In running text use a comma or a full stop; between two parts of
  the interface use spacing or a thin CSS divider. Page titles read "Page | 吉日 JiRi".
- The ellipsis character, text arrows, bullet characters, check marks and stars. Write three
  plain dots or reword ("wordt geladen"); arrows and bullets become words or real lists.
- Curly quotes: use the plain " and '.
- Box-drawing characters in comments: a comment heading is plain text ("/* Page head */").
- Emoji as pictures or in texts, sparkle or magic-wand icons.
- Decorative gradients, glows and glossy effects. Fills are flat; depth comes only from soft
  shadows and liquid glass.

## Motion

Short and soft (`--ease`, 150 to 250 ms): hover, glass highlight, the animated weather icon.
Everything stops when the system asks for reduced motion.

## Accessibility

Every page must pass AXE and WCAG 2.2 AA: measured contrast (see above), a visible
focus ring, focus never hidden under the header or tab bar, a skip link to the content,
`lang="zh-Hans"` on Chinese text, `aria-current` on the active page and form errors announced
with `aria-live` and linked with `aria-describedby`.
