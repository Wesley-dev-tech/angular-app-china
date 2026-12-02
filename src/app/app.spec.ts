import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { BRAND } from './brand/brand';
import { Profile } from './profile/profile';
import { ProfileStore } from './profile/profile.store';

@Component({ template: '<p class="page">Page</p>' })
class Page {}

/** The test DOM has no PointerEvent: an Event with the fields the swipe reads. */
function pointer(type: string, x: number, time: number, pointerType = 'touch'): Event {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    pointerId: { value: 1 },
    isPrimary: { value: true },
    clientX: { value: x },
    clientY: { value: 0 },
    timeStamp: { value: time },
  });
  return event;
}

describe('App', () => {
  const last = signal<Profile | null>(null);

  beforeEach(async () => {
    last.set(null);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: '', component: Page },
          { path: 'horoscoop', component: Page },
          { path: 'dierenriem', component: Page },
        ]),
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

  describe('swiping between the tabs on a phone', () => {
    let phone = true;

    beforeEach(() => {
      phone = true;
      window.matchMedia = vi.fn((query: string) => ({
        matches: query.includes('max-width') && phone,
      })) as unknown as typeof window.matchMedia;
    });

    async function open(url: string) {
      const fixture = TestBed.createComponent(App);
      const router = TestBed.inject(Router);
      await router.navigateByUrl(url);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      return { fixture, router, root, main: root.querySelector('main')! };
    }

    async function swipe(
      fixture: { whenStable(): Promise<unknown> },
      target: Element,
      dx: number,
      pointerType = 'touch',
    ): Promise<void> {
      target.dispatchEvent(pointer('pointerdown', 0, 1000, pointerType));
      target.dispatchEvent(pointer('pointermove', dx / 4, 1050, pointerType));
      target.dispatchEvent(pointer('pointermove', dx, 1150, pointerType));
      target.dispatchEvent(pointer('pointerup', dx, 1200, pointerType));
      await fixture.whenStable();
    }

    function indicatorAt(root: HTMLElement): string {
      return root.querySelector<HTMLElement>('nav.main-nav')!.style.getPropertyValue('--tab-pos');
    }

    it('places the indicator under the current tab', async () => {
      const { root } = await open('/dierenriem');

      expect(root.querySelector('nav .nav-indicator')?.getAttribute('aria-hidden')).toBe('true');
      expect(indicatorAt(root)).toBe('2');
    });

    it('goes to the next tab on a swipe to the left, with the same link as the tab', async () => {
      last.set({ name: 'Wesley', birthDate: '1990-05-12', city: 'Balen' });
      const { fixture, router, root, main } = await open('/');

      await swipe(fixture, main.querySelector('.page')!, -90);

      const link = new URL(tabLinks(root)[1]!.href);
      expect(router.url).toBe(link.pathname + link.search);
      expect(router.url).toContain('/horoscoop?');
      expect(indicatorAt(root)).toBe('1');
    });

    it('goes to the previous tab on a swipe to the right', async () => {
      const { fixture, router, main } = await open('/dierenriem');

      await swipe(fixture, main, 90);

      expect(router.url).toBe('/horoscoop');
    });

    it('does not wrap around at the first and the last tab', async () => {
      const start = await open('/');
      await swipe(start.fixture, start.main, 90);
      expect(start.router.url).toBe('/');

      await start.router.navigateByUrl('/dierenriem');
      await start.fixture.whenStable();
      await swipe(start.fixture, start.main, -90);
      expect(start.router.url).toBe('/dierenriem');
    });

    it('does nothing on a short swipe, with a mouse or from 768px', async () => {
      const { fixture, router, main } = await open('/horoscoop');

      await swipe(fixture, main, -20);
      await swipe(fixture, main, -90, 'mouse');
      phone = false;
      await swipe(fixture, main, -90);

      expect(router.url).toBe('/horoscoop');
    });
  });
});
