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
].join(', ');

/** An open dialog, calendar or list of suggestions: no swiping while one is open. */
const OPEN_PANEL = [
  'dialog[open]',
  '[role="dialog"]',
  '[aria-modal="true"]',
  '[aria-haspopup][aria-expanded="true"]',
  '[role="combobox"][aria-expanded="true"]',
].join(', ');

type Phase = 'idle' | 'pending' | 'horizontal' | 'ignored';

/**
 * Swipe sideways over the page to go to the previous or next tab of the bottom tab bar
 * (phones only, touch only). An extra: every tab stays one tap away (WCAG 2.5.1).
 *
 * Vertical scrolling is left to the browser: the direction is decided after the first
 * SWIPE_DECIDE_PX and a vertical gesture is ignored to the end. The host needs
 * `touch-action: pan-y pinch-zoom`, so the browser itself does nothing sideways. The listeners
 * are passive; nothing is ever prevented.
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

  /** Is there a tab to the left (swipe right) or to the right (swipe left)? */
  readonly canSwipePrevious = input(false);
  readonly canSwipeNext = input(false);

  /** 1: go to the next tab (on the right), -1: the previous one (on the left). */
  readonly swipeTab = output<1 | -1>();

  private readonly dx = signal(0);
  private readonly settling = signal(false);
  private readonly calm = signal(false);
  private phase: Phase = 'idle';
  private pointerId = -1;
  private startX = 0;
  private startY = 0;
  private startTime = 0;

  /** True while a finger drags the page sideways. */
  readonly dragging = signal(false);

  /** The sideways drag in tabs (one screen width is one tab), towards an existing tab only. */
  readonly progress = computed(() => {
    if (!this.dragging() || this.calm()) return 0;
    const dx = this.allowed(this.dx());
    const width = this.host.clientWidth || 1;
    return Math.max(-1, Math.min(1, -dx / width));
  });

  protected readonly transform = computed(() => {
    if (!this.dragging() || this.calm()) return null;
    const shift = this.allowed(this.dx()) / 4;
    const px = Math.max(-SWIPE_MAX_SHIFT_PX, Math.min(SWIPE_MAX_SHIFT_PX, shift));
    return px === 0 ? null : `translateX(${px}px)`;
  });

  /** Only on the way back, after a swipe that was too short. */
  protected readonly transition = computed(() =>
    this.settling() ? 'transform 0.28s var(--ease)' : null,
  );

  constructor() {
    const options: AddEventListenerOptions = { passive: true };
    const listeners: [string, (event: PointerEvent) => void][] = [
      ['pointerdown', (e) => this.down(e)],
      ['pointermove', (e) => this.move(e)],
      ['pointerup', (e) => this.up(e)],
      ['pointercancel', (e) => this.cancel(e)],
    ];
    for (const [type, listener] of listeners) {
      this.host.addEventListener(type, listener as EventListener, options);
    }
    inject(DestroyRef).onDestroy(() => {
      for (const [type, listener] of listeners) {
        this.host.removeEventListener(type, listener as EventListener, options);
      }
    });
  }

  private down(event: PointerEvent): void {
    if (event.pointerType !== 'touch' || !event.isPrimary || this.phase !== 'idle') return;
    if (!this.matches(PHONE) || this.blocked(event.target)) return;
    this.phase = 'pending';
    this.pointerId = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.startTime = event.timeStamp;
    this.settling.set(false);
  }

  private move(event: PointerEvent): void {
    if (event.pointerId !== this.pointerId) return;
    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;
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

  private up(event: PointerEvent): void {
    if (event.pointerId !== this.pointerId) return;
    const horizontal = this.phase === 'horizontal';
    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;
    const ms = Math.max(1, event.timeStamp - this.startTime);
    const direction = dx < 0 ? 1 : -1;
    const go = horizontal && isSwipe(dx, dy, ms) && this.allowed(dx) !== 0;
    this.reset(!go);
    if (go) this.swipeTab.emit(direction);
  }

  private cancel(event: PointerEvent): void {
    if (event.pointerId === this.pointerId) this.reset(true);
  }

  /** Back to rest; after a short swipe the page springs back into place. */
  private reset(springBack: boolean): void {
    this.settling.set(springBack && this.transform() !== null);
    this.phase = 'idle';
    this.pointerId = -1;
    this.dragging.set(false);
    this.dx.set(0);
  }

  /** The drag, or 0 towards a side without a tab (no wrapping around). */
  private allowed(dx: number): number {
    if (dx < 0 && !this.canSwipeNext()) return 0;
    if (dx > 0 && !this.canSwipePrevious()) return 0;
    return dx;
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
