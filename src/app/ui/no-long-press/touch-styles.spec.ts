/**
 * The CSS half of "a resting finger does nothing": the rules live in style sheets, which the test
 * DOM does not apply, so these tests read the sheets themselves.
 */
interface Fs {
  readFileSync(path: string, encoding: 'utf8'): string;
}

async function sheet(path: string): Promise<string> {
  const name = 'node:fs';
  const fs = (await import(/* @vite-ignore */ name)) as Fs;
  return fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

/** The declarations of a top-level rule (not inside a media query) with exactly this selector. */
function topLevelRule(css: string, selector: string): string | null {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) return null;
  const open = css.indexOf('{', start);
  return css.slice(open + 1, css.indexOf('}', open));
}

describe('touch styles of tiles and tabs', () => {
  it('a resting finger selects nothing, shows no callout and drags nothing, in the tile and all it holds', async () => {
    const css = await sheet('src/styles.css');
    const rule = topLevelRule(css, '.no-long-press,\n.no-long-press *');

    expect(rule).not.toBeNull();
    for (const declaration of [
      '-webkit-touch-callout: none;',
      '-webkit-user-select: none;',
      'user-select: none;',
      '-webkit-user-drag: none;',
    ]) {
      expect(rule).toContain(declaration);
    }
  });

  it('shows no tap highlight on a tile', async () => {
    const css = await sheet('src/styles.css');

    expect(topLevelRule(css, '.no-long-press')).toContain(
      '-webkit-tap-highlight-color: transparent;',
    );
  });

  for (const [file, tile] of [
    ['src/app/start/start-page.css', '.cycle-item:hover'],
    ['src/app/zodiac/zodiac-page.css', '.animal:hover'],
  ] as const) {
    it(`tints a tile on hover only where there is a real hover (${file})`, async () => {
      const css = await sheet(file);
      const hoverLines = css.split('\n').filter((line) => line.includes(tile));
      const block = css.slice(css.indexOf('@media (hover: hover) {'));

      expect(hoverLines.length).toBeGreaterThan(0);
      // Every hover rule of the tile is indented: inside @media (hover: hover), none at the top.
      expect(hoverLines.every((line) => line.startsWith('  '))).toBe(true);
      expect(block).toContain(`  ${tile} {`);
    });
  }
});
