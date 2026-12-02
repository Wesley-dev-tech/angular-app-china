# 吉日 JiRi - house style

> **吉日 JiRi**, your weather and Chinese horoscope for a lucky day

JiRi (吉日, _jí rì_, "lucky day") shows the weather right now, your Chinese zodiac animal, your
element and a saying. The style is sunny, clean and tight: the palette Sunny Beach Day, round
geometric headings, white cards that line up on one grid, liquid glass for everything that
floats, and Chinese characters as real seals and accents.

The name lives in one place, `src/app/brand/brand.ts` (`BRAND`): the logo, page titles, footer
and share texts all read it, so renaming the app is a change of one line.

## Logo

![The JiRi mark](../public/brand/jiri-icon-512.png)

A **seal (印章)** with the character **吉** ("luck"), the first character of the name. The
character is drawn in even seal-script strokes (士 above 口), like the carving of a real Chinese
seal stamp, inside a fine saffron rim.

| Use                  | File / component                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| In the app           | `<app-logo>` (`src/app/brand/logo.ts`), inline SVG                                                 |
| Zodiac animals       | the same seal with the character of the animal in brush script (`src/app/brand/animal-picture.ts`) |
| The mark as SVG      | `public/brand/jiri-mark.svg`                                                                       |
| Browser tab          | `public/favicon.svg`, and `public/favicon.ico` (16, 32 and 48 px)                                  |
| iOS home screen      | `public/apple-touch-icon.png` (180 px, seal colour to the edges)                                   |
| PWA icons            | `public/icon-192.png`, `public/icon-512.png`                                                       |
| PWA icon for Android | `public/icon-maskable-512.png` (mark inside the safe zone)                                         |
| Share image and docs | `public/brand/jiri-icon-512.png`                                                                   |

In the app the mark takes the colours of the theme: the seal in `--primary`, the rim in
`--accent`, the character in `--on-primary`.

**Wordmark:** `吉日` in Ma Shan Zheng brush script + `JiRi` in Outfit ExtraBold.

Don't: stretch, rotate or redraw the logo. Keep clear space of at least half the width of the
mark around it.

## Colours

Palette from coolors.co: [Sunny Beach Day](https://coolors.co/264653-2a9d8f-e9c46a-f4a261-e76f51).
Each of the five colours has a job, and no other palette is used.

| Name          | Hex       | Role                                                          |
| ------------- | --------- | ------------------------------------------------------------- |
| Charcoal      | `#264653` | text (`--text`), the water element                            |
| Persian green | `#2a9d8f` | primary: buttons, active page, seals, links, focus ring, wood |
| Saffron       | `#e9c46a` | accent: seal rims, lucky numbers, highlights, metal           |
| Sandy brown   | `#f4a261` | secondary: quiet badges and tiles, earth                      |
| Burnt sienna  | `#e76f51` | errors and invalid fields, fire                               |

Fills that carry white text are darkened just enough to reach 4.5:1 (Persian green becomes
`#238276` on buttons). The page background is saffron mixed with white (`#fcf8ed`).

Contrast as measured (WCAG AA asks 4.5:1 for text and 3:1 for borders and focus):

| Pair                                | Ratio        |
| ----------------------------------- | ------------ |
| Text `#264653` on the page          | 9.5:1        |
| Secondary text `#61737a`            | 4.6:1        |
| White on a primary button `#238276` | 4.6:1        |
| Primary as text `#217a6f`           | 4.6:1        |
| Accent as text `#806c3a`            | 4.7:1        |
| Charcoal on saffron                 | 6.0:1        |
| Charcoal on sandy brown             | 4.9:1        |
| Error text `#ad533d`                | 4.7:1        |
| Focus ring `#2a9d8f`, field border  | 3.1:1, 3.0:1 |

### Roles, not colours

A component never uses a colour directly. It uses a **role**, and the theme fills it in.

| Role                                                       | Meaning                                                |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| `--bg`                                                     | page background                                        |
| `--surface`, `--surface-2`                                 | cards and panels; a quiet second surface (tiles)       |
| `--text`, `--text-2`                                       | main text; secondary text                              |
| `--line`, `--field-border`                                 | dividers; borders of form fields (at least 3:1)        |
| `--primary`, `--on-primary`                                | buttons, seals; text on that fill                      |
| `--primary-hover`, `--primary-soft`, `--primary-ink`       | hover fill; pale tint; the primary colour as text      |
| `--accent`, `--on-accent`, `--accent-soft`, `--accent-ink` | highlights: rims, lucky numbers                        |
| `--secondary` (+ `on`, `soft`, `ink`)                      | the second colour                                      |
| `--danger`, `--danger-soft`                                | errors and invalid fields                              |
| `--focus`                                                  | focus ring                                             |
| `--el-wood` to `--el-water`, `--on-element`                | the five elements, one palette colour each, white text |
| `--glass-*`                                                | liquid glass (see below)                               |

Rule of thumb: a fill `--x` gets its text in `--on-x`, and coloured text uses `--x-ink`.

`src/app/theme/themes.ts` derives every role from the palette (`themeVars(HOUSE_STYLE)`) and
darkens text colours until they reach WCAG AA. `themes.spec.ts` checks every pair. The results
are written out in the `:root` of `src/styles.css`, so the colours are there from the first
paint.

## Typography

All fonts are hosted with the app via `@fontsource` (no request to Google, see `angular.json`).

| Font              | Variable         | Use                                   |
| ----------------- | ---------------- | ------------------------------------- |
| **Outfit**        | `--font-display` | headings, big numbers, the wordmark   |
| **Nunito Sans**   | `--font`         | body text, forms, buttons, navigation |
| **Noto Serif SC** | `--font-hanzi`   | Chinese characters in running text    |
| **Ma Shan Zheng** | `--font-brush`   | characters on seals and large accents |

A page opens with a card label (small capitals), the h1 and a lead paragraph.

## Layout

- **Container:** 1200 px, centred, with a gutter that grows from 16 to 40 px.
- **One grid:** every page uses 12 columns with one gap (`--gap`: 24 px, 16 px on phones), so
  the edges of cards line up from row to row.
- **Equal boxes:** cards in a row have the same height. Every card is a flex column with one
  padding (`--card-pad`), a `.card-label` on top and its buttons in `.card-actions`, pinned to
  the bottom.
- **No empty space:** not inside a card and not on the page. Where there is room left, it is
  filled with useful content (your animal in the form, the animal of next year, the twelve
  animals of the cycle) or the layout changes. A page fills the screen up to the footer, with
  the same space above and below.
- **Breakpoints:** phones below 768 px (one column, floating tab bar), tablet 768 to 1023 px,
  desktop from 1024 px.
- Nothing scrolls sideways, down to 280 px wide.

## Liquid glass

Everything that floats is glass, as on iOS: the sticky header, the menu capsule and the floating
tab bar on phones. Glass is a translucent surface (`--glass-panel`, `--glass-bg`) with a backdrop
blur (`--glass-blur`), a thin light edge and a brighter top line (`--glass-edge`,
`--glass-shadow`). At rest a menu link has **no fill**: the raised glass only appears on hover
and for the current page. Content scrolls visibly underneath the header and the tab bar.

## Buttons and fields

Buttons are not glass. They are flat, 40px high with 10px corners, 15px bold text and a 15px icon
8px from it. A button with only an icon is 40 by 40 with an 18px icon. Form fields have the same
40px height, so a form and its button are one size.

- The primary button is solid Persian green. Every other button is white with a 1px border in
  `--field-border`.
- Focus is a 3px ring in `--focus`, 2px away from the button.
- On touch screens an invisible hit area makes every button at least 44 by 44px without making
  it look bigger.

## Icons

Font Awesome Free (solid, regular, brands) through `@fortawesome/angular-fontawesome`. Icons are
decorative (`aria-hidden`) and sit next to visible text. The weather icons are drawn by hand for
this app, as animated SVG (`src/app/brand/weather-icon.ts`).

## Never used

- Em dashes and en dashes as a pause, in the app, the docs or the code. Use a full stop, a comma,
  a colon or brackets.
- Middle dots as separators. In running text use a comma or a full stop; between two parts of the
  interface use spacing or a thin CSS divider. Page titles read "Page | 吉日 JiRi".
- The ellipsis character, text arrows, bullet characters, check marks and stars. Write three
  plain dots or reword ("wordt geladen"); arrows and bullets become words or real lists.
- Curly quotes: use the plain " and '.
- Box-drawing characters in comments: a comment heading is plain text ("/* Page head */").
- Emoji as pictures or in texts, and sparkle or magic-wand icons.
- Decorative gradients, glows and glossy effects. Fills are flat; depth only comes from soft
  shadows and liquid glass.

## Motion

Short and soft (`--ease`, 150 to 250 ms): hover, the glass highlight and the animated weather
icon. Everything stops when the system asks for reduced motion.

## Accessibility

Every page must pass AXE and WCAG 2.2 AA: measured contrast (see above), a visible focus ring,
focus never hidden under the header or the tab bar, a skip link to the content, `lang="zh-Hans"`
on Chinese text, `aria-current` on the active page, and form errors announced with `aria-live`
and linked with `aria-describedby`.

## Tone

Informal (the Dutch "je"), short and helpful: _"Je dier wordt opgezocht"_ (Looking up your
animal).
