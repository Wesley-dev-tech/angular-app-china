import { Component, computed, inject, input, resource } from '@angular/core';
import { ChinaApi, errorMessage } from '../api/china-api';
import { WeatherIcon } from '../brand/weather-icon';
import { LiveClock } from './live-clock';

/** Top of screen 2: the time and the weather in the city, right now. */
@Component({
  selector: 'app-weather-card',
  imports: [WeatherIcon, LiveClock],
  template: `
    <section class="card weather" aria-labelledby="weather-title">
      <h2 id="weather-title" class="sr-only">Weer en tijd in {{ city() }}</h2>
      <div class="top">
        <app-live-clock [timeZone]="timeZone()" />

        @if (current(); as w) {
          <div class="now">
            <app-weather-icon [kind]="w.kind" [size]="84" />
            <p class="temp">{{ round(w.temperature) }}°</p>
          </div>
        } @else if (weather.isLoading()) {
          <div class="now"><span class="skeleton icon-skeleton"></span></div>
        }
      </div>

      <div aria-live="polite">
        @if (current(); as w) {
          <p class="place">
            <span class="pin" aria-hidden="true">📍</span>{{ w.city }}
          </p>
          <p class="label">
            {{ w.label }} <span class="hanzi" lang="zh-Hans">{{ w.hanzi }}</span>
          </p>
          <ul class="details">
            <li><span lang="zh-Hans" aria-hidden="true">体感</span> Voelt als {{ round(w.feelsLike) }}°</li>
            <li><span lang="zh-Hans" aria-hidden="true">湿度</span> Vochtigheid {{ round(w.humidity) }}%</li>
            <li><span lang="zh-Hans" aria-hidden="true">风</span> Wind {{ round(w.windSpeed) }} km/u</li>
          </ul>
        } @else if (weather.isLoading()) {
          <p class="place">Het weer in {{ city() }} ophalen…</p>
        } @else if (weather.error()) {
          <p class="error" role="alert">{{ problem() }}</p>
          <button type="button" class="btn btn-secondary retry" (click)="weather.reload()">
            Opnieuw proberen
          </button>
        }
      </div>
    </section>
  `,
  styles: `
    .weather {
      display: grid;
      gap: 12px;
      background: linear-gradient(160deg, #ffffff 40%, var(--green-soft));
    }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .now { display: grid; justify-items: center; flex: none; }
    .temp { font-size: 44px; font-weight: 300; line-height: 1; margin-top: -4px; }
    .icon-skeleton { display: block; width: 84px; height: 84px; border-radius: 50%; }
    .place { font-weight: 600; }
    .pin { margin-right: 4px; }
    .label { color: var(--text-2); }
    .label .hanzi { margin-left: 4px; color: var(--text); font-size: 18px; }
    .details {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 16px;
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
      color: var(--text-2);
    }
    .details span { color: var(--text); margin-right: 2px; }
    .retry { margin-top: 8px; }
  `,
})
export class WeatherCard {
  private readonly api = inject(ChinaApi);

  readonly city = input.required<string>();

  protected readonly weather = resource({
    params: () => this.city(),
    loader: ({ params, abortSignal }) => this.api.weather(params, abortSignal),
  });

  /** The weather, or undefined while loading or after an error (value() would throw then). */
  protected readonly current = computed(() =>
    this.weather.hasValue() ? this.weather.value() : undefined,
  );
  protected readonly timeZone = computed(() => this.current()?.timezone);
  protected readonly problem = computed(() => errorMessage(this.weather.error()));
  protected readonly round = Math.round;
}
