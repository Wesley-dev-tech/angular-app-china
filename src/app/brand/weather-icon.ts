import { Component, input } from '@angular/core';
import type { WeatherKind } from '../api/china.models';

/** The outline of one cloud in the 64 by 64 box, about x 7.5 to 56 and y 16 to 50. */
const CLOUD = 'M19 50h27a10 10 0 0 0 1.5-19.9A14 14 0 0 0 20.6 27 11.5 11.5 0 0 0 19 50z';
/** Eight sun rays around the centre (32, 32). */
const RAYS =
  'M32 6v6M32 52v6M6 32h6M52 32h6M13.6 13.6l4.2 4.2M46.2 46.2l4.2 4.2M13.6 50.4l4.2-4.2M46.2 17.8l4.2-4.2';

/**
 * An animated weather icon, drawn by hand in SVG and moved with CSS. Every kind of weather has
 * its own loop that plays by itself and is easy to see at a glance: the sun turns its rays,
 * the moon rocks and stars twinkle, clouds drift to and fro, rain falls, snow sways down, fog
 * slides, wind blows and lightning lights up. It sits on a soft rounded tile in the colours of
 * the active theme (accent by day, secondary at night).
 *
 * Every moving part is a group with the class "move". The fixed placement lives on the shape
 * inside it, so the animation only adds a transform or opacity change on top. The shapes are
 * drawn a little smaller where needed, so every movement stays inside the 64 by 64 view box.
 *
 * Every colour is a role token, so the drawing works on light and dark themes alike. Each
 * shape keeps an edge of at least 3:1 against its tile and the card: sun, moon and bolt are
 * --accent with an --accent-ink outline, clouds have a --field-border outline, fog and wind are
 * --text-2, and rain and snow use the water element mixed with --text (darker on light themes,
 * lighter on dark ones).
 *
 * The label next to it carries the meaning, so the drawing is decorative for screen readers.
 * With "reduce motion" on, every part stands still in its resting place.
 */
@Component({
  selector: 'app-weather-icon',
  host: {
    'aria-hidden': 'true',
    '[attr.data-kind]': 'kind()',
    '[style.--size]': 'size() + "px"',
  },
  template: `
    <svg viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      @switch (kind()) {
        @case ('sunny') {
          <g class="move rays-turn"><path class="ray" [attr.d]="rays" /></g>
          <g class="move sun-breathe"><circle cx="32" cy="32" r="12" class="sun" /></g>
        }
        @case ('clear-night') {
          <g class="move moon-rock">
            <path class="moon" d="M38 12a20 20 0 1 0 14 34A17 17 0 0 1 38 12z" />
          </g>
          <g class="move twinkle">
            <path class="star" d="m14 14 1.5 3.5L19 19l-3.5 1.5L14 24l-1.5-3.5L9 19l3.5-1.5z" />
          </g>
          <g class="move twinkle late">
            <path class="star" d="m52 8 1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" />
          </g>
        }
        @case ('partly-cloudy') {
          <g class="small" transform="translate(-0.4 -0.4) scale(.7)">
            <g class="move rays-turn"><path class="ray" [attr.d]="rays" /></g>
            <circle cx="32" cy="32" r="12" class="sun" />
          </g>
          <g class="move cover">
            <path class="cloud small" [attr.d]="cloud" transform="translate(11 8) scale(.8)" />
          </g>
        }
        @case ('partly-cloudy-night') {
          <g class="move moon-rock">
            <path class="moon" d="M30 6a14 14 0 1 0 10 24A12 12 0 0 1 30 6z" />
          </g>
          <g class="move cover">
            <path class="cloud small" [attr.d]="cloud" transform="translate(11 8) scale(.8)" />
          </g>
        }
        @case ('cloudy') {
          <g class="move drift-back">
            <path
              class="cloud back small"
              [attr.d]="cloud"
              transform="translate(6.6 -3.6) scale(.8)"
            />
          </g>
          <g class="move drift">
            <path class="cloud" [attr.d]="cloud" transform="translate(0.25 6)" />
          </g>
        }
        @case ('rain') {
          <g class="move bob">
            <path class="cloud" [attr.d]="cloud" transform="translate(0 -10)" />
          </g>
          <g class="move fall"><path class="drop" d="M22 44l-3 8" /></g>
          <g class="move fall late"><path class="drop" d="M32 44l-3 8" /></g>
          <g class="move fall later"><path class="drop" d="M42 44l-3 8" /></g>
        }
        @case ('snow') {
          <g class="move bob">
            <path class="cloud" [attr.d]="cloud" transform="translate(0 -10)" />
          </g>
          <g class="move flutter"><circle class="flake" cx="22" cy="46" r="2.6" /></g>
          <g class="move flutter late"><circle class="flake" cx="32" cy="46" r="2.6" /></g>
          <g class="move flutter later"><circle class="flake" cx="42" cy="46" r="2.6" /></g>
        }
        @case ('fog') {
          <g class="move bob">
            <path class="cloud back" [attr.d]="cloud" transform="translate(0 -12)" />
          </g>
          <g class="move slide"><path class="mist" d="M12 44h34" /></g>
          <g class="move slide late"><path class="mist" d="M16 51h36" /></g>
          <g class="move slide later"><path class="mist" d="M10 58h30" /></g>
        }
        @case ('wind') {
          <g class="move gust">
            <path class="wind" d="M6 24h30a7 7 0 1 0-7-7" transform="translate(7 7) scale(.8)" />
          </g>
          <g class="move gust late">
            <path
              class="wind"
              d="M6 34h44a7 7 0 1 1-7 7"
              transform="translate(7 7) scale(.8)"
            />
          </g>
          <g class="move gust later">
            <path class="wind" d="M6 44h20" transform="translate(7 7) scale(.8)" />
          </g>
        }
        @case ('storm') {
          <g class="move bob">
            <path class="cloud dark" [attr.d]="cloud" transform="translate(0 -10)" />
          </g>
          <g class="move flash"><path class="bolt" d="M34 38l-8 12h7l-4 11 11-15h-7l4-8z" /></g>
          <g class="move fall"><path class="drop" d="M18 44l-3 8" /></g>
          <g class="move fall late"><path class="drop" d="M46 44l-3 8" /></g>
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
    .wind {
      fill: none;
      stroke: var(--text-2);
      /* Drawn at 0.8, so this shows as 3.5. */
      stroke-width: 4.4;
      stroke-linecap: round;
      stroke-dasharray: 70 30;
    }
    .bolt {
      fill: var(--accent);
      stroke: var(--accent-ink);
      stroke-width: 1.5;
      stroke-linejoin: round;
    }
    /* Shapes drawn smaller keep the same line width on screen. */
    .cloud.small {
      stroke-width: 2.5;
    }
    .small .ray {
      stroke-width: 5;
    }
    .small .sun {
      stroke-width: 2;
    }

    /*
     * Motion. Only transform and opacity change, so the browser can move the parts without
     * layout or paint work. Each group turns and scales around the middle of its own shape.
     * Every loop moves far enough (about 8 to 14 units of the view box) to see within a
     * second or two, with soft ease-in-out turns.
     */
    .move {
      transform-box: fill-box;
      transform-origin: center;
      animation-timing-function: ease-in-out;
      animation-iteration-count: infinite;
    }
    .rays-turn {
      animation-name: rays-turn;
      animation-duration: 11s;
      animation-timing-function: linear;
    }
    .sun-breathe {
      animation-name: sun-breathe;
      animation-duration: 3s;
      animation-direction: alternate;
    }
    .moon-rock {
      animation-name: moon-rock;
      animation-duration: 3.5s;
      animation-direction: alternate;
    }
    .twinkle {
      animation-name: twinkle;
      animation-duration: 2.4s;
    }
    .cover {
      animation-name: cover;
      animation-duration: 4s;
      animation-direction: alternate;
    }
    .drift,
    .drift-back {
      animation-duration: 4s;
      animation-direction: alternate;
    }
    .drift {
      animation-name: drift;
    }
    .drift-back {
      animation-name: drift-back;
    }
    .bob {
      animation-name: bob;
      animation-duration: 3.5s;
      animation-direction: alternate;
    }
    .fall {
      animation-name: fall;
      animation-duration: 1.4s;
      animation-timing-function: ease-in;
    }
    .flutter {
      animation-name: flutter;
      animation-duration: 3.6s;
      animation-timing-function: linear;
    }
    .slide {
      animation-name: slide;
      animation-duration: 3.5s;
      animation-direction: alternate;
    }
    .gust {
      animation-name: gust;
      animation-duration: 3s;
    }
    .flash {
      animation-name: flash;
      animation-duration: 3s;
      animation-timing-function: linear;
    }

    /* Staggered starts, so drops, flakes, stars, fog and gusts never move in step. */
    .fall.late {
      animation-delay: -0.47s;
    }
    .fall.later {
      animation-delay: -0.93s;
    }
    .flutter.late {
      animation-delay: -1.2s;
    }
    .flutter.later {
      animation-delay: -2.4s;
    }
    .twinkle.late {
      animation-delay: -1.2s;
    }
    .slide.late {
      animation-direction: alternate-reverse;
      animation-delay: -1s;
    }
    .slide.later {
      animation-delay: -2s;
    }
    .gust.late {
      animation-delay: -1s;
    }
    .gust.later {
      animation-delay: -2s;
    }

    @keyframes rays-turn {
      to {
        rotate: 360deg;
      }
    }
    @keyframes sun-breathe {
      from {
        scale: 1;
      }
      to {
        scale: 0.86;
      }
    }
    @keyframes moon-rock {
      from {
        rotate: -14deg;
      }
      to {
        rotate: 14deg;
      }
    }
    @keyframes twinkle {
      0%,
      100% {
        opacity: 1;
        scale: 1;
      }
      50% {
        opacity: 0.15;
        scale: 0.5;
      }
    }
    /* The cloud slides over the sun or moon and back. */
    @keyframes cover {
      from {
        translate: 6px 0;
      }
      to {
        translate: -6px 0;
      }
    }
    /* The two clouds of "cloudy" drift past each other in opposite directions. */
    @keyframes drift {
      from {
        translate: -5px 0;
      }
      to {
        translate: 5px 0;
      }
    }
    @keyframes drift-back {
      from {
        translate: 5px 0;
      }
      to {
        translate: -5px 0;
      }
    }
    @keyframes bob {
      from {
        translate: 0 0;
      }
      to {
        translate: 0 -3px;
      }
    }
    /* A drop falls along its own slant (3 across for every 8 down) and fades out. */
    @keyframes fall {
      0% {
        translate: 2.25px -6px;
        opacity: 0;
      }
      20% {
        opacity: 1;
      }
      75% {
        opacity: 1;
      }
      100% {
        translate: -3.75px 10px;
        opacity: 0;
      }
    }
    @keyframes flutter {
      0% {
        translate: 0 -6px;
        opacity: 0;
      }
      15% {
        opacity: 1;
      }
      25% {
        translate: 3px -1.5px;
      }
      50% {
        translate: -3px 3px;
      }
      75% {
        translate: 3px 7.5px;
      }
      85% {
        opacity: 1;
      }
      100% {
        translate: 0 12px;
        opacity: 0;
      }
    }
    @keyframes slide {
      from {
        translate: -5px 0;
        opacity: 0.7;
      }
      to {
        translate: 5px 0;
        opacity: 1;
      }
    }
    /* A gust blows in from the left, moves on and fades, never fully gone. */
    @keyframes gust {
      0% {
        translate: -6px 0;
        opacity: 0.2;
      }
      30%,
      70% {
        opacity: 1;
      }
      100% {
        translate: 6px 0;
        opacity: 0.2;
      }
    }
    /* The bolt rests dim and lights up twice, briefly, once per loop. */
    @keyframes flash {
      0%,
      55% {
        opacity: 0.3;
      }
      60% {
        opacity: 1;
      }
      65% {
        opacity: 0.4;
      }
      70% {
        opacity: 1;
      }
      85%,
      100% {
        opacity: 0.3;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .move {
        animation: none;
      }
    }
  `,
})
export class WeatherIcon {
  readonly kind = input.required<WeatherKind>();
  /** Width and height of the tile in px. */
  readonly size = input(72);

  protected readonly cloud = CLOUD;
  protected readonly rays = RAYS;
}
