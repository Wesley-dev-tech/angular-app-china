# 福信 FuXin - house style

> **福信 FuXin** · your weather and Chinese horoscope, in one lucky message

FuXin (福信, _fú xìn_) means "lucky message". The app looks and feels like **WeChat** (微信,
_wēixìn_): a calm light grey screen, white list cells, chat bubbles and a tab bar. Chinese
characters are the decoration; red seals and gold give it the warmth of a New Year greeting.
Everything you read is in Dutch.

## Logo

A **red seal** with the character 福 (_fú_, luck) in white, next to the wordmark.

| Use        | Where                                                           |
| ---------- | --------------------------------------------------------------- |
| Top bar    | `.brand-mark` + `福信 FuXin` in `src/app/app.html`              |
| Start page | two seals, 福 in red and 信 in green, slightly tilted (`start`) |
| Favicon    | `public/favicon.svg` (red rounded square, white 福)             |

**Wordmark:** `福信` + `FuXin`, system font, semibold (600), 17px in the top bar.

Don't: rotate the seal 180° (the upside-down 福 is a door decoration, not our logo), put the seal
on green, or add other characters to it.

## Colours

All colours are CSS variables in `src/styles.css`.

| Name         | Variable            | Hex       | Role                                                |
| ------------ | ------------------- | --------- | --------------------------------------------------- |
| WeChat green | `--green`           | `#07C160` | fills only: bubbles, decoration, gradients          |
| Green ink    | `--green-ink`       | `#057F40` | buttons, links, active tab, focus ring, avatars     |
| Green hover  | `--green-ink-hover` | `#046A35` | primary button and secondary button text on hover   |
| Green soft   | `--green-soft`      | `#E6F8EE` | tags, selected cells, the weather card gradient     |
| Bubble       | `--bubble-mine`     | `#95EC69` | your own chat bubble (as in WeChat), with dark text |
| Page         | `--bg`              | `#EDEDED` | background                                          |
| Cell         | `--cell`            | `#FFFFFF` | list cells, cards, other people's bubbles           |
| Line         | `--line`            | `#E5E5E5` | separators between cells (decorative)               |
| Text         | `--text`            | `#191919` | text                                                |
| Secondary    | `--text-2`          | `#5E5E5E` | notes, labels, pinyin                               |
| Seal red     | `--seal`            | `#E64340` | the logo seal and other large decorative seals      |
| Red          | `--red`             | `#C62828` | error text, the name of your year (金马年)          |

**Why two greens.** White text on WeChat green `#07C160` has a contrast of only 2.4:1, too low
for WCAG AA. So the bright green is never behind text; everything you read or click uses green
ink `#057F40` (5.1:1 with white). Green ink as text stays on white cells: on the grey page it
drops to 4.35:1.

**Element colours** (the element tile on the result screen): wood `#2E7D32`, fire `#C62828`,
earth `#8D6E00`, metal `#546E7A`, water `#1565C0`, each with a white character. Yin is a black
tile, yang a cream tile (`#FFF8E1`) with a gold edge.

**Social buttons** use the brand colour, darkened where white text needs it: WhatsApp `#0F7A40`,
Facebook `#1565D8`, X black.

## Typography

- **System fonts** for everything, as WeChat does: `system-ui`, `-apple-system`, Segoe UI,
  Roboto. Nothing is downloaded.
- **Chinese characters** use the Chinese system fonts first: PingFang SC, Hiragino Sans GB,
  Microsoft YaHei, Noto Sans SC (`--font-hanzi`).
- Body text 16px, line height 1.5. Page titles 22px, semibold. The clock and the temperature are
  light (300) and large, with tabular figures so the seconds don't jump.
- **Pinyin** is small (13px), italic and grey (`.pinyin`), always after the characters.

## Chinese characters

The characters are the decoration of the app, so they follow fixed rules:

- **Simplified** characters (as in mainland China), with `lang="zh-Hans"` on the element.
- Always **together with Dutch**: 姓名 Naam, 出发 GO, 再来 Opnieuw. The Dutch carries the
  meaning; the characters never stand alone on a button or label.
- **Pinyin** where it helps to say the word: animals (马 _mǎ_), elements (金 _jīn_), yin and
  yang, the app name. Not on small labels.
- Characters next to their Dutch word are **decorative** for screen readers (`aria-hidden`), so
  nothing is read twice. Characters that carry information of their own (马, 金马年, the weather
  hanzi) stay readable.
- The date in the **Chinese calendar** (农历, e.g. 丙午年十月廿四) comes from `Intl` with
  `zh-Hans-CN-u-ca-chinese`, never from a table of our own.

## Shapes and details

- **Cells:** white, 56px or more high, 16px padding, a hairline separator that starts 16px in
  (`.cells`, `.cell`). A group of cells has corners of `12px`.
- **Cards:** white, `12px` corners, 16px padding (`.card`). The weather card fades into green soft.
- **Buttons:** `8px` corners, at least 44px high. Primary: green ink with white text. Secondary:
  white with a hairline and green text. Social buttons and tags are fully round.
- **Chat:** square avatars with `6px` corners and one character (福 the app, 肖 your animal,
  签 your saying, your initial on blue-grey `#576B95`). Bubbles have `6px` corners and a small
  point towards the avatar; yours are on the right in bubble green, the app's on the left in white.
  A grey **time pill** (`.time-pill`) sits between messages.
- **Top bar:** 48px, page grey, slightly see-through with a blur, the logo in the middle.
- **Tab bar:** fixed at the bottom, `#F7F7F7`, three tabs with an icon and a label
  (首页 Start, 运势 Mijn lot, 生肖 Dierenriem). The active tab is green ink with a filled icon.
- **Seals:** red or green squares with a white character and a soft coloured shadow, sometimes
  tilted a few degrees (start page, empty states).

## Animal picture

`<app-animal-picture [animal]="animal" [size]="112" />` (`src/app/brand/animal-picture.ts`):
the animal's emoji on a round **red paper cut** (radial red gradient with fine rays and a light
ring) with a **gold rim** (`#E8B54A`), and its character in a cream seal at the bottom right.
For screen readers it is one image with a label ("Afbeelding: Paard (马, mǎ)").

## Weather icons

`<app-weather-icon [kind]="weather.kind" [size]="84" />` (`src/app/brand/weather-icon.ts`): one
SVG per kind of weather, in soft colours, drawn on a 64 grid.

| Kind                                    | Drawing                          | Movement                |
| --------------------------------------- | -------------------------------- | ----------------------- |
| `sunny`                                 | sun with eight rays              | rays turn slowly        |
| `clear-night`                           | crescent moon with two stars     | stars twinkle           |
| `partly-cloudy` / `partly-cloudy-night` | small sun or moon behind a cloud | cloud drifts, rays turn |
| `cloudy`                                | two clouds                       | clouds drift            |
| `rain`                                  | grey cloud with three drops      | drops fall              |
| `snow`                                  | cloud with three flakes          | flakes fall and sway    |
| `fog`                                   | pale cloud and three lines       | lines slide             |
| `wind`                                  | three gusts                      | gusts blow              |
| `storm`                                 | dark cloud, lightning, drops     | lightning flashes       |

The icon is decorative: the label next to it ("Bewolkt 阴") says what the weather is.

## Motion

Small and calm: drifting clouds, a turning sun, a shimmer on loading placeholders. When the
system asks for **reduced motion**, every animation stops (`src/styles.css`).

## Accessibility

- Contrast at least WCAG AA: 4.5:1 for text, 3:1 for focus rings and large text.
- A 3px green ink focus ring on everything you can click or type in.
- Focused items never hide behind the top bar or the tab bar (`scroll-padding`).
- Meaning is never in colour alone: the active tab also has a filled icon and `aria-current`.

## Tone

Informal (the Dutch "je"), short and warm, like a message from a friend. In titles and labels
the characters come first (_"欢迎 Welkom Wesley (1990)"_, _"姓名 Naam"_); on buttons the Dutch
comes first, so you read what it does (_"Nieuwe quote 换一句"_, _"GO 出发"_). Wisdom comes as a fortune cookie,
never as a prediction you have to believe.
