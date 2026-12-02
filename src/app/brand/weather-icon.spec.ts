import { TestBed } from '@angular/core/testing';
import type { WeatherKind } from '../api/china.models';
import { WeatherIcon } from './weather-icon';

const KINDS: WeatherKind[] = [
  'sunny',
  'clear-night',
  'partly-cloudy',
  'partly-cloudy-night',
  'cloudy',
  'rain',
  'snow',
  'fog',
  'wind',
  'storm',
];

describe('WeatherIcon', () => {
  function render(kind: WeatherKind) {
    const fixture = TestBed.createComponent(WeatherIcon);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  /** The motion classes of every moving group, e.g. "fall late", in document order. */
  function motions(host: HTMLElement): string[] {
    return [...host.querySelectorAll('svg .move')].map((group) =>
      [...group.classList].filter((name) => name !== 'move').join(' '),
    );
  }

  it('gives every kind of weather at least one moving group, without a click', () => {
    for (const kind of KINDS) {
      const host = render(kind);
      expect(host.getAttribute('data-kind')).toBe(kind);
      expect(motions(host).length, kind).toBeGreaterThan(0);
    }
  });

  it('moves every kind of weather in its own way', () => {
    const signatures = KINDS.map((kind) => motions(render(kind)).join(','));
    expect(new Set(signatures).size).toBe(KINDS.length);
  });

  it('only animates groups, so the placement of each shape stays put', () => {
    for (const kind of KINDS) {
      for (const group of render(kind).querySelectorAll('svg .move')) {
        expect(group.tagName.toLowerCase(), kind).toBe('g');
        expect(group.hasAttribute('transform'), kind).toBe(false);
      }
    }
  });

  it('is decorative: hidden from screen readers and never focusable', () => {
    for (const kind of KINDS) {
      const host = render(kind);
      const svg = host.querySelector('svg')!;
      expect(host.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('focusable')).toBe('false');
    }
  });

  it('uses no ids, so several icons on one page never clash', () => {
    for (const kind of KINDS) {
      expect(render(kind).querySelector('[id]'), kind).toBeNull();
    }
  });
});
