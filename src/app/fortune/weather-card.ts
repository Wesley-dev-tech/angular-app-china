import { Component, computed, inject, input, resource } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faDroplet,
  faGauge,
  faLocationDot,
  faRotateRight,
  faSatelliteDish,
  faTemperatureHalf,
  faTemperatureLow,
  faWind,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import { WeatherIcon } from '../brand/weather-icon';
import { LiveClock } from './live-clock';

/**
 * The dew point in degrees Celsius (Magnus formula): the temperature at which the air would be
 * saturated. Close to the temperature means damp air: fog or dew.
 */
export function dewPoint(temperature: number, humidity: number): number {
  const a = 17.62;
  const b = 243.12;
  const rh = Math.min(Math.max(humidity, 1), 100) / 100;
  const gamma = Math.log(rh) + (a * temperature) / (b + temperature);
  return (b * gamma) / (a - gamma);
}

/** The lowest wind speed in km/h of Beaufort force 1 to 12. */
const BEAUFORT_FROM = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
const BEAUFORT_NAMES = [
  'windstil',
  'zwak',
  'zwak',
  'matig',
  'matig',
  'vrij krachtig',
  'krachtig',
  'hard',
  'stormachtig',
  'storm',
  'zware storm',
  'zeer zware storm',
  'orkaan',
];

/** The wind force on the Beaufort scale (0 to 12) for a speed in km/h, with its Dutch name. */
export function beaufort(windSpeed: number): { force: number; name: string } {
  const force = BEAUFORT_FROM.filter((from) => windSpeed >= from).length;
  return { force, name: BEAUFORT_NAMES[force] ?? '' };
}

/** Dashboard card: the time and the weather in the city, right now. */
@Component({
  selector: 'app-weather-card',
  imports: [WeatherIcon, LiveClock, FaIconComponent],
  template: `
    <section class="card weather" aria-labelledby="weather-title">
      <h2 id="weather-title" class="card-label">
        Weer en tijd<span class="sr-only"> in {{ city() }}</span>
      </h2>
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
            <app-weather-icon [kind]="w.kind" [size]="64" />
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
              <fa-icon class="stat-icon" [icon]="faTemperatureLow" />
              <span class="stat-label">Dauwpunt</span>
              <span class="stat-value">{{ round(dew()) }}°</span>
            </li>
            <li>
              <fa-icon class="stat-icon" [icon]="faWind" />
              <span class="stat-label">Wind</span>
              <span class="stat-value">{{ round(w.windSpeed) }} km/u</span>
            </li>
            <li>
              <fa-icon class="stat-icon" [icon]="faGauge" />
              <span class="stat-label">Windkracht</span>
              <span class="stat-value">{{ wind().force }} Bft, {{ wind().name }}</span>
            </li>
            <li>
              <fa-icon class="stat-icon" [icon]="faSatelliteDish" />
              <span class="stat-label">Gemeten om</span>
              <time class="stat-value" [attr.datetime]="w.observedAt">{{ measuredAt() }}</time>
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
          <p class="loading-text">Het weer in {{ city() }} wordt opgehaald</p>
          <div class="stats" aria-hidden="true">
            @for (stat of [1, 2, 3, 4, 5, 6]; track stat) {
              <span class="skeleton sk-stat"></span>
            }
          </div>
        } @else if (weather.error()) {
          <p class="error" role="alert">{{ problem() }}</p>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary" (click)="weather.reload()">
              <fa-icon [icon]="faRotateRight" />
              Opnieuw proberen
            </button>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    /* The card is as wide as its grid cell: a third on desktop, the full row on tablets. */
    :host {
      display: grid;
      min-width: 0;
      container-type: inline-size;
    }
    /* A flex column (from .card). When the row is taller than the content, the four reading
       tiles grow (filled tiles, no empty band). */
    .weather {
      gap: 16px;
      height: 100%;
    }
    .card-label {
      margin: 0;
      font-family: var(--font);
      line-height: 1.6;
    }
    .top {
      display: grid;
      align-content: start;
      gap: 6px;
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
      display: flex;
      flex: 1 1 auto;
      flex-direction: column;
      gap: 16px;
    }
    .now {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px 16px;
    }
    .reading {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .temp {
      font-family: var(--font-display);
      font-size: clamp(2.5rem, 2.2rem + 1vw, 3rem);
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
      flex: 1 0 auto;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-rows: 1fr;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* A reading: the icon (as big as its label) and the label on one line, the value below. */
    .stats li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-content: center;
      align-items: center;
      gap: 2px 6px;
      min-width: 0;
      padding: 10px 12px;
      border-radius: var(--radius);
      background: var(--surface-2);
    }
    .stat-icon {
      color: var(--accent-ink);
      font-size: 0.8125rem;
    }
    .stat-value {
      grid-column: 1 / -1;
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
    /* A narrow card (a third of a small desktop, or a small phone): one reading per row, icon,
       label and value on one line, so the two-column tiles do not wrap into tall boxes. */
    @container (max-width: 22rem) {
      .stats {
        grid-template-columns: minmax(0, 1fr);
      }
      .stats li {
        grid-template-columns: auto minmax(0, 1fr) auto;
        column-gap: 10px;
      }
      .stat-value {
        grid-column: auto;
        text-align: right;
      }
    }
    /* Wide (the full row on tablets): place and clock on the left, the readings on the right. */
    @container (min-width: 44rem) {
      .weather {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
        align-content: start;
        gap: 16px 24px;
      }
      .card-label {
        grid-column: 1 / -1;
      }
      .body {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        align-items: stretch;
        gap: 16px 24px;
      }
      .body > .loading-text,
      .body > .error,
      .body > .card-actions {
        grid-column: 1 / -1;
      }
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
      height: 56px;
    }
    .sk-label {
      width: 140px;
      max-width: 100%;
      height: 16px;
    }
    .sk-icon {
      width: 64px;
      height: 64px;
      border-radius: 25px;
    }
    .sk-stat {
      min-height: 76px;
      border-radius: var(--radius);
    }
    .card-actions {
      padding-top: 0;
    }
    .card-actions .btn {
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
  protected readonly faSatelliteDish = faSatelliteDish;
  protected readonly faTemperatureLow = faTemperatureLow;
  protected readonly faGauge = faGauge;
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

  /** Derived from the reading: the dew point and the wind force on the Beaufort scale. */
  protected readonly dew = computed(() => {
    const w = this.current();
    return w ? dewPoint(w.temperature, w.humidity) : 0;
  });
  protected readonly wind = computed(() => beaufort(this.current()?.windSpeed ?? 0));

  /** When the weather service measured it, as a time in the city ("13:00"). */
  protected readonly measuredAt = computed(() => {
    const w = this.current();
    if (!w) return '';
    const at = new Date(w.observedAt);
    try {
      return new Intl.DateTimeFormat('nl-BE', { timeStyle: 'short', timeZone: w.timezone }).format(
        at,
      );
    } catch {
      // A time zone this browser does not know: the browser's own.
      return new Intl.DateTimeFormat('nl-BE', { timeStyle: 'short' }).format(at);
    }
  });
}
