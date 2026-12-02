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
  faStar,
  faYinYang,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { Animal } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';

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
  protected readonly faStar = faStar;
  protected readonly faHashtag = faHashtag;
  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faQuoteLeft = faQuoteLeft;
  protected readonly faRotateRight = faRotateRight;
  protected readonly faArrowLeft = faArrowLeft;

  /** The years up to now; the API gives them newest first. */
  protected readonly years = computed(() => this.animal().years.filter((y) => y <= this.year()));

  /** How many wisdoms were asked for this animal: back to 0 when another animal is chosen. */
  private readonly asked = linkedSignal({
    source: () => this.animal().key,
    computation: () => 0,
  });

  /** Idle until "Nieuwe wijsheid"; every click loads a new one. */
  protected readonly saying = resource({
    params: () => (this.asked() > 0 ? { key: this.animal().key, n: this.asked() } : undefined),
    loader: ({ params, abortSignal }) => this.api.saying(params.key, abortSignal),
  });

  protected nextSaying(): void {
    this.asked.update((n) => n + 1);
  }

  /**
   * Focus the heading and bring the card into view (below the sticky top bar, see
   * scroll-margin-top). Smooth scrolling only when the user does not ask for less motion.
   */
  focusHeading(): void {
    const heading = this.heading().nativeElement;
    heading.focus({ preventScroll: true });
    const view = heading.ownerDocument.defaultView;
    const reduce = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    this.card().nativeElement.scrollIntoView?.({
      block: 'start',
      behavior: reduce ? 'auto' : 'smooth',
    });
  }
}
