/** What the user enters on the start screen. It travels in the URL, so a link can be shared. */
export interface Profile {
  name: string;
  /** YYYY-MM-DD, as an <input type="date"> gives it. */
  birthDate: string;
  city: string;
}

/** The oldest birth date the API accepts (server/src/validate.ts). */
export const MIN_BIRTH_DATE = '1900-01-01';
export const MAX_NAME_LENGTH = 40;
export const MAX_CITY_LENGTH = 80;

/** Letters of any alphabet, spaces and , . ' - (the same rule as the API). */
const CITY_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} ,.'-]*$/u;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** A date as YYYY-MM-DD in the browser's own time zone. */
export function isoDay(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** True for a real calendar day in the form YYYY-MM-DD. */
export function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Why a name is not usable, or null when it is. */
export function nameProblem(name: string): string | null {
  const s = name.trim();
  if (!s) return 'Vul je naam in.';
  if (s.length > MAX_NAME_LENGTH)
    return `Je naam mag maximaal ${MAX_NAME_LENGTH} tekens lang zijn.`;
  return null;
}

/** Why a birth date is not usable, or null when it is. `today` is YYYY-MM-DD. */
export function birthDateProblem(birthDate: string, today: string): string | null {
  if (!birthDate) return 'Kies je geboortedatum.';
  if (!isRealDate(birthDate)) return 'Dit is geen bestaande datum.';
  if (birthDate < MIN_BIRTH_DATE) return 'Je geboortedatum mag niet voor 1900 liggen.';
  if (birthDate > today) return 'Je geboortedatum mag niet in de toekomst liggen.';
  return null;
}

/** Why a city is not usable, or null when it is. */
export function cityProblem(city: string): string | null {
  const s = city.trim();
  if (!s) return 'Vul je stad in.';
  if (s.length < 2) return 'Een stad heeft minstens 2 tekens.';
  if (s.length > MAX_CITY_LENGTH)
    return `Een stad mag maximaal ${MAX_CITY_LENGTH} tekens lang zijn.`;
  if (!CITY_PATTERN.test(s)) return "Gebruik alleen letters, spaties en , . ' -";
  return null;
}

/**
 * The city as people read it. After a suggestion was chosen, the profile (and the link) keeps
 * its label, e.g. "Bergen, Nederland", so the weather is that exact place; everywhere the city
 * is shown it reads "Bergen".
 */
export function cityName(city: string): string {
  return city.split(',')[0]!.trim();
}

/** The profile from the query params of a link, or null when something is missing or wrong. */
export function profileFromParams(
  params: { name?: string; birthDate?: string; city?: string },
  today: string,
): Profile | null {
  const profile: Profile = {
    name: (params.name ?? '').trim(),
    birthDate: (params.birthDate ?? '').trim(),
    city: (params.city ?? '').trim(),
  };
  const ok =
    !nameProblem(profile.name) &&
    !birthDateProblem(profile.birthDate, today) &&
    !cityProblem(profile.city);
  return ok ? profile : null;
}

/** The query params for a profile, trimmed. */
export function profileParams(profile: Profile): Profile {
  return {
    name: profile.name.trim(),
    birthDate: profile.birthDate,
    city: profile.city.trim(),
  };
}

/** Age in whole years on `today` (both YYYY-MM-DD). */
export function ageOn(birthDate: string, today: string): number {
  const [by, bm, bd] = birthDate.split('-').map(Number) as [number, number, number];
  const [ty, tm, td] = today.split('-').map(Number) as [number, number, number];
  const hadBirthday = tm > bm || (tm === bm && td >= bd);
  return ty - by - (hadBirthday ? 0 : 1);
}
