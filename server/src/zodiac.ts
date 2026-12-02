import type {
  Animal,
  AnimalKey,
  Element,
  ElementKey,
  Force,
  Horoscope,
  Saying,
} from './types.ts';
import { ANIMALS, ELEMENTS, FORCES, type AnimalRecord } from './zodiac-data.ts';

/** Returns a number from 0 (included) to 1 (not included), like Math.random. */
export type Random = () => number;

/** The elements in the order of the cycle: each one covers two years in a row. */
const ELEMENT_ORDER: readonly ElementKey[] = ['wood', 'fire', 'earth', 'metal', 'water'];

/** 1984 was a year of the wood rat: the start of a cycle of 60 years. */
const CYCLE_START = 1984;

/** `n` modulo `m`, also correct for negative numbers. */
const mod = (n: number, m: number) => ((n % m) + m) % m;

const chineseCalendar = new Intl.DateTimeFormat('en-u-ca-chinese', {
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * The year of the Chinese calendar a date (YYYY-MM-DD) falls in. Chinese New Year is on a
 * different day in January or February every year, so the calendar of Node (ICU) decides:
 * 1977-02-17 is still 1976 (dragon), 1977-02-18 is 1977 (snake).
 */
export function chineseYearOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  // Noon UTC: the same calendar day everywhere, whatever the time zone of the server.
  const parts = chineseCalendar.formatToParts(new Date(Date.UTC(y, m - 1, d, 12)));
  // 'relatedYear' is missing from the ES2024 lib types, but ICU does return it.
  const related = Number(parts.find((p) => (p.type as string) === 'relatedYear')?.value);
  if (Number.isInteger(related)) return related;
  // A Node without the Chinese calendar: New Year falls around 5 February on average.
  return date.slice(5) < '02-05' ? y - 1 : y;
}

export function animalOfYear(chineseYear: number): AnimalRecord {
  return ANIMALS[mod(chineseYear - CYCLE_START, 12)]!;
}

export function elementOfYear(chineseYear: number): Element {
  return ELEMENTS[ELEMENT_ORDER[Math.floor(mod(chineseYear - CYCLE_START, 10) / 2)]!];
}

/** Even years are yang, odd years are yin. */
export function forceOfYear(chineseYear: number): Force {
  return FORCES[mod(chineseYear, 2) === 0 ? 'yang' : 'yin'];
}

/** The public shape of an animal, with its eight most recent years up to `currentYear`. */
export function toAnimal(record: AnimalRecord, currentYear: number): Animal {
  const order = ANIMALS.indexOf(record);
  const latest = currentYear - mod(currentYear - CYCLE_START - order, 12);
  return {
    key: record.key,
    order: order + 1,
    name: record.name,
    hanzi: record.hanzi,
    pinyin: record.pinyin,
    emoji: record.emoji,
    element: ELEMENTS[record.element],
    force: FORCES[record.force],
    traits: record.traits,
    luckyNumbers: record.luckyNumbers,
    years: Array.from({ length: 8 }, (_, i) => latest - i * 12),
  };
}

export function findAnimal(key: AnimalKey): AnimalRecord {
  return ANIMALS.find((a) => a.key === key)!;
}

/** Every quote and feature of one animal, in a fixed order: the quotes, then the features. */
export function sayingsOf(record: AnimalRecord): Saying[] {
  return [
    ...record.quotes.map((text) => ({ animal: record.key, kind: 'quote' as const, text })),
    ...record.features.map((text) => ({ animal: record.key, kind: 'feature' as const, text })),
  ];
}

/** A random quote or feature of one animal. */
export function randomSaying(record: AnimalRecord, random: Random = Math.random): Saying {
  const pool = sayingsOf(record);
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]!;
}

/** Everything the zodiac says about one birth date. `today` is YYYY-MM-DD. */
export function horoscopeFor(birthDate: string, today: string, random?: Random): Horoscope {
  const birthYear = Number(birthDate.slice(0, 4));
  const chineseYear = chineseYearOf(birthDate);
  const record = animalOfYear(chineseYear);
  const element = elementOfYear(chineseYear);
  return {
    birthDate,
    birthYear,
    chineseYear,
    beforeChineseNewYear: chineseYear < birthYear,
    animal: toAnimal(record, chineseYearOf(today)),
    element,
    force: forceOfYear(chineseYear),
    yearName: `${element.hanzi}${record.hanzi}年`,
    saying: randomSaying(record, random),
  };
}
