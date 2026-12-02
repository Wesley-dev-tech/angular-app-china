import { Component, computed, inject, resource, signal } from '@angular/core';
import { form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowRight,
  faCakeCandles,
  faCloudSun,
  faDragon,
  faLocationDot,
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
import { chineseYearOf } from '../fortune/animal-card';
import { DatePicker } from '../ui/date-picker/date-picker';
import { chineseYear, cycleYear, yearElement, yearForce, yearName } from '../zodiac/zodiac';
import { YearAnimal } from './year-animal';

/** A validator result from a "problem" function: null when the value is fine. */
const asError = (kind: string, message: string | null) => (message ? { kind, message } : null);

/**
 * Screen 1: an introduction with the animal of this year next to the form (name, birth date and
 * city), then GO. Below them, three tiles with what the result page shows.
 */
@Component({
  selector: 'app-start-page',
  imports: [FormField, FaIconComponent, DatePicker, AnimalPicture, RouterLink, YearAnimal],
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
  protected readonly faDragon = faDragon;

  protected readonly brand = BRAND;

  /** What the result page shows: three equal tiles below the hero and the form. */
  protected readonly features = [
    {
      icon: faCloudSun,
      label: 'Het weer',
      title: 'Het weer van nu in jouw stad',
      text: 'Temperatuur, gevoelstemperatuur, wind en vocht, met de lokale tijd van je stad.',
    },
    {
      icon: faDragon,
      label: 'Dierenriem',
      title: 'Je Chinese dier',
      text: 'Gerekend vanaf Chinees Nieuwjaar, met zijn eigenschappen en je geluksgetallen.',
    },
    {
      icon: faYinYang,
      label: 'Element & kracht',
      title: 'Je element, yin of yang',
      text: 'Het element en de kracht van je geboortejaar, en een wijsheid voor jouw dier.',
    },
  ] as const;

  /** The twelve animals, for "Dier van dit jaar" in the hero. */
  protected readonly animals = resource({
    loader: ({ abortSignal }) => this.api.animals(abortSignal),
  });

  /** The loaded list, or undefined while loading or after an error (value() would throw). */
  protected readonly animalList = computed(() =>
    this.animals.hasValue() ? this.animals.value() : undefined,
  );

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

  /** Your animal, as soon as the birth date is valid: shown in the form before GO. */
  protected readonly myAnimal = computed(() => {
    const date = this.model().birthDate;
    if (!this.animals.hasValue() || birthDateProblem(date, this.today)) return undefined;
    const year = chineseYearOf(date);
    const animal = this.animals
      .value()
      .find((a) => a.years[0] !== undefined && (((a.years[0] - year) % 12) + 12) % 12 === 0);
    // The element and force of the birth year (as on Mijn lot), not the animal's fixed ones.
    return animal
      ? { year, animal, element: yearElement(year), force: yearForce(year), name: yearName(year) }
      : undefined;
  });

  protected readonly today = isoDay(new Date());
  protected readonly minDate = MIN_BIRTH_DATE;

  /** "Opnieuw" comes back here: start from the last details, so one change is enough. */
  private readonly model = signal<Profile>(
    this.profiles.last() ?? { name: '', birthDate: '', city: '' },
  );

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
