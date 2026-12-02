import { TestBed } from '@angular/core/testing';
import {
  provideRouter,
  Router,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ApiError, ChinaApi } from '../api/china-api';
import type { Animal, AnimalKey, Saying } from '../api/china.models';
import { article as articleOfZodiac, yearElement } from './zodiac';
import { article, ZodiacPage } from './zodiac-page';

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
const NAMES = [
  'Rat',
  'Os',
  'Tijger',
  'Konijn',
  'Draak',
  'Slang',
  'Paard',
  'Geit',
  'Aap',
  'Haan',
  'Hond',
  'Varken',
];
const HANZI = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

/** Twelve animals with years up to `year`, like the API (1984 was a rat year). */
function animals(year = new Date().getFullYear()): Animal[] {
  return KEYS.map((key, i) => {
    const latest = year - ((((year - 1984 - i) % 12) + 12) % 12);
    return {
      key,
      order: i + 1,
      name: NAMES[i]!,
      hanzi: HANZI[i]!,
      pinyin: `pinyin-${key}`,
      emoji: '*',
      element: {
        key: 'water',
        name: 'Water',
        hanzi: '水',
        pinyin: 'shuǐ',
        description: `Water van ${key}.`,
      },
      force: { key: 'yang', name: 'Yang', hanzi: '阳', pinyin: 'yáng', description: 'Actief.' },
      traits: [`slim-${key}`, `snel-${key}`],
      luckyNumbers: [2, 3],
      years: Array.from({ length: 8 }, (_, n) => latest - n * 12),
    };
  });
}

describe('ZodiacPage', () => {
  let api: { animals: ReturnType<typeof vi.fn>; saying: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = {
      animals: vi.fn().mockResolvedValue([...animals()].reverse()), // order comes from `order`
      saying: vi.fn(async (animal: AnimalKey, kind: Saying['kind']) =>
        kind === 'quote'
          ? ({ animal, kind, text: 'Wie vroeg opstaat, vindt het graan.' } satisfies Saying)
          : ({ animal, kind, text: 'Een Rat ziet kansen die anderen missen.' } satisfies Saying),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dierenriem', component: ZodiacPage }], withComponentInputBinding()),
        { provide: ChinaApi, useValue: api },
      ],
    });
  });

  async function open(url = '/dierenriem') {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, ZodiacPage);
    await harness.fixture.whenStable();
    return { harness, root: harness.routeNativeElement! };
  }

  function animalButtons(root: HTMLElement): HTMLButtonElement[] {
    return Array.from(root.querySelectorAll<HTMLButtonElement>('button.animal'));
  }

  /** Index in the cycle of the animal of `year` (1984 was a rat year). */
  const indexOf = (year: number) => (((year - 1984) % 12) + 12) % 12;

  it('renders the 12 animals in the order of the cycle, with one h1', async () => {
    const { root } = await open();

    expect(root.querySelectorAll('h1')).toHaveLength(1);
    const buttons = animalButtons(root);
    expect(buttons).toHaveLength(12);
    expect(buttons.map((b) => b.querySelector('.name')?.textContent?.trim())).toEqual(NAMES);
  });

  it('shows the animal of this year in the panel until one is chosen, without a link', async () => {
    const year = new Date().getFullYear();
    const { root } = await open();

    expect(TestBed.inject(Router).url).toBe('/dierenriem');
    expect(root.querySelector('.panel-label')?.textContent?.trim()).toBe('Dier van dit jaar');
    const heading = root.querySelector<HTMLElement>('app-zodiac-detail h2')!;
    expect(heading.textContent).toContain(NAMES[indexOf(year)]);
    // Said once, by the label of the card: no second badge in the head.
    expect(root.querySelector('app-zodiac-detail .head')?.textContent).not.toContain('dit jaar');
    // Nothing was clicked: the focus stays where it was.
    expect(document.activeElement).not.toBe(heading);

    // The grid tells which animal is in the panel.
    const shown = animalButtons(root).filter((b) => b.getAttribute('aria-current') === 'true');
    expect(shown).toHaveLength(1);
    expect(shown[0]).toBe(animalButtons(root)[indexOf(year)]);
    expect(root.querySelector('.panel-empty')).toBeNull();
  });

  it('falls back to the animal of this year for an unknown animal in the link', async () => {
    const year = new Date().getFullYear();
    const { root } = await open('/dierenriem?dier=unicorn');

    expect(root.querySelector('app-zodiac-detail h2')?.textContent).toContain(NAMES[indexOf(year)]);
    expect(root.querySelector('.panel-label')?.textContent?.trim()).toBe('Dier van dit jaar');
  });

  it('marks the animal of this year', async () => {
    const year = new Date().getFullYear();
    const { root } = await open();

    const current = root.querySelectorAll('button.animal.current');
    expect(current).toHaveLength(1);
    expect(current[0]!.textContent).toContain(NAMES[indexOf(year)]);
    expect(current[0]!.textContent).toContain('dit jaar');
  });

  it('takes the current year from the API: before Chinese New Year it is last year', async () => {
    const chinese = new Date().getFullYear() - 1;
    api.animals.mockResolvedValueOnce(animals(chinese));
    const { root } = await open();

    const current = root.querySelectorAll('button.animal.current');
    expect(current).toHaveLength(1);
    expect(current[0]!.textContent).toContain(NAMES[indexOf(chinese)]);
    expect(current[0]!.textContent).toContain(String(chinese));
    expect(root.querySelector('.page-head')?.textContent).toContain(`Chinese jaar ${chinese}`);
  });

  it('names the animal of this year in the intro, with the right article', async () => {
    const year = new Date().getFullYear();
    const { root } = await open();

    const lead = root.querySelector('.page-head .lead')?.textContent?.replace(/\s+/g, ' ');
    const now = KEYS[indexOf(year)]!;
    expect(lead).toContain(
      `Het Chinese jaar ${year} hoort bij ${article(now)} ${NAMES[indexOf(year)]}.`,
    );
    expect(root.querySelector('.page-head .this-year')).toBeNull();
  });

  it('still exports the article helper for other screens (it lives in ./zodiac)', () => {
    expect(article).toBe(articleOfZodiac);
    expect(article('horse')).toBe('het');
    expect(article('rat')).toBe('de');
  });

  describe('the seal that turns over', () => {
    /** A pointer event as the browser sends it; the test DOM has no PointerEvent of its own. */
    function pointer(type: string, pointerType = 'mouse'): Event {
      const event = new Event(type);
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      return event;
    }

    it('every tile has a seal with the animal on its back, hidden from screen readers', async () => {
      const { root } = await open();
      const tiger = animalButtons(root)[2]!;

      const seal = tiger.querySelector<HTMLElement>('app-flip-seal.picture')!;
      expect(seal.getAttribute('aria-hidden')).toBe('true');
      expect(seal.querySelector('.back')?.textContent?.trim()).toBe('*');
      expect(root.querySelectorAll('button.animal app-flip-seal')).toHaveLength(12);
      // No emoji outside the backs of the seals; the tile keeps its name.
      const visible = Array.from(root.querySelectorAll('app-flip-seal')).reduce(
        (text, s) => text.replace(s.textContent ?? '', ''),
        root.textContent ?? '',
      );
      expect(visible).not.toContain('*');
      expect(tiger.querySelector('.name')?.textContent).toBe('Tijger');
      expect(tiger.classList).not.toContain('flipped');
    });

    it('turns over while the mouse is over a tile and back when it leaves', async () => {
      const { harness, root } = await open();
      const tiger = animalButtons(root)[2]!;

      tiger.dispatchEvent(pointer('pointerenter'));
      harness.fixture.detectChanges();
      expect(tiger.classList).toContain('flipped');
      // Only this tile.
      expect(root.querySelectorAll('.animal.flipped')).toHaveLength(1);

      tiger.dispatchEvent(pointer('pointerleave'));
      harness.fixture.detectChanges();
      expect(tiger.classList).not.toContain('flipped');
    });

    it('the large seal in the detail card turns over too, under the mouse', async () => {
      const { harness, root } = await open('/dierenriem?dier=horse');
      const portrait = root.querySelector<HTMLElement>('app-zodiac-detail app-flip-seal.portrait')!;
      expect(portrait.style.getPropertyValue('--seal')).toBe('72px');

      portrait.dispatchEvent(pointer('pointerenter'));
      harness.fixture.detectChanges();
      expect(portrait.classList).toContain('flipped');

      portrait.dispatchEvent(pointer('pointerleave'));
      harness.fixture.detectChanges();
      expect(portrait.classList).not.toContain('flipped');
    });
  });

  it('shows the details of the chosen animal and keeps it in the link', async () => {
    const { harness, root } = await open();

    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    animalButtons(root)[2]!.click(); // Tijger
    await harness.fixture.whenStable();

    // No scroll to the top by the router: the focus brings the detail into view.
    expect(navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { dier: 'tiger' },
        replaceUrl: true,
        scroll: 'manual',
      }),
    );
    expect(router.url).toBe('/dierenriem?dier=tiger');
    expect(animalButtons(root)[2]!.getAttribute('aria-current')).toBe('true');
    expect(animalButtons(root).filter((b) => b.hasAttribute('aria-current'))).toHaveLength(1);
    expect(root.querySelector('.panel-label')?.textContent?.trim()).toBe('Gekozen dier');
    const heading = root.querySelector<HTMLElement>('app-zodiac-detail h2')!;
    expect(heading.textContent).toContain('Tijger');
    expect(document.activeElement).toBe(heading);
    const detail = root.querySelector('app-zodiac-detail')!;
    expect(detail.textContent).toContain('Water van tiger.');
    expect(Array.from(detail.querySelectorAll('.tag')).map((t) => t.textContent?.trim())).toEqual([
      'slim-tiger',
      'snel-tiger',
    ]);
  });

  it('choosing the animal of this year writes it to the link and focuses its details', async () => {
    const year = new Date().getFullYear();
    const { harness, root } = await open();

    animalButtons(root)[indexOf(year)]!.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe(`/dierenriem?dier=${KEYS[indexOf(year)]}`);
    expect(root.querySelector('.panel-label')?.textContent?.trim()).toBe('Gekozen dier');
    const heading = root.querySelector<HTMLElement>('app-zodiac-detail h2')!;
    expect(heading.textContent).toContain(NAMES[indexOf(year)]);
    expect(document.activeElement).toBe(heading);
  });

  function backButton(root: HTMLElement): HTMLButtonElement {
    return Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Ander dier kiezen'),
    )!;
  }

  it('"Ander dier kiezen" sits in the head of the card, next to the name', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    expect(backButton(root).closest('.head')).not.toBeNull();
    expect(root.querySelector('app-zodiac-detail .head .order')?.textContent?.trim()).toBe(
      'Dier 11 van 12',
    );
  });

  it('names the animal in the heading and puts its character before the pinyin', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    expect(root.querySelector('app-zodiac-detail h2')?.textContent?.trim()).toBe('Hond');
    const say = root.querySelector<HTMLElement>('app-zodiac-detail .head .pinyin')!;
    expect(say.textContent?.trim()).toBe('狗 pinyin-dog');
    expect(say.getAttribute('aria-hidden')).toBe('true');
    expect(say.querySelector('.char')?.getAttribute('lang')).toBe('zh-Hans');
  });

  it('puts the character of the element and the force in a badge before the name', async () => {
    const { root } = await open('/dierenriem?dier=dog');
    const names = [...root.querySelectorAll('app-zodiac-detail .fact-name')];
    const parts = (name: Element | undefined) =>
      [...(name?.children ?? [])].map((part) => part.textContent?.trim());

    expect(names).toHaveLength(2);
    expect(parts(names[0])).toEqual(['水', 'Water', 'shuǐ']);
    expect(names[0]?.querySelector('.badge')?.getAttribute('data-element')).toBe('water');
    expect(parts(names[1])).toEqual(['阳', 'Yang', 'yáng']);
    expect(names[1]?.querySelector('.badge.force.yang')).not.toBeNull();
  });

  it('"Ander dier kiezen" goes straight to the twelve animals on the start page', async () => {
    const { root } = await open('/dierenriem?dier=dog');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    backButton(root).click();

    // The router does not scroll: the start page puts the card in view itself.
    expect(navigate).toHaveBeenCalledWith(['/'], {
      fragment: 'twaalf-dieren',
      state: { dier: 'dog' },
      scroll: 'manual',
    });
  });

  it('"Ander dier kiezen" on the default panel takes the animal of this year along', async () => {
    const year = new Date().getFullYear();
    const { root } = await open();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    backButton(root).click();

    expect(navigate).toHaveBeenCalledWith(
      ['/'],
      expect.objectContaining({ state: { dier: KEYS[indexOf(year)] } }),
    );
  });

  it('opens a shared link on that animal', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    expect(root.querySelector('app-zodiac-detail h2')?.textContent).toContain('Hond');
    expect(animalButtons(root)[10]!.getAttribute('aria-current')).toBe('true');
  });

  it('shows the element and force of the year on every card, in the order of the cycle', async () => {
    const { root } = await open();
    const natures = animalButtons(root).map((b) =>
      b
        .querySelector('.nature')
        ?.textContent?.replace(/[^A-Za-z]+/g, ' ')
        .trim(),
    );

    // The cycle starts at the latest rat year (2020 when this was written): Metal Rat, Yang.
    const rat = animals()[0]!.years[0]!;
    natures.forEach((nature, i) => {
      const year = rat + i;
      expect(nature).toBe(`${yearElement(year).name} ${year % 2 === 0 ? 'Yang' : 'Yin'}`);
    });
    if (rat === 2020) {
      expect(natures[0]).toBe('Metaal Yang');
      expect(natures[2]).toBe('Water Yang');
      expect(natures[11]).toBe('Metaal Yin');
    }
  });

  /** The wisdom box with this title ("Spreuk" or "Eigenschap"): its live region and button. */
  function wisdomBox(root: HTMLElement, title: string) {
    const section = Array.from(root.querySelectorAll('app-saying-box section')).find(
      (s) => s.querySelector('h3')?.textContent?.trim() === title,
    )!;
    return {
      live: section.querySelector('[aria-live="polite"]')!,
      button: section.querySelector('button')!,
    };
  }

  it('shows a quote and a feature right away, each in its own live region', async () => {
    const { root } = await open('/dierenriem?dier=rat');

    const quote = wisdomBox(root, 'Spreuk');
    const feature = wisdomBox(root, 'Eigenschap');
    expect(quote.live.getAttribute('aria-atomic')).toBe('true');
    expect(feature.live.getAttribute('aria-atomic')).toBe('true');
    expect(api.saying).toHaveBeenCalledTimes(2);
    expect(api.saying).toHaveBeenCalledWith('rat', 'quote', expect.any(AbortSignal), undefined);
    expect(api.saying).toHaveBeenCalledWith('rat', 'feature', expect.any(AbortSignal), undefined);
    expect(quote.live.textContent).toContain('Wie vroeg opstaat, vindt het graan.');
    expect(feature.live.textContent).toContain('Een Rat ziet kansen die anderen missen.');
  });

  it('"Nieuwe eigenschap" loads another feature, the quote stays', async () => {
    const { harness, root } = await open('/dierenriem?dier=rat');
    api.saying.mockResolvedValueOnce({
      animal: 'rat',
      kind: 'feature',
      text: 'Een Rat vergeet zelden een gezicht.',
    } satisfies Saying);

    const feature = wisdomBox(root, 'Eigenschap');
    expect(feature.button.textContent).toContain('Nieuwe eigenschap');
    feature.button.click();
    await harness.fixture.whenStable();

    expect(api.saying).toHaveBeenCalledTimes(3);
    expect(api.saying).toHaveBeenLastCalledWith(
      'rat',
      'feature',
      expect.any(AbortSignal),
      expect.objectContaining({ text: 'Een Rat ziet kansen die anderen missen.' }),
    );
    expect(feature.live.textContent).toContain('Een Rat vergeet zelden een gezicht.');
    expect(wisdomBox(root, 'Spreuk').live.textContent).toContain(
      'Wie vroeg opstaat, vindt het graan.',
    );
  });

  it('shows an alert with a retry button when the animals cannot be loaded', async () => {
    api.animals.mockRejectedValueOnce(
      new ApiError('De server is niet bereikbaar. Draait de API?', 0, 'NETWORK'),
    );
    const { harness, root } = await open();

    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'De server is niet bereikbaar',
    );
    expect(animalButtons(root)).toHaveLength(0);
    const status = root.querySelector('[role="status"]')!;
    expect(status.closest('[aria-busy]')).toBeNull();

    const retry = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Opnieuw proberen'),
    )!;
    retry.focus();
    retry.click();
    harness.fixture.detectChanges();

    // The button is gone while loading: the focus goes to the section title, not to <body>.
    expect(document.activeElement).toBe(root.querySelector('#animals-title'));
    expect(status.textContent).toContain('De dieren worden geladen');

    await harness.fixture.whenStable();

    expect(api.animals).toHaveBeenCalledTimes(2);
    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(root.querySelector('[role="status"]')).toBe(status);
    expect(status.textContent?.trim()).toBe('');
    expect(animalButtons(root)).toHaveLength(12);
  });
});

describe('ZodiacPage on arrival', () => {
  let scrolled: { card: Element; options: ScrollIntoViewOptions | undefined }[];

  beforeEach(() => {
    scrolled = [];
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value(this: HTMLElement, options?: ScrollIntoViewOptions) {
        scrolled.push({ card: this, options });
      },
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'dierenriem', component: ZodiacPage }],
          withComponentInputBinding(),
          withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
        ),
        {
          provide: ChinaApi,
          useValue: {
            animals: vi.fn().mockResolvedValue(animals()),
            saying: vi.fn(async (animal: AnimalKey, kind: Saying['kind']): Promise<Saying> => ({
              animal,
              kind,
              text: 'Een spreuk.',
            })),
          },
        },
      ],
    });
  });

  afterEach(() => {
    delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  /** Opens the page and waits for the router's scroll, the render and one frame. */
  async function arrive(url: string): Promise<HTMLElement> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, ZodiacPage);
    for (let i = 0; i < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      await harness.fixture.whenStable();
    }
    return harness.routeNativeElement!;
  }

  it('a link with ?dier= lands on that card at once, under the header, its heading focused', async () => {
    const root = await arrive('/dierenriem?dier=pig');

    const card = root.querySelector('app-zodiac-detail section.detail');
    expect(scrolled).toEqual([{ card, options: { block: 'start', behavior: 'instant' } }]);
    const heading = root.querySelector<HTMLElement>('app-zodiac-detail h2')!;
    expect(heading.textContent).toContain('Varken');
    expect(document.activeElement).toBe(heading);
  });

  it('without ?dier= the page stays at the top and the focus stays put', async () => {
    const root = await arrive('/dierenriem');

    expect(scrolled).toEqual([]);
    expect(document.activeElement).not.toBe(root.querySelector('app-zodiac-detail h2'));
  });

  it('a tile on the page brings its card up too, after the arrival', async () => {
    const root = await arrive('/dierenriem?dier=pig');
    scrolled = [];

    root.querySelectorAll<HTMLButtonElement>('button.animal')[0]!.click();
    for (let i = 0; i < 2; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }

    expect(scrolled).toHaveLength(1);
    expect(scrolled[0]!.card).toBe(root.querySelector('app-zodiac-detail section.detail'));
    expect(scrolled[0]!.options?.block).toBe('start');
    expect(document.activeElement?.textContent).toContain('Rat');
  });
});
