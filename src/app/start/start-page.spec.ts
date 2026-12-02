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

  it('puts only the city name of a chosen suggestion in the form, and asks its weather at once', async () => {
    city.focus();
    type('Ak');
    await wait(PLACES_DELAY);
    const option = fixture.nativeElement.querySelector('[role="option"]') as HTMLElement;
    expect(option.textContent).toContain('Duitsland');

    option.click();
    fixture.detectChanges();
    await wait(0);

    expect(city.value).toBe('Aken');
    expect(api.weather).toHaveBeenCalledWith('Aken', expect.anything());
    expect(api.weather).not.toHaveBeenCalledWith('Aken, Duitsland', expect.anything());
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
