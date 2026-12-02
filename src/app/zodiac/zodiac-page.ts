import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, Scroll } from '@angular/router';
import { filter } from 'rxjs';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { AnimalKey } from '../api/china.models';
import { FlipSeal, FlipTrigger } from '../brand/flip-seal';
import { NoLongPress } from '../ui/no-long-press/no-long-press';
import { ScrubFlip } from '../ui/scrub-flip/scrub-flip';
import {
  article,
  chineseYear,
  CYCLE_ANCHOR,
  type CycleState,
  cycleYear,
  yearElement,
  yearForce,
} from './zodiac';
import { ZodiacDetail } from './zodiac-detail';

/** Other screens import the article helper from here; it lives in ./zodiac. */
export { article } from './zodiac';

/** Screen 3: the twelve animals of the Chinese zodiac, and the details of one of them. */
@Component({
  selector: 'app-zodiac-page',
  imports: [FlipSeal, FlipTrigger, NoLongPress, ScrubFlip, ZodiacDetail, FaIconComponent],
  templateUrl: './zodiac-page.html',
  styleUrl: './zodiac-page.css',
})
export class ZodiacPage {
  private readonly api = inject(ChinaApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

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

  private readonly detail = viewChild(ZodiacDetail);
  private readonly animalsTitle = viewChild.required<ElementRef<HTMLElement>>('animalsTitle');

  /**
   * Whether the router has done its scroll for the navigation that opened this page (to the top,
   * or back to the old place after the back button). The page lands on the card only after that.
   */
  private readonly routerScrolled = signal(false);
  /** Arrival is handled once: later choices on this page scroll in `select()`. */
  private arrived = false;

  constructor() {
    const navigation = this.router.currentNavigation();
    // The back and forward buttons keep the place the user left the page at.
    const fromHistory = navigation?.trigger === 'popstate';
    if (navigation) {
      // The router scrolls after the first of a timeout and a frame past NavigationEnd (its
      // Scroll event). Where that event never comes (no in-memory scrolling), the page goes
      // once both have passed: always after the router.
      const view = this.host.nativeElement.ownerDocument.defaultView;
      const afterTimeoutAndFrame = () => {
        let left = 2;
        const one = () => --left === 0 && this.routerScrolled.set(true);
        setTimeout(one);
        if (view?.requestAnimationFrame) {
          view.requestAnimationFrame(one);
        } else {
          one();
        }
      };
      this.router.events
        .pipe(
          filter((e) => e instanceof Scroll || e instanceof NavigationEnd),
          takeUntilDestroyed(),
        )
        .subscribe((e) =>
          e instanceof Scroll ? this.routerScrolled.set(true) : afterTimeoutAndFrame(),
        );
    } else {
      this.routerScrolled.set(true);
    }

    // `?dier=` in the link (a tile on the start page, a shared link): straight to that card,
    // right under the header, its heading focused. Without it the page stays at the top.
    effect(() => {
      const settled = this.animals.hasValue() || this.animals.error() !== undefined;
      if (this.arrived || !this.routerScrolled() || !settled) {
        return;
      }
      const detail = this.detail();
      const chosen = this.selected() !== undefined && !fromHistory;
      if (chosen && !detail) {
        return; // the card is not on the page yet
      }
      this.arrived = true;
      if (chosen && detail) {
        afterNextRender(() => detail.show(false), { injector: this.injector });
      }
    });
  }

  protected async select(key: AnimalKey): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { dier: key },
      replaceUrl: true,
      // The app scrolls to the top after each navigation; here the card decides instead.
      scroll: 'manual',
    });
    this.arrived = true;
    afterNextRender(() => this.detail()?.show(true), { injector: this.injector });
  }

  /** "Opnieuw proberen" disappears while loading: keep the focus on the section title. */
  protected retry(): void {
    this.animals.reload();
    afterNextRender(() => this.animalsTitle().nativeElement.focus(), { injector: this.injector });
  }

  /**
   * "Ander dier kiezen": straight to the twelve animals on the start page. The router does not
   * scroll (no jump to the top first): the start page puts the card in view itself. The animal
   * of the panel goes along in the navigation state, so the focus can go to it there.
   */
  protected toCycle(): Promise<boolean> {
    const state: CycleState = { dier: this.shown()?.key };
    return this.router.navigate(['/'], { fragment: CYCLE_ANCHOR, state, scroll: 'manual' });
  }
}
