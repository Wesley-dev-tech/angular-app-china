import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/** A finger that rests this long without moving is a long press, not a tap. */
export const LONG_PRESS_MS = 500;
/** A finger that moves this far is not pressing any more but swiping or scrolling. */
export const PRESS_SLOP_PX = 10;
/** How long after the finger lifts its click (and context menu) can still arrive. */
const AFTER_TOUCH_MS = 800;

/**
 * Resting a finger on this element does nothing: no context menu or link preview, no text
 * selection, no dragged image (the class `no-long-press`, see src/styles.css, touch screens only),
 * and no click when the finger lifts after a long press. A short tap works as before; the mouse,
 * the keyboard and a right click on a desktop are left alone.
 */
@Directive({
  selector: '[appNoLongPress]',
  host: { class: 'no-long-press' },
})
export class NoLongPress {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private touchId: number | null = null;
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private moved = false;
  /** Until when (Date.now()) a touch is still going on or just ended. */
  private touchUntil = 0;
  private swallowClickUntil = 0;

  constructor() {
    const passive: AddEventListenerOptions = { passive: true };
    const listeners: [string, EventListener, AddEventListenerOptions][] = [
      ['touchstart', (e) => this.start(e as TouchEvent), passive],
      ['touchmove', (e) => this.move(e as TouchEvent), passive],
      ['touchend', (e) => this.end(e as TouchEvent), passive],
      ['touchcancel', () => this.cancel(), passive],
      ['contextmenu', (e) => this.contextMenu(e), {}],
      ['click', (e) => this.click(e), { capture: true }],
    ];
    for (const [type, listener, options] of listeners) {
      this.element.addEventListener(type, listener, options);
    }
    inject(DestroyRef).onDestroy(() => {
      for (const [type, listener, options] of listeners) {
        this.element.removeEventListener(type, listener, options);
      }
    });
  }

  private start(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    if (!touch || event.touches.length > 1) {
      this.touchId = null;
      return;
    }
    this.touchId = touch.identifier;
    this.startX = touch.clientX;
    this.startY = touch.clientY;
    this.startTime = Date.now();
    this.moved = false;
    this.touchUntil = Number.POSITIVE_INFINITY;
  }

  private move(event: TouchEvent): void {
    const touch = this.ours(event.changedTouches);
    if (!touch) return;
    const far = Math.hypot(touch.clientX - this.startX, touch.clientY - this.startY);
    if (far > PRESS_SLOP_PX) this.moved = true;
  }

  private end(event: TouchEvent): void {
    if (!this.ours(event.changedTouches)) return;
    const now = Date.now();
    if (!this.moved && now - this.startTime >= LONG_PRESS_MS) {
      this.swallowClickUntil = now + AFTER_TOUCH_MS;
    }
    this.touchId = null;
    this.touchUntil = now + AFTER_TOUCH_MS;
  }

  private cancel(): void {
    this.touchId = null;
    this.touchUntil = Date.now() + AFTER_TOUCH_MS;
  }

  /** A context menu from a finger (a long press); a right click with the mouse stays. */
  private contextMenu(event: Event): void {
    const pointerType = (event as Partial<PointerEvent>).pointerType;
    if (pointerType === 'touch' || Date.now() < this.touchUntil) event.preventDefault();
  }

  private click(event: Event): void {
    if (Date.now() >= this.swallowClickUntil) return;
    this.swallowClickUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  private ours(touches: TouchList): Touch | undefined {
    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i];
      if (touch && touch.identifier === this.touchId) return touch;
    }
    return undefined;
  }
}
