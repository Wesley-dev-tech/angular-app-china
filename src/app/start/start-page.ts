import { Component, computed, effect, inject, resource, signal } from '@angular/core';
import { form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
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
import { AnimalPicture } from '../brand/animal-picture';
import { BRAND } from '../brand/brand';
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
import { DatePicker } from '../ui/date-picker/date-picker';
import { chineseYear, cycleYear } from '../zodiac/zodiac';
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
  imports: [FormField, FaIconComponent, DatePicker, AnimalPicture, RouterLink, ResultPreview],
  templateUrl: './start-page.html',
  styleUrl: './start-page.css',
})
export class StartPage {
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileStore);
  private readonly api = inject(ChinaApi);

  /** Decorative icons (Font Awesome renders them with aria-hidden="true"). */
  protected readonly faUser = faUser;
  protected readonly faCakeCandles = faCakeCandles;
  protected readonly faLocationDot = faLocationDot;
  protected readonly faArrowRight = faArrowRight;
  protected readonly faLock = faLock;

  protected readonly brand = BRAND;

  /**
   * What the result page (Mijn lot) shows: three equal tiles below the hero and the form. The
   * label names the part, the title says what you get (as the cards on Mijn lot call it), the
   * text names what is in it.
   */
  protected readonly features = [
    {
      icon: faCloudSun,
      label: 'Het weer',
      title: 'Weer en tijd in je stad',
      text: 'Temperatuur, wind en vochtigheid, met de lokale tijd en de Chinese datum.',
    },
    {
      icon: faDragon,
      label: 'Dierenriem',
      title: 'Je Chinese dier',
      text: 'Vanaf Chinees Nieuwjaar gerekend, met je jaarnaam, eigenschappen en geluksgetallen.',
    },
    {
      icon: faYinYang,
      label: 'Element & kracht',
      title: 'Wat je geboortejaar je meegeeft',
      text: 'Een van de vijf elementen en yin of yang, met de regel erachter en een wijsheid.',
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
