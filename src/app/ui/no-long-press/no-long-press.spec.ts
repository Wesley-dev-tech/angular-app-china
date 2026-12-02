import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AFTER_TOUCH_MS, LONG_PRESS_MS, NoLongPress } from './no-long-press';

@Component({
  imports: [NoLongPress],
  template: `<button type="button" appNoLongPress (click)="clicks = clicks + 1">Tile</button>`,
})
class Host {
  clicks = 0;
}

/** A touch event as a phone sends it (the test DOM has no Touch of its own). */
function touch(type: string, x = 0): Event {
  const event = new Event(type, { bubbles: true });
  const point = { identifier: 1, clientX: x, clientY: 0 };
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' ? [] : [point] },
    changedTouches: { value: [point] },
  });
  return event;
}

function contextMenu(pointerType?: string): Event {
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  if (pointerType) Object.defineProperty(event, 'pointerType', { value: pointerType });
  return event;
}

describe('NoLongPress', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    return { host: fixture.componentInstance, button };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('marks the element, so a touch screen shows no callout, selection or dragged image', () => {
    expect(setup().button.classList).toContain('no-long-press');
  });

  it('lets a short tap through', () => {
    vi.useFakeTimers();
    const { host, button } = setup();

    button.dispatchEvent(touch('touchstart'));
    vi.advanceTimersByTime(120);
    button.dispatchEvent(touch('touchend'));
    button.click();

    expect(host.clicks).toBe(1);
  });

  it('does nothing when a finger rests on it (no click when it lifts)', () => {
    vi.useFakeTimers();
    const { host, button } = setup();

    button.dispatchEvent(touch('touchstart'));
    vi.advanceTimersByTime(LONG_PRESS_MS + 300);
    button.dispatchEvent(touch('touchend'));
    button.click();
    expect(host.clicks).toBe(0);

    // The next tap works again.
    button.dispatchEvent(touch('touchstart'));
    button.dispatchEvent(touch('touchend'));
    button.click();
    expect(host.clicks).toBe(1);
  });

  it('also swallows a click that iOS sends late, but not a later tap', () => {
    vi.useFakeTimers();
    const { host, button } = setup();

    button.dispatchEvent(touch('touchstart'));
    vi.advanceTimersByTime(1000);
    button.dispatchEvent(touch('touchend'));
    vi.advanceTimersByTime(AFTER_TOUCH_MS - 100);
    button.click();
    expect(host.clicks).toBe(0);

    vi.advanceTimersByTime(1000);
    button.click();
    expect(host.clicks).toBe(1);
  });

  it('swallows the click when iOS ends the long press with touchcancel', () => {
    vi.useFakeTimers();
    const { host, button } = setup();

    button.dispatchEvent(touch('touchstart'));
    vi.advanceTimersByTime(LONG_PRESS_MS + 100);
    button.dispatchEvent(touch('touchcancel'));
    button.click();

    expect(host.clicks).toBe(0);
  });

  it('swallows a click that comes while the finger still rests', () => {
    vi.useFakeTimers();
    const { host, button } = setup();

    button.dispatchEvent(touch('touchstart'));
    vi.advanceTimersByTime(LONG_PRESS_MS + 100);
    button.click();

    expect(host.clicks).toBe(0);
  });

  it('cannot be dragged, and a tap does not move the focus', () => {
    const { button } = setup();

    expect(button.getAttribute('draggable')).toBe('false');
    button.dispatchEvent(touch('touchstart'));
    button.dispatchEvent(touch('touchend'));
    expect(document.activeElement).not.toBe(button);
  });

  it('a slow drag is not a long press', () => {
    vi.useFakeTimers();
    const { host, button } = setup();

    button.dispatchEvent(touch('touchstart'));
    button.dispatchEvent(touch('touchmove', 40));
    vi.advanceTimersByTime(LONG_PRESS_MS + 300);
    button.dispatchEvent(touch('touchend', 40));
    button.click();

    expect(host.clicks).toBe(1);
  });

  it('opens no context menu for a finger, but leaves the right mouse button alone', () => {
    const { button } = setup();

    const fromFinger = contextMenu('touch');
    button.dispatchEvent(fromFinger);
    expect(fromFinger.defaultPrevented).toBe(true);

    const fromMouse = contextMenu('mouse');
    button.dispatchEvent(fromMouse);
    expect(fromMouse.defaultPrevented).toBe(false);
  });

  it('opens no context menu while a finger rests on it, whatever the browser says it is', () => {
    const { button } = setup();

    button.dispatchEvent(touch('touchstart'));
    const menu = contextMenu();
    button.dispatchEvent(menu);

    expect(menu.defaultPrevented).toBe(true);
  });
});
