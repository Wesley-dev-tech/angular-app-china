import {
  Component,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import type { Animal } from '../api/china.models';
import { LONG_PRESS_MS, PRESS_SLOP_PX } from '../ui/no-long-press/no-long-press';
import { AnimalPicture } from './animal-picture';

/** How long a tapped seal stays turned over: the turn (0.45s) plus about 1.4s to look at it. */
export const TOUCH_SHOW_MS = 1850;

/**
 * Put this on the element that turns a seal over: a tile, a link or a button with an
 * `<app-flip-seal>` inside. A mouse over it or keyboard focus on it (:focus-visible) turns the
 * seal until the mouse leaves or the focus goes; a tap of a finger turns it for a moment and it
 * turns back by itself (touch screens have no hover). A finger that swipes or rests (a long press)
 * turns nothing. A finger sliding over a grid of tiles turns the one under it (appScrubFlip, through
 * `scrub()`). The element gets the class `flipped` meanwhile.
 */
@Directive({
  selector: '[appFlipTrigger]',
  host: {
    '[class.flipped]': 'flipped()',
    '(pointerenter)': 'pointerOver($event, true)',
    '(pointerleave)': 'pointerOver($event, false)',
    '(pointerdown)': 'press($event)',
    '(pointerup)': 'tap($event)',
    '(focus)': 'focused.set(visibleFocus())',
    '(blur)': 'focused.set(false)',
  },
})
export class FlipTrigger {
  /** The tile itself. */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly hovered = signal(false);
  protected readonly focused = signal(false);
  private readonly tapped = signal(false);
  private readonly scrubbed = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private pressed: { x: number; y: number; time: number } | null = null;

  /** Whether the seal inside shows its back. */
  readonly flipped = computed(
    () => this.hovered() || this.focused() || this.tapped() || this.scrubbed(),
  );

  /** Turn the seal over while a finger slides over this tile, and back when it leaves. */
  scrub(over: boolean): void {
    this.scrubbed.set(over);
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** A mouse or pen; a finger is handled on pointerdown and pointerup (it also sends enter and leave). */
  protected pointerOver(event: PointerEvent, over: boolean): void {
    if (event.pointerType !== 'touch') {
      this.hovered.set(over);
    }
  }

  protected press(event: PointerEvent): void {
    this.pressed = event.pointerType === 'touch' ? { ...point(event), time: Date.now() } : null;
  }

  /** Only a short tap that stayed in place: not a swipe, not a finger that rested. */
  protected tap(event: PointerEvent): void {
    const press = this.pressed;
    this.pressed = null;
    if (event.pointerType !== 'touch' || !press) {
      return;
    }
    const { x, y } = point(event);
    const long = Date.now() - press.time >= LONG_PRESS_MS;
    if (long || Math.hypot(x - press.x, y - press.y) > PRESS_SLOP_PX) {
      return;
    }
    clearTimeout(this.timer);
    this.tapped.set(true);
    this.timer = setTimeout(() => this.tapped.set(false), TOUCH_SHOW_MS);
  }

  /** Only a focus that shows a ring (keyboard), not the focus a mouse click gives. */
  protected visibleFocus(): boolean {
    try {
      return this.element.matches(':focus-visible');
    } catch {
      return false;
    }
  }
}

function point(event: PointerEvent): { x: number; y: number } {
  return { x: event.clientX ?? 0, y: event.clientY ?? 0 };
}

/**
 * A zodiac seal with two sides: the seal of the animal on the front, the animal itself (its
 * emoji) on a light back with the same shape and rim. It turns over around its vertical axis
 * (0.45s) when the `appFlipTrigger` around it says so, or when `flipped` is set. Only a
 * transform: the seal keeps its size and nothing around it moves. With "reduce motion" it does
 * not turn; the back fades in over the front (0.15s). Both sides are hidden from screen readers:
 * the text next to the seal names the animal.
 */
@Component({
  selector: 'app-flip-seal',
  imports: [AnimalPicture],
  host: {
    'aria-hidden': 'true',
    '[class.flipped]': 'isFlipped()',
    '[style.--seal]': 'size() + "px"',
  },
  template: `
    <span class="flip">
      <app-animal-picture class="side" [animal]="animal()" [size]="size()" />
      <span class="side back">{{ animal().emoji }}</span>
    </span>
  `,
  styles: `
    :host {
      display: block;
      flex: none;
      width: var(--seal);
      height: var(--seal);
      perspective: calc(var(--seal) * 6);
    }
    .flip {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.45s cubic-bezier(0.3, 0.7, 0.4, 1);
    }
    .side {
      -webkit-backface-visibility: hidden;
      backface-visibility: hidden;
    }
    /* The back: the shape of the seal in a light tint, its rim, the animal filling it. */
    .back {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      border-radius: calc(var(--seal) * 0.25);
      background: var(--accent-soft);
      box-shadow: var(--shadow-sm);
      font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif;
      font-size: calc(var(--seal) * 0.65);
      line-height: 1;
      transform: rotateY(180deg);
    }
    .back::before {
      content: '';
      position: absolute;
      inset: calc(var(--seal) * 0.07);
      border: max(1px, calc(var(--seal) * 0.02)) solid var(--accent);
      border-radius: calc(var(--seal) * 0.19);
    }
    :host(.flipped) .flip {
      transform: rotateY(180deg);
    }
    @media (prefers-reduced-motion: reduce) {
      .flip,
      :host(.flipped) .flip {
        transition: none;
        transform: none;
      }
      .back {
        opacity: 0;
        transform: none;
        transition: opacity 0.15s linear;
      }
      :host(.flipped) .back {
        opacity: 1;
      }
    }
  `,
})
export class FlipSeal {
  private readonly trigger = inject(FlipTrigger, { optional: true });

  readonly animal = input.required<Animal>();
  /** Width and height in px. */
  readonly size = input(40);
  /** Turn the seal over without a trigger around it. */
  readonly flipped = input(false);

  protected readonly isFlipped = computed(() => this.flipped() || !!this.trigger?.flipped());
}
