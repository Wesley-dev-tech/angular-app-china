import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faCloud,
  faCloudBolt,
  faCloudMoon,
  faCloudShowersHeavy,
  faCloudSun,
  faMoon,
  faSmog,
  faSnowflake,
  faSun,
  faWind,
} from '@fortawesome/free-solid-svg-icons';
import type { WeatherKind } from '../api/china.models';

/** The Font Awesome icon for every kind of weather. */
const ICONS: Record<WeatherKind, IconDefinition> = {
  sunny: faSun,
  'clear-night': faMoon,
  'partly-cloudy': faCloudSun,
  'partly-cloudy-night': faCloudMoon,
  cloudy: faCloud,
  rain: faCloudShowersHeavy,
  snow: faSnowflake,
  fog: faSmog,
  wind: faWind,
  storm: faCloudBolt,
};

/**
 * A weather icon (Font Awesome) on a soft rounded tile, coloured with the house-style tokens.
 * The label next to it carries the meaning, so the icon is decorative for screen readers.
 * It moves a little (the sun turns, clouds float); with "reduce motion" on it stands still
 * (styles.css).
 *
 * Contrast (graphics, 3:1): gold has too little contrast on a light tile, so gold shapes get a
 * thin --gold-ink outline; at night the tile is dark ink with a gold moon (8:1).
 */
@Component({
  selector: 'app-weather-icon',
  imports: [FaIconComponent],
  host: {
    'aria-hidden': 'true',
    '[attr.data-kind]': 'kind()',
    '[style.--size]': 'size() + "px"',
  },
  template: `<fa-icon class="glyph" [icon]="icon()" />`,
  styles: `
    :host {
      --tile: var(--surface-2);
      --tone: var(--ink-2);
      --outline: transparent;
      display: inline-grid;
      place-items: center;
      width: var(--size);
      height: var(--size);
      border-radius: calc(var(--size) * 0.28);
      background: var(--tile);
      color: var(--tone);
    }
    .glyph {
      display: block;
      font-size: calc(var(--size) * 0.5);
      line-height: 1;
      /* Inherited by the icon's <path>: a crisp outline under the fill. */
      stroke: var(--outline);
      stroke-width: 28px;
      stroke-linejoin: round;
      paint-order: stroke;
      animation: float 4s var(--ease) infinite alternate;
    }

    :host([data-kind='sunny']) { --tile: var(--gold-soft); --tone: var(--gold); --outline: var(--gold-ink); }
    :host([data-kind='sunny']) .glyph { animation: spin 24s linear infinite; }
    :host([data-kind='partly-cloudy']) { --tile: var(--gold-soft); --tone: var(--gold); --outline: var(--gold-ink); }
    :host([data-kind='clear-night']),
    :host([data-kind='partly-cloudy-night']) { --tile: var(--ink); --tone: var(--gold); }
    :host([data-kind='cloudy']) { --tone: var(--el-metal); }
    :host([data-kind='rain']),
    :host([data-kind='snow']) { --tone: var(--el-water); }
    :host([data-kind='fog']) { --tone: var(--ink-2); }
    :host([data-kind='wind']) { --tile: var(--jade-soft); --tone: var(--jade); }
    :host([data-kind='storm']) { --tone: var(--ink-2); }

    @keyframes float { from { translate: 0 -2px; } to { translate: 0 2px; } }
    @keyframes spin { to { rotate: 360deg; } }
  `,
})
export class WeatherIcon {
  readonly kind = input.required<WeatherKind>();
  /** Width and height in px. */
  readonly size = input(88);

  protected readonly icon = computed(() => ICONS[this.kind()]);
}
