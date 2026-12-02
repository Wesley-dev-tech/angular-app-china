import { Component, input } from '@angular/core';
import type { WeatherKind } from '../api/china.models';

/**
 * An animated weather icon: sun, moon, clouds, rain, snow, fog, wind or a storm, drawn in SVG
 * and moved with CSS. The label next to it carries the meaning, so the drawing itself is
 * decorative for screen readers. With "reduce motion" on, it stands still (styles.css).
 */
@Component({
  selector: 'app-weather-icon',
  host: { 'aria-hidden': 'true', '[style.--size]': 'size() + "px"' },
  template: `
    <svg viewBox="0 0 64 64" focusable="false">
      <defs>
        <path id="cloud" d="M19 50h27a10 10 0 0 0 1.5-19.9A14 14 0 0 0 20.6 27 11.5 11.5 0 0 0 19 50z" />
        <g id="rays">
          <path d="M32 6v6M32 52v6M6 32h6M52 32h6M13.6 13.6l4.2 4.2M46.2 46.2l4.2 4.2M13.6 50.4l4.2-4.2M46.2 17.8l4.2-4.2" />
        </g>
      </defs>

      @switch (kind()) {
        @case ('sunny') {
          <g class="spin"><use href="#rays" class="ray" /></g>
          <circle cx="32" cy="32" r="12" class="sun" />
        }
        @case ('clear-night') {
          <path class="moon" d="M38 12a20 20 0 1 0 14 34A17 17 0 0 1 38 12z" />
          <path class="star twinkle" d="m14 14 1.5 3.5L19 19l-3.5 1.5L14 24l-1.5-3.5L9 19l3.5-1.5z" />
          <path class="star twinkle late" d="m52 8 1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" />
        }
        @case ('partly-cloudy') {
          <g transform="translate(-8 -8) scale(.8)" class="small-sun">
            <g class="spin"><use href="#rays" class="ray" /></g>
            <circle cx="32" cy="32" r="12" class="sun" />
          </g>
          <use href="#cloud" class="cloud drift" transform="translate(4 2)" />
        }
        @case ('partly-cloudy-night') {
          <path class="moon" d="M30 6a14 14 0 1 0 10 24A12 12 0 0 1 30 6z" />
          <use href="#cloud" class="cloud drift" transform="translate(4 2)" />
        }
        @case ('cloudy') {
          <use href="#cloud" class="cloud back drift-slow" transform="translate(-8 -10) scale(.9)" />
          <use href="#cloud" class="cloud drift" transform="translate(4 2)" />
        }
        @case ('rain') {
          <use href="#cloud" class="cloud grey" transform="translate(0 -8)" />
          <g class="drops">
            <path class="drop" d="M22 48l-3 8" />
            <path class="drop late" d="M32 48l-3 8" />
            <path class="drop later" d="M42 48l-3 8" />
          </g>
        }
        @case ('snow') {
          <use href="#cloud" class="cloud" transform="translate(0 -8)" />
          <circle class="flake" cx="22" cy="50" r="2.4" />
          <circle class="flake late" cx="32" cy="50" r="2.4" />
          <circle class="flake later" cx="42" cy="50" r="2.4" />
        }
        @case ('fog') {
          <use href="#cloud" class="cloud back" transform="translate(0 -12)" />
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
          <use href="#cloud" class="cloud dark" transform="translate(0 -10)" />
          <path class="bolt" d="M34 38l-8 12h7l-4 11 11-15h-7l4-8z" />
          <path class="drop" d="M18 46l-3 8" />
          <path class="drop late" d="M46 46l-3 8" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: var(--size);
      height: var(--size);
    }
    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .sun { fill: #f5a623; }
    .ray { fill: none; stroke: #f5a623; stroke-width: 3.5; stroke-linecap: round; }
    .moon { fill: #f6d365; }
    .star { fill: #f6d365; }
    .cloud { fill: #fff; stroke: #b8c2cc; stroke-width: 2; }
    .cloud.back { fill: #e3e8ee; }
    .cloud.grey { fill: #d5dce3; }
    .cloud.dark { fill: #8a96a3; stroke: #6b7682; }
    .drop { stroke: #2f80ed; stroke-width: 3; stroke-linecap: round; }
    .flake { fill: #8ab4f8; }
    .mist { stroke: #a0a9b3; stroke-width: 4; stroke-linecap: round; }
    .gust { fill: none; stroke: #7f8c99; stroke-width: 3.5; stroke-linecap: round; stroke-dasharray: 70 30; }
    .bolt { fill: #f5b70a; stroke: #c98a00; stroke-width: 1; stroke-linejoin: round; }

    .spin, .drift, .drift-slow, .twinkle, .drop, .flake, .mist, .gust, .bolt {
      transform-box: fill-box;
      transform-origin: center;
    }
    .spin { animation: spin 12s linear infinite; }
    .drift { animation: drift 5s ease-in-out infinite alternate; }
    .drift-slow { animation: drift 8s ease-in-out infinite alternate-reverse; }
    .twinkle { animation: twinkle 2.4s ease-in-out infinite; }
    .drop { animation: fall 1s linear infinite; }
    .flake { animation: snow 3s linear infinite; }
    .mist { animation: slide 4s ease-in-out infinite alternate; }
    .gust { animation: gust 2.2s linear infinite; }
    .bolt { animation: flash 3s steps(1) infinite; }
    .late { animation-delay: -0.4s; }
    .later { animation-delay: -0.8s; }
    .flake.late { animation-delay: -1s; }
    .flake.later { animation-delay: -2s; }
    .twinkle.late { animation-delay: -1.2s; }
    .mist.late { animation-delay: -2s; }

    @keyframes spin { to { rotate: 360deg; } }
    @keyframes drift { from { translate: -2px 0; } to { translate: 3px 0; } }
    @keyframes twinkle { 50% { opacity: 0.25; scale: 0.7; } }
    @keyframes fall {
      from { translate: 0 -6px; opacity: 0; }
      30% { opacity: 1; }
      to { translate: -2px 8px; opacity: 0; }
    }
    @keyframes snow {
      from { translate: 0 -6px; opacity: 0; }
      30% { opacity: 1; }
      50% { translate: 2px 2px; }
      to { translate: -2px 10px; opacity: 0; }
    }
    @keyframes slide { from { translate: -4px 0; } to { translate: 4px 0; } }
    @keyframes gust { to { stroke-dashoffset: -100; } }
    @keyframes flash {
      0%, 100% { opacity: 1; }
      8% { opacity: 0.2; }
      12% { opacity: 1; }
      16% { opacity: 0.3; }
    }
  `,
})
export class WeatherIcon {
  readonly kind = input.required<WeatherKind>();
  /** Width and height in px. */
  readonly size = input(88);
}
