import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faRotateLeft, faRotateRight, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import { ageOn, cityName, isoDay, profileFromParams } from '../profile/profile';
import { ProfileStore } from '../profile/profile.store';
import { SharePanel } from '../share/share-panel';
import { ShareService } from '../share/share.service';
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
  private readonly sharer = inject(ShareService);

  protected readonly faRotateLeft = faRotateLeft;
  /** "Bergen, Nederland" (the exact place in the link) reads "Bergen". */
  protected readonly cityName = cityName;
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

  /** For 2 seconds after the link was copied, "Delen" reads "Gekopieerd". */
  protected readonly copied = signal(false);
  /** Announced to screen readers (aria-live) after copying. */
  protected readonly shareNote = signal('');
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // A good link (also one that was shared with you) becomes "Mijn geluk" and fills the form.
    effect(() => {
      const p = this.profile();
      if (p) this.profiles.remember(p);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimer));
  }

  /**
   * "Delen" in the page head: the device's share sheet with the same message as the share card.
   * Without one the link is copied; when that fails too, the share card (with its manual copy
   * field) scrolls into view.
   */
  protected async toShare(): Promise<void> {
    const p = this.profile();
    if (!p) return;
    const outcome = await this.sharer.shareOrCopy(this.sharer.message(p, this.headline()));
    if (outcome === 'copied') {
      this.copied.set(true);
      this.shareNote.set('Link gekopieerd. Plak hem waar je wil.');
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => {
        this.copied.set(false);
        this.shareNote.set('');
      }, 2000);
    } else if (outcome === 'failed') {
      this.sharePanel()?.reveal();
    }
  }
}
