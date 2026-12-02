import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.ts';
import { notFound } from '../src/errors.ts';
import type { Place, PlaceFinder } from '../src/geocode.ts';
import type { Weather } from '../src/types.ts';
import type { WeatherSource } from '../src/weather.ts';

// Fakes: no network, no weather quota
const sunny: Weather = {
  city: 'Balen, België',
  temperature: 16,
  feelsLike: 15.2,
  humidity: 60,
  windSpeed: 12,
  kind: 'sunny',
  label: 'Zonnig',
  hanzi: '晴',
  timezone: 'Europe/Brussels',
  observedAt: '2026-12-02T10:38:00.000Z',
  todayMin: 9,
  todayMax: 18,
};

class FakeWeather implements WeatherSource {
  cities: string[] = [];
  async current(city: string): Promise<Weather> {
    this.cities.push(city);
    if (city === 'Nergens') throw notFound(`De stad "${city}" werd niet gevonden.`);
    return sunny;
  }
}

const aken: Place = {
  name: 'Aken',
  country: 'Duitsland',
  countryCode: 'DE',
  latitude: 50.77664,
  longitude: 6.08342,
};

class FakePlaces implements PlaceFinder {
  queries: string[] = [];
  async suggest(query: string): Promise<Place[]> {
    this.queries.push(query);
    return query.toLowerCase().startsWith('ake') ? [aken] : [];
  }
}

// Server
const weather = new FakeWeather();
const places = new FakePlaces();
const app = createApp({
  weather,
  places,
  now: () => new Date('2026-12-02T10:38:00Z'),
  random: () => 0,
});
const server = app.listen(0);
let base = '';

before(() => {
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});
after(() => server.close());

const call = async (path: string) => {
  const res = await fetch(base + path);
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
};

// Tests
describe('index', () => {
  test('lists every route, with and without a trailing slash', async () => {
    for (const path of ['', '/']) {
      const res = await call(path);
      assert.equal(res.status, 200);
      assert.equal(res.body.name, 'JiRi API');
      assert.equal(res.body.status, 'ok');
      assert.deepEqual(
        res.body.endpoints.map((e: { path: string }) => e.path),
        [
          '/api/health',
          '/api/weather?city=',
          '/api/places?q=',
          '/api/zodiac',
          '/api/zodiac/:animal',
          '/api/zodiac/:animal/saying',
          '/api/zodiac/:animal/sayings?kind=',
          '/api/horoscope?birthDate=',
        ],
      );
      for (const endpoint of res.body.endpoints) {
        assert.equal(endpoint.method, 'GET');
        assert.ok(endpoint.description.length > 0);
      }
    }
  });
});

describe('health', () => {
  test('answers ok', async () => {
    const res = await call('/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });

  test('an unknown route is a 404 in the error shape', async () => {
    const res = await call('/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });
});

describe('weather', () => {
  test('validates the city', async () => {
    assert.equal((await call('/weather')).status, 400);
    assert.equal((await call('/weather?city=a')).status, 400);
    assert.equal((await call('/weather?city=%3Cscript%3E')).status, 400);
    assert.equal((await call('/weather?city=a&city=b')).status, 400);
  });

  test('returns the current weather of a city', async () => {
    const res = await call('/weather?city=Balen');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, sunny);
    assert.equal(weather.cities.at(-1), 'Balen');
  });

  test('accepts names with accents, spaces and dashes', async () => {
    assert.equal((await call('/weather?city=Li%C3%A8ge')).status, 200);
    assert.equal((await call('/weather?city=Sint-Truiden')).status, 200);
    assert.equal((await call('/weather?city=%E5%8C%97%E4%BA%AC')).status, 200); // 北京
  });

  test('an unknown city is a 404', async () => {
    const res = await call('/weather?city=Nergens');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });
});

describe('places', () => {
  test('suggests cities with their Dutch label', async () => {
    const res = await call('/places?q=Ake');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
    assert.deepEqual(res.body, { places: [{ label: 'Aken, Duitsland', ...aken }] });
    assert.equal(places.queries.at(-1), 'Ake');
  });

  test('an empty list for less than 2 characters or nothing found', async () => {
    assert.deepEqual((await call('/places?q=A')).body, { places: [] });
    assert.deepEqual((await call('/places?q=xyzq')).body, { places: [] });
  });

  test('at most 80 characters', async () => {
    const res = await call(`/places?q=${'a'.repeat(81)}`);
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });
});

describe('zodiac', () => {
  test('lists the twelve animals in order', async () => {
    const res = await call('/zodiac');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 12);
    assert.equal(res.body[0].key, 'rat');
    assert.equal(res.body[11].key, 'pig');
    assert.equal(res.body[5].hanzi, '蛇');
    assert.equal(res.body[5].element.name, 'Vuur');
    assert.equal(res.body[5].years[0], 2025);
  });

  test('returns one animal', async () => {
    const res = await call('/zodiac/dragon');
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Draak');
    assert.equal(res.body.force.key, 'yang');
  });

  test('an unknown animal is a 404', async () => {
    assert.equal((await call('/zodiac/unicorn')).status, 404);
    assert.equal((await call('/zodiac/unicorn/saying')).status, 404);
    assert.equal((await call('/zodiac/unicorn/sayings')).status, 404);
  });

  test('gives every saying of an animal: the quotes, then the features', async () => {
    const res = await call('/zodiac/tiger/sayings');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 6);
    assert.deepEqual(
      res.body.map((s: { kind: string }) => s.kind),
      ['quote', 'quote', 'quote', 'feature', 'feature', 'feature'],
    );
    for (const saying of res.body) {
      assert.equal(saying.animal, 'tiger');
      assert.ok(saying.text.length > 10);
    }
    assert.equal(new Set(res.body.map((s: { text: string }) => s.text)).size, 6);
  });

  test('gives only the quotes or only the features with ?kind=', async () => {
    const all = (await call('/zodiac/tiger/sayings')).body as { kind: string; text: string }[];
    for (const kind of ['quote', 'feature']) {
      const res = await call(`/zodiac/tiger/sayings?kind=${kind}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.length, 3);
      assert.deepEqual(
        res.body,
        all.filter((s) => s.kind === kind),
      );
    }
  });

  test('rejects an unknown kind of saying', async () => {
    for (const query of ['kind=joke', 'kind=quote&kind=feature']) {
      const res = await call(`/zodiac/tiger/sayings?${query}`);
      assert.equal(res.status, 400, query);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    }
  });

  test('gives a saying that is never cached', async () => {
    const res = await call('/zodiac/snake/saying');
    assert.equal(res.status, 200);
    assert.equal(res.body.animal, 'snake');
    assert.equal(res.body.kind, 'quote');
    assert.ok(res.body.text.length > 10);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  });
});

describe('horoscope', () => {
  test('validates the birth date', async () => {
    assert.equal((await call('/horoscope')).status, 400);
    assert.equal((await call('/horoscope?birthDate=12-05-1990')).status, 400);
    assert.equal((await call('/horoscope?birthDate=1990-02-30')).status, 400);
    assert.equal((await call('/horoscope?birthDate=1899-12-31')).status, 400);
    assert.equal((await call('/horoscope?birthDate=2026-12-04')).status, 400);
  });

  test('accepts today', async () => {
    assert.equal((await call('/horoscope?birthDate=2026-12-02')).status, 200);
  });

  test('returns animal, element and force', async () => {
    const res = await call('/horoscope?birthDate=1977-06-15');
    assert.equal(res.status, 200);
    assert.equal(res.body.birthYear, 1977);
    assert.equal(res.body.animal.key, 'snake');
    assert.equal(res.body.element.key, 'fire');
    assert.equal(res.body.force.key, 'yin');
    assert.equal(res.body.yearName, '火蛇年');
    assert.equal(res.body.saying.animal, 'snake');
  });

  test('uses Chinese New Year for January and February', async () => {
    const res = await call('/horoscope?birthDate=1977-02-17');
    assert.equal(res.body.chineseYear, 1976);
    assert.equal(res.body.beforeChineseNewYear, true);
    assert.equal(res.body.animal.key, 'dragon');
  });
});
