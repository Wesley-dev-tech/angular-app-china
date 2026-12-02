/**
 * The tab bar on phones is position: fixed and must stay put: on scroll, when the browser bars
 * come and go, on overscroll and during a swipe. An ancestor with one of these properties would
 * become its containing block and take it along. The test DOM applies no style sheets, so these
 * tests read the sheets themselves.
 */
interface Fs {
  readFileSync(path: string, encoding: 'utf8'): string;
}

async function sheet(path: string): Promise<string> {
  const name = 'node:fs';
  const fs = (await import(/* @vite-ignore */ name)) as Fs;
  return fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

/** The body of the block that starts at `header`, up to its matching closing brace. */
function block(css: string, header: string): string {
  const start = css.indexOf(header);
  expect(start).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error(`no end for ${header}`);
}

/** The declarations of every rule whose selector list names `selector`, at any depth. */
function rulesFor(css: string, selector: string): string[] {
  const found: string[] = [];
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const pattern = /([^{};]+)\{([^{}]*)\}/g;
  for (const [, selectors, body] of plain.matchAll(pattern)) {
    const names = selectors!.split(',').map((s) => s.trim());
    if (names.includes(selector)) found.push(body!);
  }
  return found;
}

/** A module of its own: its helpers do not clash with those of other spec files. */
export {};

/** Properties that make an element the containing block of its fixed descendants. */
const CONTAINING =
  /^\s*(transform|translate|rotate|scale|filter|-webkit-backdrop-filter|backdrop-filter|will-change|contain|container|container-type|perspective)\s*:/m;

describe('the fixed tab bar', () => {
  it('has no ancestor that would carry it along: app shell, dock, body and html stay plain', async () => {
    const app = await sheet('src/app/app.css');
    const global = await sheet('src/styles.css');

    for (const body of [
      ...rulesFor(app, ':host'),
      ...rulesFor(app, '.nav-dock'),
      ...rulesFor(global, 'html'),
      ...rulesFor(global, 'body'),
    ]) {
      expect(body).not.toMatch(CONTAINING);
    }
  });

  it('gives the dock a place over the header only from 768px; below that it is an empty block', async () => {
    const app = await sheet('src/app/app.css');
    const desktop = block(app, '@media (min-width: 768px) {');
    const outside = app.replace(desktop, '');

    expect(rulesFor(desktop, '.nav-dock')[0]).toContain('position: sticky;');
    expect(rulesFor(outside, '.nav-dock')).toEqual([]);
  });

  it('is fixed to the bottom of the screen, clear of the home indicator', async () => {
    const app = await sheet('src/app/app.css');
    const phone = block(app, '@media (max-width: 767.98px) {');
    const bar = rulesFor(phone, '.main-nav')[0]!;

    expect(bar).toContain('position: fixed;');
    expect(bar).toContain('bottom: calc(12px + env(safe-area-inset-bottom));');
  });

  it('lets the page run under the safe areas, so env(safe-area-inset-bottom) has a value', async () => {
    const html = await sheet('src/index.html');

    expect(html).toMatch(/<meta name="viewport" content="[^"]*viewport-fit=cover/);
  });
});
