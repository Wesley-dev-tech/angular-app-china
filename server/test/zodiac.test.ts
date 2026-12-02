import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ANIMALS } from '../src/zodiac-data.ts';
import {
  animalOfYear,
  chineseYearOf,
  elementOfYear,
  forceOfYear,
  horoscopeFor,
  randomSaying,
  sayingsOf,
  toAnimal,
} from '../src/zodiac.ts';

describe('chinese year', () => {
  test('follows Chinese New Year, not 1 January', () => {
    // New Year 1977 was on 18 February, 2000 on 5 February, 1990 on 27 January.
    assert.equal(chineseYearOf('1977-02-17'), 1976);
    assert.equal(chineseYearOf('1977-02-18'), 1977);
    assert.equal(chineseYearOf('2000-02-04'), 1999);
    assert.equal(chineseYearOf('2000-02-05'), 2000);
    assert.equal(chineseYearOf('1990-01-26'), 1989);
    assert.equal(chineseYearOf('1990-01-27'), 1990);
    assert.equal(chineseYearOf('2026-02-16'), 2025);
    assert.equal(chineseYearOf('2026-02-17'), 2026);
  });

  test('is the calendar year for the rest of the year', () => {
    assert.equal(chineseYearOf('1977-07-01'), 1977);
    assert.equal(chineseYearOf('1900-12-31'), 1900);
    assert.equal(chineseYearOf('2026-12-02'), 2026);
  });
});

describe('animal, element and force of a year', () => {
  const cases: [number, string, string, string][] = [
    [1977, 'snake', 'fire', 'yin'],
    [1984, 'rat', 'wood', 'yang'],
    [1990, 'horse', 'metal', 'yang'],
    [1999, 'rabbit', 'earth', 'yin'],
    [2000, 'dragon', 'metal', 'yang'],
    [2012, 'dragon', 'water', 'yang'],
    [2025, 'snake', 'wood', 'yin'],
    [2026, 'horse', 'fire', 'yang'],
    [1900, 'rat', 'metal', 'yang'],
  ];
  for (const [year, animal, element, force] of cases) {
    test(`${year}: ${element} ${animal} (${force})`, () => {
      assert.equal(animalOfYear(year).key, animal);
      assert.equal(elementOfYear(year).key, element);
      assert.equal(forceOfYear(year).key, force);
    });
  }

  test('the force of a year is the force of its animal', () => {
    for (let year = 1900; year <= 2030; year++) {
      assert.equal(forceOfYear(year).key, animalOfYear(year).force, String(year));
    }
  });
});

describe('animals', () => {
  test('there are twelve, each complete', () => {
    assert.equal(ANIMALS.length, 12);
    assert.equal(new Set(ANIMALS.map((a) => a.key)).size, 12);
    for (const animal of ANIMALS) {
      assert.ok(animal.quotes.length >= 3, animal.key);
      assert.ok(animal.features.length >= 3, animal.key);
      assert.ok(animal.traits.length >= 3, animal.key);
    }
  });

  test('toAnimal lists the most recent years, newest first', () => {
    const snake = toAnimal(animalOfYear(1977), 2026);
    assert.equal(snake.order, 6);
    assert.deepEqual(snake.years.slice(0, 4), [2025, 2013, 2001, 1989]);
    const horse = toAnimal(animalOfYear(2026), 2026);
    assert.equal(horse.years[0], 2026);
  });

  test('sayingsOf lists every quote, then every feature', () => {
    for (const animal of ANIMALS) {
      const sayings = sayingsOf(animal);
      assert.deepEqual(
        sayings.map((s) => s.text),
        [...animal.quotes, ...animal.features],
        animal.key,
      );
      assert.ok(sayings.every((s) => s.animal === animal.key));
      assert.equal(sayings.filter((s) => s.kind === 'quote').length, animal.quotes.length);
      assert.equal(new Set(sayings.map((s) => s.text)).size, sayings.length, animal.key);
    }
  });

  test('randomSaying picks from quotes and features', () => {
    const snake = animalOfYear(1977);
    const first = randomSaying(snake, () => 0);
    const last = randomSaying(snake, () => 0.999999);
    assert.deepEqual(first, { animal: 'snake', kind: 'quote', text: snake.quotes[0] });
    assert.deepEqual(last, { animal: 'snake', kind: 'feature', text: snake.features.at(-1) });
  });
});

describe('horoscope', () => {
  test('1977: year of the fire snake', () => {
    const h = horoscopeFor('1977-06-15', '2026-12-02', () => 0);
    assert.equal(h.birthYear, 1977);
    assert.equal(h.chineseYear, 1977);
    assert.equal(h.beforeChineseNewYear, false);
    assert.equal(h.animal.name, 'Slang');
    assert.equal(h.element.name, 'Vuur');
    assert.equal(h.force.name, 'Yin');
    assert.equal(h.yearName, '火蛇年');
    assert.equal(h.saying.animal, 'snake');
  });

  test('born before Chinese New Year: the animal of the year before', () => {
    const h = horoscopeFor('1977-01-20', '2026-12-02', () => 0);
    assert.equal(h.birthYear, 1977);
    assert.equal(h.chineseYear, 1976);
    assert.equal(h.beforeChineseNewYear, true);
    assert.equal(h.animal.key, 'dragon');
    assert.equal(h.element.key, 'fire');
    assert.equal(h.force.key, 'yang');
  });
});
