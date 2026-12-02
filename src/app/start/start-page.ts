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
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink, Scroll } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowRight,
  faCakeCandles,
  faCloudSun,
  faDragon,
  faEraser,
  faLocationDot,
  faLock,
  faUser,
  faYinYang,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi } from '../api/china-api';
import { BRAND } from '../brand/brand';
import { FlipSeal, FlipTrigger } from '../brand/flip-seal';
import { NoLongPress } from '../ui/no-long-press/no-long-press';
import { ScrubFlip } from '../ui/scrub-flip/scrub-flip';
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
import { StartDraft } from './start-draft';

/** How long the city field must be quiet before the preview asks for its weather (ms). */
export const CITY_DELAY = 500;

/**
 * Router state for the start page, from Mijn geluk:
 * - `toForm` ("Naar de start" on its empty page): the form card in view at once, the focus in
 *   Naam, ready to type. Nothing is cleared (a broken link may stand next to a saved profile).
 * - `fresh` ("Opnieuw"): the same, after removing the saved profile, so the form and Mijn geluk
 *   are both empty.
 */
export interface StartState {
  toForm?: boolean;
  fresh?: boolean;
}

function startState(state: unknown): StartState {
  if (typeof state !== 'object' || state === null) return {};
  const { toForm, fresh } = state as StartState;
  return { toForm: toForm === true || fresh === true, fresh: fresh === true };
}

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
    NoLongPress,
    ScrubFlip,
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
  protected readonly faEraser = faEraser;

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

  /** "Opnieuw" or "Naar de start" on Mijn geluk (router state, see StartState). */
  private readonly arrival = startState(this.router.currentNavigation()?.extras.state);

  private readonly draft = inject(StartDraft);

  /**
   * The form follows the saved profile (StartDraft): filled with it after a reload or on the
   * next visit, empty when there is none. "Opnieuw" removes it first.
   */
  private readonly model = this.startDraft(this.arrival.fresh === true);

  private readonly formCard = viewChild<ElementRef<HTMLElement>>('formCard');

  /** Nothing to clear (an empty form and no saved profile): "Wissen" is then unavailable. */
  protected readonly isEmpty = computed(() => {
    const { name, birthDate, city } = this.model();
    return !name && !birthDate && !city && !this.profiles.last();
  });

  /** Read out politely after "Wissen". */
  protected readonly clearedMessage = signal('');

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

    // "Opnieuw" or "Naar de start": the form card in view at once and the focus in Naam.
    if (this.arrival.toForm) {
      afterNextRender(() => this.showForm(), { injector: this.injector });
      // After the navigation the router scrolls to the top (withInMemoryScrolling) on its Scroll
      // event, after this listener: place the card again right after that.
      let timer: ReturnType<typeof setTimeout> | undefined;
      const sub = this.router.events.subscribe((event) => {
        if (!(event instanceof Scroll)) return;
        sub.unsubscribe();
        timer = setTimeout(() => this.placeForm());
      });
      this.destroyRef.onDestroy(() => {
        sub.unsubscribe();
        clearTimeout(timer);
      });
    }

    // The "Formulier gewist" message goes as soon as something is filled in again.
    effect(() => {
      if (!this.isEmpty()) this.clearedMessage.set('');
    });
  }

  private startDraft(fresh: boolean): WritableSignal<Profile> {
    if (fresh) this.draft.clear();
    return this.draft.profile;
  }

  private showForm(): void {
    this.placeForm();
    this.fields.name().focusBoundControl({ preventScroll: true });
    // Once is enough: Back to this entry later, or a reload, does not empty the form or move
    // the focus again.
    const state = this.location.getState();
    if (startState(state).toForm) {
      const once = { ...(state as object), fresh: false, toForm: false };
      this.location.replaceState(this.location.path(true), '', once);
    }
  }

  /**
   * Put the form card at the top of the screen (below the sticky top bar, by the scroll-padding),
   * at once, but only when it is not fully in view already (as on a wide screen).
   */
  private placeForm(): void {
    const card = this.formCard()?.nativeElement;
    const view = card?.ownerDocument.defaultView;
    if (!card || !view) return;
    const root = view.getComputedStyle(card.ownerDocument.documentElement);
    const top = parseFloat(root.scrollPaddingTop) || 0;
    const bottom = view.innerHeight - (parseFloat(root.scrollPaddingBottom) || 0);
    const box = card.getBoundingClientRect();
    if (box.top >= top && box.bottom <= bottom) return;
    card.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }

  /**
   * "Wissen": the saved profile is removed (so Mijn geluk is empty too), every field empty, no
   * error messages, the focus back in Naam.
   */
  protected clear(): void {
    if (this.isEmpty()) return;
    this.draft.clear();
    // Untouched again, so an empty form shows no errors.
    this.fields().reset();
    this.previewCity.set(undefined);
    this.clearedMessage.set('Formulier gewist');
    this.fields.name().focusBoundControl();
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
