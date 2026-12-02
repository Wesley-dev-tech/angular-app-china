import type { Animal } from '../api/china.models';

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
