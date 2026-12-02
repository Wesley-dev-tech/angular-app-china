/**
 * Small, pure colour helpers for the themes: mixing and WCAG 2 contrast.
 * Colours are 6-digit hex strings like "#a4161a".
 */

type Rgb = readonly [number, number, number];

function toRgb(hex: string): Rgb {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Rgb;
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b]
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * amount) as unknown as Rgb);
}

/** Relative luminance (WCAG 2). */
export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Lowest contrast of `fg` against every background. */
export function minContrast(fg: string, backgrounds: readonly string[]): number {
  return Math.min(...backgrounds.map((bg) => contrast(fg, bg)));
}

export const WHITE = '#ffffff';

/**
 * `fg`, made darker (on light backgrounds) or lighter (on dark ones) in small steps until it
 * reaches `ratio` against every background. Keeps the hue of the palette colour.
 */
export function ensureContrast(fg: string, backgrounds: readonly string[], ratio: number): string {
  const darkBackground = backgrounds.every((bg) => luminance(bg) < 0.18);
  const target = darkBackground ? WHITE : '#000000';
  let colour = fg;
  for (let step = 1; minContrast(colour, backgrounds) < ratio && step <= 40; step++) {
    colour = mix(fg, target, step * 0.025);
  }
  return colour;
}

/** The text colour (white or `dark`) that reads best on `fill`. */
export function textOn(fill: string, dark: string): string {
  return contrast(WHITE, fill) >= contrast(dark, fill) ? WHITE : dark;
}
