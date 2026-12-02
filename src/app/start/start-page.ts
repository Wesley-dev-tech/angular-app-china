import { Component, inject, signal } from '@angular/core';
import { form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { Router } from '@angular/router';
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

/** A validator result from a "problem" function: null when the value is fine. */
const asError = (kind: string, message: string | null) => (message ? { kind, message } : null);

/** Screen 1: a short introduction next to the form (name, birth date and city), then GO. */
@Component({
  selector: 'app-start-page',
  imports: [FormField, FaIconComponent, DatePicker],
  templateUrl: './start-page.html',
  styleUrl: './start-page.css',
})
export class StartPage {
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileStore);

  /** Decorative icons (Font Awesome renders them with aria-hidden="true"). */
  protected readonly faUser = faUser;
  protected readonly faCakeCandles = faCakeCandles;
  protected readonly faLocationDot = faLocationDot;
  protected readonly faArrowRight = faArrowRight;
  protected readonly faLock = faLock;

  protected readonly brand = BRAND;

  /** What the result page shows, as three short lines next to the form. */
  protected readonly features = [
    { icon: faCloudSun, text: 'Het weer van nu in jouw stad' },
    { icon: faDragon, text: 'Je Chinese dier en zijn eigenschappen' },
    { icon: faYinYang, text: 'Je element, yin of yang en een wijsheid' },
  ] as const;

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
