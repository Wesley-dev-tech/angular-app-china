/**
 * Shapes of the REST API (see server/src/types.ts, kept the same by hand).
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
  /** The city as the weather service understood it, e.g. "Balen, Vlaanderen, België". */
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
   * The API always sends both; optional here for answers the service worker cached before.
   */
  todayMin?: number;
  todayMax?: number;
}

/** One suggestion of GET /api/places?q=: a city with its country. */
export interface Place {
  /** "Naam, Land" in Dutch, e.g. "Aken, Duitsland". */
  label: string;
  /** The city, e.g. "Aken": what the city field gets after a choice. */
  name: string;
  /** The country in Dutch, e.g. "Duitsland". */
  country: string;
  /** ISO 3166-1 alpha-2, e.g. "DE". */
  countryCode: string;
  latitude: number;
  longitude: number;
}

/** What GET /api/places returns: at most 5 places, none for fewer than 2 characters. */
export interface PlacesResponse {
  places: Place[];
}

/** Every error response has this body. */
export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
