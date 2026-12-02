import { Component, computed, inject, input, resource } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCloudSun, faDragon, faLeaf, faYinYang } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import { AnimalPicture } from '../brand/animal-picture';
import { WeatherIcon } from '../brand/weather-icon';
import type { ElementKey, ForceKey } from '../api/china.models';

/**
 * One short line per element and force for the preview tiles: it fits next to the seal in at most
 * two lines on every screen that shows it. The full description is on Mijn geluk.
 */
const SHORT: Record<ElementKey | ForceKey, string> = {
  wood: 'Groei en vrijgevigheid.',
  fire: 'Passie, moed en energie.',
  earth: 'Geduld, rust en zorg.',
  metal: 'Wilskracht en discipline.',
  water: 'Wijsheid en intuïtie.',
  yin: 'Rustig en bedachtzaam.',
  yang: 'Actief en ondernemend.',
};

/**
 * Next to the form: a preview of your result, filled in while you type. The weather of the city
 * and the animal, element and force of the birth date come from the same API answers as on
 * Mijn geluk, so the preview and the result always agree.
 */
@Component({
  selector: 'app-result-preview',
  imports: [AnimalPicture, WeatherIcon, FaIconComponent],
  templateUrl: './result-preview.html',
  styleUrl: './result-preview.css',
})
export class ResultPreview {
  private readonly api = inject(ChinaApi);

  /** A valid birth date (YYYY-MM-DD), or undefined while the field is empty or wrong. */
  readonly birthDate = input<string>();
  /** A valid city, given once the city field is left (not on every key: one weather call). */
  readonly city = input<string>();

  protected readonly errorMessage = errorMessage;
  protected readonly round = Math.round;
  /** The short line of an element or force. */
  protected readonly short = SHORT;
  /** Quiet line icons on the empty seals (decorative: aria-hidden). */
  protected readonly faCloudSun = faCloudSun;
  protected readonly faDragon = faDragon;
  protected readonly faLeaf = faLeaf;
  protected readonly faYinYang = faYinYang;

  protected readonly horoscope = resource({
    params: () => this.birthDate() || undefined,
    loader: ({ params, abortSignal }) => this.api.horoscope(params, abortSignal),
  });

  protected readonly weather = resource({
    params: () => this.city()?.trim() || undefined,
    loader: ({ params, abortSignal }) => this.api.weather(params, abortSignal),
  });

  /** The loaded answers, or undefined while loading, idle or after an error. */
  protected readonly h = computed(() =>
    this.horoscope.hasValue() ? this.horoscope.value() : undefined,
  );
  protected readonly w = computed(() =>
    this.weather.hasValue() ? this.weather.value() : undefined,
  );

  /** "Balen" from "Balen, Vlaanderen, België"; the typed city until the weather is there. */
  protected readonly place = computed(
    () => this.w()?.city.split(',')[0]?.trim() || this.city()?.trim() || '',
  );
}
