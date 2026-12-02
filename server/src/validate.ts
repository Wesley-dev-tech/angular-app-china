import { badRequest, notFound } from './errors.ts';
import type { AnimalKey } from './types.ts';
import { ANIMAL_KEYS } from './zodiac-data.ts';

/** The oldest birth date the API accepts. */
export const MIN_BIRTH_DATE = '1900-01-01';

/** Reads one optional string from a query string (rejects ?a=1&a=2 arrays). */
export function queryString(value: unknown, name: string): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') throw badRequest(`"${name}" mag maar één waarde hebben.`);
  return value.trim();
}

/** A city name: letters (any alphabet), spaces and , . ' - only. */
export function city(value: unknown): string {
  const s = queryString(value, 'city');
  if (!s || s.length < 2) throw badRequest('"city" is verplicht en heeft minstens 2 tekens nodig.');
  if (s.length > 80) throw badRequest('"city" mag maximaal 80 tekens lang zijn.');
  if (!/^[\p{L}\p{M}][\p{L}\p{M} ,.'-]*$/u.test(s)) {
    throw badRequest('"city" mag alleen letters, spaties en , . \' - bevatten.');
  }
  return s;
}

/**
 * A birth date as YYYY-MM-DD: a real calendar day, not before 1900 and not after `today`.
 * `today` is also YYYY-MM-DD; text in this form compares like dates.
 */
export function birthDate(value: unknown, today: string): string {
  const s = queryString(value, 'birthDate');
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw badRequest('"birthDate" is verplicht, in de vorm JJJJ-MM-DD (bv. 1990-05-12).');
  }
  const [y, m, d] = s.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  const real =
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  if (!real) throw badRequest(`"${s}" is geen bestaande datum.`);
  if (s < MIN_BIRTH_DATE) throw badRequest('"birthDate" mag niet voor 1900 liggen.');
  if (s > today) throw badRequest('"birthDate" mag niet in de toekomst liggen.');
  return s;
}

/** The `:animal` part of a route: one of the twelve keys, e.g. "snake". */
export function animalKey(value: unknown): AnimalKey {
  if (typeof value !== 'string' || !(ANIMAL_KEYS as readonly string[]).includes(value)) {
    throw notFound(`Onbekend dier. Kies een van: ${ANIMAL_KEYS.join(', ')}.`);
  }
  return value as AnimalKey;
}
