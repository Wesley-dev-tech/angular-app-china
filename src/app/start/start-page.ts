import { Location } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowRight,
  faCakeCandles,
  faCloudSun,
  faDragon,
  faLocationDot,
  faLock,
  faUser,
  faYinYang,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi } from '../api/china-api';
import { BRAND } from '../brand/brand';
import { FlipSeal, FlipTrigger } from '../brand/flip-seal';
import {
  birthDateProblem,
  cityProblem,
  isoDay,
  MAX_CITY_LENGTH,
  MAX_NAME_LENGTH,
  MIN_BIRTH_DATE,
  nameProblem,
  Profile,
  profileParams,
} from '../profile/profile';
import { ProfileStore } from '../profile/profile.store';
import { CityField } from '../ui/city-field/city-field';
import { DatePicker } from '../ui/date-picker/date-picker';
import { chineseYear, CYCLE_ANCHOR, type CycleState, cycleYear } from '../zodiac/zodiac';
import { ResultPreview } from './result-preview';

/** How long the city field must be quiet before the preview asks for its weather (ms). */
export const CITY_DELAY = 500;

/** A validator result from a "problem" function: null when the value is fine. */
const asError = (kind: string, message: string | null) => (message ? { kind, message } : null);

/**
 * Screen 1: an introduction with a live preview of your result next to the form (name, birth
 * date and city), then GO. Below them, three tiles with what the result page shows.
 */
@Component({
  selector: 'app-start-page',
  imports: [
    FormField,
    FaIconComponent,
    DatePicker,
    CityField,
    FlipSeal,
    FlipTrigger,
    RouterLink,
    ResultPreview,
  ],
  templateUrl: './start-page.html',
  styleUrl: './start-page.css',
})
export class StartPage {
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileStore);
  private readonly api = inject(ChinaApi);
  private readonly location = inject(Location);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** "/#twaalf-dieren" (from "Ander dier kiezen" on Dierenriem) brings the twelve animals in view. */
  protected readonly cycleAnchor = CYCLE_ANCHOR;
  /** Twelve empty tiles while the animals load. */
  protected readonly placeholders = Array.from({ length: 12 }, (_, i) => i);
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment);
  private readonly cycleCard = viewChild<ElementRef<HTMLElement>>('cycleCard');
  private readonly cycleTitle = viewChild<ElementRef<HTMLElement>>('cycleTitle');
  /** Only once per visit: placed at its first render (while loading), focused once loaded. */
  private cyclePlaced = false;
  private cycleFocused = false;

  /** Decorative icons (Font Awesome renders them with aria-hidden="true"). */
  protected readonly faUser = faUser;
  protected readonly faCakeCandles = faCakeCandles;
  protected readonly faLocationDot = faLocationDot;
  protected readonly faArrowRight = faArrowRight;
  protected readonly faLock = faLock;

  protected readonly brand = BRAND;

  /**
   * What the result page (Mijn geluk) shows: three equal tiles below the hero and the form. The
   * label names the part, the title says what you get (as the cards on Mijn geluk call it), the
   * text names what is in it.
   */
  protected readonly features = [
    {
      icon: faCloudSun,
      label: 'Het weer',
      title: 'Weer en tijd in je stad',
      text: 'Temperatuur, wind en vochtigheid, de lokale tijd en de Chinese datum.',
    },
    {
      icon: faDragon,
      label: 'Dierenriem',
      title: 'Je Chinese dier',
      text: 'Je dier met de naam van je jaar, je eigenschappen en je geluksgetallen.',
    },
    {
      icon: faYinYang,
      label: 'Element & kracht',
      title: 'Wat je geboortejaar je meegeeft',
      text: 'Je element en yin of yang, met de regel erachter en een wijsheid.',
    },
  ] as const;

  /** The twelve animals, for the row of the current cycle. */
  protected readonly animals = resource({
    loader: ({ abortSignal }) => this.api.animals(abortSignal),
  });

  /** The current Chinese year (from the API data, not this device's clock), to mark it. */
  protected readonly currentYear = computed(() =>
    this.animals.hasValue() ? chineseYear(this.animals.value()) : undefined,
  );

  /**
   * The current twelve-year cycle, from the Rat to the Pig, each animal with its year in this
   * cycle, so the years run in order (e.g. 2020 to 2031) and the current year sits among them.
   */
  protected readonly cycle = computed(() => {
    if (!this.animals.hasValue()) return [];
    const list = [...this.animals.value()].sort((a, b) => a.order - b.order);
    return list.map((animal) => ({ animal, year: cycleYear(animal, list) }));
  });

  protected readonly today = isoDay(new Date());
  protected readonly minDate = MIN_BIRTH_DATE;

  /** "Opnieuw" comes back here: start from the last details, so one change is enough. */
  private readonly model = signal<Profile>(
    this.profiles.last() ?? { name: '', birthDate: '', city: '' },
  );

  /** The birth date for the preview, as soon as it is valid. */
  protected readonly previewBirthDate = computed(() => {
    const date = this.model().birthDate;
    return birthDateProblem(date, this.today) ? undefined : date;
  });

  /**
   * The city for the preview, which follows the field while you type: once you stop typing for
   * CITY_DELAY ms (not on every key, so one weather call per city; a call still running is
   * aborted by the resource). An empty or invalid city clears the preview at once. A saved city
   * shows its weather right away.
   */
  protected readonly previewCity = signal(this.validCity(this.model().city));

  constructor() {
    // "/#twaalf-dieren": as soon as the card is there (it is from the first render), put it at
    // the top of the screen, at once and without a visible jump.
    effect(() => {
      const card = this.cycleCard()?.nativeElement;
      if (!card || this.cyclePlaced || this.fragment() !== CYCLE_ANCHOR) return;
      this.cyclePlaced = true;
      afterNextRender(() => this.placeCycle(card), { injector: this.injector });
    });
    // The focus follows once the animals are there.
    effect(() => {
      const card = this.cycleCard()?.nativeElement;
      if (!card || !this.cycle().length || this.cycleFocused) return;
      if (this.fragment() !== CYCLE_ANCHOR) return;
      this.cycleFocused = true;
      afterNextRender(() => this.focusInCycle(card), { injector: this.injector });
    });

    effect((onCleanup) => {
      const city = this.validCity(this.model().city);
      if (city === undefined) {
        this.previewCity.set(undefined);
        return;
      }
      const timer = setTimeout(() => this.previewCity.set(city), CITY_DELAY);
      onCleanup(() => clearTimeout(timer));
    });
  }

  /**
   * Show the twelve animals at the top of the screen (below the sticky top bar, by the
   * scroll-padding of the page), instantly, and keep them there while content above them is
   * still loading (the preview, the animals themselves) until the user scrolls or for 2.5s.
   */
  private placeCycle(card: HTMLElement): void {
    const doc = card.ownerDocument;
    const view = doc.defaultView;
    const place = () => card.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    place();
    const top = card.getBoundingClientRect().top;

    if (!view) return;
    const keep = () => {
      if (Math.abs(card.getBoundingClientRect().top - top) > 1) place();
    };
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(keep);
    resize?.observe(doc.body);
    view.addEventListener('scroll', keep, { passive: true });
    const userEvents = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;
    const stop = () => {
      resize?.disconnect();
      view.removeEventListener('scroll', keep);
      userEvents.forEach((e) => view.removeEventListener(e, stop, true));
      clearTimeout(timer);
    };
    userEvents.forEach((e) => view.addEventListener(e, stop, { capture: true, passive: true }));
    const timer = setTimeout(stop, 2500);
    this.destroyRef.onDestroy(stop);
  }

  /**
   * The focus goes to the animal that was open on Dierenriem (its seal turns over), or else to
   * the title of the card. It never scrolls: the card is already in place.
   */
  private focusInCycle(card: HTMLElement): void {
    const dier = (this.location.getState() as CycleState | null)?.dier;
    const animal = dier ? card.querySelector<HTMLElement>(`[data-animal="${dier}"]`) : null;
    const target = animal ?? this.cycleTitle()?.nativeElement;
    // `focusVisible` shows the ring after a click too; browsers without it ignore the option.
    const options: FocusOptions & { focusVisible?: boolean } = {
      preventScroll: true,
      focusVisible: true,
    };
    target?.focus(options);
  }

  /** Leaving the field (Tab, Enter, a click elsewhere): no need to wait. */
  protected commitCity(): void {
    this.previewCity.set(this.validCity(this.model().city));
  }

  private validCity(city: string): string | undefined {
    return cityProblem(city) ? undefined : city.trim();
  }

  protected readonly fields = form(this.model, (p) => {
    // maxLength() also puts maxlength on the input (a plain [maxlength] binding is not allowed).
    maxLength(p.name, MAX_NAME_LENGTH, {
      message: `Je naam mag maximaal ${MAX_NAME_LENGTH} tekens lang zijn.`,
    });
    maxLength(p.city, MAX_CITY_LENGTH, {
      message: `Een stad mag maximaal ${MAX_CITY_LENGTH} tekens lang zijn.`,
    });
    validate(p.name, ({ value }) => asError('name', nameProblem(value())));
    validate(p.birthDate, ({ value }) =>
      asError('birthDate', birthDateProblem(value(), this.today)),
    );
    validate(p.city, ({ value }) => asError('city', cityProblem(value())));
  });

  protected async go(event: Event): Promise<void> {
    event.preventDefault();
    const ok = await submit(this.fields, async () => {
      const profile = profileParams(this.model());
      this.profiles.remember(profile);
      await this.router.navigate(['/horoscoop'], { queryParams: profile });
      return undefined;
    });
    if (!ok) this.focusFirstInvalid();
  }

  /** After a failed GO, put the focus on the first field that needs fixing. */
  private focusFirstInvalid(): void {
    const first = [this.fields.name, this.fields.birthDate, this.fields.city].find((f) =>
      f().invalid(),
    );
    first?.().focusBoundControl();
  }
}
