import type { Animal, ElementKey } from '../api/china.models';

/** The element of each last digit of a Chinese year, in pairs: 0-1 metal, 2-3 water, ... */
const YEAR_ELEMENTS: readonly { key: ElementKey; name: string }[] = [
  { key: 'metal', name: 'Metaal' },
  { key: 'water', name: 'Water' },
  { key: 'wood', name: 'Hout' },
  { key: 'fire', name: 'Vuur' },
  { key: 'earth', name: 'Aarde' },
];

/**
 * The element of a Chinese year (the heavenly stem): it follows the last digit, two years per
 * element, so 2026 is a fire year and 1990 a metal year. The same rule as the API uses for the
 * element of a birth year.
 */
export function yearElement(year: number): { key: ElementKey; name: string } {
  return YEAR_ELEMENTS[Math.floor((((year % 10) + 10) % 10) / 2)]!;
}

/** `n` modulo `m`, also correct for negative numbers. */
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** The ten heavenly stems (天干) and twelve earthly branches (地支); 1984 was 甲子 (jiǎzǐ). */
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const STEM_PINYIN = ['jiǎ', 'yǐ', 'bǐng', 'dīng', 'wù', 'jǐ', 'gēng', 'xīn', 'rén', 'guǐ'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const BRANCH_PINYIN = [
  'zǐ', 'chǒu', 'yín', 'mǎo', 'chén', 'sì', 'wǔ', 'wèi', 'shēn', 'yǒu', 'xū', 'hài',
];

/**
 * The name of a Chinese year in the sixty-year cycle: its heavenly stem and earthly branch,
 * e.g. 2026 is 丙午 (bǐngwǔ), the year of the Fire Horse, and 1990 is 庚午 (gēngwǔ), Metal Horse.
 */
export function yearName(year: number): { hanzi: string; pinyin: string } {
  const s = mod(year - 1984, 10);
  const b = mod(year - 1984, 12);
  return { hanzi: `${STEMS[s]}${BRANCHES[b]}`, pinyin: `${STEM_PINYIN[s]}${BRANCH_PINYIN[b]}` };
}

/** The force of a Chinese year: even years are yang, odd years are yin (as the API). */
export function yearForce(year: number): 'Yang' | 'Yin' {
  return mod(year, 2) === 0 ? 'Yang' : 'Yin';
}

/**
 * Chinese New Year (the first day of the first month), as published by the Hong Kong
 * Observatory. A fixed table on purpose: the browser's Chinese calendar (ICU) puts 2027 a day
 * late. Outside the table the app simply shows no dates.
 */
const NEW_YEAR: Readonly<Record<number, string>> = {
  2020: '2020-01-25',
  2021: '2021-02-12',
  2022: '2022-02-01',
  2023: '2023-01-22',
  2024: '2024-02-10',
  2025: '2025-01-29',
  2026: '2026-02-17',
  2027: '2027-02-06',
  2028: '2028-01-26',
  2029: '2029-02-13',
  2030: '2030-02-03',
  2031: '2031-01-23',
  2032: '2032-02-11',
  2033: '2033-01-31',
  2034: '2034-02-19',
  2035: '2035-02-08',
};

/** First and last day (YYYY-MM-DD) of a Chinese year, when both are in the table. */
export function yearPeriod(year: number): { from: string; to: string } | undefined {
  const from = NEW_YEAR[year];
  const next = NEW_YEAR[year + 1];
  if (!from || !next) return undefined;
  const [y, m, d] = next.split('-').map(Number) as [number, number, number];
  const to = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  return { from, to };
}

/**
 * The current Chinese year, as the API sees it: the newest year of all animals. The server
 * builds `years` up to the Chinese year, so from 1 January until Chinese New Year this is
 * one lower than the Gregorian year. -Infinity for an empty list.
 */
export function chineseYear(animals: readonly Animal[]): number {
  return Math.max(...animals.map((a) => a.years[0] ?? -Infinity));
}

/**
 * The year of an animal in the current twelve-year cycle, which starts with the Rat: with a Rat
 * year of 2020 that is 2020 for the Rat up to 2031 for the Pig, so the animals in their order
 * read chronologically.
 */
export function cycleYear(animal: Animal, animals: readonly Animal[]): number | undefined {
  const ratYear = animals.find((a) => a.order === 1)?.years[0];
  return ratYear === undefined ? undefined : ratYear + animal.order - 1;
}

/**
 * The same, from the place in the cycle (1 = Rat) and the current Chinese year: the Rat year of
 * this cycle is the latest year up to now with (year - 1984) a multiple of 12.
 */
export function cycleYearOf(order: number, currentYear: number): number {
  return currentYear - mod(currentYear - 1984, 12) + order - 1;
}

/** The years of an animal up to `year`, oldest first (the API lists them newest first). */
export function yearsUpTo(animal: Animal, year: number): number[] {
  return animal.years.filter((y) => y <= year).sort((a, b) => a - b);
}
