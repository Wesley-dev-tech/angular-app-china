import { contentChildren, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { FlipTrigger } from '../../brand/flip-seal';

/** The direction of a gesture is decided once the finger has moved this far. */
export const SCRUB_DECIDE_PX = 10;
/** After the finger lifts, the last tile shows its animal this long before it turns back. */
export const SCRUB_LINGER_MS = 600;

type Phase = 'idle' | 'pending' | 'scrub' | 'ignored';

/**
 * Slide a finger over a grid of tiles with a seal (appFlipTrigger): the tile under the finger
 * turns its seal over to the animal, and back as soon as the finger moves on to the next one,
 * like the pill in the tab bar follows the finger. Touch only; an extra on top of tap and focus.
 *
 * A gesture that starts sideways (|dx| > |dy| after SCRUB_DECIDE_PX) is a scrub to the end: the
 * page does not scroll meanwhile (a non-passive touchmove with preventDefault), the finger may
 * then cross other rows, and lifting it opens nothing. A gesture that starts up or down scrolls
 * the page as usual. Touch events, not pointer events: iOS cancels pointer events on a moving
 * finger. The host gets `touch-action: pan-y pinch-zoom` (so the browser leaves a sideways start
 * to us) and the class `scrub-flip` (so the tab swipe leaves it alone).
 */
@Directive({
  selector: '[appScrubFlip]',
  host: {
    class: 'scrub-flip',
    style: 'touch-action: pan-y pinch-zoom',
  },
})
export class ScrubFlip {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tiles = contentChildren(FlipTrigger, { descendants: true });

  private phase: Phase = 'idle';
  private touchId: number | null = null;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private frame = 0;
  private framePending = false;
  private current: FlipTrigger | null = null;
  private lingerTimer: ReturnType<typeof setTimeout> | undefined;
  private swallowClickUntil = 0;

  constructor() {
    const listeners: [string, EventListener, AddEventListenerOptions][] = [
      ['touchstart', (e) => this.start(e as TouchEvent), { passive: true }],
      // Not passive: during a scrub it keeps the page from scrolling.
      ['touchmove', (e) => this.move(e as TouchEvent), { passive: false }],
      ['touchend', (e) => this.end(e as TouchEvent), { passive: true }],
      ['touchcancel', () => this.finish(false), { passive: true }],
      ['click', (e) => this.click(e), { capture: true }],
    ];
    for (const [type, listener, options] of listeners) {
      this.host.addEventListener(type, listener, options);
    }
    inject(DestroyRef).onDestroy(() => {
      for (const [type, listener, options] of listeners) {
        this.host.removeEventListener(type, listener, options);
      }
      this.cancelFrame();
      clearTimeout(this.lingerTimer);
    });
  }

  private start(event: TouchEvent): void {
    if (event.touches.length > 1) {
      // A second finger (zoom): no scrub.
      if (this.phase !== 'idle') this.finish(false);
      return;
    }
    const touch = event.changedTouches[0];
    if (!touch) return;
    this.settle();
    this.phase = 'pending';
    this.touchId = touch.identifier;
    this.startX = this.lastX = touch.clientX;
    this.startY = this.lastY = touch.clientY;
  }

  private move(event: TouchEvent): void {
    const touch = this.ours(event.changedTouches);
    if (!touch || this.phase === 'ignored' || this.phase === 'idle') return;
    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;
    const sideways = Math.abs(dx) > Math.abs(dy);
    if (this.phase === 'pending') {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SCRUB_DECIDE_PX) {
        // Leaning sideways: keep the browser from starting a scroll before we decide.
        if (sideways && event.cancelable) event.preventDefault();
        return;
      }
      if (!sideways) {
        // Up or down: the page scrolls, this touch is no longer ours.
        this.phase = 'ignored';
        return;
      }
      this.phase = 'scrub';
    }
    if (event.cancelable) event.preventDefault();
    this.lastX = touch.clientX;
    this.lastY = touch.clientY;
    this.requestFrame();
  }

  private end(event: TouchEvent): void {
    if (!this.ours(event.changedTouches)) return;
    this.finish(this.phase === 'scrub');
  }

  /** The touch is over; after a scrub the last tile lingers a moment and nothing is opened. */
  private finish(scrubbed: boolean): void {
    if (this.phase === 'scrub') {
      this.cancelFrame();
      this.update();
      this.swallowClickUntil = Date.now() + SCRUB_LINGER_MS;
    }
    this.phase = 'idle';
    this.touchId = null;
    if (scrubbed && this.current) {
      this.lingerTimer = setTimeout(() => this.turnTo(null), SCRUB_LINGER_MS);
    } else {
      this.turnTo(null);
    }
  }

  /** A new touch: a tile still lingering from the last scrub turns back at once. */
  private settle(): void {
    clearTimeout(this.lingerTimer);
    this.turnTo(null);
  }

  /** At most one look under the finger per frame. */
  private requestFrame(): void {
    if (this.framePending) return;
    const view = this.host.ownerDocument.defaultView;
    if (!view?.requestAnimationFrame) {
      this.update();
      return;
    }
    this.framePending = true;
    this.frame = view.requestAnimationFrame(() => {
      this.framePending = false;
      this.update();
    });
  }

  private cancelFrame(): void {
    if (!this.framePending) return;
    this.host.ownerDocument.defaultView?.cancelAnimationFrame(this.frame);
    this.framePending = false;
  }

  /** Turn the tile under the finger over, the one before it back. */
  private update(): void {
    const under = this.host.ownerDocument.elementFromPoint?.(this.lastX, this.lastY) ?? null;
    const tile = this.tiles().find((t) => under !== null && t.element.contains(under)) ?? null;
    this.turnTo(tile);
  }

  private turnTo(tile: FlipTrigger | null): void {
    if (tile === this.current) return;
    this.current?.scrub(false);
    tile?.scrub(true);
    this.current = tile;
  }

  /** The click a browser may still send after a scrub does not open the tile. */
  private click(event: Event): void {
    if (Date.now() >= this.swallowClickUntil) return;
    this.swallowClickUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  private ours(touches: TouchList): Touch | undefined {
    if (this.touchId === null) return undefined;
    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i];
      if (touch && touch.identifier === this.touchId) return touch;
    }
    return undefined;
  }
}
