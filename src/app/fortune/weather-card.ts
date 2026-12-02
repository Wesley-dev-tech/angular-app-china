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

/** Top of screen 2: the time and the weather in the city, right now. */
@Component({
  selector: 'app-weather-card',
  imports: [WeatherIcon, LiveClock, FaIconComponent],
  template: `
    <section class="card weather" aria-labelledby="weather-title">
      <h2 id="weather-title" class="sr-only">Weer en tijd in {{ city() }}</h2>
      <div class="top">
        <app-live-clock [timeZone]="timeZone()" />

        @if (current(); as w) {
          <div class="now">
            <app-weather-icon [kind]="w.kind" [size]="72" />
            <p class="temp">{{ round(w.temperature) }}°</p>
          </div>
        } @else if (weather.isLoading()) {
          <div class="now"><span class="skeleton icon-skeleton"></span></div>
        }
      </div>

      <div class="body" aria-live="polite">
        @if (current(); as w) {
          <div class="where">
            <p class="place">
              <fa-icon class="pin" [icon]="faLocationDot" />{{ w.city }}
            </p>
            <p class="label">
              {{ w.label }} <span class="hanzi" lang="zh-Hans">{{ w.hanzi }}</span>
            </p>
          </div>
          <ul class="details">
            <li>
              <fa-icon [icon]="faTemperatureHalf" />
              <span lang="zh-Hans" aria-hidden="true">体感</span> Voelt als {{ round(w.feelsLike) }}°
            </li>
            <li>
              <fa-icon [icon]="faDroplet" />
              <span lang="zh-Hans" aria-hidden="true">湿度</span> Vochtigheid {{ round(w.humidity) }}%
            </li>
            <li>
              <fa-icon [icon]="faWind" />
              <span lang="zh-Hans" aria-hidden="true">风</span> Wind {{ round(w.windSpeed) }} km/u
            </li>
          </ul>
        } @else if (weather.isLoading()) {
          <p class="place">Het weer in {{ city() }} ophalen…</p>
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
    .weather {
      position: relative;
      display: grid;
      gap: 16px;
      overflow: hidden;
    }
    /* A thin lacquer-and-gold band on top: the house style, without noise. */
    .weather::before {
      content: '';
      position: absolute;
      inset: 0 0 auto;
      height: 4px;
      background: linear-gradient(90deg, var(--red) 0 70%, var(--gold) 70%);
    }
    .top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .now { display: grid; justify-items: center; gap: 8px; flex: none; }
    .temp {
      font-family: var(--font-display);
      font-size: 2.5rem;
      font-weight: 700;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .icon-skeleton { display: block; width: 72px; height: 72px; border-radius: 20px; }
    .body {
      display: grid;
      gap: 16px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
    }
    .where { display: grid; gap: 4px; }
    .place { display: flex; align-items: center; gap: 8px; font-weight: 700; }
    .pin { color: var(--red); }
    .label { color: var(--ink-2); }
    .label .hanzi { margin-left: 4px; color: var(--ink); font-size: 1.125rem; }
    .details {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 0.875rem;
      color: var(--ink-2);
    }
    .details li {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 32px;
      padding: 4px 12px;
      border-radius: var(--radius-pill);
      background: var(--surface-2);
    }
    .details fa-icon { color: var(--red); }
    .details span { color: var(--ink); }
    .retry { justify-self: start; gap: 8px; }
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
