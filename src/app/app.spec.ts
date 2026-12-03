import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { App } from './app';
import { BRAND } from './brand/brand';
import { Profile } from './profile/profile';
import { ProfileStore } from './profile/profile.store';

/** A page with a tile that opens Dierenriem, like the twelve animals on the start page. */
@Component({
  imports: [RouterLink],
  template: '<p class="page">Page</p><a class="tile" routerLink="/dierenriem">Tile</a>',
})
class Page {}

/** A touch event as a phone sends it (the test DOM has no Touch of its own). */
function touch(type: string, x: number, time: number): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const point = { identifier: 1, clientX: x, clientY: 0 };
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' ? [] : [point] },
    changedTouches: { value: [point] },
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

  it('keeps the menu out of the header and the page, so the fixed tab bar hangs on the screen only', async () => {
    const root = await render();
    const nav = root.querySelector('nav[aria-label="Hoofdmenu"]')!;

    expect(nav.closest('header')).toBeNull();
    expect(nav.closest('main')).toBeNull();
    // Between the bar and the app shell there is one plain block: its dock.
    expect(nav.parentElement?.className).toBe('nav-dock');
    expect(nav.parentElement?.parentElement).toBe(root);
    // Still in reading order right after the header: logo first, then the menu, then the page.
    const order = Array.from(root.children);
    const at = (selector: string) => order.indexOf(root.querySelector(selector)!);
    expect(at('header')).toBeLessThan(at('.nav-dock'));
    expect(at('.nav-dock')).toBeLessThan(at('main'));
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
    // Three parts with a CSS divider, no separator character in the text.
    expect(footer?.querySelector('.copyright')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      `© ${new Date().getFullYear()} ${BRAND.latin} Designed by Wesley Bogaerts Privacy`,
    );
  });

  it('links to the privacy policy in the footer, a static page outside the router', async () => {
    const links = [...(await render()).querySelectorAll<HTMLAnchorElement>('footer a')];

    expect(links).toHaveLength(1);
    expect(links[0]!.textContent?.trim()).toBe('Privacy');
    expect(links[0]!.getAttribute('href')).toBe('/privacy.html');
    expect(links[0]!.closest('.copyright')).not.toBeNull();
  });

  it('explains the name in the footer, in one row without links', async () => {
    const footer = (await render()).querySelector('footer');

    expect(footer?.querySelector('.tagline a')).toBeNull();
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
      ms = 200,
    ): Promise<void> {
      target.dispatchEvent(touch('touchstart', 0, 1000));
      target.dispatchEvent(touch('touchmove', dx / 4, 1000 + ms / 4));
      target.dispatchEvent(touch('touchmove', dx, 1000 + ms / 2));
      target.dispatchEvent(touch('touchend', dx, 1000 + ms));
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
      // A mouse sends no touch events.
      main.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 0 }));
      main.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: -90 }));
      main.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: -90 }));
      await fixture.whenStable();
      phone = false;
      await swipe(fixture, main, -90);

      expect(router.url).toBe('/horoscoop');
    });

    it('swipes from a tile without opening it', async () => {
      const { fixture, router, main } = await open('/');
      const tile = main.querySelector<HTMLAnchorElement>('a.tile')!;

      await swipe(fixture, tile, -90);
      // The click a browser may send when the finger lifts.
      tile.click();
      await fixture.whenStable();

      expect(router.url).toBe('/horoscoop');
    });

    it('goes to the tab the pill is dragged to along the bar, without opening the tab under the finger', async () => {
      const { fixture, router, root } = await open('/');
      const nav = root.querySelector<HTMLElement>('nav.main-nav')!;
      Object.defineProperty(nav, 'clientWidth', { value: 360 });
      const start = tabLinks(root)[0]!;

      await swipe(fixture, start, 130, 900);
      start.click();
      await fixture.whenStable();

      expect(router.url).toBe('/horoscoop');
      expect(indicatorAt(root)).toBe('1');
    });

    it('still opens a tab with a tap', async () => {
      const { fixture, router, root } = await open('/');

      tabLinks(root)[2]!.click();
      await fixture.whenStable();

      expect(router.url).toBe('/dierenriem');
    });
  });
});
