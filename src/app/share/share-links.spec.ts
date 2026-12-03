import {
  isPhoneOrTablet,
  MESSENGER_INBOX,
  messengerShare,
  PUBLIC_ORIGIN,
  shareLinks,
  shareUrl,
} from './share-links';

describe('shareUrl', () => {
  it('puts the route and its query on the public site', () => {
    expect(shareUrl('/horoscoop?name=Wesley&city=Balen')).toBe(
      `${PUBLIC_ORIGIN}/horoscoop?name=Wesley&city=Balen`,
    );
    expect(shareUrl('/')).toBe(`${PUBLIC_ORIGIN}/`);
  });

  it('keeps a city with a comma, a space and an accent readable for the receiver', () => {
    const url = new URL(shareUrl('/horoscoop?name=Caroline&city=Balen,%20Belgi%C3%AB'));
    expect(url.origin).toBe(PUBLIC_ORIGIN);
    expect(url.searchParams.get('city')).toBe('Balen, België');
  });

  it('never points to the host the app runs on', () => {
    // jsdom runs on localhost; on a phone it can be one Vercel deployment, which asks for a login.
    expect(new URL(shareUrl('/horoscoop')).host).not.toBe(location.host);
    expect(new URL(shareUrl('/horoscoop')).host).toBe('angular-app-china.vercel.app');
  });
});

describe('messengerShare', () => {
  const url = `${PUBLIC_ORIGIN}/horoscoop?name=Wesley&birthDate=1990-05-12&city=Balen,%20Belgi%C3%AB`;
  const iPhone =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
  const android =
    'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36';
  const mac =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
  const windows =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';

  it('knows a phone or tablet from a computer, also an iPad that says it is a Mac', () => {
    expect(isPhoneOrTablet(iPhone, 5)).toBe(true);
    expect(isPhoneOrTablet(android, 5)).toBe(true);
    expect(isPhoneOrTablet(mac, 5)).toBe(true); // iPad
    expect(isPhoneOrTablet(mac, 0)).toBe(false);
    expect(isPhoneOrTablet(mac)).toBe(false);
    expect(isPhoneOrTablet(windows, 10)).toBe(false); // laptop with a touch screen
  });

  it('opens the Messenger app with the link on a phone or tablet', () => {
    const share = messengerShare(url, true);

    expect(share.kind).toBe('app');
    expect(share.href).toBe(`fb-messenger://share/?link=${encodeURIComponent(url)}`);
    expect(decodeURIComponent(share.href.split('link=')[1]!)).toBe(url);
  });

  it('opens the chats on Facebook on a computer without an app ID', () => {
    expect(messengerShare(url, false, '')).toEqual({ kind: 'inbox', href: MESSENGER_INBOX });
    expect(MESSENGER_INBOX).toBe('https://www.facebook.com/messages/');
  });

  it("opens Facebook's send dialog with the link on a computer with an app ID", () => {
    const share = messengerShare(url, false, '1234567890');
    const dialog = new URL(share.href);

    expect(share.kind).toBe('dialog');
    expect(dialog.origin + dialog.pathname).toBe('https://www.facebook.com/dialog/send');
    expect(dialog.searchParams.get('app_id')).toBe('1234567890');
    expect(dialog.searchParams.get('link')).toBe(url);
    expect(dialog.searchParams.get('redirect_uri')).toBe(`${PUBLIC_ORIGIN}/`);
  });
});

describe('shareLinks', () => {
  const url = 'https://app.example/horoscoop?name=Wesley&birthDate=1990-05-12&city=Balen';
  const links = shareLinks('Ik ben een Paard (马) & jij?', url);

  it('puts text and link in WhatsApp', () => {
    expect(links.whatsapp.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(links.whatsapp.split('text=')[1]!)).toBe(
      `Ik ben een Paard (马) & jij? ${url}`,
    );
  });

  it('gives Facebook only the link', () => {
    expect(new URL(links.facebook).searchParams.get('u')).toBe(url);
  });

  it('gives LinkedIn only the link, encoded', () => {
    expect(links.linkedin).toBe(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    );
    expect(new URL(links.linkedin).searchParams.get('url')).toBe(url);
  });

  it('has no X or Twitter link any more', () => {
    expect(Object.keys(links)).toEqual(['whatsapp', 'facebook', 'linkedin']);
  });
});
