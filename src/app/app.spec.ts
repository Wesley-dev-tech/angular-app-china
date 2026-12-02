import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { BRAND } from './brand/brand';
import { Profile } from './profile/profile';
import { ProfileStore } from './profile/profile.store';

describe('App', () => {
  const last = signal<Profile | null>(null);

  beforeEach(async () => {
    last.set(null);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: ProfileStore, useValue: { last: last.asReadonly() } },
      ],
    }).compileComponents();
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  function tabLinks(root: HTMLElement): HTMLAnchorElement[] {
    return Array.from(root.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Hoofdmenu"] a'));
  }

  it('creates the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('has one main menu with Start, Mijn geluk and Dierenriem', async () => {
    const root = await render();
    const links = tabLinks(root);

    // One navigation landmark: the same menu is the header pills and the mobile tab bar.
    expect(root.querySelectorAll('nav')).toHaveLength(1);
    expect(links.map((a) => a.textContent?.trim())).toEqual(['Start', 'Mijn geluk', 'Dierenriem']);
    expect(links.map((a) => new URL(a.href).pathname)).toEqual(['/', '/horoscoop', '/dierenriem']);
  });

  it('has no Chinese labels in the menu', async () => {
    const nav = (await render()).querySelector('nav[aria-label="Hoofdmenu"]');

    expect(nav?.querySelector('[lang|="zh"]')).toBeNull();
  });

  it('has a skip link to the main content', async () => {
    const root = await render();

    const skip = root.querySelector('a.skip-link');
    expect(skip?.getAttribute('href')).toBe('#inhoud');
    expect(skip?.textContent?.trim()).toBe('Naar de inhoud');
    const main = root.querySelector('main#inhoud');
    expect(main).not.toBeNull();
    expect(main?.getAttribute('tabindex')).toBe('-1');
  });

  it('opens "Mijn geluk" without query params when there is no last profile', async () => {
    const fortune = tabLinks(await render())[1]!;

    expect(new URL(fortune.href).search).toBe('');
  });

  it('opens "Mijn geluk" with the last profile as query params', async () => {
    last.set({ name: 'Wesley', birthDate: '1990-05-12', city: 'Balen' });

    const fortune = tabLinks(await render())[1]!;
    const url = new URL(fortune.href);

    expect(url.pathname).toBe('/horoscoop');
    expect(url.searchParams.get('name')).toBe('Wesley');
    expect(url.searchParams.get('birthDate')).toBe('1990-05-12');
    expect(url.searchParams.get('city')).toBe('Balen');
  });

  it('shows the current year and the brand in the footer', async () => {
    const footer = (await render()).querySelector('footer');

    expect(footer?.textContent).toContain(`© ${new Date().getFullYear()} ${BRAND.latin}`);
    expect(footer?.textContent).toContain(BRAND.meaning);
    // Two parts with a CSS divider, no separator character in the text.
    expect(footer?.querySelector('.copyright')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      `© ${new Date().getFullYear()} ${BRAND.latin} Designed by Wesley Bogaerts`,
    );
  });

  it('explains the name in the footer, in one row without links', async () => {
    const footer = (await render()).querySelector('footer');

    expect(footer?.querySelector('a')).toBeNull();
    expect(footer?.querySelector('.tagline [lang="zh-Hans"]')?.textContent).toBe(BRAND.hanzi);
    const tagline = footer?.querySelector('.tagline')?.textContent?.replace(/\s+/g, ' ');
    expect(tagline).toContain(`${BRAND.pinyin} is Chinees voor "${BRAND.meaning}".`);
    expect(tagline).toContain('Elke dag je weer en je Chinese horoscoop op één plek.');
  });

  it('shows the logo in the brand link, named by its visible wordmark', async () => {
    const brand = (await render()).querySelector('a.brand');

    expect(brand?.querySelector('app-logo')).not.toBeNull();
    // Label in name (WCAG 2.5.3): no aria-label, the name starts with the visible text.
    expect(brand?.hasAttribute('aria-label')).toBe(false);
    expect(brand?.textContent).toMatch(
      new RegExp(`${BRAND.hanzi}\\s*${BRAND.latin}[\\s\\S]*naar de start`),
    );
  });

  it('uses decorative Font Awesome icons in the menu', async () => {
    const root = await render();

    expect(
      root.querySelectorAll('nav[aria-label="Hoofdmenu"] fa-icon svg[aria-hidden="true"]'),
    ).toHaveLength(3);
  });
});
