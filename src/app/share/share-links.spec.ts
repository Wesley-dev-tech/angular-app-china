import { PUBLIC_ORIGIN, shareLinks, shareUrl } from './share-links';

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
