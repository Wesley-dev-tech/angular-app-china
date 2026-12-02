import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PUBLIC_ORIGIN } from './share-links';
import { ShareService, withoutHanzi } from './share.service';

const wesley = { name: 'Wesley', birthDate: '1987-01-17', city: 'Balen' };

function stub(name: 'share' | 'clipboard', value: unknown): void {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

describe('ShareService', () => {
  let sharer: ShareService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    sharer = TestBed.inject(ShareService);
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('builds one message: the name of the app, the headline and the link to this result', () => {
    const message = sharer.message(wesley, 'Wesley is een Tijger (虎)');

    expect(message.title).toBe('JiRi');
    expect(message.text).toBe('Wesley is een Tijger. Ontdek jouw dier en je weer op JiRi:');
    expect(`${message.title} ${message.text}`).not.toMatch(/\p{Script=Han}/u);
  });

  it('shares no Chinese characters on any channel, and falls back to a plain first line', () => {
    expect(withoutHanzi('Wesley is een Paard (马)')).toBe('Wesley is een Paard');
    expect(withoutHanzi('吉日 JiRi')).toBe('JiRi');
    expect(sharer.message(wesley).text).toBe(
      'Mijn Chinese horoscoop. Ontdek jouw dier en je weer op JiRi:',
    );

    const message = sharer.message(wesley, 'Wesley is een Tijger (虎)');
    const whatsapp = decodeURIComponent(sharer.links(message).whatsapp.split('text=')[1]!);
    expect(whatsapp).toBe(
      `Wesley is een Tijger. Ontdek jouw dier en je weer op JiRi: ${PUBLIC_ORIGIN}/horoscoop?name=Wesley&birthDate=1987-01-17&city=Balen`,
    );
    expect(new URL(message.url).pathname).toBe('/horoscoop');
    expect(new URL(message.url).searchParams.get('birthDate')).toBe('1987-01-17');
  });

  it('points every link to the public site, whatever host the app runs on', () => {
    // jsdom runs on localhost, like `ng serve`; a Vercel deployment URL gets the same treatment.
    const message = sharer.message(wesley);
    const expected = `${PUBLIC_ORIGIN}/horoscoop?name=Wesley&birthDate=1987-01-17&city=Balen`;
    expect(message.url).toBe(expected);

    const links = sharer.links(message);
    expect(new URL(links.facebook).searchParams.get('u')).toBe(expected);
    expect(links.linkedin).toBe(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(expected)}`,
    );
    expect(decodeURIComponent(links.whatsapp.split('text=')[1]!)).toMatch(
      new RegExp(` ${expected.replace(/[.?]/g, '\\$&')}$`),
    );
    expect(Object.values(links).join(' ')).not.toMatch(/localhost|127\.0\.0\.1|%5B%3A%3A1%5D/);
  });

  it('opens the share sheet with that message', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stub('share', share);
    const message = sharer.message(wesley);

    expect(await sharer.shareOrCopy(message)).toBe('shared');
    expect(share).toHaveBeenCalledWith(message);
  });

  it('treats a closed share sheet (AbortError) as a choice, not an error', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stub('share', vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError')));
    stub('clipboard', { writeText });

    expect(await sharer.shareOrCopy(sharer.message(wesley))).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies the link without a share sheet, or when the sheet is not allowed', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stub('clipboard', { writeText });
    const message = sharer.message(wesley);

    expect(await sharer.shareOrCopy(message)).toBe('copied');
    stub('share', vi.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')));
    expect(await sharer.shareOrCopy(message)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(message.url);
  });

  it('fails only when copying fails too', async () => {
    stub('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('denied')) });

    expect(await sharer.shareOrCopy(sharer.message(wesley))).toBe('failed');
  });
});
