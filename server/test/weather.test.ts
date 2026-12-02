import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { HttpError } from '../src/errors.ts';
import type { Geocoder } from '../src/geocode.ts';
import { VisualCrossingWeather, kindOfIcon, toWeather } from '../src/weather.ts';

/** A geocoder that knows no city: Visual Crossing gets the name, as without a geocoder. */
const byName: Geocoder = { find: async () => undefined };

const balen = {
  resolvedAddress: 'Balen, Vlaanderen, België',
  timezone: 'Europe/Brussels',
  currentConditions: {
    datetimeEpoch: 1796207880,
    temp: 6.4,
    feelslike: 3.1,
    humidity: 87.6,
    windspeed: 18.4,
    icon: 'partly-cloudy-day',
  },
};

/** A fake fetch that answers every request with the same body and counts the calls. */
function fakeFetch(status: number, body: unknown) {
  const calls: string[] = [];
  const fn = (async (url: string | URL | Request) => {
    calls.push(String(url));
    const text = typeof body === 'string' ? body : JSON.stringify(body);
    return new Response(text, { status });
  }) as typeof fetch;
  return { fn, calls };
}

describe('kindOfIcon', () => {
  test('maps the Visual Crossing icons', () => {
    assert.equal(kindOfIcon('clear-day'), 'sunny');
    assert.equal(kindOfIcon('clear-night'), 'clear-night');
    assert.equal(kindOfIcon('partly-cloudy-day'), 'partly-cloudy');
    assert.equal(kindOfIcon('partly-cloudy-night'), 'partly-cloudy-night');
    assert.equal(kindOfIcon('cloudy'), 'cloudy');
    assert.equal(kindOfIcon('rain'), 'rain');
    assert.equal(kindOfIcon('showers-day'), 'rain');
    assert.equal(kindOfIcon('snow-showers-night'), 'snow');
    assert.equal(kindOfIcon('thunder-rain'), 'storm');
    assert.equal(kindOfIcon('fog'), 'fog');
    assert.equal(kindOfIcon('wind'), 'wind');
    assert.equal(kindOfIcon(''), 'cloudy');
  });
});

describe('toWeather', () => {
  test('keeps the real numbers and adds the labels', () => {
    assert.deepEqual(toWeather(balen, 'balen'), {
      city: 'Balen, Vlaanderen, België',
      temperature: 6.4,
      feelsLike: 3.1,
      humidity: 88,
      windSpeed: 18,
      kind: 'partly-cloudy',
      label: 'Half bewolkt',
      hanzi: '多云',
      timezone: 'Europe/Brussels',
      observedAt: new Date(1796207880 * 1000).toISOString(),
      // No day values in this answer: today is just the reading right now.
      todayMin: 6.4,
      todayMax: 6.4,
    });
  });

  test('rejects an answer without current weather', () => {
    assert.throws(() => toWeather({}, 'balen'), HttpError);
  });
});

describe('VisualCrossingWeather', () => {
  test('asks for metric current weather and keeps the key out of the answer', async () => {
    const { fn, calls } = fakeFetch(200, balen);
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn, geocoder: byName });
    const weather = await source.current('Balen');
    assert.equal(weather.temperature, 6.4);
    assert.match(calls[0]!, /\/timeline\/Balen\?/);
    assert.match(calls[0]!, /unitGroup=metric/);
    assert.match(calls[0]!, /include=current/);
    assert.match(calls[0]!, /key=test-key/);
    assert.ok(!JSON.stringify(weather).includes('test-key'));
  });

  test('remembers a city, so a reload does not use the quota', async () => {
    const { fn, calls } = fakeFetch(200, balen);
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn, geocoder: byName });
    await source.current('Balen');
    await source.current('balen');
    assert.equal(calls.length, 1);
  });

  test('an unknown city is a 404', async () => {
    const { fn } = fakeFetch(400, 'Bad API Request:Invalid location parameter value.');
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn, geocoder: byName });
    await assert.rejects(source.current('Xyzzyx'), (err: HttpError) => err.status === 404);
  });

  test('a wrong key, a used-up quota and a missing key are a 503', async () => {
    for (const status of [401, 429]) {
      const { fn } = fakeFetch(status, 'no');
      const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn, geocoder: byName });
      await assert.rejects(source.current('Balen'), (err: HttpError) => err.status === 503);
    }
    const { fn, calls } = fakeFetch(200, balen);
    const noKey = new VisualCrossingWeather({ apiKey: '', fetch: fn, geocoder: byName });
    await assert.rejects(noKey.current('Balen'), (err: HttpError) => err.status === 503);
    assert.equal(calls.length, 0);
  });
});
