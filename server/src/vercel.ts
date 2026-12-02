import express from 'express';
import { createApp } from './app.ts';
import { OpenMeteoGeocoder } from './geocode.ts';
import { VisualCrossingWeather } from './weather.ts';

/**
 * The API as one Vercel function (bundled by scripts/vercel-build.mjs). Same app as
 * main.ts, adapted to serverless:
 *
 * - no listen(): Vercel starts and stops instances itself
 * - the weather of a city is cached by Vercel's CDN for ten minutes and the list of animals
 *   for a day, so most visitors never reach Visual Crossing; a new deploy clears that cache.
 *   Browsers still revalidate (Cache-Control: no-cache from app.ts).
 * - the horoscope and the random saying are never cached: every request gets a new saying.
 *
 * The key comes from Vercel's environment variables: VISUAL_CROSSING_API_KEY.
 */
const geocoder = new OpenMeteoGeocoder();
const app = createApp({
  weather: new VisualCrossingWeather({
    apiKey: process.env['VISUAL_CROSSING_API_KEY'] ?? '',
    geocoder,
  }),
  places: geocoder,
});

const WEATHER_CACHE = 'max-age=600, stale-while-revalidate=600';
const ZODIAC_CACHE = 'max-age=86400, stale-while-revalidate=604800';
// Suggestions for the city field: cities do not move, so a day.
const PLACES_CACHE = 'max-age=86400, stale-while-revalidate=604800';
const placesUrl = /^\/api\/places(\?|$)/;
const weatherUrl = /^\/api\/weather(\?|$)/;
const zodiacUrl = /^\/api\/zodiac(\/[a-z]+)?(\?|$)/;

const handler = express();
handler.disable('x-powered-by');
handler.use((req, res, next) => {
  if (req.method === 'GET') {
    if (weatherUrl.test(req.url)) res.set('Vercel-CDN-Cache-Control', WEATHER_CACHE);
    else if (zodiacUrl.test(req.url)) res.set('Vercel-CDN-Cache-Control', ZODIAC_CACHE);
    else if (placesUrl.test(req.url)) res.set('Vercel-CDN-Cache-Control', PLACES_CACHE);
  }
  next();
});
handler.use(app);

export default handler;
