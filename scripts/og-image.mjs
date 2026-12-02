/**
 * Renders the Open Graph image: public/brand/jiri-og.svg to public/brand/jiri-og.png (1200x630).
 *
 * It uses a local Chrome or Edge in headless mode, with a fresh temporary profile (never your own
 * browser profile), and the self-hosted fonts of the app (Outfit and Nunito Sans from
 * node_modules). Run it again after changing the SVG:
 *
 *   node scripts/og-image.mjs            (or set CHROME=path\to\chrome.exe)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'public/brand/jiri-og.svg');
const target = join(root, 'public/brand/jiri-og.png');
const WIDTH = 1200;
const HEIGHT = 630;

const font = (pkg, file) =>
  pathToFileURL(join(root, 'node_modules/@fontsource-variable', pkg, 'files', file)).href;

const browsers = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = browsers.find((path) => existsSync(path));
if (!browser) throw new Error('No Chrome or Edge found; set CHROME to its path.');

const work = mkdtempSync(join(tmpdir(), 'jiri-og-'));
try {
  const page = join(work, 'og.html');
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: 'Outfit Variable'; font-weight: 100 900;
  src: url('${font('outfit', 'outfit-latin-wght-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Nunito Sans Variable'; font-weight: 200 1000;
  src: url('${font('nunito-sans', 'nunito-sans-latin-wght-normal.woff2')}') format('woff2'); }
html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
svg { display: block; }
</style>${readFileSync(source, 'utf8')}`,
  );
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--allow-file-access-from-files',
    '--force-device-scale-factor=1',
    `--user-data-dir=${join(work, 'profile')}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    '--virtual-time-budget=3000',
    `--screenshot=${target}`,
    pathToFileURL(page).href,
  ]);
} finally {
  rmSync(work, { recursive: true, force: true });
}

const png = readFileSync(target);
const size = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
if (size !== `${WIDTH}x${HEIGHT}`) throw new Error(`jiri-og.png is ${size}, not ${WIDTH}x${HEIGHT}`);
console.log(`public/brand/jiri-og.png: ${size}, ${Math.round(png.length / 1024)} kB`);
