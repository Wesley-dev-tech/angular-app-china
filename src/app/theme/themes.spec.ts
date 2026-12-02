import { contrast, mix } from './color';
import { coolorsUrl, THEMES, themeById, themeVars } from './themes';

describe('color', () => {
  it('measures contrast like WCAG 2', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrast('#767676', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('mixes two colours', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
});

describe('themes', () => {
  it('have unique ids and a coolors.co link of their palette', () => {
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
    expect(coolorsUrl(themeById('fiery-ocean')!)).toBe(
      'https://coolors.co/780000-c1121f-fdf0d5-003049-669bbc',
    );
  });

  // WCAG 2.2 AA: 4.5:1 for text (1.4.3), 3:1 for borders of controls and focus (1.4.11).
  for (const theme of THEMES) {
    describe(theme.name, () => {
      const v = themeVars(theme);
      const backgrounds = [v['--bg']!, v['--surface']!, v['--surface-2']!];
      const atLeast = (fg: string, bgs: string[], ratio: number) =>
        bgs.forEach((bg) =>
          expect(contrast(v[fg]!, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(ratio),
        );

      it('has readable text on every background', () => {
        atLeast('--text', backgrounds, 4.5);
        atLeast('--text-2', backgrounds, 4.5);
        atLeast('--primary-ink', [...backgrounds, v['--primary-soft']!], 4.5);
        atLeast('--accent-ink', [...backgrounds, v['--accent-soft']!], 4.5);
        atLeast('--secondary-ink', [...backgrounds, v['--secondary-soft']!], 4.5);
        atLeast('--danger', [...backgrounds, v['--danger-soft']!], 4.5);
      });

      it('has readable text on its fills', () => {
        atLeast('--on-primary', [v['--primary']!, v['--primary-hover']!], 4.5);
        atLeast('--on-accent', [v['--accent']!], 4.5);
        atLeast('--on-secondary', [v['--secondary']!], 4.5);
      });

      it('has visible field borders and focus rings', () => {
        atLeast('--field-border', [v['--bg']!, v['--surface']!], 3);
        atLeast('--focus', backgrounds, 3);
      });
    });
  }
});
