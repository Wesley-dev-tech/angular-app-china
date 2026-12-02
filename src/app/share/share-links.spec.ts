import { shareLinks } from './share-links';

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

  it('gives X the text and the link apart', () => {
    const params = new URL(links.x).searchParams;
    expect(params.get('text')).toBe('Ik ben een Paard (马) & jij?');
    expect(params.get('url')).toBe(url);
  });
});
