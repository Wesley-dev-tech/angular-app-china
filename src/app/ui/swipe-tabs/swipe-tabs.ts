import { computed, DestroyRef, Directive, ElementRef, inject, input, output, signal } from '@angular/core';

/** Only on phones (the menu is the bottom tab bar there) and only with a finger. */
const PHONE = '(max-width: 767.98px)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** The direction of a gesture is decided once the finger has moved this far. */
export const SWIPE_DECIDE_PX = 10;
/** A swipe: at least this far sideways, clearly more sideways than up or down, and quick... */
export const SWIPE_MIN_PX = 60;
export const SWIPE_RATIO = 1.5;
export const SWIPE_MAX_MS = 600;
/** ...or a fast flick, of at least a short distance. */
export const SWIPE_FLICK_SPEED = 0.4;
export const SWIPE_FLICK_MIN_PX = 24;
/** The content follows the finger a little, never more than this. */
export const SWIPE_MAX_SHIFT_PX = 24;

/** Elements that move sideways themselves or take text: a swipe never starts on them. */
const OWN_GESTURES = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="slider"]',
  '[role="listbox"]',
  '[role="combobox"]',
  '[role="dialog"]',
  'dialog',
  'app-date-picker',
  'app-city-field',
  // A grid of tiles a finger slides over to turn their seals (appScrubFlip).
  '.scrub-flip',
].join(', ');

/** An open dialog, calendar or list of suggestions: no swiping while one is open. */
const OPEN_PANEL = [
  'dialog[open]',
  '[role="dialog"]',
  '[aria-modal="true"]',
  '[aria-haspopup][aria-expanded="true"]',
  '[role="combobox"][aria-expanded="true"]',
].join(', ');

/** After a swipe the finger lifts; the click the browser may still send then is swallowed. */
const SWALLOW_CLICK_MS = 600;

type Phase = 'idle' | 'pending' | 'horizontal' | 'ignored';

/** `page`: swipe over the page, the next tab comes in from the right (swipe left for it).
 *  `bar`: drag along the tab bar, the indicator follows the finger (drag right for the next). */
export type SwipeMode = 'page' | 'bar';

/**
 * Swipe sideways to go to the previous or next tab of the bottom tab bar (phones only, touch
 * only). An extra: every tab stays one tap away (WCAG 2.5.1).
 *
 * Built on touch events, not pointer events: the browser ends pointer events (pointercancel) as
 * soon as it claims a touch for itself, for instance on a link or a button, while touch events
 * run to the end. Vertical scrolling is left to the browser: the direction is decided after the
 * first SWIPE_DECIDE_PX and a vertical gesture is ignored to the end. The host needs
 * `touch-action: pan-y pinch-zoom`, so the browser itself does nothing sideways. The touch
 * listeners are passive; only the click that may follow a swipe is stopped, so a swipe that
 * starts on a tile or a tab never opens it.
 *
 * `progress()` is how far the finger has dragged towards the next tab (positive) or the previous
 * one (negative), in tabs, for the indicator in the tab bar.
 */
@Directive({
  selector: '[appSwipeTabs]',
  exportAs: 'swipeTabs',
  host: {
    '[style.transform]': 'transform()',
    '[style.transition]': 'transition()',
  },
})
export class SwipeTabs {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly swipeMode = input<SwipeMode>('page');
  /** The number of tabs (for `bar`: the indicator moves one tab per tab width). */
  readonly tabCount = input(3);
  /** Is there a tab before (on the left) and after (on the right) the current one? */
  readonly canSwipePrevious = input(false);
  readonly canSwipeNext = input(false);

  /** How many tabs to move: 1 is the next tab (on the right), -1 the previous one. */
  readonly swipeTab = output<number>();

  private readonly dx = signal(0);
  private readonly settling = signal(false);
  private readonly calm = signal(false);
  private phase: Phase = 'idle';
  private touchId: number | null = null;
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private swallowClickUntil = 0;

  /** True while a finger drags sideways. */
  readonly dragging = signal(false);

  /** The drag in tabs, towards the next tab (positive) or the previous one (negative). */
  readonly progress = computed(() => {
    if (!this.dragging() || this.calm()) return 0;
    return this.tabs(this.allowed(this.dx()));
  });

  protected readonly transform = computed(() => {
    if (this.swipeMode() !== 'page' || !this.dragging() || this.calm()) return null;
    const shift = this.allowed(this.dx()) / 4;
    const px = Math.max(-SWIPE_MAX_SHIFT_PX, Math.min(SWIPE_MAX_SHIFT_PX, shift));
    return px === 0 ? null : `translateX(${px}px)`;
  });

  /** Only on the way back, after a swipe that was too short. */
  protected readonly transition = computed(() =>
    this.settling() ? 'transform 0.28s var(--ease)' : null,
  );

  constructor() {
    const passive: AddEventListenerOptions = { passive: true };
    const listeners: [string, EventListener, AddEventListenerOptions][] = [
      ['touchstart', (e) => this.start(e as TouchEvent), passive],
      ['touchmove', (e) => this.move(e as TouchEvent), passive],
      ['touchend', (e) => this.end(e as TouchEvent), passive],
      ['touchcancel', () => this.reset(true), passive],
      ['click', (e) => this.click(e), { capture: true }],
    ];
    for (const [type, listener, options] of listeners) {
      this.host.addEventListener(type, listener, options);
    }
    inject(DestroyRef).onDestroy(() => {
      for (const [type, listener, options] of listeners) {
        this.host.removeEventListener(type, listener, options);
      }
    });
  }

  private start(event: TouchEvent): void {
    if (event.touches.length > 1) {
      // A second finger (zoom): not a swipe.
      if (this.phase !== 'idle') this.reset(true);
      return;
    }
    const touch = event.changedTouches[0];
    if (!touch || this.phase !== 'idle') return;
    if (!this.matches(PHONE) || this.blocked(event.target)) return;
    this.phase = 'pending';
    this.touchId = touch.identifier;
    this.startX = touch.clientX;
    this.startY = touch.clientY;
    this.startTime = event.timeStamp;
    this.settling.set(false);
  }

  private move(event: TouchEvent): void {
    const touch = this.ours(event.changedTouches);
    if (!touch) return;
    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;
    if (this.phase === 'pending') {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_DECIDE_PX) return;
      if (Math.abs(dx) <= Math.abs(dy)) {
        // Vertical: the browser scrolls, this touch is no longer ours.
        this.phase = 'ignored';
        return;
      }
      this.phase = 'horizontal';
      this.calm.set(this.matches(REDUCED_MOTION));
      this.dragging.set(true);
    }
    if (this.phase === 'horizontal') this.dx.set(dx);
  }

  private end(event: TouchEvent): void {
    const touch = this.ours(event.changedTouches);
    if (!touch) return;
    const horizontal = this.phase === 'horizontal';
    const dx = touch.clientX - this.startX;
    const dy = touch.clientY - this.startY;
    const ms = Math.max(1, event.timeStamp - this.startTime);
    const steps = horizontal ? this.steps(dx, dy, ms) : 0;
    this.reset(steps === 0);
    if (horizontal) this.swallowClickUntil = Date.now() + SWALLOW_CLICK_MS;
    if (steps !== 0) this.swipeTab.emit(steps);
  }

  /** How many tabs a finished drag moves (0: none, it springs back). */
  private steps(dx: number, dy: number, ms: number): number {
    const allowed = this.allowed(dx);
    if (allowed === 0) return 0;
    const flick = isSwipe(dx, dy, ms) ? Math.sign(this.tabs(allowed)) : 0;
    if (this.swipeMode() === 'page') return flick;
    // The bar: to the tab the indicator is nearest to, or the neighbour after a flick.
    return Math.round(this.tabs(allowed)) || flick;
  }

  /** A drag in px as tabs towards the next tab. */
  private tabs(dx: number): number {
    if (this.swipeMode() === 'bar') {
      const tab = this.host.clientWidth / Math.max(1, this.tabCount()) || 1;
      return dx / tab;
    }
    const width = this.host.clientWidth || 1;
    return Math.max(-1, Math.min(1, -dx / width));
  }

  /** The click that follows a swipe does not open the tile or the tab under the finger. */
  private click(event: Event): void {
    if (Date.now() >= this.swallowClickUntil) return;
    this.swallowClickUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  /** Back to rest; after a short swipe the page springs back into place. */
  private reset(springBack: boolean): void {
    this.settling.set(springBack && this.transform() !== null);
    this.phase = 'idle';
    this.touchId = null;
    this.dragging.set(false);
    this.dx.set(0);
  }

  /** The drag, or 0 towards a side without a tab (no wrapping around). */
  private allowed(dx: number): number {
    const towardsNext = this.swipeMode() === 'bar' ? dx > 0 : dx < 0;
    if (dx !== 0 && towardsNext && !this.canSwipeNext()) return 0;
    if (dx !== 0 && !towardsNext && !this.canSwipePrevious()) return 0;
    return dx;
  }

  private ours(touches: TouchList): Touch | undefined {
    if (this.touchId === null) return undefined;
    for (let i = 0; i < touches.length; i++) {
      const touch = touches[i];
      if (touch && touch.identifier === this.touchId) return touch;
    }
    return undefined;
  }

  private blocked(target: EventTarget | null): boolean {
    if (!(target instanceof Element) || !this.host.contains(target)) return true;
    const doc = this.host.ownerDocument;
    const selection = doc.getSelection();
    if (selection && !selection.isCollapsed && selection.toString() !== '') return true;
    if (doc.querySelector(OPEN_PANEL)) return true;
    if (target.closest(OWN_GESTURES)) return true;
    for (let el: Element | null = target; el && el !== this.host; el = el.parentElement) {
      if (scrollsSideways(el)) return true;
    }
    return false;
  }

  private matches(query: string): boolean {
    const view = this.host.ownerDocument.defaultView;
    return typeof view?.matchMedia === 'function' && view.matchMedia(query).matches;
  }
}

/** Far, sideways and quick enough, or a fast flick. */
export function isSwipe(dx: number, dy: number, ms: number): boolean {
  const x = Math.abs(dx);
  if (x <= SWIPE_RATIO * Math.abs(dy)) return false;
  if (x >= SWIPE_MIN_PX && ms <= SWIPE_MAX_MS) return true;
  return x >= SWIPE_FLICK_MIN_PX && x / ms > SWIPE_FLICK_SPEED;
}

function scrollsSideways(el: Element): boolean {
  if (el.scrollWidth <= el.clientWidth) return false;
  const overflow = getComputedStyle(el).overflowX;
  return overflow === 'auto' || overflow === 'scroll';
}
