import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { AnimalKey } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';
import { article, chineseYear, cycleYear, yearElement, yearForce } from './zodiac';
import { ZodiacDetail } from './zodiac-detail';

/** Other screens import the article helper from here; it lives in ./zodiac. */
export { article } from './zodiac';

/** Screen 3: the twelve animals of the Chinese zodiac, and the details of one of them. */
@Component({
  selector: 'app-zodiac-page',
  imports: [AnimalPicture, ZodiacDetail, FaIconComponent],
  templateUrl: './zodiac-page.html',
  styleUrl: './zodiac-page.css',
})
export class ZodiacPage {
  private readonly api = inject(ChinaApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);

  /** `?dier=<key>`: the chosen animal lives in the link, so it can be shared. */
  readonly dier = input<string>();

  protected readonly faRotateRight = faRotateRight;

  protected readonly placeholders = Array.from({ length: 12 }, (_, i) => i);
  protected readonly errorMessage = errorMessage;
  /** Each animal's year in the current cycle, so the grid reads in order (Rat 2020 to Pig 2031). */
  protected readonly cycleYear = cycleYear;
  /** Element and force of that year: the same rule as the API and the start page. */
  protected readonly yearElement = yearElement;
  protected readonly yearForce = yearForce;
  protected readonly article = article;

  protected readonly animals = resource({
    loader: ({ abortSignal }) => this.api.animals(abortSignal),
  });

  /** The animals in the order of the cycle, rat first; empty while loading or on error. */
  protected readonly list = computed(() =>
    this.animals.hasValue() ? [...this.animals.value()].sort((a, b) => a.order - b.order) : [],
  );

  /** The current Chinese year, from the API data (not the Gregorian year of this device). */
  protected readonly currentYear = computed(() => chineseYear(this.list()));

  protected readonly current = computed(() =>
    this.list().find((a) => a.years[0] === this.currentYear()),
  );

  /** The animal of `?dier=`; undefined when the link names none (or an unknown one). */
  protected readonly selected = computed(() => this.list().find((a) => a.key === this.dier()));

  /**
   * The animal in the detail panel: the chosen one, or else the animal of this year, so the
   * panel is never empty. The default is not written to the link: `?dier=` only appears once
   * the user picks an animal.
   */
  protected readonly shown = computed(() => this.selected() ?? this.current());

  /** Text of the polite status message outside the busy section. */
  protected readonly status = computed(() =>
    this.animals.isLoading() ? 'De dieren worden geladen...' : '',
  );

  /**
   * The animals whose emoji is jumping out of their seal right now. Pointing at a tile (a mouse
   * over it, a finger on it) adds it; the jump always plays to the end, then it is removed.
   */
  protected readonly popping = signal<ReadonlySet<AnimalKey>>(new Set());

  private readonly detail = viewChild(ZodiacDetail);
  private readonly animalsTitle = viewChild.required<ElementRef<HTMLElement>>('animalsTitle');

  protected async select(key: AnimalKey): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { dier: key },
      replaceUrl: true,
      // The app scrolls to the top after each navigation; here the focus decides instead.
      scroll: 'manual',
    });
    afterNextRender(() => this.detail()?.focusHeading(), { injector: this.injector });
  }

  /** Let the emoji of an animal jump out of its seal, unless the user asks for less motion. */
  protected pop(key: AnimalKey): void {
    const reduce = this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (reduce?.matches || this.popping().has(key)) {
      return;
    }
    this.popping.update((keys) => new Set(keys).add(key));
  }

  /** The jump is over (or was cancelled): the emoji leaves the DOM again. */
  protected popped(key: AnimalKey): void {
    this.popping.update((keys) => {
      const next = new Set(keys);
      next.delete(key);
      return next;
    });
  }

  /** "Opnieuw proberen" disappears while loading: keep the focus on the section title. */
  protected retry(): void {
    this.animals.reload();
    afterNextRender(() => this.animalsTitle().nativeElement.focus(), { injector: this.injector });
  }

  /** "Ander dier kiezen": back to the button of the animal in the panel. */
  protected focusChosen(): void {
    this.host.nativeElement.querySelector<HTMLElement>('.animal[aria-current="true"]')?.focus();
  }
}
