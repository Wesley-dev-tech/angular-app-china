import { TestBed } from '@angular/core/testing';
import { ChinaApi } from '../api/china-api';
import type { Weather } from '../api/china.models';
import { WeatherCard, beaufort, dewPoint, todayRange } from './weather-card';

const balen: Weather = {
  city: 'Balen, Vlaanderen, België',
  temperature: 8.5,
  feelsLike: 7,
  humidity: 78,
  windSpeed: 10,
  kind: 'cloudy',
  label: 'Bewolkt',
  hanzi: '阴',
  timezone: 'Europe/Brussels',
  observedAt: '2026-12-02T15:00:00Z',
  todayMin: 4.2,
  todayMax: 10.6,
};

describe('dewPoint', () => {
  it('is the temperature itself in saturated air', () => {
    expect(dewPoint(12, 100)).toBeCloseTo(12, 5);
  });

  it('follows the Magnus formula', () => {
    expect(Math.round(dewPoint(8.5, 76))).toBe(5);
    expect(Math.round(dewPoint(25, 50))).toBe(14);
  });

  it('stays a number for 0% humidity', () => {
    expect(Number.isFinite(dewPoint(20, 0))).toBe(true);
  });
});

describe('beaufort', () => {
  it('maps km/h to the Beaufort scale with a Dutch name', () => {
    expect(beaufort(0)).toEqual({ force: 0, name: 'windstil' });
    expect(beaufort(5)).toEqual({ force: 1, name: 'zwak' });
    expect(beaufort(12)).toEqual({ force: 3, name: 'matig' });
    expect(beaufort(19.9)).toEqual({ force: 3, name: 'matig' });
    expect(beaufort(45)).toEqual({ force: 6, name: 'krachtig' });
    expect(beaufort(130)).toEqual({ force: 12, name: 'orkaan' });
  });
});

describe('todayRange', () => {
  it('rounds the lowest and highest temperature of today', () => {
    expect(todayRange(balen)).toEqual({ min: 4, max: 11 });
  });

  it('always holds the temperature right now', () => {
    expect(todayRange({ temperature: 12.4, todayMin: 4, todayMax: 9 })).toEqual({
      min: 4,
      max: 12,
    });
  });

  it('gives the reading itself for an older answer without day values', () => {
    expect(todayRange({ temperature: 8.5 })).toEqual({ min: 9, max: 9 });
  });
});

describe('WeatherCard', () => {
  async function render(weather: Weather): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [WeatherCard],
      providers: [{ provide: ChinaApi, useValue: { weather: vi.fn().mockResolvedValue(weather) } }],
    });
    const fixture = TestBed.createComponent(WeatherCard);
    fixture.componentRef.setInput('city', 'Balen');
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const labels = (root: HTMLElement) =>
    [...root.querySelectorAll('.stats .stat-label')].map((label) => label.textContent?.trim());

  it('shows six readings in two columns, row by row', async () => {
    const root = await render(balen);
    expect(labels(root)).toEqual([
      'Voelt als',
      'Vandaag',
      'Vochtigheid',
      'Dauwpunt',
      'Wind',
      'Windkracht',
    ]);
  });

  /** The visible parts of the tile Vandaag, e.g. ["min. 4°", "max. 11°"]. */
  const rangeParts = (root: HTMLElement) =>
    [...root.querySelectorAll('.stats li')[1]!.querySelectorAll('.range-part')].map((part) =>
      part.textContent?.replace(/\s+/g, ' ').trim(),
    );

  it('shows the lowest and highest temperature of today, with min. and max.', async () => {
    const root = await render(balen);
    const today = root.querySelectorAll('.stats li')[1]!;
    expect(rangeParts(root)).toEqual(['min. 4°', 'max. 11°']);
    expect(today.querySelector('.sr-only')?.textContent?.trim()).toBe(
      'minimum 4 graden, maximum 11 graden',
    );
    expect(today.querySelector('fa-icon')).not.toBeNull();
  });

  it('never shows an empty tile, also for an older answer without day values', async () => {
    const { todayMin: _min, todayMax: _max, ...older } = balen;
    const root = await render(older);
    expect(rangeParts(root)).toEqual(['min. 9°', 'max. 9°']);
    expect(root.textContent).not.toContain('niet bekend');
  });

  it('no longer shows when the weather was measured', async () => {
    const root = await render(balen);
    expect(root.textContent).not.toContain('Gemeten om');
    expect(root.querySelector('.stats time')).toBeNull();
  });

  it('shows the weather and the date in Dutch only, without Chinese characters', async () => {
    const root = await render(balen);
    expect(root.querySelector('.label')?.textContent?.trim()).toBe('Bewolkt');
    expect(root.querySelector('.lunar')).toBeNull();
    expect(root.querySelector('[lang^="zh"]')).toBeNull();
    expect(root.textContent).not.toMatch(/\p{Script=Han}/u);
  });
});
