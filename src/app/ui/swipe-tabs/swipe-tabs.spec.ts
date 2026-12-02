import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { isSwipe, SwipeTabs } from './swipe-tabs';

@Component({
  imports: [SwipeTabs],
  template: `
    <main
      appSwipeTabs
      [canSwipePrevious]="previous()"
      [canSwipeNext]="next()"
      (swipeTab)="swipes.push($event)"
    >
      <p class="text">Some text</p>
      <input class="field" />
      <div class="scroller" style="overflow-x: auto"><span class="cell">wide</span></div>
    </main>
  `,
})
class Host {
  readonly previous = signal(true);
  readonly next = signal(true);
  readonly swipes: (1 | -1)[] = [];
}

/** The test DOM has no PointerEvent: an Event with the fields the directive reads. */
function pointer(
  type: string,
  x: number,
  y: number,
  time: number,
  pointerType = 'touch',
): Event {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    pointerId: { value: 1 },
    isPrimary: { value: true },
    clientX: { value: x },
    clientY: { value: y },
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

  /** A gesture from (0, 0) via the given points, the last one is where the finger lifts. */
  function swipe(
    target: Element,
    points: [number, number][],
    ms = 200,
    pointerType = 'touch',
  ): void {
    target.dispatchEvent(pointer('pointerdown', 0, 0, 1000, pointerType));
    points.forEach(([x, y], i) => {
      const time = 1000 + (ms * (i + 1)) / points.length;
      target.dispatchEvent(pointer('pointermove', x, y, time, pointerType));
    });
    const [x, y] = points[points.length - 1]!;
    target.dispatchEvent(pointer('pointerup', x, y, 1000 + ms, pointerType));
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

  it('leaves vertical scrolling alone', () => {
    const { host, main } = setup();

    // Decided as vertical after 10px; the sideways move that follows no longer counts.
    swipe(main, [[2, 14], [-90, 30]]);

    expect(host.swipes).toEqual([]);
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

  it('does not swipe while a dialog is open', () => {
    const { host, main } = setup();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);

    swipe(main, [[-20, 0], [-90, 0]]);
    dialog.remove();

    expect(host.swipes).toEqual([]);
  });

  it('ignores the mouse and the pen', () => {
    const { host, main } = setup();

    swipe(main, [[-20, 0], [-90, 0]], 200, 'mouse');
    swipe(main, [[-20, 0], [-90, 0]], 200, 'pen');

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

    main.dispatchEvent(pointer('pointerdown', 0, 0, 1000));
    main.dispatchEvent(pointer('pointermove', -100, 0, 1100));
    fixture.detectChanges();

    expect(directive.dragging()).toBe(true);
    expect(directive.progress()).toBeCloseTo(0.25);
    expect(main.style.transform).toBe('translateX(-24px)');

    main.dispatchEvent(pointer('pointercancel', -100, 0, 1200));
    fixture.detectChanges();

    expect(directive.progress()).toBe(0);
    expect(main.style.transform).toBe('');
  });

  it('does not move anything with reduced motion', () => {
    reducedMotion = true;
    const { fixture, host, main, directive } = setup();

    main.dispatchEvent(pointer('pointerdown', 0, 0, 1000));
    main.dispatchEvent(pointer('pointermove', -90, 0, 1100));
    fixture.detectChanges();

    expect(directive.progress()).toBe(0);
    expect(main.style.transform).toBe('');

    main.dispatchEvent(pointer('pointerup', -90, 0, 1150));
    expect(host.swipes).toEqual([1]);
  });

  it('decides a swipe by distance, direction and speed', () => {
    expect(isSwipe(-60, 0, 600)).toBe(true);
    expect(isSwipe(-60, 41, 300)).toBe(false);
    expect(isSwipe(59, 0, 500)).toBe(false);
    expect(isSwipe(30, 0, 50)).toBe(true);
  });
});
