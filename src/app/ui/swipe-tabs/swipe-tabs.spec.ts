import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { isSwipe, SwipeMode, SwipeTabs } from './swipe-tabs';

@Component({
  imports: [SwipeTabs],
  template: `
    <main
      appSwipeTabs
      [swipeMode]="mode()"
      [canSwipePrevious]="previous()"
      [canSwipeNext]="next()"
      (swipeTab)="swipes.push($event)"
    >
      <p class="text">Some text</p>
      <button type="button" class="tile" (click)="clicks = clicks + 1">Tile</button>
      <input class="field" />
      <div class="scroller" style="overflow-x: auto"><span class="cell">wide</span></div>
      <ul class="scrub-flip"><li><button type="button" class="animal">Rat</button></li></ul>
    </main>
  `,
})
class Host {
  readonly mode = signal<SwipeMode>('page');
  readonly previous = signal(true);
  readonly next = signal(true);
  readonly swipes: number[] = [];
  clicks = 0;
}

/** A touch event as a phone sends it (the test DOM has no Touch of its own). */
function touch(type: string, x: number, y: number, time: number, fingers = 1): Event {
  const event = new Event(type, { bubbles: true });
  const point = { identifier: 1, clientX: x, clientY: y };
  const down = type === 'touchend' || type === 'touchcancel' ? [] : [point];
  Object.defineProperties(event, {
    touches: { value: fingers > 1 ? [point, { ...point, identifier: 2 }] : down },
    changedTouches: { value: [point] },
    timeStamp: { value: time },
  });
  return event;
}

describe('SwipeTabs', () => {
  let phone = true;
  let reducedMotion = false;

  beforeEach(() => {
    phone = true;
    reducedMotion = false;
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes('max-width') ? phone : query.includes('reduce') && reducedMotion,
    })) as unknown as typeof window.matchMedia;
  });

  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const main = root.querySelector('main')!;
    const directive = fixture.debugElement.children[0]!.injector.get(SwipeTabs);
    return { fixture, host: fixture.componentInstance, root, main, directive };
  }

  /** A gesture from (0, 0) via the given points; the last one is where the finger lifts. */
  function swipe(target: Element, points: [number, number][], ms = 200): void {
    target.dispatchEvent(touch('touchstart', 0, 0, 1000));
    points.forEach(([x, y], i) => {
      target.dispatchEvent(touch('touchmove', x, y, 1000 + (ms * (i + 1)) / points.length));
    });
    const [x, y] = points[points.length - 1]!;
    target.dispatchEvent(touch('touchend', x, y, 1000 + ms));
  }

  it('goes to the next tab on a swipe to the left', () => {
    const { host, root } = setup();

    swipe(root.querySelector('.text')!, [[-20, 2], [-90, 5]]);

    expect(host.swipes).toEqual([1]);
  });

  it('goes to the previous tab on a swipe to the right', () => {
    const { host, root } = setup();

    swipe(root.querySelector('.text')!, [[20, -2], [90, -4]]);

    expect(host.swipes).toEqual([-1]);
  });

  it('accepts a fast flick that is shorter than the swipe distance', () => {
    const { host, main } = setup();

    swipe(main, [[-15, 0], [-40, 0]], 60);

    expect(host.swipes).toEqual([1]);
  });

  it('swipes from a tile, and the click that follows does not open the tile', () => {
    const { host, root } = setup();
    const tile = root.querySelector<HTMLButtonElement>('.tile')!;

    swipe(tile, [[-20, 0], [-90, 0]]);
    tile.click();

    expect(host.swipes).toEqual([1]);
    expect(host.clicks).toBe(0);

    // A tap afterwards opens it as before.
    tile.click();
    expect(host.clicks).toBe(1);
  });

  it('leaves vertical scrolling alone, and a tap on a tile still works', () => {
    const { host, root, main } = setup();

    // Decided as vertical after 10px; the sideways move that follows no longer counts.
    swipe(main, [[2, 14], [-90, 30]]);
    root.querySelector<HTMLButtonElement>('.tile')!.click();

    expect(host.swipes).toEqual([]);
    expect(host.clicks).toBe(1);
  });

  it('does nothing on a short or slow swipe', () => {
    const { host, main } = setup();

    swipe(main, [[-12, 0], [-20, 0]], 200);
    swipe(main, [[-30, 0], [-80, 0]], 900);

    expect(host.swipes).toEqual([]);
  });

  it('does not wrap around at the first and the last tab', () => {
    const { fixture, host, main } = setup();

    host.previous.set(false);
    fixture.detectChanges();
    swipe(main, [[20, 0], [90, 0]]);
    expect(host.swipes).toEqual([]);

    host.previous.set(true);
    host.next.set(false);
    fixture.detectChanges();
    swipe(main, [[-20, 0], [-90, 0]]);
    expect(host.swipes).toEqual([]);
  });

  it('never starts on a field or on something that scrolls sideways', () => {
    const { host, root } = setup();
    const scroller = root.querySelector<HTMLElement>('.scroller')!;
    Object.defineProperty(scroller, 'scrollWidth', { value: 600 });
    Object.defineProperty(scroller, 'clientWidth', { value: 300 });

    swipe(root.querySelector('.field')!, [[-20, 0], [-90, 0]]);
    swipe(root.querySelector('.cell')!, [[-20, 0], [-90, 0]]);

    expect(host.swipes).toEqual([]);
  });

  it('leaves a grid of animal tiles to the finger that turns their seals (appScrubFlip)', () => {
    const { host, root } = setup();

    swipe(root.querySelector('.animal')!, [[-20, 0], [-90, 0]]);

    expect(host.swipes).toEqual([]);
  });

  it('does not swipe while a dialog is open', () => {
    const { host, main } = setup();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);

    swipe(main, [[-20, 0], [-90, 0]]);
    dialog.remove();

    expect(host.swipes).toEqual([]);
  });

  it('ignores the mouse and the pen (they send no touch events)', () => {
    const { host, main } = setup();
    const mouse = (type: string, x: number) =>
      main.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x }));

    mouse('pointerdown', 0);
    mouse('pointermove', -90);
    mouse('pointerup', -90);

    expect(host.swipes).toEqual([]);
  });

  it('stops when a second finger comes (zoom)', () => {
    const { host, main } = setup();

    main.dispatchEvent(touch('touchstart', 0, 0, 1000));
    main.dispatchEvent(touch('touchmove', -30, 0, 1050));
    main.dispatchEvent(touch('touchstart', -30, 0, 1060, 2));
    main.dispatchEvent(touch('touchend', -90, 0, 1150));

    expect(host.swipes).toEqual([]);
  });

  it('does nothing from 768px wide', () => {
    phone = false;
    const { host, main } = setup();

    swipe(main, [[-20, 0], [-90, 0]]);

    expect(host.swipes).toEqual([]);
  });

  it('reports the drag in tabs and lets the page follow a little', () => {
    const { fixture, main, directive } = setup();
    Object.defineProperty(main, 'clientWidth', { value: 400 });

    main.dispatchEvent(touch('touchstart', 0, 0, 1000));
    main.dispatchEvent(touch('touchmove', -100, 0, 1100));
    fixture.detectChanges();

    expect(directive.dragging()).toBe(true);
    expect(directive.progress()).toBeCloseTo(0.25);
    expect(main.style.transform).toBe('translateX(-24px)');

    main.dispatchEvent(touch('touchcancel', -100, 0, 1200));
    fixture.detectChanges();

    expect(directive.progress()).toBe(0);
    expect(main.style.transform).toBe('');
  });

  it('does not move anything with reduced motion, but still changes tab', () => {
    reducedMotion = true;
    const { fixture, host, main, directive } = setup();

    main.dispatchEvent(touch('touchstart', 0, 0, 1000));
    main.dispatchEvent(touch('touchmove', -90, 0, 1100));
    fixture.detectChanges();

    expect(directive.progress()).toBe(0);
    expect(main.style.transform).toBe('');

    main.dispatchEvent(touch('touchend', -90, 0, 1150));
    expect(host.swipes).toEqual([1]);
  });

  describe('along the tab bar', () => {
    function bar() {
      const setupResult = setup();
      setupResult.host.mode.set('bar');
      setupResult.fixture.detectChanges();
      // Three tabs of 120px.
      Object.defineProperty(setupResult.main, 'clientWidth', { value: 360 });
      return setupResult;
    }

    it('lets the indicator follow the finger, one tab per tab width', () => {
      const { fixture, main, directive } = bar();

      main.dispatchEvent(touch('touchstart', 0, 0, 1000));
      main.dispatchEvent(touch('touchmove', 60, 0, 1100));
      fixture.detectChanges();

      expect(directive.progress()).toBeCloseTo(0.5);
      // The bar itself never moves.
      expect(main.style.transform).toBe('');
    });

    it('goes to the tab the indicator is nearest to when the finger lifts', () => {
      const { host, main } = bar();

      swipe(main, [[40, 0], [250, 0]], 900);
      swipe(main, [[-20, 0], [-130, 0]], 900);

      expect(host.swipes).toEqual([2, -1]);
    });

    it('goes to the neighbour on a flick, and springs back on a short slow drag', () => {
      const { host, main } = bar();

      swipe(main, [[20, 0], [50, 0]], 80);
      swipe(main, [[20, 0], [40, 0]], 900);

      expect(host.swipes).toEqual([1]);
    });

    it('does not open the tab under the finger after a drag', () => {
      const { host, root, main } = bar();
      const tile = root.querySelector<HTMLButtonElement>('.tile')!;

      swipe(tile, [[20, 0], [130, 0]], 900);
      tile.click();

      expect(host.swipes).toEqual([1]);
      expect(host.clicks).toBe(0);
      expect(main.style.transform).toBe('');
    });
  });

  it('decides a swipe by distance, direction and speed', () => {
    expect(isSwipe(-60, 0, 600)).toBe(true);
    expect(isSwipe(-60, 41, 300)).toBe(false);
    expect(isSwipe(59, 0, 500)).toBe(false);
    expect(isSwipe(30, 0, 50)).toBe(true);
  });
});
