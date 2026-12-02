import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { pickPlace, placeLabel, toPlace, type SearchResult } from '../src/geocode.ts';
import { COUNTRY_NAMES, cityName, countryName, countryOfAddress } from '../src/place-names-nl.ts';

/**
 * Real answers of the Open-Meteo geocoder with language=nl (2 December 2026), trimmed to the
 * fields that are used: the names it gives are not always the Taalunie norm.
 */
const geocoder = (
  name: string,
  country_code: string,
  country: string,
  population = 100000,
): SearchResult => ({
  name,
  latitude: 1,
  longitude: 2,
  feature_code: 'PPLA',
  country_code,
  country,
  population,
});

/** The label of what the geocoder answered for a search. */
const labelOf = (result: SearchResult, asked = result.name!) =>
  placeLabel(pickPlace([result], asked)!);

describe('city names following the Taalunie', () => {
  test('Shanghai, also when typed as Sjanghai', () => {
    const answer = geocoder('Sjanghai', 'CN', 'China');
    assert.equal(labelOf(answer, 'Shanghai'), 'Shanghai, China');
    assert.equal(labelOf(answer, 'Sjanghai'), 'Shanghai, China');
  });

  test('Peking stays Peking (the Dutch name of the capital)', () => {
    assert.equal(labelOf(geocoder('Peking', 'CN', 'China'), 'Beijing'), 'Peking, China');
  });

  test('Aken stays Aken', () => {
    assert.equal(labelOf(geocoder('Aken', 'DE', 'Duitsland')), 'Aken, Duitsland');
  });

  test('Mumbai, also for Bombay', () => {
    assert.equal(labelOf(geocoder('Mumbai', 'IN', 'India'), 'Bombay'), 'Mumbai, India');
    assert.equal(labelOf(geocoder('Bombay', 'IN', 'India')), 'Mumbai, India');
  });

  test('Guangzhou, also for Kanton', () => {
    assert.equal(labelOf(geocoder('Kanton', 'CN', 'China'), 'Guangzhou'), 'Guangzhou, China');
    assert.equal(labelOf(geocoder('Kanton', 'CN', 'China')), 'Guangzhou, China');
  });

  test('Ho Chi Minhstad, also for Saigon', () => {
    assert.equal(labelOf(geocoder('Ho Chi Minhstad', 'VN', 'Vietnam')), 'Ho Chi Minhstad, Vietnam');
    assert.equal(labelOf(geocoder('Saigon', 'VN', 'Vietnam')), 'Ho Chi Minhstad, Vietnam');
  });

  test('the other old names and forms the geocoder gives', () => {
    const cases: [SearchResult, string][] = [
      [geocoder('Tsjoengking', 'CN', 'China'), 'Chongqing, China'],
      [geocoder('Rangoon', 'MM', 'Myanmar (Birma)'), 'Yangon, Myanmar'],
      [geocoder('Kyiv', 'UA', 'Oekraïne'), 'Kiev, Oekraïne'],
      [geocoder('Charkov', 'UA', 'Oekraïne'), 'Charkiv, Oekraïne'],
      [geocoder('Gotenburg', 'SE', 'Zweden'), 'Gothenburg, Zweden'],
      [geocoder('Bengaluru', 'IN', 'India'), 'Bangalore, India'],
      [geocoder('Kolkata', 'IN', 'India'), 'Calcutta, India'],
      [geocoder('Haiderabad', 'IN', 'India'), 'Hyderabad, India'],
      [geocoder('Mexico-stad', 'MX', 'Mexico'), 'Mexico-Stad, Mexico'],
      [geocoder('Kabul', 'AF', 'Afghanistan'), 'Kaboel, Afghanistan'],
    ];
    for (const [answer, label] of cases) assert.equal(labelOf(answer), label);
  });

  test('a city without a Dutch name keeps its own name', () => {
    assert.equal(labelOf(geocoder('München', 'DE', 'Duitsland')), 'München, Duitsland');
    assert.equal(labelOf(geocoder('Wuhan', 'CN', 'China')), 'Wuhan, China');
  });

  test('a name is only put right in its own country', () => {
    assert.equal(cityName('CN', 'Kanton'), 'Guangzhou');
    assert.equal(cityName('CH', 'Kanton'), 'Kanton');
    assert.equal(cityName('cn', 'Sjanghai'), 'Shanghai');
  });

  test('Belgian names stay as they are', () => {
    assert.equal(labelOf(geocoder('Luik', 'BE', 'België')), 'Luik, België');
    assert.equal(labelOf(geocoder('Bergen', 'BE', 'België')), 'Bergen, België');
  });
});

describe('country names following the Taalunie', () => {
  test('by code, whatever name the geocoder gives', () => {
    assert.equal(countryName('US'), 'Verenigde Staten');
    assert.equal(countryName('DE'), 'Duitsland');
    assert.equal(countryName('cn'), 'China');
    assert.equal(countryName('GB'), 'Verenigd Koninkrijk');
    assert.equal(countryName('MM'), 'Myanmar');
    assert.equal(countryName('BY'), 'Belarus');
    assert.equal(countryName('ZZ', 'Onbekend'), 'Onbekend');
    assert.equal(toPlace(geocoder('Yangon', 'MM', 'Myanmar (Birma)'))?.country, 'Myanmar');
  });

  test('every code has two capitals and a name', () => {
    for (const [code, name] of Object.entries(COUNTRY_NAMES)) {
      assert.match(code, /^[A-Z]{2}$/);
      assert.ok(name.length > 1);
    }
  });

  test('the country at the end of an address, for the fallback', () => {
    assert.equal(countryOfAddress('Köln, Nordrhein-Westfalen, Deutschland'), 'Duitsland');
    assert.equal(countryOfAddress('Paris, Île-de-France, France'), 'Frankrijk');
    assert.equal(countryOfAddress('Balen'), undefined);
    assert.equal(countryOfAddress('中国北京'), undefined);
  });
});
