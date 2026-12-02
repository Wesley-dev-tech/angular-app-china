import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { OpenMeteoGeocoder } from './geocode.ts';
import { VisualCrossingWeather } from './weather.ts';

const port = Number(process.env['PORT'] ?? 3000);
const apiKey = process.env['VISUAL_CROSSING_API_KEY'] ?? '';

if (!apiKey) {
  console.warn(
    'VISUAL_CROSSING_API_KEY is missing: /api/weather answers with an error until it is set.\n' +
      'Copy server/.env.example to server/.env and add your key.',
  );
}

const staticDir = fileURLToPath(new URL('../../dist/china-app/browser', import.meta.url));

// One geocoder for the weather and the suggestions, so both share its cache.
const geocoder = new OpenMeteoGeocoder();
const app = createApp({
  weather: new VisualCrossingWeather({ apiKey, geocoder }),
  places: geocoder,
  staticDir,
});

app.listen(port, () => {
  console.log(`JiRi API listening on http://localhost:${port}/api`);
});
