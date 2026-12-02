/**
 * Public shapes of the REST API. The Angular app has the same shapes in
 * src/app/api/china.models.ts.
 */

export type AnimalKey =
  | 'rat'
  | 'ox'
  | 'tiger'
  | 'rabbit'
  | 'dragon'
  | 'snake'
  | 'horse'
  | 'goat'
  | 'monkey'
  | 'rooster'
  | 'dog'
  | 'pig';

export type ElementKey = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type ForceKey = 'yin' | 'yang';

/** One of the five elements (wu xing). */
export interface Element {
  key: ElementKey;
  /** Dutch name, e.g. "Vuur". */
  name: string;
  /** Chinese character, e.g. "火". */
  hanzi: string;
  pinyin: string;
  description: string;
}

/** Yin or yang: the "force" of a year and of an animal. */
export interface Force {
  key: ForceKey;
  name: string;
  hanzi: string;
  pinyin: string;
  description: string;
}

/** One animal of the Chinese zodiac. */
export interface Animal {
  key: AnimalKey;
  /** Place in the cycle, 1 (rat) to 12 (pig). */
  order: number;
  name: string;
  hanzi: string;
  pinyin: string;
  emoji: string;
  /** Every animal has a fixed element and a fixed force of its own. */
  element: Element;
  force: Force;
  traits: string[];
  luckyNumbers: number[];
  /** The most recent years of this animal, newest first. */
  years: number[];
}

/** A random line about an animal: a saying (quote) or a characteristic (feature). */
export interface Saying {
  animal: AnimalKey;
  kind: 'quote' | 'feature';
  text: string;
}

/** What GET /api/horoscope returns for one birth date. */
export interface Horoscope {
  /** YYYY-MM-DD, as sent. */
  birthDate: string;
  /** The Gregorian year of birth. */
  birthYear: number;
  /**
   * The year of the Chinese calendar the birth date falls in. One lower than `birthYear`
   * for someone born in January or February before Chinese New Year.
   */
  chineseYear: number;
  beforeChineseNewYear: boolean;
  animal: Animal;
  /** Element of the birth year (from the last digit of the Chinese year). */
  element: Element;
  /** Force of the birth year: even years are yang, odd years are yin. */
  force: Force;
  /** The year in Chinese, e.g. "火蛇年" (year of the fire snake). */
  yearName: string;
  saying: Saying;
}

export type WeatherKind =
  | 'sunny'
  | 'clear-night'
  | 'partly-cloudy'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'rain'
  | 'snow'
  | 'fog'
  | 'wind'
  | 'storm';

/** What GET /api/weather returns: the current weather in one city. */
export interface Weather {
  /**
   * Short Dutch name of the city with its country, following the Taalunie ("Aken, Duitsland",
   * "Balen, België", "Shanghai, China"). The name as asked when the geocoder did not know it.
   */
  city: string;
  /** Degrees Celsius. */
  temperature: number;
  feelsLike: number;
  /** Percent. */
  humidity: number;
  /** km/h. */
  windSpeed: number;
  kind: WeatherKind;
  /** Dutch label, e.g. "Half bewolkt". */
  label: string;
  /** Chinese label, e.g. "多云". */
  hanzi: string;
  /** IANA time zone of the city, e.g. "Europe/Brussels". */
  timezone: string;
  /** When the weather was measured, ISO 8601. */
  observedAt: string;
  /**
   * The lowest and highest temperature of today (the local day of the city), degrees Celsius.
   * Always present; the range always holds `temperature`.
   */
  todayMin: number;
  todayMax: number;
}

/** One suggestion of GET /api/places: a city with its Dutch name and country. */
export interface PlaceSuggestion {
  /** What to show: "Aken, Duitsland". */
  label: string;
  /** Dutch name of the city: "Aken". */
  name: string;
  /** Dutch name of the country: "Duitsland". */
  country: string;
  /** ISO 3166-1 alpha-2: "DE". */
  countryCode: string;
  latitude: number;
  longitude: number;
}

/** What GET /api/places returns: at most five cities. */
export interface PlacesResponse {
  places: PlaceSuggestion[];
}

/** Every error response has this body. */
export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

/** One route in the overview of GET /api. */
export interface ApiEndpoint {
  method: 'GET';
  /** The path with its parameters, e.g. "/api/zodiac/:animal". */
  path: string;
  /** What the route does, in Dutch. */
  description: string;
}

/** What GET /api returns: a short overview of the API. */
export interface ApiIndex {
  name: string;
  status: 'ok';
  endpoints: ApiEndpoint[];
}
