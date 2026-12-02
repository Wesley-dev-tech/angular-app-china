import type { Animal } from '../api/china.models';

/**
 * The current Chinese year, as the API sees it: the newest year of all animals. The server
 * builds `years` up to the Chinese year, so from 1 January until Chinese New Year this is
 * one lower than the Gregorian year. -Infinity for an empty list.
 */
export function chineseYear(animals: readonly Animal[]): number {
  return Math.max(...animals.map((a) => a.years[0] ?? -Infinity));
}

/** The most recent year of an animal up to `year` (the API lists them newest first). */
export function recentYear(animal: Animal, year: number): number | undefined {
  return animal.years.find((y) => y <= year);
}
