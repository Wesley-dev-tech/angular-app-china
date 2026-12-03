import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PAGE_LOADER } from '../pwa/app-updates';
import { FACEBOOK_APP_ID, PUBLIC_ORIGIN } from './share-links';
import { ShareService, withoutHanzi } from './share.service';

const wesley = { name: 'Wesley', birthDate: '1987-01-17', city: 'Balen' };

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';

function stub(name: 'share' | 'clipboard' | 'userAgent', value: unknown): void {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

describe('ShareService', () => {
  let sharer: ShareService;
  const pages = { reload: vi.fn(), load: vi.fn() };

  beforeEach(() => {
    pages.load.mockClear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: PAGE_LOADER, useValue: pages }],
    });
    sharer = TestBed.inject(ShareService);
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
    Reflect.deleteProperty(navigator, 'userAgent');
    vi.restoreAllMocks();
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

  describe('Messenger', () => {
    it("on a computer: opens Facebook's send dialog in a new window, with the link in it", async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      stub('clipboard', { writeText });
      const message = sharer.message(wesley);

      expect(sharer.onPhone()).toBe(false); // jsdom is not a phone
      expect(await sharer.messenger(message)).toEqual({ kind: 'dialog', copied: null });
      expect(open).toHaveBeenCalledTimes(1);
      const [address, target, features] = open.mock.calls[0]!;
      const dialog = new URL(address as string);
      expect(dialog.origin + dialog.pathname).toBe('https://www.facebook.com/dialog/send');
      expect(dialog.searchParams.get('app_id')).toBe(FACEBOOK_APP_ID);
      expect(dialog.searchParams.get('link')).toBe(message.url);
      expect(dialog.searchParams.get('redirect_uri')).toBe(`${PUBLIC_ORIGIN}/`);
      expect(target).toBe('_blank');
      expect(features).toBe('noopener,noreferrer');
      // The dialog holds the link: the clipboard is left alone.
      expect(writeText).not.toHaveBeenCalled();
      expect(pages.load).not.toHaveBeenCalled();
    });

    it('on a phone: opens the Messenger app with the link to the public site', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      stub('userAgent', IPHONE);
      stub('clipboard', { writeText });
      const message = sharer.message(wesley);

      expect(sharer.onPhone()).toBe(true);
      expect(await sharer.messenger(message)).toEqual({ kind: 'app', copied: true });
      expect(pages.load).toHaveBeenCalledWith(
        `fb-messenger://share/?link=${encodeURIComponent(message.url)}`,
      );
      expect(decodeURIComponent(pages.load.mock.calls[0]![0] as string)).toContain(
        `${PUBLIC_ORIGIN}/horoscoop?name=Wesley`,
      );
      // The way out when the app is not installed: the link is on the clipboard too.
      expect(writeText).toHaveBeenCalledWith(message.url);
      expect(open).not.toHaveBeenCalled();
    });

    it('on a phone: still opens the app when copying is not allowed, and says so', async () => {
      stub('userAgent', IPHONE);
      stub('clipboard', { writeText: vi.fn().mockRejectedValue(new Error('denied')) });

      expect(await sharer.messenger(sharer.message(wesley))).toEqual({
        kind: 'app',
        copied: false,
      });
      expect(pages.load).toHaveBeenCalledTimes(1);
    });

    it('starts copying and opening inside the click, before anything is awaited', () => {
      const writeText = vi.fn().mockReturnValue(new Promise(() => undefined));
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      stub('clipboard', { writeText });

      void sharer.messenger(sharer.message(wesley));
      expect(open).toHaveBeenCalledTimes(1);

      stub('userAgent', IPHONE);
      void sharer.messenger(sharer.message(wesley));
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(pages.load).toHaveBeenCalledTimes(1);
    });
  });
});
