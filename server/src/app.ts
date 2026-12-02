import express, { type ErrorRequestHandler, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { badRequest, HttpError } from './errors.ts';
import { placeLabel, type PlaceFinder } from './geocode.ts';
import type { ApiErrorBody, ApiIndex, PlacesResponse, Saying } from './types.ts';
import * as v from './validate.ts';
import type { WeatherSource } from './weather.ts';
import { ANIMALS } from './zodiac-data.ts';
import {
  chineseYearOf,
  findAnimal,
  horoscopeFor,
  randomSaying,
  sayingsOf,
  toAnimal,
  type Random,
} from './zodiac.ts';

export interface AppDeps {
  weather: WeatherSource;
  /** Suggests cities while someone types (GET /api/places). */
  places: PlaceFinder;
  /** The current moment; the tests set a fixed one. */
  now?: () => Date;
  /** Picks the random saying; the tests set a fixed one. */
  random?: Random;
  /** Optional folder with the built Angular app, served for every non-API route. */
  staticDir?: string;
}

/** What GET /api answers: every route, so /api in a browser shows more than a 404. */
const API_INDEX: ApiIndex = {
  name: 'JiRi API',
  status: 'ok',
  endpoints: [
    { method: 'GET', path: '/api/health', description: 'Controleert of de API draait.' },
    { method: 'GET', path: '/api/weather?city=', description: 'Het huidige weer in een stad.' },
    {
      method: 'GET',
      path: '/api/places?q=',
      description: 'Hoogstens vijf steden die bij de getypte tekst passen, met hun land.',
    },
    {
      method: 'GET',
      path: '/api/zodiac',
      description: 'De twaalf dieren van de Chinese dierenriem.',
    },
    {
      method: 'GET',
      path: '/api/zodiac/:animal',
      description: 'Eén dier van de dierenriem, bv. /api/zodiac/dragon.',
    },
    {
      method: 'GET',
      path: '/api/zodiac/:animal/saying',
      description: 'Een willekeurig gezegde of kenmerk van een dier.',
    },
    {
      method: 'GET',
      path: '/api/zodiac/:animal/sayings?kind=',
      description:
        'Alle gezegden en kenmerken van een dier, of één soort met kind=quote of kind=feature.',
    },
    {
      method: 'GET',
      path: '/api/horoscope?birthDate=',
      description: 'Dier, element en kracht van een geboortedatum (JJJJ-MM-DD).',
    },
  ],
};

/** A date as YYYY-MM-DD (UTC). */
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const DAY_MS = 24 * 60 * 60 * 1000;

export function createApp({
  weather,
  places,
  now = () => new Date(),
  random = Math.random,
  staticDir,
}: AppDeps): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  const api = express.Router();
  const today = () => isoDay(now());

  // The router is not strict, so '/' answers both /api and /api/.
  api.get('/', (_req, res) => {
    res.json(API_INDEX);
  });

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Weather (read-only proxy over Visual Crossing)
  api.get('/weather', async (req, res) => {
    const city = v.city(req.query['city']);
    const result = await weather.current(city, abortOnClose(req, res));
    res.set('Cache-Control', 'no-cache').json(result);
  });

  // Places (suggestions for the city field, from the geocoder)
  api.get('/places', async (req, res) => {
    const q = placesQuery(req.query['q']);
    const found = q ? await places.suggest(q, abortOnClose(req, res)) : [];
    const body: PlacesResponse = {
      places: found.map((place) => ({ label: placeLabel(place), ...place })),
    };
    res.set('Cache-Control', 'no-cache').json(body);
  });

  // Zodiac (the twelve animals)
  api.get('/zodiac', (_req, res) => {
    const year = chineseYearOf(today());
    res.json(ANIMALS.map((animal) => toAnimal(animal, year)));
  });

  api.get('/zodiac/:animal', (req, res) => {
    const key = v.animalKey(req.params['animal']);
    res.json(toAnimal(findAnimal(key), chineseYearOf(today())));
  });

  /** A random quote or feature: a different answer every time, so never cached. */
  api.get('/zodiac/:animal/saying', (req, res) => {
    const key = v.animalKey(req.params['animal']);
    res.set('Cache-Control', 'no-store').json(randomSaying(findAnimal(key), random));
  });

  /**
   * Every quote and feature in a fixed order, or only one kind with ?kind=quote or
   * ?kind=feature: the app shuffles them itself.
   */
  api.get('/zodiac/:animal/sayings', (req, res) => {
    const key = v.animalKey(req.params['animal']);
    const kind = sayingKind(req.query['kind']);
    const all = sayingsOf(findAnimal(key));
    res.json(kind ? all.filter((s) => s.kind === kind) : all);
  });

  // Horoscope (animal, element and force of one birth date)
  api.get('/horoscope', (req, res) => {
    // One day of room: somewhere in the world it is already tomorrow.
    const latest = isoDay(new Date(now().getTime() + DAY_MS));
    const birthDate = v.birthDate(req.query['birthDate'], latest);
    res.set('Cache-Control', 'no-store').json(horoscopeFor(birthDate, today(), random));
  });

  api.use((req, _res, next) => {
    next(
      new HttpError(404, 'NOT_FOUND', `Geen route voor ${req.method} ${req.baseUrl}${req.path}.`),
    );
  });

  app.use('/api', api);

  // Production: serve the Angular build with an SPA fallback
  if (staticDir && existsSync(join(staticDir, 'index.html'))) {
    app.use(express.static(staticDir, { index: false, maxAge: '1h' }));
    app.get('/{*path}', (_req, res) => res.sendFile(join(staticDir, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}

/** The optional ?kind= of the sayings: "quote" or "feature". */
function sayingKind(value: unknown): Saying['kind'] | undefined {
  const kind = v.queryString(value, 'kind');
  if (kind === undefined || kind === 'quote' || kind === 'feature') return kind;
  throw badRequest('"kind" is "quote" (spreuken) of "feature" (eigenschappen).');
}

/** The typed text of /api/places: undefined when shorter than 2 characters, at most 80. */
function placesQuery(value: unknown): string | undefined {
  const q = v.queryString(value, 'q');
  if (q === undefined || q.length < 2) return undefined;
  if (q.length > 80) throw badRequest('"q" mag maximaal 80 tekens lang zijn.');
  return q;
}

/** Aborts the request to the weather service when the browser cancels its own request. */
function abortOnClose(_req: Request, res: Response): AbortSignal {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });
  return controller.signal;
}

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  // Client went away: nobody to answer.
  if (res.destroyed) return;

  let status = 500;
  let body: ApiErrorBody = { error: { code: 'INTERNAL', message: 'Er ging iets mis.' } };

  if (err instanceof HttpError) {
    status = err.status;
    body = { error: { code: err.code, message: err.message, details: err.details } };
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    body = {
      error: { code: 'INVALID_JSON', message: 'De body van het verzoek is geen geldige JSON.' },
    };
  } else {
    console.error(err);
  }

  res.status(status).json(body);
};
