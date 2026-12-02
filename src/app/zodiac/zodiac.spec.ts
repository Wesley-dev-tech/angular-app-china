import type { Animal } from '../api/china.models';
import {
  chineseYear,
  cycleYear,
  cycleYearOf,
  yearElement,
  yearForce,
  yearName,
  yearPeriod,
  yearsUpTo,
} from './zodiac';

/** Twelve animals like the API in 2026: years newest first, up to the current Chinese year. */
function animals(current = 2026): Animal[] {
  return Array.from({ length: 12 }, (_, i) => {
    const order = i + 1;
    // 2020 was a rat year: the newest year of each animal up to `current`.
    let latest = 2020 + i;
    while (latest > current) latest -= 12;
    while (latest + 12 <= current) latest += 12;
    return {
      order,
      years: Array.from({ length: 5 }, (_, n) => latest - n * 12),
    } as unknown as Animal;
  });
}

describe('zodiac years', () => {
  const list = animals();

  it('finds the current Chinese year', () => {
    expect(chineseYear(list)).toBe(2026);
  });

  it('gives the twelve animals their year in this cycle, in chronological order', () => {
    const years = list.map((a) => cycleYear(a, list));

    expect(years).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031]);
  });

  it('lists the years of an animal oldest first, up to the current year', () => {
    const horse = list[6]!;

    expect(yearsUpTo(horse, 2026)).toEqual([1978, 1990, 2002, 2014, 2026]);
    expect(yearsUpTo(horse, 2025)).toEqual([1978, 1990, 2002, 2014]);
  });

  it('gives the element of a year by its last digit, like the API', () => {
    expect(yearElement(2026).name).toBe('Vuur');
    expect(yearElement(1990).name).toBe('Metaal');
    expect(yearElement(1984).name).toBe('Hout');
    expect(yearElement(1942).name).toBe('Water');
    expect(yearElement(1978).name).toBe('Aarde');
  });
});

describe('the Chinese year itself', () => {
  it('names a year by its heavenly stem and earthly branch', () => {
    expect(yearName(1984)).toEqual({ hanzi: '甲子', pinyin: 'jiǎzǐ' });
    expect(yearName(2026)).toEqual({ hanzi: '丙午', pinyin: 'bǐngwǔ' });
    expect(yearName(2027)).toEqual({ hanzi: '丁未', pinyin: 'dīngwèi' });
    expect(yearName(1990)).toEqual({ hanzi: '庚午', pinyin: 'gēngwǔ' });
    expect(yearName(1966).hanzi).toBe('丙午');
  });

  it('gives even years yang and odd years yin', () => {
    expect(yearForce(2026)).toBe('Yang');
    expect(yearForce(2027)).toBe('Yin');
    expect(yearForce(1987)).toBe('Yin');
  });

  it('knows the first and last day of a Chinese year', () => {
    expect(yearPeriod(2026)).toEqual({ from: '2026-02-17', to: '2027-02-05' });
    expect(yearPeriod(2024)).toEqual({ from: '2024-02-10', to: '2025-01-28' });
    expect(yearPeriod(2035)).toBeUndefined();
    expect(yearPeriod(1990)).toBeUndefined();
  });

  it('finds the year of an animal in the current cycle', () => {
    expect(cycleYearOf(1, 2026)).toBe(2020);
    expect(cycleYearOf(7, 2026)).toBe(2026);
    expect(cycleYearOf(12, 2026)).toBe(2031);
    expect(cycleYearOf(1, 2032)).toBe(2032);
  });
});
