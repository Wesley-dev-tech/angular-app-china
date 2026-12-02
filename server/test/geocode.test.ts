import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { HttpError } from '../src/errors.ts';
import { OpenMeteoGeocoder, pickPlace, placeLabel, type SearchResult } from '../src/geocode.ts';
import { VisualCrossingWeather, askedLabel } from '../src/weather.ts';

/** A populated place as the Open-Meteo search returns it (language=nl). */
const town = (
  name: string,
  country_code: string,
  country: string,
  population?: number,
  extra: Partial<SearchResult> = {},
): SearchResult => ({
  name,
  latitude: 50.77664,
  longitude: 6.08342,
  feature_code: 'PPL',
  country_code,
  country,
  population,
  ...extra,
});

const aken = town('Aken', 'DE', 'Duitsland', 265208, { feature_code: 'PPLA3' });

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

const found = (...results: SearchResult[]): Answer => ({ status: 200, body: { results } });
const nothing: Answer = { status: 200, body: { generationtime_ms: 0.4 } };

describe('placeLabel', () => {
  test('always the city and its country, also in Belgium', () => {
    assert.equal(placeLabel({ name: 'Aken', country: 'Duitsland' }), 'Aken, Duitsland');
    assert.equal(placeLabel({ name: 'Balen', country: 'België' }), 'Balen, België');
    assert.equal(placeLabel({ name: 'Nergens', country: '' }), 'Nergens');
  });
});

describe('pickPlace', () => {
  const bergenNo = town('Bergen', 'NO', 'Noorwegen', 285911);
  const bergenBe = town('Bergen', 'BE', 'België', 95299, { admin1: 'Wallonië' });

  test('a Belgian or Dutch town comes before the same name abroad', () => {
    assert.equal(pickPlace([bergenNo, bergenBe], 'Bergen')?.countryCode, 'BE');
  });

  test('but not a hamlet with the name of a world city', () => {
    const hamlet = town('Parijs', 'NL', 'Nederland', undefined);
    const paris = town('Parijs', 'FR', 'Frankrijk', 2138551, { feature_code: 'PPLC' });
    assert.equal(pickPlace([paris, hamlet], 'Parijs')?.countryCode, 'FR');
  });

  test('the first town of the geocoder, not any town with exactly the typed name', () => {
    // What the geocoder answers for "Tokyo": the capital first, by its Dutch name Tokio.
    const tokio = town('Tokio', 'JP', 'Japan', 9733276, { feature_code: 'PPLC' });
    const tokyoPg = town('Tokyo', 'PG', 'Papoea-Nieuw-Guinea');
    assert.equal(pickPlace([tokio, tokyoPg], 'Tokyo')?.name, 'Tokio');
  });

  test('a label from the suggestions finds exactly that place', () => {
    assert.equal(pickPlace([bergenBe, bergenNo], 'Bergen', ' Noorwegen')?.countryCode, 'NO');
    assert.equal(pickPlace([bergenNo, bergenBe], 'Bergen', ' België')?.countryCode, 'BE');
    assert.equal(pickPlace([bergenNo, bergenBe], 'Bergen', ' Wallonië')?.countryCode, 'BE');
  });

  test('only towns count, as long as there are any', () => {
    const akenRiver = town('Aken', 'NG', 'Nigeria', undefined, { feature_code: 'STM' });
    const akeno = town('Akeno', 'JP', 'Japan', 4000);
    assert.equal(pickPlace([akenRiver, aken], 'Aken')?.countryCode, 'DE');
    assert.equal(pickPlace([akenRiver, akeno], 'Ake')?.countryCode, 'JP');
    assert.equal(pickPlace([akenRiver], 'Aken')?.countryCode, 'NG');
  });

  test('nothing usable: undefined', () => {
    assert.equal(pickPlace([{ name: 'Nergens' }], 'Nergens'), undefined);
    assert.equal(pickPlace([], 'Nergens'), undefined);
  });
});

describe('OpenMeteoGeocoder', () => {
  test('asks in Dutch and remembers the answer for weather and suggestions', async () => {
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
    assert.match(calls[0]!, /name=Aken&count=100&language=nl&format=json/);
    await geocoder.find('aken ');
    await geocoder.suggest('Aken');
    assert.equal(calls.length, 1);
  });

  test('searches the name before the comma', async () => {
    const { fn, calls } = fakeServices(found(aken));
    await new OpenMeteoGeocoder({ fetch: fn }).find('Aken, Duitsland');
    assert.match(calls[0]!, /name=Aken&/);
  });

  test('nothing found, an error or no network: undefined', async () => {
    for (const answer of [nothing, { status: 500, body: 'boom' }, 'network-error'] as Answer[]) {
      const { fn } = fakeServices(answer);
      assert.equal(await new OpenMeteoGeocoder({ fetch: fn }).find('Xyzzyx'), undefined);
    }
  });

  test('an error is not remembered: the next request tries again', async () => {
    const { fn, calls } = fakeServices({ status: 500, body: 'boom' });
    const geocoder = new OpenMeteoGeocoder({ fetch: fn });
    await geocoder.find('Aken');
    await geocoder.find('Aken');
    assert.equal(calls.length, 2);
  });

  test('a geocoder that is too slow is skipped', async () => {
    const slow = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
      })) as typeof fetch;
    const geocoder = new OpenMeteoGeocoder({ fetch: slow, timeoutMs: 20 });
    assert.equal(await geocoder.find('Aken'), undefined);
    assert.deepEqual(await geocoder.suggest('Aken'), []);
  });

  test('stops when the visitor leaves', async () => {
    const { fn } = fakeServices('network-error');
    const leave = new AbortController();
    leave.abort();
    await assert.rejects(new OpenMeteoGeocoder({ fetch: fn }).find('Aken', leave.signal));
  });
});

describe('names the geocoder does not find (SEARCH_NAMES)', () => {
  /** A fake geocoder that answers per searched name, like the real one does. */
  function byName(answers: Record<string, SearchResult[]>) {
    const asked: string[] = [];
    const fn = (async (url: string | URL | Request) => {
      const name = new URL(String(url)).searchParams.get('name') ?? '';
      asked.push(name);
      return new Response(JSON.stringify({ results: answers[name] ?? [] }));
    }) as typeof fetch;
    return { fn, asked };
  }

  const kyiv = town('Kyiv', 'UA', 'Oekraïne', 2952301, { feature_code: 'PPLC' });
  const kievRu = town('Kiev', 'RU', 'Rusland', 1);

  test('Kiev is the capital of Ukraine, not the village in Russia', async () => {
    const { fn, asked } = byName({ Kyiv: [kyiv], Kiev: [kievRu] });
    const geocoder = new OpenMeteoGeocoder({ fetch: fn });
    const place = await geocoder.find('Kiev');
    assert.equal(placeLabel(place!), 'Kiev, Oekraïne');
    assert.deepEqual(asked, ['Kyiv']);
  });

  test('Bombay is Mumbai, also in the suggestions', async () => {
    const mumbai = town('Mumbai', 'IN', 'India', 12691836, { feature_code: 'PPLA' });
    const bombayUs = town('Bombay', 'US', 'Verenigde Staten');
    const { fn } = byName({ Mumbai: [mumbai], Bombay: [bombayUs], Bomb: [bombayUs] });
    const geocoder = new OpenMeteoGeocoder({ fetch: fn });
    assert.equal(placeLabel((await geocoder.find('Bombay'))!), 'Mumbai, India');
    assert.deepEqual((await geocoder.suggest('Bomb')).map(placeLabel), [
      'Mumbai, India',
      'Bombay, Verenigde Staten',
    ]);
  });

  test('the alias search found nothing in that country: the normal search', async () => {
    const { fn } = byName({ Kiev: [kievRu] });
    const place = await new OpenMeteoGeocoder({ fetch: fn }).find('Kiev');
    assert.equal(placeLabel(place!), 'Kiev, Rusland');
  });
});

describe('askedLabel (the geocoder did not know the city)', () => {
  test('adds the Dutch country when the address ends in a known country', () => {
    assert.equal(
      askedLabel('Xanten', 'Xanten, Nordrhein-Westfalen, Deutschland'),
      'Xanten, Duitsland',
    );
    assert.equal(askedLabel('Mol', 'Mol, Vlaanderen, Belgique'), 'Mol, België');
  });

  test('else only the name as it was asked', () => {
    assert.equal(askedLabel('Peking', '中国北京'), 'Peking');
    assert.equal(askedLabel('Xyz', 'Xyz, Atlantis'), 'Xyz');
    assert.equal(askedLabel(' Xyz ', ''), 'Xyz');
  });
});

describe('VisualCrossingWeather with the geocoder', () => {
  test('Aken: the weather by coordinates, with the short Dutch name', async () => {
    const { fn, calls } = fakeServices(found(aken));
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn });
    const weather = await source.current('Aken');
    assert.equal(weather.city, 'Aken, Duitsland');
    assert.equal(calls.length, 2);
    assert.match(calls[1]!, /\/timeline\/50\.77664%2C6\.08342\?/);
    assert.equal(weather.timezone, 'Europe/Berlin');
    assert.equal(weather.todayMax, 9);
  });

  test('a Belgian city gets its country too', async () => {
    const { fn } = fakeServices(found(town('Balen', 'BE', 'België', 19978)));
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn });
    assert.equal((await source.current('balen')).city, 'Balen, België');
  });

  test('not found by the geocoder: Visual Crossing gets the name, never the long address', async () => {
    const { fn, calls } = fakeServices(nothing);
    const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn });
    const weather = await source.current('Aachen');
    assert.match(calls[1]!, /\/timeline\/Aachen\?/);
    assert.equal(weather.city, 'Aachen, Duitsland');
  });

  test('the geocoder fails: Visual Crossing gets the name', async () => {
    for (const answer of [{ status: 503, body: 'down' }, 'network-error'] as Answer[]) {
      const { fn, calls } = fakeServices(answer);
      const source = new VisualCrossingWeather({ apiKey: 'test-key', fetch: fn });
      const weather = await source.current('Aachen');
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
