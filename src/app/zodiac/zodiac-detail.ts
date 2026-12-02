import { Component, computed, ElementRef, input, output, viewChild } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faCalendarDays,
  faHashtag,
  faShapes,
  faTableCellsLarge,
  faTags,
  faYinYang,
} from '@fortawesome/free-solid-svg-icons';
import type { Animal } from '../api/china.models';
import { FlipSeal, FlipTrigger } from '../brand/flip-seal';
import { SayingBox } from '../ui/saying-box/saying-box';
import { cycleYearOf, yearElement, yearsUpTo } from './zodiac';

/**
 * The details of one animal: element, force, traits, lucky numbers, years, and a quote and a
 * feature in two boxes (SayingBox), each with its own shuffled stack per animal.
 */
@Component({
  selector: 'app-zodiac-detail',
  imports: [FlipSeal, FlipTrigger, FaIconComponent, SayingBox],
  templateUrl: './zodiac-detail.html',
  styleUrl: './zodiac-detail.css',
})
export class ZodiacDetail {
  readonly animal = input.required<Animal>();
  /** The label at the top of the card: "Dier van dit jaar" or "Gekozen dier". */
  readonly label = input.required<string>();
  /** Whether this is the animal of the current year. */
  readonly isCurrent = input(false);
  /** The current Chinese year (from the API data), to mark it in the list of years. */
  readonly year = input.required<number>();
  /** "Ander dier kiezen": the page goes to the twelve animals on the start page. */
  readonly back = output();

  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly faShapes = faShapes;
  protected readonly faYinYang = faYinYang;
  protected readonly faTags = faTags;
  protected readonly faHashtag = faHashtag;
  protected readonly faCalendarDays = faCalendarDays;
  /** "Ander dier kiezen" leads to the grid of twelve animals on the start page. */
  protected readonly faTableCellsLarge = faTableCellsLarge;

  /** The years up to now, oldest first (the API gives them newest first). */
  protected readonly years = computed(() => yearsUpTo(this.animal(), this.year()));

  /**
   * The year of this animal in the current cycle (as on its card) and the element of that year.
   * Every animal has a fixed element, and every year has its own: both are shown, named apart.
   */
  protected readonly cycle = computed(() => {
    const year = cycleYearOf(this.animal().order, this.year());
    return { year, element: yearElement(year).name };
  });

  /**
   * Bring the card to the top of the screen, right under the header (scroll-padding-top of the
   * page), and focus its heading without a second scroll. Smooth only after a tap on this page,
   * and only when the user does not ask for less motion; on arrival (`?dier=` in the link) the
   * card is there at once. The scroll waits one frame: by then the browser has laid out the new
   * card and the router has done its own scroll to the top.
   */
  show(smooth: boolean): void {
    const card = this.card().nativeElement;
    this.heading().nativeElement.focus({ preventScroll: true });
    const view = card.ownerDocument.defaultView;
    const scroll = () => {
      // The card slides in 8px (its appear animation): measure where it ends, not where it is.
      card.getAnimations?.().forEach((animation) => animation.finish());
      const reduce = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
      card.scrollIntoView?.({ block: 'start', behavior: smooth && !reduce ? 'smooth' : 'instant' });
    };
    if (view?.requestAnimationFrame) {
      view.requestAnimationFrame(scroll);
    } else {
      scroll();
    }
  }
}
