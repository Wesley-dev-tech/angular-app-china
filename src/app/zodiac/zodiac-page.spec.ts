import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ApiError, ChinaApi } from '../api/china-api';
import type { Animal, AnimalKey, Saying } from '../api/china.models';
import { ZodiacPage } from './zodiac-page';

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
      saying: vi.fn().mockResolvedValue({
        animal: 'rat',
        kind: 'quote',
        text: 'Wie vroeg opstaat, vindt het graan.',
      } satisfies Saying),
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

  it('renders the 12 animals in the order of the cycle, with one h1', async () => {
    const { root } = await open();

    expect(root.querySelectorAll('h1')).toHaveLength(1);
    const buttons = animalButtons(root);
    expect(buttons).toHaveLength(12);
    expect(buttons.map((b) => b.querySelector('.name')?.textContent?.trim())).toEqual(NAMES);
    expect(buttons.every((b) => !b.hasAttribute('aria-current'))).toBe(true);
    expect(root.querySelector('app-zodiac-detail')).toBeNull();
  });

  /** Index in the cycle of the animal of `year` (1984 was a rat year). */
  const indexOf = (year: number) => (((year - 1984) % 12) + 12) % 12;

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

  it('suggests the animal of this year while nothing is chosen', async () => {
    const year = new Date().getFullYear();
    const { harness, root } = await open();

    const empty = root.querySelector<HTMLElement>('.panel-empty')!;
    expect(empty.querySelector('h2')?.textContent).toContain('Kies een dier');
    const suggest = empty.querySelector<HTMLButtonElement>('button')!;
    expect(suggest.textContent).toContain(NAMES[indexOf(year)]);
    suggest.click();
    await harness.fixture.whenStable();

    expect(root.querySelector('.panel-empty')).toBeNull();
    const heading = root.querySelector<HTMLElement>('app-zodiac-detail h2')!;
    expect(heading.textContent).toContain(NAMES[indexOf(year)]);
    expect(document.activeElement).toBe(heading);
  });

  it('"Ander dier kiezen" puts the focus back on the chosen animal', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    const back = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Ander dier kiezen'),
    )!;
    back.click();

    expect(document.activeElement).toBe(animalButtons(root)[10]);
  });

  it('opens a shared link on that animal', async () => {
    const { root } = await open('/dierenriem?dier=dog');

    expect(root.querySelector('app-zodiac-detail h2')?.textContent).toContain('Hond');
    expect(animalButtons(root)[10]!.getAttribute('aria-current')).toBe('true');
  });

  it('loads a new wisdom into a live region', async () => {
    const { harness, root } = await open('/dierenriem?dier=rat');

    const live = root.querySelector('[aria-live="polite"]')!;
    expect(live.getAttribute('aria-atomic')).toBe('true');
    expect(live.textContent?.trim()).toBe('');
    const next = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nieuwe wijsheid'),
    )!;
    next.click();
    await harness.fixture.whenStable();

    expect(api.saying).toHaveBeenCalledWith('rat', expect.any(AbortSignal));
    expect(live.textContent).toContain('Spreuk');
    expect(live.textContent).toContain('Wie vroeg opstaat, vindt het graan.');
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
