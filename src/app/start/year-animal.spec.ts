import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Animal } from '../api/china.models';
import { YearAnimal } from './year-animal';

const element = (name: string) => ({
  key: 'fire',
  name,
  hanzi: '火',
  pinyin: 'huǒ',
  description: `${name} staat voor iets.`,
});
const force = { key: 'yang', name: 'Yang', hanzi: '阳', pinyin: 'yáng', description: '' };

/** Twelve animals like the API in 2026 (2020 was a rat year), years newest first. */
const ANIMALS = Array.from({ length: 12 }, (_, i) => {
  let latest = 2020 + i;
  if (latest > 2026) latest -= 12;
  return {
    key: `a${i + 1}`,
    order: i + 1,
    name: `Dier ${i + 1}`,
    hanzi: '马',
    pinyin: 'mǎ',
    element: element('Vuur'),
    force,
    traits: ['vrij'],
    luckyNumbers: [2, 3, 7],
    years: Array.from({ length: 8 }, (_, n) => latest - n * 12),
  };
}) as unknown as Animal[];

describe('YearAnimal', () => {
  async function render(animals?: readonly Animal[], loading = false): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [YearAnimal], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(YearAnimal);
    fixture.componentRef.setInput('animals', animals);
    fixture.componentRef.setInput('loading', loading);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it("shows this year's animal and next year's animal", async () => {
    const root = await render(ANIMALS);

    expect(root.querySelector('.year-name')?.textContent).toContain('Dier 7');
    expect(root.querySelector('.year-next')?.textContent).toContain('Dier 8');
    expect(root.querySelector('.year-next')?.textContent).toContain('2027');
  });

  it('lists the years oldest first, each with the element of that year', async () => {
    const tiles = Array.from((await render(ANIMALS)).querySelectorAll('.year-tile'));

    expect(tiles.map((t) => t.querySelector('.year-tile-year')?.textContent?.trim())).toEqual([
      '1942',
      '1954',
      '1966',
      '1978',
      '1990',
      '2002',
      '2014',
      '2026',
    ]);
    expect(tiles[0]?.textContent).toContain('Water');
    expect(tiles.at(-1)?.textContent).toContain('Vuur');
    expect(tiles.at(-1)?.classList).toContain('is-now');
    expect(tiles.at(-1)?.querySelector('.sr-only')?.textContent).toContain('dit jaar');
  });

  it('says so when the animals could not be loaded', async () => {
    const root = await render(undefined, false);

    expect(root.querySelector('.year-error')?.textContent).toContain('kon niet geladen worden');
  });
});
