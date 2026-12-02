import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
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

  it('has a tab bar with Start, Mijn lot and Dierenriem', async () => {
    const links = tabLinks(await render());

    expect(links).toHaveLength(3);
    expect(links.map((a) => a.textContent)).toEqual([
      expect.stringContaining('Start'),
      expect.stringContaining('Mijn lot'),
      expect.stringContaining('Dierenriem'),
    ]);
    expect(links.map((a) => new URL(a.href).pathname)).toEqual(['/', '/horoscoop', '/dierenriem']);
  });

  it('has a skip link to the main content', async () => {
    const root = await render();

    const skip = root.querySelector('a.skip-link');
    expect(skip?.getAttribute('href')).toBe('#inhoud');
    expect(root.querySelector('main#inhoud')).not.toBeNull();
  });

  it('opens "Mijn lot" without query params when there is no last profile', async () => {
    const fortune = tabLinks(await render())[1]!;

    expect(new URL(fortune.href).search).toBe('');
  });

  it('opens "Mijn lot" with the last profile as query params', async () => {
    last.set({ name: 'Wesley', birthDate: '1990-05-12', city: 'Balen' });

    const fortune = tabLinks(await render())[1]!;
    const url = new URL(fortune.href);

    expect(url.pathname).toBe('/horoscoop');
    expect(url.searchParams.get('name')).toBe('Wesley');
    expect(url.searchParams.get('birthDate')).toBe('1990-05-12');
    expect(url.searchParams.get('city')).toBe('Balen');
  });

  it('shows the current year in the footer', async () => {
    const footer = (await render()).querySelector('footer');

    expect(footer?.textContent).toContain(`© ${new Date().getFullYear()} FuXin`);
  });

  it('shows the logo in the brand link, named by its visible wordmark', async () => {
    const brand = (await render()).querySelector('a.brand');

    expect(brand?.querySelector('app-logo')).not.toBeNull();
    // Label in name (WCAG 2.5.3): no aria-label, the name starts with the visible text.
    expect(brand?.hasAttribute('aria-label')).toBe(false);
    expect(brand?.textContent).toMatch(/福信\s*FuXin[\s\S]*naar de start/);
  });

  it('uses decorative Font Awesome icons in the tab bar', async () => {
    const root = await render();

    expect(root.querySelectorAll('nav.tabbar fa-icon svg[aria-hidden="true"]')).toHaveLength(3);
  });
});
