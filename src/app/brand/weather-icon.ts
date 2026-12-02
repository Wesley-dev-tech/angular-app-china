import { Component, input } from '@angular/core';
import type { WeatherKind } from '../api/china.models';

/**
 * An animated weather icon, drawn by hand in SVG and moved with CSS: the sun turns, clouds
 * drift, rain falls, snow sways, fog slides, wind blows and lightning flashes. It sits on a soft
 * rounded tile in the colours of the active theme (accent by day, secondary at night).
 *
 * Every colour is a role token, so the drawing works on light and dark themes alike. Each
 * shape keeps an edge of at least 3:1 against its tile and the card: sun, moon and bolt are
 * --accent with an --accent-ink outline, clouds have a --field-border outline, fog and wind are
 * --text-2, and rain and snow use the water element mixed with --text (darker on light themes,
 * lighter on dark ones).
 *
 * The label next to it carries the meaning, so the drawing is decorative for screen readers.
 * With "reduce motion" on, it stands still (styles.css).
 */
@Component({
  selector: 'app-weather-icon',
  host: {
    'aria-hidden': 'true',
    '[attr.data-kind]': 'kind()',
    '[style.--size]': 'size() + "px"',
  },
  template: `
    <svg viewBox="0 0 64 64" focusable="false">
      <defs>
        <path
          id="wi-cloud"
          d="M19 50h27a10 10 0 0 0 1.5-19.9A14 14 0 0 0 20.6 27 11.5 11.5 0 0 0 19 50z"
        />
        <path
          id="wi-rays"
          d="M32 6v6M32 52v6M6 32h6M52 32h6M13.6 13.6l4.2 4.2M46.2 46.2l4.2 4.2M13.6 50.4l4.2-4.2M46.2 17.8l4.2-4.2"
        />
      </defs>

      @switch (kind()) {
        @case ('sunny') {
          <g class="spin"><use href="#wi-rays" class="ray" /></g>
          <circle cx="32" cy="32" r="12" class="sun" />
        }
        @case ('clear-night') {
          <path class="moon" d="M38 12a20 20 0 1 0 14 34A17 17 0 0 1 38 12z" />
          <path
            class="star twinkle"
            d="m14 14 1.5 3.5L19 19l-3.5 1.5L14 24l-1.5-3.5L9 19l3.5-1.5z"
          />
          <path class="star twinkle late" d="m52 8 1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" />
        }
        @case ('partly-cloudy') {
          <g transform="translate(-8 -8) scale(.8)">
            <g class="spin"><use href="#wi-rays" class="ray" /></g>
            <circle cx="32" cy="32" r="12" class="sun" />
          </g>
          <use href="#wi-cloud" class="cloud drift" transform="translate(4 2)" />
        }
        @case ('partly-cloudy-night') {
          <path class="moon" d="M30 6a14 14 0 1 0 10 24A12 12 0 0 1 30 6z" />
          <use href="#wi-cloud" class="cloud drift" transform="translate(4 2)" />
        }
        @case ('cloudy') {
          <use
            href="#wi-cloud"
            class="cloud back drift-slow"
            transform="translate(-8 -10) scale(.9)"
          />
          <use href="#wi-cloud" class="cloud drift" transform="translate(4 2)" />
        }
        @case ('rain') {
          <use href="#wi-cloud" class="cloud" transform="translate(0 -8)" />
          <path class="drop" d="M22 48l-3 8" />
          <path class="drop late" d="M32 48l-3 8" />
          <path class="drop later" d="M42 48l-3 8" />
        }
        @case ('snow') {
          <use href="#wi-cloud" class="cloud" transform="translate(0 -8)" />
          <circle class="flake" cx="22" cy="50" r="2.6" />
          <circle class="flake late" cx="32" cy="50" r="2.6" />
          <circle class="flake later" cx="42" cy="50" r="2.6" />
        }
        @case ('fog') {
          <use href="#wi-cloud" class="cloud back" transform="translate(0 -12)" />
          <path class="mist" d="M10 44h36" />
          <path class="mist late" d="M18 51h38" />
          <path class="mist" d="M8 58h30" />
        }
        @case ('wind') {
          <path class="gust" d="M6 24h30a7 7 0 1 0-7-7" />
          <path class="gust late" d="M6 34h44a7 7 0 1 1-7 7" />
          <path class="gust later" d="M6 44h20" />
        }
        @case ('storm') {
          <use href="#wi-cloud" class="cloud dark" transform="translate(0 -10)" />
          <path class="bolt" d="M34 38l-8 12h7l-4 11 11-15h-7l4-8z" />
          <path class="drop" d="M18 46l-3 8" />
          <path class="drop late" d="M46 46l-3 8" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      --tile: var(--surface-2);
      /* Rain and snow: the water element, pulled towards the text colour of the theme. */
      --sky-water: color-mix(in srgb, var(--el-water), var(--text) 35%);
      display: inline-grid;
      place-items: center;
      flex: none;
      width: var(--size);
      height: var(--size);
      border-radius: calc(var(--size) * 0.28);
      background: var(--tile);
    }
    :host([data-kind='sunny']),
    :host([data-kind='partly-cloudy']) {
      --tile: var(--accent-soft);
    }
    :host([data-kind='clear-night']),
    :host([data-kind='partly-cloudy-night']) {
      --tile: var(--secondary-soft);
    }

    svg {
      width: 72%;
      height: 72%;
      overflow: visible;
    }

    .sun,
    .moon {
      fill: var(--accent);
      stroke: var(--accent-ink);
      stroke-width: 1.5;
    }
    .ray {
      fill: none;
      stroke: var(--accent-ink);
      stroke-width: 3.5;
      stroke-linecap: round;
    }
    .star {
      fill: var(--accent-ink);
    }
    .cloud {
      fill: var(--surface);
      stroke: var(--field-border);
      stroke-width: 2;
    }
    .cloud.back {
      fill: var(--surface-2);
    }
    .cloud.dark {
      fill: var(--field-border);
      stroke: var(--text-2);
    }
    .drop {
      stroke: var(--sky-water);
      stroke-width: 3;
      stroke-linecap: round;
    }
    .flake {
      fill: var(--surface);
      stroke: var(--sky-water);
      stroke-width: 1.5;
    }
    .mist {
      stroke: var(--text-2);
      stroke-width: 4;
      stroke-linecap: round;
    }
    .gust {
      fill: none;
      stroke: var(--text-2);
      stroke-width: 3.5;
      stroke-linecap: round;
      stroke-dasharray: 70 30;
    }
    .bolt {
      fill: var(--accent);
      stroke: var(--accent-ink);
      stroke-width: 1.5;
      stroke-linejoin: round;
    }

    .spin,
    .drift,
    .drift-slow,
    .twinkle,
    .drop,
    .flake,
    .mist,
    .gust,
    .bolt {
      transform-box: fill-box;
      transform-origin: center;
    }
    .spin {
      animation: spin 12s linear infinite;
    }
    .drift {
      animation: drift 5s ease-in-out infinite alternate;
    }
    .drift-slow {
      animation: drift 8s ease-in-out infinite alternate-reverse;
    }
    .twinkle {
      animation: twinkle 2.4s ease-in-out infinite;
    }
    .drop {
      animation: fall 1s linear infinite;
    }
    .flake {
      animation: snow 3s linear infinite;
    }
    .mist {
      animation: slide 4s ease-in-out infinite alternate;
    }
    .gust {
      animation: gust 2.2s linear infinite;
    }
    .bolt {
      animation: flash 3s steps(1) infinite;
    }
    .late {
      animation-delay: -0.4s;
    }
    .later {
      animation-delay: -0.8s;
    }
    .flake.late {
      animation-delay: -1s;
    }
    .flake.later {
      animation-delay: -2s;
    }
    .twinkle.late {
      animation-delay: -1.2s;
    }
    .mist.late {
      animation-delay: -2s;
    }

    @keyframes spin {
      to {
        rotate: 360deg;
      }
    }
    @keyframes drift {
      from {
        translate: -2px 0;
      }
      to {
        translate: 3px 0;
      }
    }
    @keyframes twinkle {
      50% {
        opacity: 0.25;
        scale: 0.7;
      }
    }
    @keyframes fall {
      from {
        translate: 0 -6px;
        opacity: 0;
      }
      30% {
        opacity: 1;
      }
      to {
        translate: -2px 8px;
        opacity: 0;
      }
    }
    @keyframes snow {
      from {
        translate: 0 -6px;
        opacity: 0;
      }
      30% {
        opacity: 1;
      }
      50% {
        translate: 2px 2px;
      }
      to {
        translate: -2px 10px;
        opacity: 0;
      }
    }
    @keyframes slide {
      from {
        translate: -4px 0;
      }
      to {
        translate: 4px 0;
      }
    }
    @keyframes gust {
      to {
        stroke-dashoffset: -100;
      }
    }
    @keyframes flash {
      0%,
      100% {
        opacity: 1;
      }
      8% {
        opacity: 0.2;
      }
      12% {
        opacity: 1;
      }
      16% {
        opacity: 0.3;
      }
    }
  `,
})
export class WeatherIcon {
  readonly kind = input.required<WeatherKind>();
  /** Width and height of the tile in px. */
  readonly size = input(72);
}
