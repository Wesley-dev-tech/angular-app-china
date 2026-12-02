import { Component, computed, inject, input, resource } from '@angular/core';
import { ChinaApi, errorMessage } from '../api/china-api';
import { AnimalPicture } from '../brand/animal-picture';
import { WeatherIcon } from '../brand/weather-icon';
import { article } from '../zodiac/zodiac-page';

/**
 * Next to the form: a preview of your result, filled in while you type. The weather of the city
 * and the animal, element and force of the birth date come from the same API answers as on
 * Mijn lot, so the preview and the result always agree.
 */
@Component({
  selector: 'app-result-preview',
  imports: [AnimalPicture, WeatherIcon],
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
  /** "de" or "het" for the animal: "het jaar van het Metaal-Paard". */
  protected readonly article = article;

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
