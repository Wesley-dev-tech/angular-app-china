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

/** The text a sighted user sees: everything except the visually hidden parts. */
function visibleText(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('.sr-only').forEach((hidden) => hidden.remove());
  return copy.textContent?.trim() ?? '';
}

describe('SharePanel', () => {
  it('shows the networks as icon buttons with a name for screen readers', () => {
    const links = [...render().querySelectorAll<HTMLAnchorElement>('.networks a')];

    expect(links.map((a) => a.title)).toEqual([
      'Delen via WhatsApp',
      'Delen via Facebook',
      'Delen via X',
    ]);
    for (const a of links) {
      expect(visibleText(a)).toBe('');
      expect(a.querySelector('.sr-only')?.textContent).toContain(a.title);
      expect(a.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      expect(a.target).toBe('_blank');
      expect(a.rel).toContain('noopener');
    }
  });

  it('links each network to its own share address with this result', () => {
    const hrefs = [...render().querySelectorAll<HTMLAnchorElement>('.networks a')].map(
      (a) => a.href,
    );

    expect(hrefs[0]).toMatch(/^https:\/\/wa\.me\//);
    expect(hrefs[1]).toMatch(/^https:\/\/www\.facebook\.com\//);
    expect(hrefs[2]).toMatch(/^https:\/\/(x|twitter)\.com\//);
    for (const href of hrefs) {
      expect(decodeURIComponent(href)).toContain('/horoscoop?name=Wesley');
    }
  });

  it('labels the text buttons without dots', () => {
    const labels = [...render().querySelectorAll('.main button')].map((b) => visibleText(b));

    expect(labels).toContain('Link kopiëren');
    for (const label of labels) {
      expect(label).not.toContain('...');
    }
  });
});
