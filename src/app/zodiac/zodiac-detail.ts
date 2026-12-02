import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  resource,
  viewChild,
} from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowLeft,
  faCalendarDays,
  faHashtag,
  faQuoteLeft,
  faRotateRight,
  faShapes,
  faTags,
  faYinYang,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { Animal } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';
import { cycleYearOf, yearElement, yearsUpTo } from './zodiac';

/** The details of one animal: element, force, traits, lucky numbers, years and a wisdom. */
@Component({
  selector: 'app-zodiac-detail',
  imports: [AnimalPicture, FaIconComponent],
  templateUrl: './zodiac-detail.html',
  styleUrl: './zodiac-detail.css',
})
export class ZodiacDetail {
  private readonly api = inject(ChinaApi);

  readonly animal = input.required<Animal>();
  /** The label at the top of the card: "Dier van dit jaar" or "Gekozen dier". */
  readonly label = input.required<string>();
  /** Whether this is the animal of the current year. */
  readonly isCurrent = input(false);
  /** The current Chinese year (from the API data), to mark it in the list of years. */
  readonly year = input.required<number>();
  /** "Ander dier kiezen": the page puts the focus back on the grid. */
  readonly back = output();

  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly errorMessage = errorMessage;

  protected readonly faShapes = faShapes;
  protected readonly faYinYang = faYinYang;
  protected readonly faTags = faTags;
  protected readonly faHashtag = faHashtag;
  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faQuoteLeft = faQuoteLeft;
  protected readonly faRotateRight = faRotateRight;
  protected readonly faArrowLeft = faArrowLeft;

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

  /** How many wisdoms were asked for this animal: back to 0 when another animal is chosen. */
  private readonly asked = linkedSignal({
    source: () => this.animal().key,
    computation: () => 0,
  });

  /**
   * A wisdom of the animal right away (so the wisdom box is never an empty frame); every click
   * on "Nieuwe wijsheid" deals the next one. Every animal has its own shuffled stack (see
   * ChinaApi.saying): all its wisdoms come once before any comes back, and the one on screen
   * never comes right back.
   */
  protected readonly saying = resource({
    params: () => ({ key: this.animal().key, n: this.asked() }),
    loader: ({ params, abortSignal }) => this.api.saying(params.key, abortSignal),
  });

  protected nextSaying(): void {
    this.asked.update((n) => n + 1);
  }

  /**
   * Focus the heading and bring the card into view (below the sticky top bar, see
   * scroll-margin-top). On a desktop the card is a sticky panel next to the grid and usually in
   * view already: then the page does not move. Smooth scrolling only when the user does not ask
   * for less motion.
   */
  focusHeading(): void {
    const heading = this.heading().nativeElement;
    heading.focus({ preventScroll: true });
    const view = heading.ownerDocument.defaultView;
    const card = this.card().nativeElement;
    if (view && this.wellInView(card, view)) {
      return;
    }
    const reduce = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    card.scrollIntoView?.({
      block: 'start',
      behavior: reduce ? 'auto' : 'smooth',
    });
  }

  /** Whether the top of the card is below the top bar and in the upper half of the screen. */
  private wellInView(card: HTMLElement, view: Window): boolean {
    const header = parseFloat(view.getComputedStyle(card).getPropertyValue('--header-h')) || 0;
    const { top } = card.getBoundingClientRect();
    return top >= header && top <= view.innerHeight / 2;
  }
}
