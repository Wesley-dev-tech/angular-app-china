/**
 * Finds a city by name with the free Open-Meteo geocoder (no key needed). It knows Dutch names
 * ("Aken", "Luik", "Peking") and answers in Dutch, so the weather can be asked by coordinates
 * and shown with a short Dutch name ("Aken, Duitsland").
 */

/** A city the geocoder found. */
export interface Place {
  /** Dutch name, e.g. "Aken". */
  name: string;
  /** Dutch country name, e.g. "Duitsland". */
  country: string;
  /** ISO 3166-1 alpha-2, e.g. "DE". */
  countryCode: string;
  latitude: number;
  longitude: number;
}

/** Looks a city up. Undefined when nothing was found or the geocoder could not answer. */
export interface Geocoder {
  find(city: string, signal?: AbortSignal): Promise<Place | undefined>;
}

/**
 * The name to show: the city and its country, or only the city in Belgium (the home country of
 * the app), e.g. "Aken, Duitsland" and "Balen".
 */
export function placeLabel(place: Place): string {
  if (place.countryCode === 'BE' || !place.country) return place.name;
  return `${place.name}, ${place.country}`;
}

/** One result of the Open-Meteo search, the fields that are used. */
interface SearchResult {
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  country_code?: string;
  admin1?: string;
}

const lower = (text: string) => text.trim().toLocaleLowerCase('nl');

/**
 * The best result. "Bergen, België" searches "Bergen" and prefers the result whose country or
 * province starts with "België"; without such a hint the first (most populous) result wins.
 */
export function pickPlace(results: SearchResult[], hint: string): Place | undefined {
  const usable = results.filter(
    (r) => r.name && typeof r.latitude === 'number' && typeof r.longitude === 'number',
  );
  const wanted = lower(hint);
  const best =
    (wanted &&
      usable.find(
        (r) =>
          lower(r.country ?? '').startsWith(wanted) ||
          lower(r.admin1 ?? '').startsWith(wanted) ||
          lower(r.country_code ?? '') === wanted,
      )) ||
    usable[0];
  if (!best) return undefined;
  return {
    name: best.name!,
    country: best.country ?? '',
    countryCode: (best.country_code ?? '').toUpperCase(),
    latitude: best.latitude!,
    longitude: best.longitude!,
  };
}

export interface OpenMeteoOptions {
  /** How long a name is remembered; cities do not move, so a day. */
  cacheMs?: number;
  /** After this the weather is asked by name instead. */
  timeoutMs?: number;
  fetch?: typeof fetch;
}

const SEARCH = 'https://geocoding-api.open-meteo.com/v1/search';

export class OpenMeteoGeocoder implements Geocoder {
  private readonly cacheMs: number;
  private readonly timeoutMs: number;
  private readonly fetch: typeof fetch;
  private readonly cache = new Map<string, { at: number; place: Place | undefined }>();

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
    const key = lower(city);
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < this.cacheMs) return hit.place;

    const [name = '', ...rest] = city.split(',');
    const hint = rest.join(',');
    const url =
      `${SEARCH}?name=${encodeURIComponent(name.trim())}` +
      `&count=${hint.trim() ? 10 : 1}&language=nl&format=json`;
    const timeout = AbortSignal.timeout(this.timeoutMs);

    let results: SearchResult[];
    try {
      const res = await this.fetch(url, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!res.ok) return undefined;
      results = ((await res.json()) as { results?: SearchResult[] }).results ?? [];
    } catch (err) {
      // The visitor left: stop. Anything else (timeout, network): ask the weather by name.
      if (signal?.aborted) throw err;
      return undefined;
    }

    const place = pickPlace(results, hint);
    this.cache.set(key, { at: Date.now(), place });
    if (this.cache.size > 1000) this.cache.delete(this.cache.keys().next().value!);
    return place;
  }
}
