import { ensureContrast, mix, textOn, WHITE } from './color';

/** A colour palette from coolors.co and which of its colours play which role in the app. */
export interface Theme {
  /** The name of the palette on coolors.co. */
  name: string;
  /** The palette as it is on coolors.co, in its own order. */
  palette: readonly string[];
  scheme: 'light' | 'dark';
  base: {
    /** Page background. */
    bg: string;
    /** Cards and panels. */
    surface: string;
    text: string;
    /** Buttons, links, active tab, focus, the seal. */
    primary: string;
    /** Highlights: seal rims, lucky numbers. */
    accent: string;
    /** A calm second colour: secondary badges and tiles. */
    secondary: string;
    /** Errors and invalid fields. Defaults to a neutral red. */
    danger?: string;
  };
}

/*
 * The house style of JiRi: Sunny Beach Day from coolors.co. All five colours have a role:
 * Charcoal for text, Persian Green for buttons and the seal, Saffron for highlights and seal
 * rims, Sandy Brown as second colour and Burnt Sienna for errors (and the fire element). The
 * roles derived below are written out in the :root of src/styles.css; themes.spec.ts checks
 * that every pair reaches WCAG AA.
 */
export const HOUSE_STYLE: Theme = {
  name: 'Sunny Beach Day',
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
};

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
