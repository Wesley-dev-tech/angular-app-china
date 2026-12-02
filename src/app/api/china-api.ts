import { Service } from '@angular/core';
import type { Animal, AnimalKey, ApiErrorBody, Horoscope, Saying, Weather } from './china.models';
import { deal, newDeck, type SayingDeck } from './saying-deck';

/** Same origin: `ng serve` proxies /api to the Express server (proxy.conf.json). */
const BASE = '/api';

/** An answer of the API that is not OK, or no answer at all (code NETWORK). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Promise-based client for our REST API on native fetch. Components call it from resource()
 * loaders, which pass their abort signal along. Its only state is the shuffled stack of wisdoms
 * of every animal asked for, kept for the whole visit.
 */
@Service()
export class ChinaApi {
  private readonly decks = new Map<AnimalKey, SayingDeck>();

  weather(city: string, signal?: AbortSignal): Promise<Weather> {
    return request<Weather>(`${BASE}/weather?${new URLSearchParams({ city })}`, signal);
  }

  horoscope(birthDate: string, signal?: AbortSignal): Promise<Horoscope> {
    return request<Horoscope>(`${BASE}/horoscope?${new URLSearchParams({ birthDate })}`, signal);
  }

  animals(signal?: AbortSignal): Promise<Animal[]> {
    return request<Animal[]>(`${BASE}/zodiac`, signal);
  }

  /** Every quote and feature of one animal, in a fixed order: the quotes, then the features. */
  sayings(animal: AnimalKey, signal?: AbortSignal): Promise<Saying[]> {
    return request<Saying[]>(`${BASE}/zodiac/${animal}/sayings`, signal);
  }

  /**
   * The next wisdom of one animal, from a shuffled stack (see saying-deck.ts): every wisdom
   * comes once, in a random order, before any comes back. `onScreen` is the wisdom shown now
   * when it did not come from this stack (the one of the horoscope): it is never the next one.
   * The wisdoms are loaded once per animal.
   */
  async saying(animal: AnimalKey, signal?: AbortSignal, onScreen?: Saying): Promise<Saying> {
    let deck = this.decks.get(animal);
    if (!deck) {
      const all = await this.sayings(animal, signal);
      signal?.throwIfAborted();
      // Another request may have been first while this one loaded.
      deck = this.decks.get(animal) ?? newDeck(all);
    }
    const next = deal(deck, Math.random, onScreen);
    this.decks.set(animal, next.deck);
    return next.saying;
  }
}

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError('De server is niet bereikbaar. Draait de API?', 0, 'NETWORK');
  }

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const error = (data as Partial<ApiErrorBody> | null)?.error;
    throw new ApiError(
      error?.message ?? `De server antwoordde met fout ${res.status}.`,
      res.status,
      error?.code ?? 'HTTP',
    );
  }
  return data as T;
}

/** A readable Dutch message for any error a resource can hold. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Er ging iets mis. Probeer het opnieuw.';
}
