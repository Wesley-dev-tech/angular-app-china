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
    // The fixed element of the animal: deliberately not the element of any year shown below.
    element: element('Aardig'),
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

  const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, ' ').trim();

  it("names this year and next year by the element of the year, not the animal's", async () => {
    const root = await render(ANIMALS);

    // 2026 is 丙午: a Fire Horse year, yang, from 17 Feb 2026 up to 5 Feb 2027.
    expect(text(root.querySelector('.year-name'))).toContain('Vuur-Dier 7 2026 丙午年 bǐngwǔ nián');
    expect(text(root.querySelector('.year-facts'))).toContain('Yang');
    expect(text(root.querySelector('.year-period'))).toBe('Van 17 feb 2026 t/m 5 feb 2027');

    // 2027 is 丁未: a Fire Goat year, yin, from 6 Feb 2027.
    const next = text(root.querySelector('.year-next'));
    expect(next).toContain('2027');
    expect(next).toContain('Vuur-Dier 8 丁未年');
    expect(next).toContain('Yin · vanaf 6 feb 2027');

    expect(root.textContent).not.toContain('Aardig');
  });

  it('says when the same element and animal come back', async () => {
    const note = text((await render(ANIMALS)).querySelector('.year-years-note'));

    expect(note).toContain('het vorige Vuur-Dier 7 was in 1966');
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
