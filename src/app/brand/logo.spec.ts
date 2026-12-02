import { TestBed } from '@angular/core/testing';
import { Logo } from './logo';

describe('Logo', () => {
  function create() {
    const fixture = TestBed.createComponent(Logo);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  /** jsdom has no AnimationEvent: an Event with the one field the logo reads. */
  function animationEnd(name: string): Event {
    return Object.assign(new Event('animationend', { bubbles: true }), { animationName: name });
  }

  it('stamps the seal when a mouse goes over it or a finger touches it', () => {
    for (const type of ['pointerenter', 'pointerdown']) {
      const { fixture, host } = create();
      expect(host.classList).not.toContain('stamping');

      host.dispatchEvent(new Event(type));
      fixture.detectChanges();

      expect(host.classList).toContain('stamping');
    }
  });

  it('is ready for the next stamp once the seal stops moving, not when a stroke ends', () => {
    const { fixture, host } = create();
    host.dispatchEvent(new Event('pointerenter'));
    fixture.detectChanges();

    host.querySelector('.ji path')!.dispatchEvent(animationEnd('logo-draw'));
    fixture.detectChanges();
    expect(host.classList).toContain('stamping');

    host.querySelector('.mark')!.dispatchEvent(animationEnd('logo-stamp'));
    fixture.detectChanges();
    expect(host.classList).not.toContain('stamping');
  });

  it('keeps the mark hidden from screen readers', () => {
    const { host } = create();
    expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
