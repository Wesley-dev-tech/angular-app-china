import type { Saying } from './china.models';
import { deal, newDeck, sameSaying, shuffle, type Random, type SayingDeck } from './saying-deck';

const tiger: Saying[] = [
  { animal: 'tiger', kind: 'quote', text: 'Q1' },
  { animal: 'tiger', kind: 'quote', text: 'Q2' },
  { animal: 'tiger', kind: 'quote', text: 'Q3' },
  { animal: 'tiger', kind: 'feature', text: 'F1' },
  { animal: 'tiger', kind: 'feature', text: 'F2' },
  { animal: 'tiger', kind: 'feature', text: 'F3' },
];
const texts = (sayings: readonly Saying[]) => sayings.map((s) => s.text);

/** A seeded random (mulberry32): the same numbers on every run. */
function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deals `count` wisdoms in a row; `onScreen` is only passed to the first deal. */
function dealMany(count: number, random: Random, onScreen?: Saying, start = newDeck(tiger)) {
  let deck: SayingDeck = start;
  const dealt: Saying[] = [];
  for (let i = 0; i < count; i++) {
    const next = deal(deck, random, i === 0 ? onScreen : dealt.at(-1));
    dealt.push(next.saying);
    deck = next.deck;
  }
  return dealt;
}

describe('shuffle', () => {
  it('keeps every wisdom exactly once', () => {
    const cards = shuffle(tiger, seeded(1));
    expect(texts(cards).sort()).toEqual(texts(tiger).sort());
  });

  it('does not change the list it was given', () => {
    const copy = [...tiger];
    shuffle(tiger, seeded(2));
    expect(tiger).toEqual(copy);
  });

  it('never puts `notFirst` first when there is a choice', () => {
    for (let seed = 0; seed < 200; seed++) {
      const random = seeded(seed);
      const first = shuffle(tiger, random)[0]!;
      expect(shuffle(tiger, seeded(seed), first)[0]).not.toEqual(first);
    }
  });

  it('survives a random that gives the highest value', () => {
    expect(texts(shuffle(tiger, () => 0.9999999999)).sort()).toEqual(texts(tiger).sort());
  });
});

describe('deal', () => {
  it('deals every wisdom once before any comes back', () => {
    for (let seed = 0; seed < 50; seed++) {
      const dealt = dealMany(60, seeded(seed));
      for (let round = 0; round < 10; round++) {
        const slice = dealt.slice(round * 6, round * 6 + 6);
        expect(new Set(texts(slice)).size).toBe(6);
      }
    }
  });

  it('never deals the same wisdom twice in a row, not even across rounds', () => {
    for (let seed = 0; seed < 50; seed++) {
      const dealt = dealMany(120, seeded(seed));
      for (let i = 1; i < dealt.length; i++) {
        expect(sameSaying(dealt[i]!, dealt[i - 1]!)).toBe(false);
      }
    }
  });

  it('counts the wisdom on screen as seen: the other five come first', () => {
    for (let seed = 0; seed < 50; seed++) {
      const onScreen = tiger[seed % 6]!;
      const dealt = dealMany(7, seeded(seed), { ...onScreen });
      const firstSix = [onScreen, ...dealt.slice(0, 5)];
      expect(new Set(texts(firstSix)).size).toBe(6);
      expect(dealt[5]).not.toEqual(dealt[4]);
      expect(dealt[6]).not.toEqual(dealt[5]);
    }
  });

  it('never deals the wisdom on screen next, also in the middle of a round', () => {
    for (let seed = 0; seed < 50; seed++) {
      const random = seeded(seed);
      let deck = deal(deal(newDeck(tiger), random).deck, random).deck;
      for (const onScreen of tiger) {
        const next = deal(deck, random, onScreen);
        expect(next.saying).not.toEqual(onScreen);
        deck = next.deck;
      }
    }
  });

  it('does not change the deck it was given', () => {
    const deck = deal(newDeck(tiger), seeded(3)).deck;
    const stack = [...deck.stack];
    deal(deck, seeded(4));
    expect(deck.stack).toEqual(stack);
  });

  it('keeps dealing the only wisdom of an animal with one', () => {
    const one = [tiger[0]!];
    const first = deal(newDeck(one), seeded(5));
    expect(first.saying).toEqual(tiger[0]);
    expect(deal(first.deck, seeded(6)).saying).toEqual(tiger[0]);
  });

  it('throws for an animal without wisdoms', () => {
    expect(() => deal(newDeck([]))).toThrowError('Dit dier heeft geen wijsheden.');
  });
});
