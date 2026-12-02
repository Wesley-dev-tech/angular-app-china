import { Component, computed, inject, input, resource } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faDroplet,
  faGauge,
  faLocationDot,
  faRotateRight,
  faTemperatureArrowUp,
  faTemperatureHalf,
  faTemperatureLow,
  faWind,
} from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { Weather } from '../api/china.models';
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
              <fa-icon class="stat-icon" [icon]="faTemperatureArrowUp" />
              <span class="stat-label">Vandaag</span>
              <span class="stat-value range">
                <span class="range-part" aria-hidden="true">
                  <span class="range-tag">min.</span> {{ today().min }}°
                </span>
                <span class="range-part" aria-hidden="true">
                  <span class="range-tag">max.</span> {{ today().max }}°
                </span>
                <span class="sr-only">
                  minimum {{ today().min }} graden, maximum {{ today().max }} graden
                </span>
              </span>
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
    /* Today: "min. 4°" and "max. 11°" side by side, each on one line; in a slim tile the two
       parts go under each other instead of breaking. */
    .range {
      display: flex;
      flex-wrap: wrap;
      gap: 0 10px;
    }
    .range-part {
      white-space: nowrap;
    }
    .range-tag {
      color: var(--text-2);
      font-size: 0.8125rem;
      font-weight: 600;
    }
    /* A narrow card (a third of a small desktop, or a small phone): still two columns, with
       slimmer tiles so every label stays on one line. */
    @container (max-width: 22rem) {
      .stats li {
        padding: 8px 10px;
        column-gap: 5px;
      }
      .stat-label {
        font-size: 0.75rem;
      }
      .stat-icon {
        font-size: 0.75rem;
      }
      .stat-value {
        font-size: 1rem;
      }
    }
    /* The smallest phones: the icon above its label, so a long label never breaks. */
    @container (max-width: 17rem) {
      .stats li {
        grid-template-columns: minmax(0, 1fr);
        padding: 8px;
      }
      .stat-value {
        font-size: 0.9375rem;
      }
    }
    /* Wide (the full row on tablets): place, clock and temperature on the left, the six
       readings on the right, so the tiles keep the width they have on a desktop. The body
       steps aside (display: contents) so its parts sit in the card grid. */
    @container (min-width: 44rem) {
      .weather {
        display: grid;
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
        grid-template-rows: auto auto 1fr;
        grid-template-areas:
          'label label'
          'top stats'
          'now stats';
        gap: 16px 24px;
      }
      .card-label {
        grid-area: label;
      }
      .top {
        grid-area: top;
      }
      .body {
        display: contents;
      }
      .now {
        grid-area: now;
        align-self: end;
      }
      .stats {
        grid-area: stats;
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
  protected readonly faTemperatureArrowUp = faTemperatureArrowUp;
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

  /** The lowest and highest temperature of today, in whole degrees. */
  protected readonly today = computed(() => {
    const w = this.current();
    return w ? todayRange(w) : { min: 0, max: 0 };
  });
}

/**
 * The lowest and highest temperature of today in whole degrees. The range always holds the
 * temperature right now; an older cached answer without day values gives just that reading.
 */
export function todayRange(weather: Pick<Weather, 'temperature' | 'todayMin' | 'todayMax'>): {
  min: number;
  max: number;
} {
  const { temperature, todayMin = temperature, todayMax = temperature } = weather;
  return {
    min: Math.round(Math.min(todayMin, temperature)),
    max: Math.round(Math.max(todayMax, temperature)),
  };
}
