import { Service } from '@angular/core';
import type {
  Animal,
  AnimalKey,
  ApiErrorBody,
  Horoscope,
  Place,
  PlacesResponse,
  Saying,
  Weather,
} from './china.models';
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
 * loaders, which pass their abort signal along. Its only state is the shuffled stacks of quotes
 * and features of every animal asked for, kept for the whole visit.
 */
@Service()
export class ChinaApi {
  /** One stack per animal and kind, keyed "tiger/quote". */
  private readonly decks = new Map<string, SayingDeck>();

  weather(city: string, signal?: AbortSignal): Promise<Weather> {
    return request<Weather>(`${BASE}/weather?${new URLSearchParams({ city })}`, signal);
  }

  /** Up to 5 cities that match what was typed (at least 2 characters), for suggestions. */
  async places(q: string, signal?: AbortSignal): Promise<Place[]> {
    const data = await request<PlacesResponse>(
      `${BASE}/places?${new URLSearchParams({ q })}`,
      signal,
    );
    return Array.isArray(data?.places) ? data.places.slice(0, 5) : [];
  }

  horoscope(birthDate: string, signal?: AbortSignal): Promise<Horoscope> {
    return request<Horoscope>(`${BASE}/horoscope?${new URLSearchParams({ birthDate })}`, signal);
  }

  animals(signal?: AbortSignal): Promise<Animal[]> {
    return request<Animal[]>(`${BASE}/zodiac`, signal);
  }

  /**
   * The quotes and features of one animal in a fixed order (the quotes first), or only one
   * kind of them.
   */
  sayings(animal: AnimalKey, kind?: SayingKind, signal?: AbortSignal): Promise<Saying[]> {
    const query = kind ? `?${new URLSearchParams({ kind })}` : '';
    return request<Saying[]>(`${BASE}/zodiac/${animal}/sayings${query}`, signal);
  }

  /**
   * The next quote or feature of one animal, from its own shuffled stack (see saying-deck.ts):
   * every one comes once, in a random order, before any comes back. Quotes and features have a
   * stack each. `onScreen` is the one shown now, for example the one of the horoscope: it
   * counts as seen and is never the next one. The list is loaded once per animal and kind.
   */
  async saying(
    animal: AnimalKey,
    kind: SayingKind,
    signal?: AbortSignal,
    onScreen?: Saying,
  ): Promise<Saying> {
    const key = `${animal}/${kind}`;
    let deck = this.decks.get(key);
    if (!deck) {
      const all = await this.sayings(animal, kind, signal);
      signal?.throwIfAborted();
      // Another request may have been first while this one loaded.
      deck = this.decks.get(key) ?? newDeck(all);
    }
    // A saying of another animal or kind is not on screen in this stack.
    const ours = onScreen?.animal === animal && onScreen.kind === kind ? onScreen : undefined;
    const next = deal(deck, Math.random, ours);
    this.decks.set(key, next.deck);
    return next.saying;
  }
}

/** A quote or a feature. */
export type SayingKind = Saying['kind'];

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
