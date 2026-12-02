import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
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

const app = createApp({
  weather: new VisualCrossingWeather({ apiKey }),
  staticDir,
});

app.listen(port, () => {
  console.log(`FuXin API listening on http://localhost:${port}/api`);
});
