import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { HttpError } from '../src/errors.ts';
import { OpenMeteoGeocoder, pickPlace, placeLabel, type Place } from '../src/geocode.ts';
import { VisualCrossingWeather } from '../src/weather.ts';

const aken = {
  name: 'Aken',
  latitude: 50.77664,
  longitude: 6.08342,
  country: 'Duitsland',
  country_code: 'DE',
  admin1: 'Noordrijn-Westfalen',
};

/** What Visual Crossing answers for any place, in the local language of the city. */
const weatherOfAachen = {
  resolvedAddress: 'Aachen, Nordrhein-Westfalen, Deutschland',
  timezone: 'Europe/Berlin',
  currentConditions: { datetimeEpoch: 1796207880, temp: 7, humidity: 80, icon: 'cloudy' },
  days: [{ datetime: '2026-12-02', tempmin: 3, tempmax: 9 }],
};

type Answer = { status: number; body: unknown } | 'network-error';

/**
 * A fake fetch for both services: the geocoder and Visual Crossing each get their own answer.
 * Every url is kept, so the tests can see what was asked.
 */
function fakeServices(
  geocoder: Answer,
  visualCrossing: Answer = { status: 200, body: weatherOfAachen },
) {
  const calls: string[] = [];
  const fn = (async (url: string | URL | Request) => {
    const href = String(url);
    calls.push(href);
    const answer = href.includes('geocoding-api.open-meteo.com') ? geocoder : visualCrossing;
    if (answer === 'network-error') throw new TypeError('fetch failed');
    const text = typeof answer.body === 'string' ? answer.body : JSON.stringify(answer.body);
    return new Response(text, { status: answer.status });
  }) as typeof fetch;
  return { fn, calls };
}

const found = (...results: unknown[]): Answer => ({ status: 200, body: { results } });
const nothing: Answer = { status: 200, body: { generationtime_ms: 0.4 } };

describe('placeLabel', () => {
  const place = (name: string, country: string, countryCode: string): Place => ({
    name,
    country,
    countryCode,
    latitude: 0,
    longitude: 0,
  });

  test('a city abroad gets its country, a Belgian city only its name', () => {
    assert.equal(placeLabel(place('Aken', 'Duitsland', 'DE')), 'Aken, Duitsland');
    assert.equal(placeLabel(place('Peking', 'China', 'CN')), 'Peking, China');
    assert.equal(placeLabel(place('Balen', 'België', 'BE')), 'Balen');
  });
});

describe('pickPlace', () => {
  const bergenNo = {
    name: 'Bergen',
    latitude: 60.39,
    longitude: 5.32,
    country: 'Noorwegen',
    country_code: 'NO',
  };
  const bergenBe = {
    name: 'Bergen',
    latitude: 50.45,
    longitude: 3.95,
    country: 'België',
    country_code: 'BE',
    admin1: 'Wallonië',
  };

  test('takes the first (largest) result without a hint', () => {
    assert.equal(pickPlace([bergenNo, bergenBe], '')?.countryCode, 'NO');
  });

  test('"Bergen, België" prefers the result in that country', () => {
    assert.equal(pickPlace([bergenNo, bergenBe], ' België')?.countryCode, 'BE');
    assert.equal(pickPlace([bergenNo, bergenBe], ' belg')?.countryCode, 'BE');
    assert.equal(pickPlace([bergenNo, bergenBe], ' Wallonië')?.countryCode, 'BE');
  });

  test('skips results without coordinates', () => {
    assert.equal(pickPlace([{ name: 'Nergens' }], ''), undefined);
  });
});

describe('OpenMeteoGeocoder', () => {
  test('asks in Dutch for one result and remembers the answer', async () => {
    const { fn, calls } = fakeServices(found(aken));
    const geocoder = new OpenMeteoGeocoder({ fetch: fn });
    const place = await geocoder.find('Aken');
    assert.deepEqual(place, {
      name: 'Aken',
      country: 'Duitsland',
      countryCode: 'DE',
      latitude: 50.77664,
      longitude: 6.08342,
    });
    assert.match(calls[0]!, /name=Aken&count=1&language=nl&format=json/);
    await geocoder.find('aken ');
    assert.equal(calls.length, 1);
  });

  test('searches the name before the comma, with more results to choose from', async () => {
    const { fn, calls } = fakeServices(found(aken));
    await new OpenMeteoGeocoder({ fetch: fn }).find('Bergen, België');
    assert.match(calls[0]!, /name=Bergen&count=10&/);
  });

  test('nothing found, an error or no network: undefined', async () => {
    for (const answer of [nothing, { status: 500, body: 'boom' }, 'network-error'] as Answer[]) {
      const { fn } = fakeServices(answer);
      assert.equal(await new OpenMeteoGeocoder({ fetch: fn }).find('Xyzzyx'), undefined);
    }
  });

  test('a geocoder that is too slow is skipped', async () => {
    const slow = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
      })) as typeof fetch;
    const geocoder = new OpenMeteoGeocoder({ fetch: slow, timeoutMs: 20 });
    assert.equal(await geocoder.find('Aken'), undefined);
  });

  test('stops when the visitor leaves', async () => {
    const { fn } = fakeServices('network-error');
    const leave = new AbortController();
    leave.abort();
    await assert.rejects(new OpenMeteoGeocoder({ fetch: fn }).find('Aken', leave.signal));
  });
});

describe('VisualCrossingWeather with the geocoder', () => {
  test('Aken: the weather by coordinates, with the short Dutch name', async () => {
    const { fn, calls } = fakeServices(found(aken));
    const weather = await new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn }).current(
      'Aken',
    );
    assert.equal(weather.city, 'Aken, Duitsland');
    assert.equal(calls.length, 2);
    assert.match(calls[1]!, /\/timeline\/50\.77664%2C6\.08342\?/);
    assert.equal(weather.timezone, 'Europe/Berlin');
    assert.equal(weather.todayMax, 9);
  });

  test('a Belgian city is only its name', async () => {
    const balen = { ...aken, name: 'Balen', country: 'België', country_code: 'BE' };
    const { fn } = fakeServices(found(balen));
    const weather = await new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn }).current(
      'balen',
    );
    assert.equal(weather.city, 'Balen');
  });

  test('not found by the geocoder: Visual Crossing gets the name, never the long address', async () => {
    const { fn, calls } = fakeServices(nothing);
    const weather = await new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn }).current(
      'Aachen',
    );
    assert.match(calls[1]!, /\/timeline\/Aachen\?/);
    assert.equal(weather.city, 'Aachen');
  });

  test('the geocoder fails: Visual Crossing gets the name', async () => {
    for (const answer of [{ status: 503, body: 'down' }, 'network-error'] as Answer[]) {
      const { fn, calls } = fakeServices(answer);
      const weather = await new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn }).current(
        'Aachen',
      );
      assert.match(calls[1]!, /\/timeline\/Aachen\?/);
      assert.equal(weather.temperature, 7);
    }
  });

  test('unknown to both: the same 404 as before', async () => {
    const { fn } = fakeServices(nothing, { status: 400, body: 'Bad API Request:Invalid location' });
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn });
    await assert.rejects(source.current('Xyzzyx'), (err: HttpError) => {
      assert.equal(err.status, 404);
      assert.equal(err.message, 'De stad "Xyzzyx" werd niet gevonden.');
      return true;
    });
  });
});
