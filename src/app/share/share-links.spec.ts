import { isLocalHost, PUBLIC_ORIGIN, shareBase, shareLinks } from './share-links';

describe('shareBase', () => {
  it('knows the hosts that only exist on this computer', () => {
    for (const host of ['localhost', 'app.localhost', '127.0.0.1', '[::1]', '::1']) {
      expect(isLocalHost(host)).toBe(true);
    }
    for (const host of ['angular-app-china.vercel.app', 'preview-abc.vercel.app', 'example.com']) {
      expect(isLocalHost(host)).toBe(false);
    }
  });

  it('shares the public site from a local copy, with the same route and query', () => {
    for (const base of ['http://localhost:4200/', 'http://127.0.0.1:4200/', 'http://[::1]:4200/']) {
      const url = new URL('/horoscoop?name=Wesley&city=Balen', shareBase(base)).href;
      expect(url).toBe(`${PUBLIC_ORIGIN}/horoscoop?name=Wesley&city=Balen`);
    }
  });

  it('keeps its own origin on any other host, also a preview', () => {
    expect(shareBase('https://preview-abc.vercel.app/')).toBe('https://preview-abc.vercel.app/');
    expect(shareBase(`${PUBLIC_ORIGIN}/`)).toBe(`${PUBLIC_ORIGIN}/`);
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
