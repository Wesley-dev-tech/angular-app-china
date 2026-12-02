import { Component, computed, effect, inject, input, resource, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faRotateLeft, faRotateRight, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import { ageOn, isoDay, profileFromParams } from '../profile/profile';
import { ProfileStore } from '../profile/profile.store';
import { SharePanel } from '../share/share-panel';
import { AnimalCard, chineseYearOf } from './animal-card';
import { ElementForce } from './element-force';
import { SayingBubble } from './saying-bubble';
import { WeatherCard } from './weather-card';

const longDate = new Intl.DateTimeFormat('nl-BE', { dateStyle: 'long', timeZone: 'UTC' });

/**
 * Screen 2, a dashboard: the weather and time in the city, the Chinese zodiac animal of the
 * birth date, a wisdom, the element and force of the year, and a way to share it all.
 * Everything comes from the query params, so the link of this page can be shared.
 */
@Component({
  selector: 'app-fortune-page',
  imports: [
    RouterLink,
    FaIconComponent,
    WeatherCard,
    AnimalCard,
    SayingBubble,
    ElementForce,
    SharePanel,
  ],
  templateUrl: './fortune-page.html',
  styleUrl: './fortune-page.css',
})
export class FortunePage {
  private readonly api = inject(ChinaApi);
  private readonly profiles = inject(ProfileStore);

  protected readonly faRotateLeft = faRotateLeft;
  protected readonly faRotateRight = faRotateRight;
  protected readonly faShareNodes = faShareNodes;

  // Query params (withComponentInputBinding): ?name=...&birthDate=...&city=...
  readonly name = input<string>();
  readonly birthDate = input<string>();
  readonly city = input<string>();

  private readonly sharePanel = viewChild(SharePanel);

  private readonly today = isoDay(new Date());
  /** The year of the Chinese calendar that today falls in (for "your next animal year"). */
  protected readonly thisChineseYear = chineseYearOf(this.today);

  /** The details of the link, or null when one is missing or wrong. */
  protected readonly profile = computed(() =>
    profileFromParams(
      { name: this.name(), birthDate: this.birthDate(), city: this.city() },
      this.today,
    ),
  );
  /** True when the link had some details, but not all of them right. */
  protected readonly brokenLink = computed(
    () => !this.profile() && !!(this.name() || this.birthDate() || this.city()),
  );

  protected readonly horoscope = resource({
    params: () => this.profile()?.birthDate,
    loader: ({ params, abortSignal }) => this.api.horoscope(params, abortSignal),
  });
  protected readonly current = computed(() =>
    this.horoscope.hasValue() ? this.horoscope.value() : undefined,
  );
  protected readonly problem = computed(() => errorMessage(this.horoscope.error()));

  protected readonly age = computed(() => {
    const p = this.profile();
    return p ? ageOn(p.birthDate, this.today) : 0;
  });
  protected readonly bornOn = computed(() => {
    const p = this.profile();
    return p ? longDate.format(new Date(`${p.birthDate}T00:00:00Z`)) : '';
  });

  /** The first line of a shared message. */
  protected readonly headline = computed(() => {
    const p = this.profile();
    const h = this.current();
    if (!p || !h) return undefined;
    return `${p.name} is een ${h.animal.name} (${h.animal.hanzi})`;
  });

  constructor() {
    // A good link (also one that was shared with you) becomes "Mijn geluk" and fills the form.
    effect(() => {
      const p = this.profile();
      if (p) this.profiles.remember(p);
    });
  }

  /** "Delen" in the page head: scroll to the share card and move the focus there. */
  protected toShare(): void {
    this.sharePanel()?.reveal();
  }
}
