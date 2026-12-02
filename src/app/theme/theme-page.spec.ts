import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { formatRatio, ThemePage } from './theme-page';
import { ThemeStore } from './theme.store';
import { coolorsUrl, DEFAULT_THEME, THEMES, themeVars } from './themes';

describe('ThemePage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  async function render() {
    const fixture = TestBed.createComponent(ThemePage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const store = TestBed.inject(ThemeStore);
    const card = (id: string) => el.querySelector<HTMLElement>(`li.theme[data-theme="${id}"]`)!;
    const button = (id: string) => card(id).querySelector<HTMLButtonElement>('button')!;
    return { fixture, el, store, card, button };
  }

  it('shows one card per theme, each with its name and five colours', async () => {
    const { el, card } = await render();
    expect(el.querySelectorAll('li.theme').length).toBe(THEMES.length);
    for (const theme of THEMES) {
      const c = card(theme.id);
      expect(c.querySelector('h3')!.textContent!.trim()).toBe(theme.name);
      const hexes = [...c.querySelectorAll('.hex')].map((h) => h.textContent!.trim());
      expect(hexes).toEqual([...theme.palette]);
    }
  });

  it('marks only the dark theme as dark', async () => {
    const { el } = await render();
    const dark = [...el.querySelectorAll('li.theme')].filter((c) =>
      c.textContent!.includes('Donker thema'),
    );
    expect(dark.map((c) => c.getAttribute('data-theme'))).toEqual(
      THEMES.filter((t) => t.scheme === 'dark').map((t) => t.id),
    );
  });

  it('applies a palette to the whole app, presses its button and announces it', async () => {
    const { fixture, el, store, card, button } = await render();
    const use = vi.spyOn(store, 'use');
    expect(button(DEFAULT_THEME).getAttribute('aria-pressed')).toBe('true');
    expect(card(DEFAULT_THEME).classList).toContain('is-active');

    const target = THEMES.find((t) => t.id === 'golden-twilight')!;
    button(target.id).focus();
    button(target.id).click();
    await fixture.whenStable();

    expect(use).toHaveBeenCalledWith(target.id);
    expect(store.id()).toBe(target.id);
    expect(button(target.id).getAttribute('aria-pressed')).toBe('true');
    expect(button(DEFAULT_THEME).getAttribute('aria-pressed')).toBe('false');
    expect(card(target.id).classList).toContain('is-active');
    expect(card(DEFAULT_THEME).classList).not.toContain('is-active');
    expect(el.querySelector('[role="status"]')!.textContent!.trim()).toBe(
      'Palet Golden Twilight toegepast op de hele app.',
    );
    expect(el.querySelector('.current-name')!.textContent!.trim()).toBe('Golden Twilight');
    // The same button keeps the focus.
    expect(document.activeElement).toBe(button(target.id));
  });

  it('marks the default palette as the house style, also in "Huidig palet" while it is active', async () => {
    const { fixture, el, store } = await render();
    const house = [...el.querySelectorAll('li.theme')].filter((c) => c.querySelector('.house'));
    expect(house.map((c) => c.getAttribute('data-theme'))).toEqual([DEFAULT_THEME]);
    expect(house[0]!.querySelector('.house')!.textContent).toContain('Huisstijl');
    const current = el.querySelector('section.current')!;
    expect(current.querySelector('.house')?.textContent).toContain('Huisstijl');

    store.use(THEMES.find((t) => t.id !== DEFAULT_THEME)!.id);
    await fixture.whenStable();
    expect(current.querySelector('.house')).toBeNull();
  });

  it('lists which colour of the active palette plays which role', async () => {
    const { el, store } = await render();
    const vars = themeVars(store.theme());
    const roles = [...el.querySelectorAll('.roles .role')].map((r) => [
      r.querySelector('.role-name')!.textContent!.trim(),
      r.querySelector('.hex')!.textContent!.trim(),
    ]);
    expect(roles).toEqual([
      ['Achtergrond', vars['--bg']],
      ['Vlak', vars['--surface']],
      ['Tekst', vars['--text']],
      ['Primair', vars['--primary']],
      ['Accent', vars['--accent']],
      ['Secundair', vars['--secondary']],
    ]);
  });

  it('links every palette to coolors.co in a new tab', async () => {
    const { card } = await render();
    for (const theme of THEMES) {
      const link = card(theme.id).querySelector<HTMLAnchorElement>('a.ext-link')!;
      expect(link.getAttribute('href')).toBe(coolorsUrl(theme));
      expect(link.target).toBe('_blank');
      expect(link.rel).toBe('noopener noreferrer');
      expect(link.textContent).toContain('(opent in nieuw tabblad)');
    }
  });

  it('gives each mini preview the custom properties of its theme, hidden and inert', async () => {
    const { card } = await render();
    for (const theme of THEMES) {
      const preview = card(theme.id).querySelector<HTMLElement>('.preview')!;
      const vars = themeVars(theme);
      expect(preview.getAttribute('aria-hidden')).toBe('true');
      expect(preview.hasAttribute('inert')).toBe(true);
      expect(preview.style.getPropertyValue('--bg')).toBe(vars['--bg']);
      expect(preview.style.getPropertyValue('--primary')).toBe(vars['--primary']);
      expect(preview.style.getPropertyValue('--on-primary')).toBe(vars['--on-primary']);
      expect(preview.querySelector('a, button, input, [tabindex]')).toBeNull();
    }
  });

  it('has no AXE violations', async () => {
    const { el } = await render();
    // jsdom has no layout, so AXE cannot measure colour contrast here (themes.spec.ts does).
    const result = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } });
    expect(result.passes.length).toBeGreaterThan(10);
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  it('shows contrast ratios rounded down to one decimal', async () => {
    expect(formatRatio(15.66)).toBe('15,6:1');
    expect(formatRatio(4.5)).toBe('4,5:1');
    expect(formatRatio(21)).toBe('21,0:1');
    const { card } = await render();
    const checks = [...card(DEFAULT_THEME).querySelectorAll('.check')].map((c) =>
      c.textContent!.replace(/\s+/g, ' ').trim(),
    );
    expect(checks[0]).toMatch(/^Tekst \d+,\d:1$/);
    expect(checks[1]).toMatch(/^Knop \d+,\d:1$/);
    expect(checks[2]).toBe('Voldoet aan WCAG AA');
  });
});
