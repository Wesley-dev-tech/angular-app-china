import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FlipTrigger } from '../../brand/flip-seal';
import { SCRUB_LINGER_MS, ScrubFlip } from './scrub-flip';

/** Three tiles in a row, 100px wide each: A from 0, B from 100, C from 200. */
@Component({
  imports: [FlipTrigger, ScrubFlip],
  template: `
    <ul appScrubFlip>
      @for (name of names; track name) {
        <li>
          <button type="button" class="tile" appFlipTrigger (click)="opened.push(name)">
            {{ name }}
          </button>
        </li>
      }
    </ul>
  `,
})
class Host {
  readonly names = ['A', 'B', 'C'];
  readonly opened: string[] = [];
}

/** A touch event as a phone sends it (the test DOM has no Touch of its own). */
function touch(type: string, x: number, y: number, fingers = 1): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const point = { identifier: 1, clientX: x, clientY: y };
  const down = type === 'touchend' || type === 'touchcancel' ? [] : [point];
  Object.defineProperties(event, {
    touches: { value: fingers > 1 ? [point, { ...point, identifier: 2 }] : down },
    changedTouches: { value: [point] },
  });
  return event;
}

describe('ScrubFlip', () => {
  let tiles: HTMLButtonElement[] = [];
  const originalFromPoint = document.elementFromPoint;
  const originalFrame = window.requestAnimationFrame;

  beforeEach(() => {
    document.elementFromPoint = (x: number) => tiles[Math.floor(x / 100)] ?? null;
    window.requestAnimationFrame = (callback: FrameRequestCallback) => {
      callback(0);
      return 1;
    };
  });

  afterEach(() => {
    document.elementFromPoint = originalFromPoint;
    window.requestAnimationFrame = originalFrame;
    vi.useRealTimers();
  });

  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    tiles = Array.from(root.querySelectorAll<HTMLButtonElement>('.tile'));
    const list = root.querySelector('ul')!;
    const flipped = () => {
      fixture.detectChanges();
      return tiles.filter((t) => t.classList.contains('flipped')).map((t) => t.textContent!.trim());
    };
    return { fixture, host: fixture.componentInstance, list, flipped };
  }

  it('lets the browser leave a sideways start to it, and the tab swipe leaves it alone', () => {
    const { list } = setup();

    expect(list.style.touchAction).toBe('pan-y pinch-zoom');
    expect(list.classList).toContain('scrub-flip');
  });

  it('turns over the tile under a finger sliding sideways, and back when it moves on', () => {
    const { list, flipped } = setup();

    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10));
    tiles[0]!.dispatchEvent(touch('touchmove', 65, 11));
    expect(flipped()).toEqual(['A']);

    tiles[0]!.dispatchEvent(touch('touchmove', 150, 12));
    expect(flipped()).toEqual(['B']);

    // Diagonally over another row: still a scrub.
    tiles[0]!.dispatchEvent(touch('touchmove', 250, 80));
    expect(flipped()).toEqual(['C']);
    expect(list.contains(tiles[0]!)).toBe(true);
  });

  it('keeps the page from scrolling while it scrubs', () => {
    setup();

    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10));
    const move = touch('touchmove', 80, 12);
    tiles[0]!.dispatchEvent(move);
    const across = touch('touchmove', 150, 60);
    tiles[0]!.dispatchEvent(across);

    expect(move.defaultPrevented).toBe(true);
    expect(across.defaultPrevented).toBe(true);
  });

  it('opens nothing when the finger lifts, and the last tile turns back a moment later', () => {
    vi.useFakeTimers();
    const { host, flipped } = setup();

    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10));
    tiles[0]!.dispatchEvent(touch('touchmove', 150, 10));
    tiles[0]!.dispatchEvent(touch('touchend', 150, 10));
    // The click a browser may still send.
    tiles[1]!.click();

    expect(host.opened).toEqual([]);
    expect(flipped()).toEqual(['B']);

    vi.advanceTimersByTime(SCRUB_LINGER_MS);
    expect(flipped()).toEqual([]);
  });

  it('scrolls the page and turns nothing when the finger starts up or down', () => {
    const { flipped } = setup();

    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10));
    const down = touch('touchmove', 52, 40);
    tiles[0]!.dispatchEvent(down);
    const sideways = touch('touchmove', 250, 60);
    tiles[0]!.dispatchEvent(sideways);
    tiles[0]!.dispatchEvent(touch('touchend', 250, 60));

    expect(down.defaultPrevented).toBe(false);
    expect(sideways.defaultPrevented).toBe(false);
    expect(flipped()).toEqual([]);
  });

  it('opens the animal with a short tap, as before', () => {
    const { host } = setup();

    tiles[2]!.dispatchEvent(touch('touchstart', 250, 10));
    tiles[2]!.dispatchEvent(touch('touchend', 250, 10));
    tiles[2]!.click();

    expect(host.opened).toEqual(['C']);
  });

  it('does not scrub with two fingers (zoom)', () => {
    const { flipped } = setup();

    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10));
    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10, 2));
    tiles[0]!.dispatchEvent(touch('touchmove', 150, 10));

    expect(flipped()).toEqual([]);
  });

  it('turns a lingering tile back at once when a new touch starts', () => {
    const { flipped } = setup();

    tiles[0]!.dispatchEvent(touch('touchstart', 50, 10));
    tiles[0]!.dispatchEvent(touch('touchmove', 150, 10));
    tiles[0]!.dispatchEvent(touch('touchend', 150, 10));
    expect(flipped()).toEqual(['B']);

    tiles[2]!.dispatchEvent(touch('touchstart', 250, 10));
    expect(flipped()).toEqual([]);
  });
});
