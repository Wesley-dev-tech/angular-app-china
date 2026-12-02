#!/usr/bin/env node
/**
 * Builds JiRi for Vercel as a Build Output API (v3) directory: `.vercel/output`.
 *
 *   node scripts/vercel-build.mjs            Angular app + API function
 *   node scripts/vercel-build.mjs --skip-ng  reuse dist/china-app/browser (API only, faster)
 *
 * Why the Build Output API and not an `api/` folder: Vercel looks for functions in `api/`
 * in the source code *before* the build command runs, so a function that only exists after
 * bundling would be served as a static file (or not at all). A build command that writes
 * `.vercel/output` is what frameworks do: Vercel then deploys exactly that folder.
 *
 * Result:
 *   .vercel/output/config.json                  routes: headers, /api to function, SPA fallback
 *   .vercel/output/static/                      copy of dist/china-app/browser
 *   .vercel/output/functions/api.func/index.mjs server/src/vercel.ts bundled with express
 *   .vercel/output/functions/api.func/.vc-config.json
 *
 * Every /api request goes to the one function `api` (see ROUTES). Vercel passes the
 * original URL (`/api/zodiac/rat?...`) to it in `req.url`, which is what the Express app
 * matches on.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));

const browserDir = join(root, 'dist', 'china-app', 'browser');
const outputDir = join(root, '.vercel', 'output');
const staticDir = join(outputDir, 'static');
const functionDir = join(outputDir, 'functions', 'api.func');
const entry = join(root, 'server', 'src', 'vercel.ts');

/** Node major the function runs on; server/package.json requires >= 24. */
const FUNCTION_RUNTIME = 'nodejs24.x';

/** Files from the Angular build with a content hash in their name: safe to cache forever. */
const HASHED_ASSET =
  '^/(?:(?:main|chunk|polyfills|styles|scripts|worker)-[A-Za-z0-9_-]{8}\\.(?:js|css)|media/.+)$';

/** Angular service worker files (ngsw-config.json): always revalidated, never cached. */
const SERVICE_WORKER_FILES = '^/(?:ngsw-worker\\.js|ngsw\\.json|safety-worker\\.js|worker-basic\\.min\\.js)$';

/** The app shell: the entry page and the manifest, so an installed app never starts from an old copy. */
const APP_SHELL_FILES = '^/(?:index\\.html|site\\.webmanifest)?$';

const NO_CACHE = { 'Cache-Control': 'no-cache' };

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "frame-ancestors 'none'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
};

/**
 * Vercel routing, in order. Routes before `handle: filesystem` run for every request;
 * those after it only when no static file matched.
 */
const ROUTES = [
  { src: '^/(.*)$', headers: SECURITY_HEADERS, continue: true },
  {
    src: HASHED_ASSET,
    headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
    continue: true,
  },
  // PWA: the service worker and its manifest must never be cached, or app updates stall.
  { src: SERVICE_WORKER_FILES, headers: NO_CACHE, continue: true },
  { src: APP_SHELL_FILES, headers: NO_CACHE, continue: true },
  // The whole API is one Express app, so one function. Before the filesystem check:
  // an /api URL never falls back to index.html (an unknown one gets the API's JSON 404).
  { src: '^/api(?:/.*)?$', dest: '/api' },
  { handle: 'filesystem' },
  // SPA fallback for the Angular routes (/, /horoscoop, /dierenriem and so on). A path that
  // looks like a file (has an extension) and does not exist stays a real 404.
  { src: '^/(?!.*\\.[A-Za-z0-9]+$).*$', dest: '/index.html', headers: NO_CACHE },
];

const step = (message) => console.log(`\n[vercel-build] ${message}`);

function fail(message, error) {
  console.error(`\n[vercel-build] FAILED: ${message}`);
  if (error) console.error(error);
  process.exit(1);
}

function buildAngular() {
  step('Angular app bouwen (ng build)...');
  const ng = require.resolve('@angular/cli/bin/ng.js');
  // Run the CLI through this Node binary: no shell, so the same on Windows and Linux.
  const result = spawnSync(process.execPath, [ng, 'build'], { cwd: root, stdio: 'inherit' });
  if (result.error) fail('ng build kon niet starten', result.error);
  if (result.status !== 0) fail(`ng build stopte met code ${result.status}`);
}

async function bundleApi() {
  step(
    `API bundelen: ${relative(root, entry)} naar ${relative(root, join(functionDir, 'index.mjs'))}...`,
  );
  if (!existsSync(join(root, 'server', 'node_modules', 'express'))) {
    fail('server/node_modules/express ontbreekt: voer eerst `npm ci --prefix server` uit');
  }
  const esbuild = await import('esbuild');
  try {
    const result = await esbuild.build({
      entryPoints: [entry],
      outfile: join(functionDir, 'index.mjs'),
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node24',
      // Express and its dependencies are CommonJS and call require() for Node built-ins;
      // in an ES module that only works with a real `require`.
      banner: {
        js: "import { createRequire as __createRequire } from 'node:module';\nconst require = __createRequire(import.meta.url);",
      },
      absWorkingDir: join(root, 'server'),
      logLevel: 'warning',
      legalComments: 'none',
      metafile: true,
    });
    const bytes = Object.values(result.metafile.outputs).reduce((sum, o) => sum + o.bytes, 0);
    console.log(`[vercel-build] function bundle: ${(bytes / 1024).toFixed(0)} kB`);
  } catch (error) {
    fail('esbuild kon de API niet bundelen', error);
  }

  writeJson(join(functionDir, '.vc-config.json'), {
    runtime: FUNCTION_RUNTIME,
    handler: 'index.mjs',
    launcherType: 'Nodejs',
    // Express parses requests itself; Vercel's helpers (req.body, res.json and so on) are not needed.
    shouldAddHelpers: false,
    maxDuration: 10,
  });
}

function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

async function main() {
  const skipNg = process.argv.includes('--skip-ng');

  if (skipNg) step('ng build overgeslagen (--skip-ng)');
  else buildAngular();
  if (!existsSync(join(browserDir, 'index.html'))) {
    fail(`${relative(root, browserDir)}/index.html bestaat niet: is de Angular-build gelukt?`);
  }

  step(`${relative(root, outputDir)} opnieuw aanmaken...`);
  rmSync(outputDir, { recursive: true, force: true });

  step(`statische bestanden kopiëren uit ${relative(root, browserDir)}...`);
  cpSync(browserDir, staticDir, { recursive: true });

  await bundleApi();

  writeJson(join(outputDir, 'config.json'), { version: 3, routes: ROUTES });

  step(`klaar: ${relative(root, outputDir)}`);
}

await main();
