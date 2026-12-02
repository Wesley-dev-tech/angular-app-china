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

/** The years of an animal up to `year`, oldest first (the API lists them newest first). */
export function yearsUpTo(animal: Animal, year: number): number[] {
  return animal.years.filter((y) => y <= year).sort((a, b) => a - b);
}
