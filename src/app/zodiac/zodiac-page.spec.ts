import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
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
    expect(root.querySelector('app-zodiac-detail .now')?.textContent).toContain('Dier van dit jaar');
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

    expect(root.querySelector('app-zodiac-detail h2')?.textContent).toContain(
      NAMES[indexOf(year)],
    );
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

  describe('the emoji that jumps out of a seal', () => {
    const popOf = (button: HTMLElement) => button.querySelector<HTMLElement>('.picture .pop');

    // Only the reduced-motion test replaces it; put back what the test DOM had.
    const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');

    afterEach(() => {
      if (original) {
        Object.defineProperty(window, 'matchMedia', original);
      } else {
        delete (window as { matchMedia?: unknown }).matchMedia;
      }
    });

    it('is not there at rest: no emoji anywhere on the page', async () => {
      const { root } = await open();

      expect(root.querySelector('.pop')).toBeNull();
      expect(root.textContent).not.toContain('*');
    });

    it('jumps out of the seal when the mouse comes over a tile, hidden from screen readers', async () => {
      const { harness, root } = await open();
      const tiger = animalButtons(root)[2]!;

      tiger.dispatchEvent(new Event('pointerenter'));
      await harness.fixture.whenStable();

      const pop = popOf(tiger)!;
      expect(pop.textContent).toBe('*');
      expect(pop.getAttribute('aria-hidden')).toBe('true');
      expect(pop.closest('[aria-hidden="true"]')).not.toBeNull();
      // Only this tile.
      expect(root.querySelectorAll('.pop')).toHaveLength(1);

      // When the jump is over, it leaves the DOM again.
      pop.dispatchEvent(new Event('animationend'));
      await harness.fixture.whenStable();
      expect(popOf(tiger)).toBeNull();
    });

    it('also jumps when a finger touches a tile, and a second touch does not restart it', async () => {
      const { harness, root } = await open();
      const dog = animalButtons(root)[10]!;

      dog.dispatchEvent(new Event('pointerdown'));
      await harness.fixture.whenStable();
      const pop = popOf(dog);
      expect(pop).not.toBeNull();

      dog.dispatchEvent(new Event('pointerdown'));
      await harness.fixture.whenStable();
      expect(popOf(dog)).toBe(pop);
    });

    it('does nothing when the user asks for less motion', async () => {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: vi.fn((query: string) => ({ matches: query.includes('reduce'), media: query })),
      });
      const { harness, root } = await open();
      const tiger = animalButtons(root)[2]!;

      tiger.dispatchEvent(new Event('pointerenter'));
      tiger.dispatchEvent(new Event('pointerdown'));
      await harness.fixture.whenStable();

      expect(root.querySelector('.pop')).toBeNull();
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

  it('"Ander dier kiezen" puts the focus back on the chosen animal', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    backButton(root).click();

    expect(document.activeElement).toBe(animalButtons(root)[10]);
  });

  it('"Ander dier kiezen" on the default panel focuses the animal of this year', async () => {
    const year = new Date().getFullYear();
    const { root } = await open();

    backButton(root).click();

    expect(document.activeElement).toBe(animalButtons(root)[indexOf(year)]);
  });

  it('opens a shared link on that animal', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    expect(root.querySelector('app-zodiac-detail h2')?.textContent).toContain('Hond');
    expect(animalButtons(root)[10]!.getAttribute('aria-current')).toBe('true');
  });

  it('shows the element and force of the year on every card, in the order of the cycle', async () => {
    const { root } = await open();
    const natures = animalButtons(root).map((b) =>
      b.querySelector('.nature')?.textContent?.replace(/[^A-Za-z]+/g, ' ').trim(),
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
