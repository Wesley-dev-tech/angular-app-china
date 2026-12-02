import type { Animal } from '../api/china.models';

/** The most recent year of an animal up to `year` (the API lists them newest first). */
export function recentYear(animal: Animal, year: number): number | undefined {
  return animal.years.find((y) => y <= year);
}

/** Whether `year` is a year of this animal. */
export function isYearOf(animal: Animal, year: number): boolean {
  return recentYear(animal, year) === year;
}
