import { HttpError, notFound, upstream } from './errors.ts';
import { OpenMeteoGeocoder, placeLabel, type Geocoder } from './geocode.ts';
import { countryOfAddress } from './place-names-nl.ts';
import type { Weather, WeatherKind } from './types.ts';

/** Where the current weather comes from. The tests use a fake one. */
export interface WeatherSource {
  current(city: string, signal?: AbortSignal): Promise<Weather>;
}

/** Dutch and Chinese label for every kind of weather the app can draw. */
export const WEATHER_LABELS: Record<WeatherKind, { label: string; hanzi: string }> = {
  sunny: { label: 'Zonnig', hanzi: '晴' },
  'clear-night': { label: 'Helder', hanzi: '晴' },
  'partly-cloudy': { label: 'Half bewolkt', hanzi: '多云' },
  'partly-cloudy-night': { label: 'Half bewolkt', hanzi: '多云' },
  cloudy: { label: 'Bewolkt', hanzi: '阴' },
  rain: { label: 'Regen', hanzi: '雨' },
  snow: { label: 'Sneeuw', hanzi: '雪' },
  fog: { label: 'Mist', hanzi: '雾' },
  wind: { label: 'Winderig', hanzi: '风' },
  storm: { label: 'Onweer', hanzi: '雷' },
};

/**
 * Visual Crossing names the weather with an icon id such as "partly-cloudy-day",
 * "showers-night" or "thunder-rain". This turns it into one of our own kinds.
 */
export function kindOfIcon(icon: string): WeatherKind {
  const night = icon.endsWith('night');
  if (icon.includes('thunder')) return 'storm';
  if (icon.includes('snow')) return 'snow';
  if (icon.includes('rain') || icon.includes('showers')) return 'rain';
  if (icon.includes('fog')) return 'fog';
  if (icon.includes('wind')) return 'wind';
  if (icon.includes('partly-cloudy')) return night ? 'partly-cloudy-night' : 'partly-cloudy';
  if (icon.includes('cloudy')) return 'cloudy';
  if (icon.includes('clear')) return night ? 'clear-night' : 'sunny';
  return 'cloudy';
}

/** The part of the Visual Crossing answer that is used. */
export interface TimelineResponse {
  resolvedAddress?: string;
  timezone?: string;
  currentConditions?: {
    datetimeEpoch?: number;
    temp?: number;
    feelslike?: number;
    humidity?: number;
    windspeed?: number;
    icon?: string;
  };
  /** The forecast per day, starting with today in the time zone of the city. */
  days?: { datetime?: string; tempmin?: number; tempmax?: number }[];
}

/** The local date ("2026-12-02") of a moment in a time zone, or undefined for an unknown zone. */
function localDate(at: Date, timeZone: string): string | undefined {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(at);
  } catch {
    return undefined;
  }
}

/**
 * The lowest and highest temperature of today: the day with the local date of the measurement,
 * else the first day (Visual Crossing starts at today). The temperature right now belongs to
 * today too, so the range always holds it; without day values the range is that one reading.
 */
export function todayRange(
  data: TimelineResponse,
  observedAt: Date,
  temperature: number,
): { todayMin: number; todayMax: number } {
  const days = data.days ?? [];
  const date = localDate(observedAt, data.timezone ?? 'UTC');
  const today = days.find((day) => day.datetime === date) ?? days[0];
  const min = typeof today?.tempmin === 'number' ? today.tempmin : temperature;
  const max = typeof today?.tempmax === 'number' ? today.tempmax : temperature;
  return { todayMin: Math.min(min, temperature), todayMax: Math.max(max, temperature) };
}

/** Turns the Visual Crossing answer into our own `Weather`. */
export function toWeather(data: TimelineResponse, city: string): Weather {
  const now = data.currentConditions;
  if (!now || typeof now.temp !== 'number') {
    throw upstream('De weerdienst gaf geen huidig weer terug.');
  }
  const kind = kindOfIcon(now.icon ?? '');
  const observedAt = new Date((now.datetimeEpoch ?? Date.now() / 1000) * 1000);
  return {
    city: data.resolvedAddress || city,
    temperature: now.temp,
    feelsLike: now.feelslike ?? now.temp,
    humidity: Math.round(now.humidity ?? 0),
    windSpeed: Math.round(now.windspeed ?? 0),
    kind,
    ...WEATHER_LABELS[kind],
    timezone: data.timezone ?? 'UTC',
    observedAt: observedAt.toISOString(),
    ...todayRange(data, observedAt, now.temp),
  };
}

/**
 * The name for a city the geocoder did not know: the name as it was asked, with the Dutch
 * country when Visual Crossing's address ends in a country we know ("Xanten, Duitsland");
 * else only the name as it was asked.
 */
export function askedLabel(city: string, address = ''): string {
  const name = city.split(',')[0]!.trim();
  const country = countryOfAddress(address);
  return country ? `${name}, ${country}` : city.trim();
}

export interface VisualCrossingOptions {
  apiKey: string;
  /** How long one city is remembered, so a reload does not use up the quota. */
  cacheMs?: number;
  fetch?: typeof fetch;
  /** Finds the city first (Dutch names, coordinates). Default: Open-Meteo with the same fetch. */
  geocoder?: Geocoder;
}

const TIMELINE =
  'https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline';

/**
 * The current weather from the Visual Crossing Timeline API (the suggestion in the
 * assignment). The key stays on the server: the Angular app only knows /api/weather.
 *
 * The city is looked up first with the geocoder, which knows Dutch names ("Aken", "Luik")
 * that Visual Crossing does not. Visual Crossing then gets the coordinates, and the answer
 * carries the short Dutch name. When the geocoder finds nothing or cannot answer, Visual
 * Crossing gets the name itself, as before.
 */
export class VisualCrossingWeather implements WeatherSource {
  private readonly apiKey: string;
  private readonly cacheMs: number;
  private readonly fetch: typeof fetch;
  private readonly geocoder: Geocoder;
  private readonly cache = new Map<string, { at: number; weather: Weather }>();

  constructor({
    apiKey,
    cacheMs = 10 * 60_000,
    fetch: fetchFn = fetch,
    geocoder,
  }: VisualCrossingOptions) {
    this.apiKey = apiKey;
    this.cacheMs = cacheMs;
    this.fetch = fetchFn;
    this.geocoder = geocoder ?? new OpenMeteoGeocoder({ fetch: fetchFn });
  }

  async current(city: string, signal?: AbortSignal): Promise<Weather> {
    if (!this.apiKey) {
      throw upstream(
        'Er is geen sleutel voor de weerdienst ingesteld (VISUAL_CROSSING_API_KEY).',
        503,
      );
    }
    const key = city.toLowerCase();
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < this.cacheMs) return hit.weather;

    const place = await this.geocoder.find(city, signal);
    const location = place ? `${place.latitude},${place.longitude}` : city;
    const url =
      `${TIMELINE}/${encodeURIComponent(location)}` +
      `?unitGroup=metric&include=current,days&iconSet=icons2&contentType=json` +
      `&key=${encodeURIComponent(this.apiKey)}`;

    let res: Response;
    try {
      res = await this.fetch(url, { signal });
    } catch (err) {
      if (signal?.aborted) throw err;
      throw upstream('De weerdienst is niet bereikbaar.');
    }
    if (!res.ok) throw await this.failure(res, city);

    const data = (await res.json()) as TimelineResponse;
    // Never the long address in the local language ("Köln, Nordrhein-Westfalen, Deutschland"):
    // the Dutch name from the geocoder, else the name as it was asked with the country.
    const label = place ? placeLabel(place) : askedLabel(city, data.resolvedAddress);
    const weather = { ...toWeather(data, city), city: label };
    this.cache.set(key, { at: Date.now(), weather });
    if (this.cache.size > 500) this.cache.delete(this.cache.keys().next().value!);
    return weather;
  }

  /** Visual Crossing answers errors as plain text; give each one a clear Dutch message. */
  private async failure(res: Response, city: string): Promise<HttpError> {
    await res.text().catch(() => '');
    if (res.status === 400) return notFound(`De stad "${city}" werd niet gevonden.`);
    if (res.status === 401) return upstream('De sleutel voor de weerdienst is niet geldig.', 503);
    if (res.status === 429) {
      return upstream(
        'De daglimiet van de weerdienst is bereikt. Probeer het morgen opnieuw.',
        503,
      );
    }
    return upstream(`De weerdienst gaf een fout (HTTP ${res.status}).`);
  }
}
