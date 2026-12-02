import type { Saying } from './china.models';

/** Returns a number from 0 (included) to 1 (not included), like Math.random. */
export type Random = () => number;

/**
 * A shuffled stack of the wisdoms of one animal. Every round deals each wisdom once, in a
 * random order, before a new round is shuffled. The wisdom on screen never comes right back,
 * not even when a new round starts. The deck is a plain value: dealing returns a new one.
 */
export interface SayingDeck {
  /** Every wisdom of the animal. */
  readonly all: readonly Saying[];
  /** What is left of this round, the next one first. */
  readonly stack: readonly Saying[];
  /** The wisdom dealt (or seen) last. */
  readonly last?: Saying;
}

/** Two wisdoms are the same when animal, kind and text match (the API sends new objects). */
export function sameSaying(a: Saying, b: Saying): boolean {
  return a.animal === b.animal && a.kind === b.kind && a.text === b.text;
}

/** A deck that has not dealt anything yet: the first deal shuffles the first round. */
export function newDeck(all: readonly Saying[]): SayingDeck {
  return { all, stack: [] };
}

/**
 * A shuffled copy (Fisher-Yates). `notFirst` never comes first when there is another choice:
 * it then swaps places with a random other wisdom.
 */
export function shuffle(
  all: readonly Saying[],
  random: Random = Math.random,
  notFirst?: Saying,
): Saying[] {
  const cards = [...all];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = pick(i + 1, random);
    [cards[i], cards[j]] = [cards[j]!, cards[i]!];
  }
  if (notFirst && cards.length > 1 && sameSaying(cards[0]!, notFirst)) {
    const j = 1 + pick(cards.length - 1, random);
    [cards[0], cards[j]] = [cards[j]!, cards[0]!];
  }
  return cards;
}

/**
 * Deals the next wisdom. `onScreen` is the wisdom shown now, for example the one that came with
 * the horoscope: it counts as seen in this round and is never the next one.
 */
export function deal(
  deck: SayingDeck,
  random: Random = Math.random,
  onScreen?: Saying,
): { saying: Saying; deck: SayingDeck } {
  if (deck.all.length === 0) {
    throw new Error('Dit dier heeft geen wijsheden.');
  }
  const current = onScreen ? seen(deck, onScreen, random) : deck;
  const stack = current.stack.length > 0 ? current.stack : shuffle(current.all, random, current.last);
  const [saying, ...rest] = stack as [Saying, ...Saying[]];
  return { saying, deck: { all: current.all, stack: rest, last: saying } };
}

/**
 * Marks a wisdom that came from elsewhere as seen. When the round is over, a new one starts with
 * it, so the other wisdoms all come first.
 */
function seen(deck: SayingDeck, saying: Saying, random: Random): SayingDeck {
  if (deck.last && sameSaying(deck.last, saying)) {
    return deck;
  }
  const round = deck.stack.length > 0 ? deck.stack : shuffle(deck.all, random);
  return { all: deck.all, stack: round.filter((s) => !sameSaying(s, saying)), last: saying };
}

/** A whole number from 0 up to `n` (not included). */
function pick(n: number, random: Random): number {
  return Math.min(n - 1, Math.floor(random() * n));
}
