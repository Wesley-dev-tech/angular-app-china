import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SharePanel } from './share-panel';

function render(): HTMLElement {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(SharePanel);
  fixture.componentRef.setInput('profile', {
    name: 'Wesley',
    birthDate: '1987-01-17',
    city: 'Balen',
  });
  fixture.componentRef.setInput('headline', 'Wesley is een Tijger');
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SharePanel', () => {
  it('puts all buttons in one row, the networks last', () => {
    const row = render().querySelector('.actions')!;
    const buttons = [...row.children];

    expect(buttons.every((b) => b.classList.contains('btn'))).toBe(true);
    expect(buttons.slice(-3).map((b) => b.getAttribute('title'))).toEqual([
      'Delen via WhatsApp',
      'Delen via Facebook',
      'Delen via LinkedIn',
    ]);
    expect(buttons.filter((b) => b.classList.contains('btn-primary'))).toHaveLength(1);
  });

  it('gives every button an icon and a text label', () => {
    const labels = [...render().querySelectorAll('.actions .btn')].map((b) => {
      expect(b.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      return b.querySelector('.label')?.textContent?.trim();
    });

    expect(labels.slice(-4)).toEqual(['Link kopiëren', 'WhatsApp', 'Facebook', 'LinkedIn']);
  });

  it('names the networks with their visible text in it (label in name)', () => {
    const links = [...render().querySelectorAll<HTMLAnchorElement>('.actions a')];

    expect(links).toHaveLength(3);
    for (const a of links) {
      const text = a.querySelector('.label')!.textContent!.trim();
      expect(a.getAttribute('aria-label')).toBe(
        `Delen via ${text} (opent in een nieuw venster)`,
      );
      expect(a.title).toBe(`Delen via ${text}`);
      expect(a.target).toBe('_blank');
      expect(a.rel).toContain('noopener');
    }
  });

  it('keeps the text of the copy button as its name and tooltip, without dots', () => {
    const copy = [...render().querySelectorAll<HTMLButtonElement>('.actions button')].at(-1)!;

    expect(copy.querySelector('.label')?.textContent?.trim()).toBe('Link kopiëren');
    expect(copy.title).toBe('Link kopiëren');
    expect(copy.textContent).not.toContain('...');
  });

  it('links each network to its own share address with this result', () => {
    const hrefs = [...render().querySelectorAll<HTMLAnchorElement>('.actions a')].map(
      (a) => a.href,
    );

    expect(hrefs[0]).toMatch(/^https:\/\/wa\.me\//);
    expect(hrefs[1]).toMatch(/^https:\/\/www\.facebook\.com\//);
    expect(hrefs[2]).toMatch(/^https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=/);
    for (const href of hrefs) {
      expect(decodeURIComponent(href)).toContain('/horoscoop?name=Wesley');
    }
  });
});
