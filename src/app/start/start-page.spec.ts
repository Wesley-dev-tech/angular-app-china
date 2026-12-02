import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationExtras, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ChinaApi } from '../api/china-api';
import type { Animal, AnimalKey } from '../api/china.models';
import { PLACES_DELAY } from '../ui/city-field/city-field';
import { CITY_DELAY, StartPage } from './start-page';

describe('StartPage, weather in the preview', () => {
  let api: {
    animals: ReturnType<typeof vi.fn>;
    weather: ReturnType<typeof vi.fn>;
    horoscope: ReturnType<typeof vi.fn>;
    places: ReturnType<typeof vi.fn>;
  };
  let fixture: ComponentFixture<StartPage>;
  let city: HTMLInputElement;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    api = {
      animals: vi.fn().mockResolvedValue([]),
      places: vi.fn().mockResolvedValue([
        {
          label: 'Aken, Duitsland',
          name: 'Aken',
          country: 'Duitsland',
          countryCode: 'DE',
          latitude: 50.78,
          longitude: 6.08,
        },
      ]),
      // Never answers: the test is about when the weather is asked, not what it shows.
      weather: vi.fn().mockReturnValue(new Promise(() => undefined)),
      horoscope: vi.fn().mockReturnValue(new Promise(() => undefined)),
    };
    TestBed.configureTestingModule({
      imports: [StartPage],
      providers: [provideRouter([]), { provide: ChinaApi, useValue: api }],
    });
    fixture = TestBed.createComponent(StartPage);
    fixture.detectChanges();
    city = fixture.nativeElement.querySelector('#city') as HTMLInputElement;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function type(value: string): void {
    city.value = value;
    city.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** Let time pass, then let the effects and the resource of the preview run. */
  async function wait(ms: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  it('asks the weather while you type, once you stop typing, without Tab or a click', async () => {
    for (const value of ['Ba', 'Bal', 'Bale', 'Balen']) {
      type(value);
      await wait(CITY_DELAY / 5);
    }
    expect(api.weather).not.toHaveBeenCalled();

    await wait(CITY_DELAY);

    expect(api.weather).toHaveBeenCalledTimes(1);
    expect(api.weather).toHaveBeenCalledWith('Balen', expect.anything());
  });

  it('does not wait when you leave the field', async () => {
    type('Gent');
    city.dispatchEvent(new Event('change'));
    await wait(0);

    expect(api.weather).toHaveBeenCalledWith('Gent', expect.anything());
  });

  it('shows only the name of a chosen suggestion and asks the weather of that exact place at once', async () => {
    city.focus();
    type('Ak');
    await wait(PLACES_DELAY);
    const option = fixture.nativeElement.querySelector('[role="option"]') as HTMLElement;
    expect(option.textContent).toContain('Duitsland');

    option.click();
    fixture.detectChanges();
    await wait(0);

    expect(city.value).toBe('Aken');
    expect(api.weather).toHaveBeenCalledWith('Aken, Duitsland', expect.anything());
  });

  it('works as a plain field when the suggestions fail', async () => {
    api.places.mockRejectedValue(new Error('404'));
    type('Gent');
    await wait(CITY_DELAY);

    expect(fixture.nativeElement.querySelector('[role="option"]')).toBeNull();
    expect(api.weather).toHaveBeenCalledWith('Gent', expect.anything());
  });

  it('asks nothing for a city that is not valid yet', async () => {
    type('B');
    await wait(CITY_DELAY * 2);

    expect(api.weather).not.toHaveBeenCalled();
  });
});

describe('StartPage, the twelve animals', () => {
  const KEYS: AnimalKey[] = [
    'rat',
    'ox',
    'tiger',
    'rabbit',
    'dragon',
    'snake',
    'horse',
    'goat',
    'monkey',
    'rooster',
    'dog',
    'pig',
  ];
  const animals = KEYS.map(
    (key, i) =>
      ({
        key,
        order: i + 1,
        name: `Dier ${key}`,
        hanzi: '马',
        pinyin: 'ma',
        emoji: '*',
        years: [2020 + i - (i > 6 ? 12 : 0)],
      }) as Animal,
  );

  let scroll: ReturnType<typeof vi.fn<(arg?: boolean | ScrollIntoViewOptions) => void>>;
  let original: PropertyDescriptor | undefined;

  beforeEach(() => {
    localStorage.clear();
    scroll = vi.fn();
    original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Element.prototype.scrollIntoView = scroll;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: StartPage },
          { path: 'dierenriem', children: [] },
        ]),
        {
          provide: ChinaApi,
          useValue: {
            animals: vi.fn().mockResolvedValue(animals),
            weather: vi.fn().mockReturnValue(new Promise(() => undefined)),
            horoscope: vi.fn().mockReturnValue(new Promise(() => undefined)),
          },
        },
      ],
    });
  });

  afterEach(() => {
    if (original) {
      Object.defineProperty(Element.prototype, 'scrollIntoView', original);
    } else {
      delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });

  async function open(extras: NavigationExtras = {}) {
    const harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigate(['/'], extras);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    return { harness, root: harness.routeNativeElement! };
  }

  it('turns the seal of a tile over under the mouse, as on Dierenriem', async () => {
    const { harness, root } = await open();
    const tiles = Array.from(root.querySelectorAll<HTMLElement>('#twaalf-dieren .cycle-item'));
    expect(tiles).toHaveLength(12);
    expect(tiles[6]!.querySelector('app-flip-seal')?.getAttribute('aria-hidden')).toBe('true');

    const enter = new Event('pointerenter');
    Object.defineProperty(enter, 'pointerType', { value: 'mouse' });
    tiles[6]!.dispatchEvent(enter);
    harness.fixture.detectChanges();

    expect(tiles[6]!.querySelector('app-flip-seal')?.classList).toContain('flipped');
  });

  it('/#twaalf-dieren puts the card in view at once and the focus on the animal of Dierenriem', async () => {
    const { root } = await open({ fragment: 'twaalf-dieren', state: { dier: 'horse' } });

    const card = root.querySelector('#twaalf-dieren');
    expect(scroll).toHaveBeenCalled();
    expect(scroll.mock.contexts[0]).toBe(card);
    expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });
    expect(document.activeElement).toBe(card?.querySelector('[data-animal="horse"]'));
  });

  it('/#twaalf-dieren without an animal puts the focus on the title of the card', async () => {
    const { root } = await open({ fragment: 'twaalf-dieren' });

    expect(document.activeElement).toBe(root.querySelector('#cycle-title'));
  });

  it('leaves the page alone without the fragment', async () => {
    await open();

    expect(scroll).not.toHaveBeenCalled();
  });
});

/**
 * The form and Mijn geluk follow one saved profile (jsdom's own localStorage, cleared around
 * every test).
 */
describe('StartPage, the saved profile, "Wissen", "Opnieuw" and "Naar de start"', () => {
  const saved = { name: 'Wesley', birthDate: '1987-01-17', city: 'Bergen, Nederland' };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '', component: StartPage }]),
        {
          provide: ChinaApi,
          useValue: {
            animals: vi.fn().mockResolvedValue([]),
            // Answered (with an error) so the page gets stable; the preview is not under test.
            weather: vi.fn().mockRejectedValue(new Error('offline')),
            horoscope: vi.fn().mockRejectedValue(new Error('offline')),
            places: vi.fn().mockResolvedValue([]),
          },
        },
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
  });

  async function open(extras: NavigationExtras = {}) {
    const harness = await RouterTestingHarness.create();
    document.body.append(harness.fixture.nativeElement);
    await TestBed.inject(Router).navigate(['/'], extras);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    const root = harness.routeNativeElement!;
    const q = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
    return {
      harness,
      root,
      name: q<HTMLInputElement>('#name'),
      city: q<HTMLInputElement>('#city'),
      date: q<HTMLInputElement>('#birthDate'),
      clear: q<HTMLButtonElement>('.clear'),
      live: q<HTMLElement>('.form-head [aria-live="polite"]'),
    };
  }

  function errors(root: HTMLElement): string[] {
    return [...root.querySelectorAll('.field-error')]
      .map((p) => p.textContent!.trim())
      .filter(Boolean);
  }

  function invalid(root: HTMLElement): number {
    return root.querySelectorAll('[aria-invalid="true"]').length;
  }

  it('puts the title first, then the form, then the intro with the preview (DOM and Tab order)', async () => {
    const { root } = await open();
    const start = root.querySelector('.start')!;
    const order = [...start.children].map((el) =>
      el.classList.contains('hero-head')
        ? 'title'
        : el.matches('form')
          ? 'form'
          : el.classList.contains('hero')
            ? 'hero'
            : null,
    );
    expect(order.filter(Boolean)).toEqual(['title', 'form', 'hero']);
    // The head card holds the title and the intro; the preview card only the preview.
    expect(start.querySelector('h1')?.closest('.hero-head')).not.toBeNull();
    expect(start.querySelector('.lead')?.closest('.hero-head')).not.toBeNull();
    expect(start.querySelector('app-result-preview')?.closest('.hero')).not.toBeNull();
    expect(start.querySelector('.hero .lead')).toBeNull();

    // The first headings: the h1, then the form.
    const headings = [...start.querySelectorAll('h1, h2')].map((h) => h.textContent!.trim());
    expect(headings.slice(0, 2)).toEqual(['Jouw weer en Chinese horoscoop', 'Jouw gegevens']);

    // The first stop for Tab is in the form card.
    const focusable = start.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]',
    );
    expect(focusable?.closest('form')).not.toBeNull();
  });

  it('opens empty on a first visit, without errors, without moving the focus; Wissen is off', async () => {
    const { root, name, city, clear } = await open();

    expect(name.value).toBe('');
    expect(city.value).toBe('');
    expect(errors(root)).toEqual([]);
    expect(invalid(root)).toBe(0);
    expect(document.activeElement).not.toBe(name);
    expect(clear.getAttribute('aria-disabled')).toBe('true');
  });

  it('opens filled with the saved profile after a reload, the city by its name', async () => {
    localStorage.setItem('jiri.profile', JSON.stringify(saved));
    const { name, city, date, clear } = await open();

    expect(name.value).toBe('Wesley');
    expect(city.value).toBe('Bergen');
    expect(date.value).toBe('17-01-1987');
    expect(document.activeElement).not.toBe(name);
    expect(clear.hasAttribute('aria-disabled')).toBe(false);
  });

  it('Wissen: the form and the saved profile empty, no errors, the focus in Naam, announced', async () => {
    localStorage.setItem('jiri.profile', JSON.stringify(saved));
    const { harness, root, name, date, clear, live } = await open();
    expect(date.value).toBe('17-01-1987');

    // Errors first: Naam emptied and left, and a try to send.
    name.value = '';
    name.dispatchEvent(new Event('input'));
    name.dispatchEvent(new FocusEvent('blur'));
    harness.fixture.detectChanges();
    root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(errors(root).length).toBeGreaterThan(0);

    clear.focus();
    clear.click();
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(name.value).toBe('');
    expect(date.value).toBe('');
    expect(root.querySelector<HTMLInputElement>('#city')!.value).toBe('');
    expect(localStorage.getItem('jiri.profile')).toBeNull();
    expect(errors(root)).toEqual([]);
    expect(invalid(root)).toBe(0);
    expect(document.activeElement).toBe(name);
    expect(live.textContent?.trim()).toBe('Formulier gewist');
    expect(clear.getAttribute('aria-disabled')).toBe('true');

    // Typing again: the message goes, Wissen is back.
    name.value = 'A';
    name.dispatchEvent(new Event('input'));
    harness.fixture.detectChanges();
    expect(live.textContent?.trim()).toBe('');
    expect(clear.hasAttribute('aria-disabled')).toBe(false);
  });

  it('Wissen on an empty form does nothing', async () => {
    const { harness, clear, live } = await open();
    clear.click();
    harness.fixture.detectChanges();

    expect(live.textContent?.trim()).toBe('');
  });

  it('Opnieuw: the saved profile removed, an empty form without errors, the focus in Naam', async () => {
    localStorage.setItem('jiri.profile', JSON.stringify(saved));
    const { root, name } = await open({ state: { fresh: true } });

    expect(name.value).toBe('');
    expect(localStorage.getItem('jiri.profile')).toBeNull();
    expect(errors(root)).toEqual([]);
    expect(invalid(root)).toBe(0);
    expect(document.activeElement).toBe(name);
  });

  it('Naar de start: the focus in Naam, nothing cleared', async () => {
    localStorage.setItem('jiri.profile', JSON.stringify(saved));
    const { name } = await open({ state: { toForm: true } });

    expect(document.activeElement).toBe(name);
    expect(name.value).toBe('Wesley');
  });
});
