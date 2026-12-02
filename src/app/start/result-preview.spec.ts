import { TestBed } from '@angular/core/testing';
import { ApiError, ChinaApi } from '../api/china-api';
import type { Horoscope, Weather } from '../api/china.models';
import { ResultPreview } from './result-preview';

const part = (key: string, name: string, hanzi: string, description: string) => ({
  key,
  name,
  hanzi,
  pinyin: '',
  description,
});

/** 17 January 1987: before Chinese New Year, so the Chinese year 1986, a Fire Tiger (yang). */
const tiger = {
  birthDate: '1987-01-17',
  birthYear: 1987,
  chineseYear: 1986,
  beforeChineseNewYear: true,
  animal: {
    key: 'tiger',
    order: 3,
    name: 'Tijger',
    hanzi: '虎',
    pinyin: 'hǔ',
    emoji: '*',
    // The fixed element of the tiger: the preview must show the element of the year instead.
    element: part('wood', 'Hout', '木', ''),
    force: part('yang', 'Yang', '阳', ''),
    traits: [],
    luckyNumbers: [1, 3, 4],
    years: [2022],
  },
  element: part('fire', 'Vuur', '火', 'Vuur staat voor passie.'),
  force: part('yang', 'Yang', '阳', 'Yang is de actieve kracht.'),
  yearName: '火虎年',
  saying: { animal: 'tiger', kind: 'quote', text: '' },
} as unknown as Horoscope;

const balen: Weather = {
  city: 'Balen, Vlaanderen, België',
  temperature: 6.4,
  feelsLike: 3.2,
  humidity: 80,
  windSpeed: 14.6,
  kind: 'cloudy',
  label: 'Bewolkt',
  hanzi: '阴',
  timezone: 'Europe/Brussels',
  observedAt: '2026-12-02T12:00:00Z',
};

describe('ResultPreview', () => {
  let api: { horoscope: ReturnType<typeof vi.fn>; weather: ReturnType<typeof vi.fn> };

  async function render(birthDate?: string, city?: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [ResultPreview],
      providers: [{ provide: ChinaApi, useValue: api }],
    });
    const fixture = TestBed.createComponent(ResultPreview);
    fixture.componentRef.setInput('birthDate', birthDate);
    fixture.componentRef.setInput('city', city);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (root: HTMLElement) => root.textContent?.replace(/\s+/g, ' ') ?? '';

  beforeEach(() => {
    api = {
      horoscope: vi.fn().mockResolvedValue(tiger),
      weather: vi.fn().mockResolvedValue(balen),
    };
  });

  it('shows 4 empty tiles built like filled ones, one short line each, and calls nothing', async () => {
    const root = await render();

    const tiles = [...root.querySelectorAll('.tile')];
    expect(tiles).toHaveLength(4);
    const parts = tiles.map((tile) => [
      tile.querySelector('.tile-label')!.textContent!.trim(),
      tile.querySelector('.value')!.textContent!.trim(),
      [...tile.querySelectorAll('.sub')].map((s) => s.textContent!.trim()),
      tile.querySelectorAll('.mark.placeholder fa-icon').length,
    ]);
    expect(parts).toEqual([
      ['Het weer nu', 'Je stad', ['Het weer van nu.'], 1],
      ['Jouw dier', 'Je dier', ['Uit je geboortedatum.'], 1],
      ['Element', 'Je element', ['Van je geboortejaar.'], 1],
      ['Kracht', 'Yin of yang', ['Van je geboortejaar.'], 1],
    ]);
    expect(api.horoscope).not.toHaveBeenCalled();
    expect(api.weather).not.toHaveBeenCalled();
  });

  it('shows the weather now in the city', async () => {
    const root = await render(undefined, 'Balen');

    expect(api.weather).toHaveBeenCalledWith('Balen', expect.anything());
    expect(text(root)).toContain('Nu in Balen');
    expect(text(root)).toContain('6° bewolkt');
    expect(text(root)).toContain('Voelt als 3°, wind 15 km/u');
  });

  it('shows the animal, element and force of the birth year, as on Mijn geluk', async () => {
    const root = await render('1987-01-17');

    expect(api.horoscope).toHaveBeenCalledWith('1987-01-17', expect.anything());
    // The animal tile: exactly the title and one line with the Chinese year, no Chinese name.
    const animal = root.querySelector('[aria-labelledby="pv-animal"] .text') as HTMLElement;
    expect(animal.querySelector('.value')?.textContent?.trim()).toBe('Vuur-Tijger');
    expect(text(animal.querySelector('.sub') as HTMLElement).trim()).toBe('Chinees jaar 1986');
    expect(animal.children.length).toBe(2);
    expect(animal.textContent).not.toContain('火虎年');
    expect(text(root)).toContain('Passie, moed en energie.');
    expect(text(root)).toContain('Actief en ondernemend.');
    expect(root.querySelector('[data-element="fire"]')).not.toBeNull();
    expect(text(root)).not.toContain('Hout');
  });

  it('names the element and animal of the year, with the Chinese year below', async () => {
    api.horoscope.mockResolvedValue({
      ...tiger,
      chineseYear: 1990,
      animal: { ...tiger.animal, key: 'horse', name: 'Paard', hanzi: '马' },
      element: part('metal', 'Metaal', '金', ''),
      yearName: '金马年',
    });
    const root = await render('1990-05-12');

    const animal = root.querySelector('[aria-labelledby="pv-animal"] .text') as HTMLElement;
    expect(animal.querySelector('.value')?.textContent?.trim()).toBe('Metaal-Paard');
    expect(text(animal.querySelector('.sub') as HTMLElement).trim()).toBe('Chinees jaar 1990');
    expect(animal.textContent).not.toContain('金马年');
  });

  it('says so when the city is not found', async () => {
    api.weather.mockRejectedValue(
      new ApiError('Deze stad vonden we niet.', 404, 'CITY_NOT_FOUND'),
    );
    const root = await render(undefined, 'Nergenshuizen');

    expect(root.querySelector('.error')?.textContent?.trim()).toBeTruthy();
  });
});
