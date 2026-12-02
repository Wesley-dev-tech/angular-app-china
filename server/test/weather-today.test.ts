import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { Geocoder } from '../src/geocode.ts';
import { VisualCrossingWeather, toWeather, todayRange } from '../src/weather.ts';

/** A geocoder that knows no city: Visual Crossing gets the name. */
const byName: Geocoder = { find: async () => undefined };

// 2 December 2026, 23:30 in Brussels (22:30 UTC): still the 2nd there, already late in the day.
const lateEvening = Date.UTC(2026, 11, 2, 22, 30) / 1000;

const balen = {
  resolvedAddress: 'Balen, Vlaanderen, België',
  timezone: 'Europe/Brussels',
  currentConditions: {
    datetimeEpoch: lateEvening,
    temp: 6.4,
    feelslike: 3.1,
    humidity: 87.6,
    windspeed: 18.4,
    icon: 'partly-cloudy-night',
  },
  days: [
    { datetime: '2026-12-02', tempmin: 3.8, tempmax: 10.6 },
    { datetime: '2026-12-03', tempmin: 1.2, tempmax: 7.9 },
  ],
};

/** A fake fetch that answers every request with the same body and keeps the urls. */
function fakeFetch(body: unknown) {
  const calls: string[] = [];
  const fn = (async (url: string | URL | Request) => {
    calls.push(String(url));
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return { fn, calls };
}

describe('the temperatures of today', () => {
  test('toWeather adds the lowest and highest temperature of today', () => {
    const weather = toWeather(balen, 'balen');
    assert.equal(weather.todayMin, 3.8);
    assert.equal(weather.todayMax, 10.6);
    assert.equal(weather.temperature, 6.4);
  });

  test('today is the local day of the city, not the day in UTC', () => {
    // 00:30 on 3 December in Shanghai is still 2 December in UTC.
    const shanghai = {
      timezone: 'Asia/Shanghai',
      days: [
        { datetime: '2026-12-02', tempmin: 5, tempmax: 12 },
        { datetime: '2026-12-03', tempmin: 4, tempmax: 11 },
      ],
    };
    const at = new Date(Date.UTC(2026, 11, 2, 16, 30));
    assert.deepEqual(todayRange(shanghai, at, 8), { todayMin: 4, todayMax: 11 });
  });

  test('falls back to the first day when no day has the local date', () => {
    const data = { timezone: 'Europe/Brussels', days: [{ tempmin: -2, tempmax: 3 }] };
    assert.deepEqual(todayRange(data, new Date(lateEvening * 1000), 1), {
      todayMin: -2,
      todayMax: 3,
    });
  });

  test('the range always holds the temperature right now', () => {
    const at = new Date(lateEvening * 1000);
    const data = {
      timezone: 'Europe/Brussels',
      days: [{ datetime: '2026-12-02', tempmin: 4, tempmax: 9 }],
    };
    assert.deepEqual(todayRange(data, at, 11.2), { todayMin: 4, todayMax: 11.2 });
    assert.deepEqual(todayRange(data, at, 2.5), { todayMin: 2.5, todayMax: 9 });
  });

  test('always sends both fields, also when the service gives no day values', () => {
    const { days: _days, ...withoutDays } = balen;
    const weather = toWeather(withoutDays, 'balen');
    assert.equal(weather.todayMin, 6.4, 'todayMin is missing: the tile Vandaag would be empty');
    assert.equal(weather.todayMax, 6.4, 'todayMax is missing: the tile Vandaag would be empty');

    const halfDay = { ...balen, days: [{ datetime: '2026-12-02', tempmin: 3.8 }] };
    assert.deepEqual(todayRange(halfDay, new Date(lateEvening * 1000), 6.4), {
      todayMin: 3.8,
      todayMax: 6.4,
    });
  });

  test('every answer has numbers for todayMin and todayMax', () => {
    for (const data of [balen, { ...balen, days: [] }, { ...balen, days: [{}] }]) {
      const weather = toWeather(data, 'balen');
      assert.equal(typeof weather.todayMin, 'number');
      assert.equal(typeof weather.todayMax, 'number');
      assert.ok(weather.todayMin <= weather.temperature && weather.temperature <= weather.todayMax);
    }
  });

  test('asks Visual Crossing for the days next to the current weather', async () => {
    const { fn, calls } = fakeFetch(balen);
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn, geocoder: byName });
    const weather = await source.current('Balen');
    assert.match(calls[0]!, /include=current,days/);
    assert.equal(weather.todayMin, 3.8);
    assert.equal(weather.todayMax, 10.6);
  });
});
