import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.ts';
import { OpenMeteoGeocoder, suggestPlaces, type SearchResult } from '../src/geocode.ts';
import type { WeatherSource } from '../src/weather.ts';

const result = (
  name: string,
  country_code: string,
  country: string,
  population?: number,
  feature_code = 'PPL',
): SearchResult => ({
  name,
  latitude: 50,
  longitude: 5,
  feature_code,
  country_code,
  country,
  population,
});

/** What the geocoder answers for "Bal" (trimmed): Balen is far down, below big cities abroad. */
const bal = [
  result('Bāli', 'IN', 'India', 296973),
  result('Bali', 'ID', 'Indonesië', 4225384, 'ISL'),
  result('Baltimore', 'US', 'Verenigde Staten', 585708, 'PPLA2'),
  result('Balbala', 'DJ', 'Djibouti', 554350),
  result('Ballari', 'IN', 'India', 410445),
  result('Batman', 'TR', 'Turkije', 452157, 'PPLA'),
  result('Balen', 'BE', 'België', 19978),
];

describe('suggestPlaces', () => {
  test('towns only, a Belgian town first, then the order of the geocoder, at most five', () => {
    assert.deepEqual(
      suggestPlaces(bal).map((p) => `${p.name}, ${p.country}`),
      [
        'Balen, België',
        'Bāli, India',
        'Baltimore, Verenigde Staten',
        'Balbala, Djibouti',
        'Ballari, India',
      ],
    );
  });

  test('Taalunie names, and every label once', () => {
    const sjang = [
      result('Sjanghai', 'CN', 'China', 24874500, 'PPLA'),
      result('Ake', 'NG', 'Nigeria'),
      result('Ake', 'NG', 'Nigeria'),
      result('Rangoon', 'MM', 'Myanmar (Birma)', 5160512),
    ];
    assert.deepEqual(
      suggestPlaces(sjang).map((p) => `${p.name}, ${p.country}`),
      ['Shanghai, China', 'Ake, Nigeria', 'Yangon, Myanmar'],
    );
  });

  test('nothing usable: an empty list', () => {
    assert.deepEqual(suggestPlaces([]), []);
    assert.deepEqual(suggestPlaces([result('Bali', 'ID', 'Indonesië', 1, 'ISL')]), []);
  });
});

describe('OpenMeteoGeocoder.suggest', () => {
  test('one search for the suggestions and the weather of the chosen city', async () => {
    const calls: string[] = [];
    const fn = (async (url: string | URL | Request) => {
      calls.push(String(url));
      return new Response(JSON.stringify({ results: bal }));
    }) as typeof fetch;
    const geocoder = new OpenMeteoGeocoder({ fetch: fn });
    const places = await geocoder.suggest('Bal');
    assert.equal(places[0]?.name, 'Balen');
    assert.match(calls[0]!, /name=Bal&count=100&language=nl/);
    assert.equal((await geocoder.find('Bal, India'))?.name, 'Bāli');
    assert.equal(calls.length, 1);
  });
});

describe('GET /api/places', () => {
  const asked: string[] = [];
  const places = {
    async suggest(q: string) {
      asked.push(q);
      return suggestPlaces([
        result('Aken', 'DE', 'Duitsland', 265208, 'PPLA3'),
        result('Ake', 'MM', 'Myanmar (Birma)'),
      ]);
    },
  };
  const weather: WeatherSource = {
    current: async () => {
      throw new Error('not used');
    },
  };
  const server = createApp({ weather, places }).listen(0);
  let base = '';
  before(() => {
    base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  });
  after(() => server.close());

  const call = async (path: string) => {
    const res = await fetch(base + path);
    return { status: res.status, body: await res.json() };
  };

  test('suggestions with label, name, country, code and coordinates', async () => {
    const res = await call('/places?q=Ake');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.places[0], {
      label: 'Aken, Duitsland',
      name: 'Aken',
      country: 'Duitsland',
      countryCode: 'DE',
      latitude: 50,
      longitude: 5,
    });
    assert.equal(res.body.places[1].label, 'Ake, Myanmar');
    assert.equal(asked.at(-1), 'Ake');
  });

  test('less than 2 characters: an empty list, without asking the geocoder', async () => {
    const before = asked.length;
    for (const q of ['', 'A', '%20A%20', '%20%20']) {
      const res = await call(`/places?q=${q}`);
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, { places: [] });
    }
    assert.deepEqual((await call('/places')).body, { places: [] });
    assert.equal(asked.length, before);
  });

  test('more than 80 characters, or q twice: 400', async () => {
    const res = await call(`/places?q=${'a'.repeat(81)}`);
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.equal((await call('/places?q=Ak&q=Ake')).status, 400);
    assert.equal((await call(`/places?q=${'a'.repeat(80)}`)).status, 200);
  });
});
