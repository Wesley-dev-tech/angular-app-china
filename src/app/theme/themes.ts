import { ensureContrast, mix, textOn, WHITE } from './color';

export type ThemeId =
  | 'fiery-ocean'
  | 'black-gold'
  | 'dark-sunset'
  | 'sunny-beach'
  | 'rustic-charm'
  | 'golden-twilight'
  | 'lak-goud';

/** A colour palette from coolors.co and which of its colours play which role in the app. */
export interface Theme {
  id: ThemeId;
  /** The name of the palette on coolors.co. */
  name: string;
  /** One line about the mood, in Dutch. */
  mood: string;
  /** The palette as it is on coolors.co, in its own order. */
  palette: readonly string[];
  scheme: 'light' | 'dark';
  base: {
    /** Page background. */
    bg: string;
    /** Cards and panels. */
    surface: string;
    text: string;
    /** Buttons, links, active tab, focus. */
    primary: string;
    /** Highlights: badges, the logo coin, decoration. */
    accent: string;
    /** A calm second colour: secondary badges and tiles. */
    secondary: string;
    /** Errors and invalid fields. Defaults to a neutral red. */
    danger?: string;
  };
}

/** Trending palettes from https://coolors.co/palettes/trending (December 2026) and our own. */
export const THEMES: readonly Theme[] = [
  /*
   * The house style of JiRi. All five colours of the palette have a role: Charcoal for text,
   * Persian Green for buttons and the seal, Saffron for highlights and the lucky coin, Sandy
   * Brown as second colour and Burnt Sienna for errors (and the fire element, see styles.css).
   */
  {
    id: 'sunny-beach',
    name: 'Sunny Beach Day',
    mood: 'De huisstijl van JiRi: zonnig, warm en fris, met alle vijf de kleuren van het palet.',
    palette: ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'],
    scheme: 'light',
    base: {
      bg: mix('#e9c46a', WHITE, 0.88),
      surface: WHITE,
      text: '#264653',
      primary: '#2a9d8f',
      accent: '#e9c46a',
      secondary: '#f4a261',
      danger: '#e76f51',
    },
  },
  {
    id: 'fiery-ocean',
    name: 'Fiery Ocean',
    mood: 'Chinees rood met diep oceaanblauw: krachtig en fris.',
    palette: ['#780000', '#c1121f', '#fdf0d5', '#003049', '#669bbc'],
    scheme: 'light',
    base: {
      bg: mix('#fdf0d5', WHITE, 0.55),
      surface: WHITE,
      text: '#00213a',
      primary: '#c1121f',
      accent: '#669bbc',
      secondary: '#003049',
    },
  },
  {
    id: 'black-gold',
    name: 'Black & Gold Elegance',
    mood: 'Nachtblauw en goud: chic, strak en zakelijk.',
    palette: ['#000000', '#14213d', '#fca311', '#e5e5e5', '#ffffff'],
    scheme: 'light',
    base: {
      bg: mix('#e5e5e5', WHITE, 0.6),
      surface: WHITE,
      text: '#000000',
      primary: '#14213d',
      accent: '#fca311',
      secondary: '#14213d',
    },
  },
  {
    id: 'dark-sunset',
    name: 'Dark Sunset',
    mood: 'Jade, goud en lakrood: de kleuren van een Chinese tempel.',
    palette: ['#335c67', '#fff3b0', '#e09f3e', '#9e2a2b', '#540b0e'],
    scheme: 'light',
    base: {
      bg: mix('#fff3b0', WHITE, 0.8),
      surface: WHITE,
      text: '#1f3439',
      primary: '#9e2a2b',
      accent: '#e09f3e',
      secondary: '#335c67',
    },
  },
  {
    id: 'rustic-charm',
    name: 'Rustic Charm',
    mood: 'Minimalistisch: warme neutrale tinten met één oranje accent.',
    palette: ['#fffcf2', '#ccc5b9', '#403d39', '#252422', '#eb5e28'],
    scheme: 'light',
    base: {
      bg: '#fffcf2',
      surface: WHITE,
      text: '#252422',
      primary: '#eb5e28',
      accent: '#ccc5b9',
      secondary: '#403d39',
    },
  },
  {
    id: 'golden-twilight',
    name: 'Golden Twilight',
    mood: 'Donker thema: keizersgoud op een nachtblauwe hemel.',
    palette: ['#000814', '#001d3d', '#003566', '#ffc300', '#ffd60a'],
    scheme: 'dark',
    base: {
      bg: '#000814',
      surface: '#001d3d',
      text: '#f2f5fa',
      primary: '#ffc300',
      accent: '#ffd60a',
      secondary: '#003566',
    },
  },
  {
    id: 'lak-goud',
    name: 'Lak & Goud',
    mood: 'Ons eigen palet: lakrood zegel en een gouden geluksmunt.',
    palette: ['#1c1917', '#a4161a', '#e0a526', '#1f6f5c', '#fbf6ee'],
    scheme: 'light',
    base: {
      bg: '#fbf6ee',
      surface: WHITE,
      text: '#1c1917',
      primary: '#a4161a',
      accent: '#e0a526',
      secondary: '#1f6f5c',
    },
  },
];

/** The house style: what everyone sees until they pick another palette on the Stijlen page. */
export const DEFAULT_THEME: ThemeId = 'sunny-beach';

export function themeById(id: string | null | undefined): Theme | undefined {
  return THEMES.find((t) => t.id === id);
}

/** The coolors.co page of a palette. */
export function coolorsUrl(theme: Theme): string {
  return `https://coolors.co/${theme.palette.map((c) => c.slice(1)).join('-')}`;
}

/**
 * Every CSS custom property of a theme, derived from its six base colours. Text colours are
 * adjusted (darker on light themes, lighter on dark ones) until they reach WCAG AA, so every
 * theme is readable whatever the palette: 4.5:1 for text, 3:1 for borders and focus.
 */
export function themeVars(theme: Theme): Record<string, string> {
  const { bg, surface, text, primary, accent, secondary, danger = '#c62828' } = theme.base;
  const dark = theme.scheme === 'dark';

  const surface2 = mix(surface, text, dark ? 0.08 : 0.04);
  const backgrounds = [bg, surface, surface2];

  const darkText = dark ? bg : text;
  /** A fill and the text on it: the fill is adjusted until its text reaches 4.5:1. */
  const fill = (colour: string) => {
    const on = textOn(colour, darkText);
    return { fill: ensureContrast(colour, [on], 4.5), on };
  };

  const p = fill(primary);
  const a = fill(accent);
  const s = fill(secondary);

  const primarySoft = mix(primary, surface, dark ? 0.82 : 0.9);
  const accentSoft = mix(accent, surface, dark ? 0.82 : 0.85);
  const secondarySoft = mix(secondary, surface, dark ? 0.7 : 0.88);
  const dangerSoft = mix(danger, surface, dark ? 0.8 : 0.92);

  return {
    'color-scheme': theme.scheme,
    '--bg': bg,
    '--surface': surface,
    '--surface-2': surface2,
    '--text': ensureContrast(text, backgrounds, 7),
    '--text-2': ensureContrast(mix(text, surface, 0.35), backgrounds, 4.5),
    '--line': mix(surface, text, dark ? 0.18 : 0.12),
    '--field-border': ensureContrast(mix(text, surface, 0.55), [bg, surface], 3),

    '--primary': p.fill,
    '--on-primary': p.on,
    '--primary-hover': mix(p.fill, p.on === WHITE ? '#000000' : WHITE, 0.15),
    '--primary-soft': primarySoft,
    '--primary-ink': ensureContrast(primary, [...backgrounds, primarySoft], 4.5),

    '--accent': a.fill,
    '--on-accent': a.on,
    '--accent-soft': accentSoft,
    '--accent-ink': ensureContrast(accent, [...backgrounds, accentSoft], 4.5),

    '--secondary': s.fill,
    '--on-secondary': s.on,
    '--secondary-soft': secondarySoft,
    '--secondary-ink': ensureContrast(secondary, [...backgrounds, secondarySoft], 4.5),

    /* Errors: readable on every background and on its soft tint. */
    '--danger': ensureContrast(danger, [...backgrounds, dangerSoft], 4.5),
    '--danger-soft': dangerSoft,

    '--focus': ensureContrast(primary, backgrounds, 3),
    /* The light edge of liquid glass: bright on light themes, a faint line on dark ones. */
    '--glass-hi': dark ? 'rgb(255 255 255 / 0.16)' : 'rgb(255 255 255 / 0.85)',
    /* "r g b" for rgb(var(--shadow-colour) / alpha). */
    '--shadow-colour': dark ? '0 0 0' : '15 23 42',
  };
}
