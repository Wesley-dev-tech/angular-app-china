import { Service } from '@angular/core';
import type { Animal, AnimalKey, ApiErrorBody, Horoscope, Saying, Weather } from './china.models';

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
 * Promise-based client for our REST API on native fetch. It holds no state: components
 * call it from resource() loaders, which pass their abort signal along.
 */
@Service()
export class ChinaApi {
  weather(city: string, signal?: AbortSignal): Promise<Weather> {
    return request<Weather>(`${BASE}/weather?${new URLSearchParams({ city })}`, signal);
  }

  horoscope(birthDate: string, signal?: AbortSignal): Promise<Horoscope> {
    return request<Horoscope>(`${BASE}/horoscope?${new URLSearchParams({ birthDate })}`, signal);
  }

  animals(signal?: AbortSignal): Promise<Animal[]> {
    return request<Animal[]>(`${BASE}/zodiac`, signal);
  }

  /** A random quote or feature of one animal: a new one on every call. */
  saying(animal: AnimalKey, signal?: AbortSignal): Promise<Saying> {
    return request<Saying>(`${BASE}/zodiac/${animal}/saying`, signal);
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
