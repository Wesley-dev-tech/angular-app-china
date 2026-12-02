import { Component, computed, inject, input, resource } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faDroplet,
  faLocationDot,
  faRotateRight,
  faTemperatureHalf,
  faWind,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import { WeatherIcon } from '../brand/weather-icon';
import { LiveClock } from './live-clock';

/** Dashboard card: the time and the weather in the city, right now. */
@Component({
  selector: 'app-weather-card',
  imports: [WeatherIcon, LiveClock, FaIconComponent],
  template: `
    <section class="card weather" aria-labelledby="weather-title">
      <h2 id="weather-title" class="sr-only">Weer en tijd in {{ city() }}</h2>
      <div class="top">
        <p class="place">
          <fa-icon class="pin" [icon]="faLocationDot" />
          <span>{{ current()?.city ?? city() }}</span>
        </p>
        <app-live-clock class="clock" [timeZone]="timeZone()" />
      </div>

      <div class="body" aria-live="polite">
        @if (current(); as w) {
          <div class="now">
            <div class="reading">
              <p class="temp">{{ round(w.temperature) }}°</p>
              <p class="label">
                {{ w.label }} <span class="hanzi" lang="zh-Hans">{{ w.hanzi }}</span>
              </p>
            </div>
            <app-weather-icon [kind]="w.kind" [size]="104" />
          </div>
          <ul class="stats">
            <li>
              <fa-icon class="stat-icon" [icon]="faTemperatureHalf" />
              <span class="stat-label">Voelt als</span>
              <span class="stat-value">{{ round(w.feelsLike) }}°</span>
            </li>
            <li>
              <fa-icon class="stat-icon" [icon]="faDroplet" />
              <span class="stat-label">Vochtigheid</span>
              <span class="stat-value">{{ round(w.humidity) }}%</span>
            </li>
            <li>
              <fa-icon class="stat-icon" [icon]="faWind" />
              <span class="stat-label">Wind</span>
              <span class="stat-value">{{ round(w.windSpeed) }} km/u</span>
            </li>
          </ul>
        } @else if (weather.isLoading()) {
          <div class="now" aria-hidden="true">
            <div class="reading">
              <span class="skeleton sk-temp"></span>
              <span class="skeleton sk-label"></span>
            </div>
            <span class="skeleton sk-icon"></span>
          </div>
          <p class="loading-text">Het weer in {{ city() }} ophalen…</p>
          <div class="stats" aria-hidden="true">
            <span class="skeleton sk-stat"></span>
            <span class="skeleton sk-stat"></span>
            <span class="skeleton sk-stat"></span>
          </div>
        } @else if (weather.error()) {
          <p class="error" role="alert">{{ problem() }}</p>
          <button type="button" class="btn btn-secondary retry" (click)="weather.reload()">
            <fa-icon [icon]="faRotateRight" />
            Opnieuw proberen
          </button>
        }
      </div>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
    }
    .weather {
      display: grid;
      align-content: start;
      gap: 20px;
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8px 16px;
    }
    .place {
      display: flex;
      align-items: baseline;
      gap: 8px;
      min-width: 0;
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .pin {
      flex: none;
      color: var(--primary-ink);
    }
    .clock {
      min-width: 0;
    }
    .body {
      display: grid;
      gap: 20px;
    }
    .now {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .reading {
      display: grid;
      gap: 8px;
      min-width: 0;
    }
    .temp {
      font-family: var(--font-display);
      font-size: clamp(3.25rem, 2.6rem + 2.4vw, 4.25rem);
      font-weight: 700;
      line-height: 0.95;
      letter-spacing: -0.04em;
      font-variant-numeric: tabular-nums;
    }
    .label {
      color: var(--text-2);
      font-weight: 600;
    }
    .label .hanzi {
      margin-left: 4px;
      color: var(--text);
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5rem), 1fr));
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .stats li {
      display: grid;
      gap: 2px;
      min-width: 0;
      padding: 12px 14px;
      border-radius: var(--radius);
      background: var(--surface-2);
    }
    .stat-icon {
      color: var(--accent-ink);
      margin-bottom: 4px;
    }
    .stat-label {
      color: var(--text-2);
      font-size: 0.8125rem;
      overflow-wrap: anywhere;
    }
    .stat-value {
      font-weight: 700;
      font-size: 1.0625rem;
      font-variant-numeric: tabular-nums;
    }
    .loading-text {
      color: var(--text-2);
      font-weight: 600;
    }
    .skeleton {
      display: block;
    }
    .sk-temp {
      width: 120px;
      height: 60px;
    }
    .sk-label {
      width: 140px;
      max-width: 100%;
      height: 16px;
    }
    .sk-icon {
      width: 104px;
      height: 104px;
      border-radius: 29px;
    }
    .sk-stat {
      height: 76px;
      border-radius: var(--radius);
    }
    .retry {
      justify-self: start;
      gap: 8px;
    }
  `,
})
export class WeatherCard {
  private readonly api = inject(ChinaApi);

  readonly city = input.required<string>();

  protected readonly faLocationDot = faLocationDot;
  protected readonly faTemperatureHalf = faTemperatureHalf;
  protected readonly faDroplet = faDroplet;
  protected readonly faWind = faWind;
  protected readonly faRotateRight = faRotateRight;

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
