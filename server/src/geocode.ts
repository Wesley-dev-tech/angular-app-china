/**
 * Finds cities by name with the free Open-Meteo geocoder (no key needed). It knows Dutch names
 * ("Aken", "Luik", "Peking"), so the weather can be asked by coordinates. The names it gives are
 * brought in line with the Taalunie (place-names-nl.ts): "Shanghai, China", not "Sjanghai".
 */
import { SEARCH_NAMES, cityName, countryName } from './place-names-nl.ts';

/** A city the geocoder found, with its Dutch name. */
export interface Place {
  /** Dutch name following the Taalunie, e.g. "Aken" or "Shanghai". */
  name: string;
  /** Dutch country name following the Taalunie, e.g. "Duitsland". */
  country: string;
  /** ISO 3166-1 alpha-2, e.g. "DE". */
  countryCode: string;
  latitude: number;
  longitude: number;
}

/** Looks one city up. Undefined when nothing was found or the geocoder could not answer. */
export interface Geocoder {
  find(city: string, signal?: AbortSignal): Promise<Place | undefined>;
}

/** Suggests cities while someone types. Empty when nothing was found or on an error. */
export interface PlaceFinder {
  suggest(query: string, signal?: AbortSignal): Promise<Place[]>;
}

/** The name to show: always the city and its country, e.g. "Aken, Duitsland", "Balen, België". */
export function placeLabel(place: Pick<Place, 'name' | 'country'>): string {
  return place.country ? `${place.name}, ${place.country}` : place.name;
}

/** One result of the Open-Meteo search, the fields that are used. */
export interface SearchResult {
  name?: string;
  latitude?: number;
  longitude?: number;
  /** GeoNames feature code: PPL, PPLC, PPLA ... for a populated place. */
  feature_code?: string;
  country?: string;
  country_code?: string;
  admin1?: string;
  population?: number;
}

/** The app is Belgian: a real town in Belgium or the Netherlands comes before the same name abroad. */
const HOME = new Set(['BE', 'NL']);
/** Hamlets with the name of a world city ("Parijs" in Zeeland) have no or a tiny population. */
const HOME_MIN_POPULATION = 5000;

const lower = (text: string) => text.trim().toLocaleLowerCase('nl');

/** A result with its Taalunie names, or undefined when it has no name or coordinates. */
export function toPlace(result: SearchResult): Place | undefined {
  const { name, latitude, longitude } = result;
  if (!name || typeof latitude !== 'number' || typeof longitude !== 'number') return undefined;
  const countryCode = (result.country_code ?? '').toUpperCase();
  return {
    name: cityName(countryCode, name),
    country: countryName(countryCode, result.country ?? ''),
    countryCode,
    latitude,
    longitude,
  };
}

const isTown = (r: SearchResult) => (r.feature_code ?? '').startsWith('PPL');
const isHomeTown = (r: SearchResult) =>
  HOME.has((r.country_code ?? '').toUpperCase()) && (r.population ?? 0) >= HOME_MIN_POPULATION;

/**
 * Towns only: Belgian and Dutch towns first (the largest first), then the rest in the order of
 * the geocoder (relevance, population).
 */
function ranked(results: SearchResult[]): SearchResult[] {
  const towns = results.filter(isTown);
  const home = towns.filter(isHomeTown).sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  return [...home, ...towns.filter((r) => !isHomeTown(r))];
}

/**
 * The one place meant by a name. "Bergen, België" (a label from the suggestions) searches
 * "Bergen" and takes the result in that country or province. Without such a hint: a Belgian or
 * Dutch town with exactly that name, else the first town of the geocoder, else its first result.
 * (Not any town with exactly that name: "Tokyo" is a village in Papua New Guinea, the capital
 * of Japan is called "Tokio" in Dutch and comes first.)
 */
export function pickPlace(results: SearchResult[], name: string, hint = ''): Place | undefined {
  const wanted = lower(name);
  const where = lower(hint);
  const sameName = (r: SearchResult) => {
    const place = toPlace(r);
    return !!place && (lower(place.name) === wanted || lower(r.name ?? '') === wanted);
  };
  const inHint = (r: SearchResult) => {
    const place = toPlace(r);
    return (
      !!place &&
      [place.country, r.country ?? '', r.admin1 ?? ''].some((n) => n && lower(n).startsWith(where))
    );
  };
  const towns = ranked(results);
  const best =
    (where && (towns.find((r) => sameName(r) && inHint(r)) ?? towns.find(inHint))) ||
    towns.find((r) => isHomeTown(r) && sameName(r)) ||
    towns.find((r) => !isHomeTown(r)) ||
    towns[0] ||
    results[0];
  return best ? toPlace(best) : undefined;
}

/** The town meant by a name from SEARCH_NAMES ("Kiev"), among the results of its search term. */
function aliasPlace(results: SearchResult[], countryCode: string): Place | undefined {
  const town = ranked(results).find((r) => (r.country_code ?? '').toUpperCase() === countryCode);
  return town && toPlace(town);
}

/** Up to `max` suggestions: towns only, Belgian and Dutch towns first, every label once. */
export function suggestPlaces(results: SearchResult[], max = 5): Place[] {
  const places = ranked(results).flatMap((result) => toPlace(result) ?? []);
  return uniquePlaces(places, max);
}

/** Every label once, in the given order, at most `max`. */
function uniquePlaces(places: Place[], max = 5): Place[] {
  const seen = new Set<string>();
  return places
    .filter((place) => {
      const label = lower(placeLabel(place));
      if (seen.has(label)) return false;
      seen.add(label);
      return true;
    })
    .slice(0, max);
}

export interface OpenMeteoOptions {
  /** How long a search is remembered; cities do not move, so a day. */
  cacheMs?: number;
  /** After this the weather is asked by name instead, and there are no suggestions. */
  timeoutMs?: number;
  fetch?: typeof fetch;
}

const SEARCH = 'https://geocoding-api.open-meteo.com/v1/search';
/** Enough results for a small town such as Balen to be among them. */
const COUNT = 100;

export class OpenMeteoGeocoder implements Geocoder, PlaceFinder {
  private readonly cacheMs: number;
  private readonly timeoutMs: number;
  private readonly fetch: typeof fetch;
  private readonly cache = new Map<string, { at: number; results: SearchResult[] }>();

  constructor({
    cacheMs = 24 * 60 * 60_000,
    timeoutMs = 4000,
    fetch: fetchFn = fetch,
  }: OpenMeteoOptions = {}) {
    this.cacheMs = cacheMs;
    this.timeoutMs = timeoutMs;
    this.fetch = fetchFn;
  }

  async find(city: string, signal?: AbortSignal): Promise<Place | undefined> {
    const [name = '', ...rest] = city.split(',');
    const alias = SEARCH_NAMES[lower(name)];
    if (alias) {
      const results = await this.search(alias.search, signal);
      const place = results && aliasPlace(results, alias.countryCode);
      if (place) return place;
    }
    const results = await this.search(name, signal);
    return results && pickPlace(results, name, rest.join(','));
  }

  /**
   * Suggestions for the typed text. A name from SEARCH_NAMES that starts with it ("Bomb" for
   * Bombay) puts that city first, so old and Taalunie names that the geocoder does not know
   * still lead to the right city.
   */
  async suggest(query: string, signal?: AbortSignal): Promise<Place[]> {
    const typed = lower(query);
    const aliases =
      typed.length >= 3
        ? Object.entries(SEARCH_NAMES).filter(([alias]) => alias.startsWith(typed))
        : [];
    const first: Place[] = [];
    for (const [, alias] of aliases.slice(0, 2)) {
      const results = await this.search(alias.search, signal);
      const place = results && aliasPlace(results, alias.countryCode);
      if (place) first.push(place);
    }
    const results = await this.search(query, signal);
    return uniquePlaces([...first, ...(results ? suggestPlaces(results) : [])]);
  }

  /**
   * The results for one name, remembered for a day. Undefined when the geocoder did not answer
   * (an error, no network, too slow): that is not remembered, the next request tries again.
   */
  private async search(name: string, signal?: AbortSignal): Promise<SearchResult[] | undefined> {
    const key = lower(name);
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < this.cacheMs) return hit.results;

    const url =
      `${SEARCH}?name=${encodeURIComponent(name.trim())}` +
      `&count=${COUNT}&language=nl&format=json`;
    const timeout = AbortSignal.timeout(this.timeoutMs);

    let results: SearchResult[];
    try {
      const res = await this.fetch(url, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!res.ok) return undefined;
      results = ((await res.json()) as { results?: SearchResult[] }).results ?? [];
    } catch (err) {
      // The visitor left: stop. Anything else (timeout, network): carry on without.
      if (signal?.aborted) throw err;
      return undefined;
    }

    this.cache.set(key, { at: Date.now(), results });
    if (this.cache.size > 1000) this.cache.delete(this.cache.keys().next().value!);
    return results;
  }
}
