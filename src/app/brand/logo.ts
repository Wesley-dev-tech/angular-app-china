import { Component, input, signal } from '@angular/core';
import { BRAND } from './brand';

/**
 * The logo: a seal (印章) with the character 吉 ("luck") in even seal-script strokes (士 above
 * 口), and the wordmark. The mark is inline SVG, not an image file, so it takes the colours of
 * the chosen theme: the seal in --primary, the rim in --accent, the character in --on-primary.
 * The static files in public/ (favicon, brand/jiri-mark.svg) use the house style colours.
 *
 * Pointing at the logo (a mouse over it, a finger on it) stamps the seal: it presses down at a
 * slant and springs back while the rim and 吉 are drawn again, stroke by stroke. A stamp always
 * plays to the end; with "reduce motion" the logo stays still.
 */
@Component({
  selector: 'app-logo',
  host: {
    '[class.stamping]': 'stamping()',
    '(pointerenter)': 'stamp()',
    '(pointerdown)': 'stamp()',
    '(animationend)': 'stamped($event)',
  },
  template: `
    <svg
      class="mark"
      viewBox="0 0 64 64"
      [attr.width]="size()"
      [attr.height]="size()"
      aria-hidden="true"
      focusable="false"
    >
      <rect class="seal" x="2" y="2" width="60" height="60" rx="16" />
      <rect class="rim" x="8" y="8" width="48" height="48" rx="10" pathLength="1" />
      <g class="ji">
        <path d="M18 19.5h28M32 13v16.5M23.5 29.5h17" pathLength="1" />
        <rect x="22.25" y="37" width="19.5" height="13.5" rx="1.5" pathLength="1" />
      </g>
    </svg>
    @if (wordmark()) {
      <span class="wordmark">
        <span class="hanzi" lang="zh-Hans">{{ brand.hanzi }}</span>
        <span class="latin">{{ brand.latin }}</span>
      </span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .mark {
      display: block;
      flex: none;
    }
    .seal {
      fill: var(--primary);
    }
    .rim {
      fill: none;
      stroke: var(--accent);
      stroke-width: 2;
    }
    .ji {
      fill: none;
      stroke: var(--on-primary);
      stroke-width: 4.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .wordmark {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      line-height: 1;
    }
    .hanzi {
      font-family: var(--font-brush);
      font-size: 1.5em;
      color: var(--primary-ink);
    }
    .latin {
      font-family: var(--font-display);
      font-weight: 900;
      font-size: 1.125em;
      letter-spacing: 0.02em;
      color: var(--text);
    }

    /* The stamp: press down at a slant and spring back; the rim and 吉 are drawn again (士 in
       stroke order, then 口). */
    @media (prefers-reduced-motion: no-preference) {
      :host(.stamping) .mark {
        animation: logo-stamp 0.6s cubic-bezier(0.3, 0.7, 0.4, 1);
      }
      :host(.stamping) .rim,
      :host(.stamping) .ji > * {
        stroke-dasharray: 1;
        animation: logo-draw 0.4s 0.1s ease-out both;
      }
      :host(.stamping) .ji > path {
        animation-delay: 0.12s;
      }
      :host(.stamping) .ji > rect {
        animation-duration: 0.25s;
        animation-delay: 0.33s;
      }
    }
    @keyframes logo-stamp {
      30% {
        transform: scale(0.88) rotate(-8deg);
      }
      65% {
        transform: scale(1.05) rotate(2deg);
      }
    }
    @keyframes logo-draw {
      from {
        stroke-dashoffset: 1;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
  `,
})
export class Logo {
  protected readonly brand = BRAND;
  /** Width and height of the mark in px. */
  readonly size = input(36);
  readonly wordmark = input(true);

  /** True while the seal is being stamped. */
  protected readonly stamping = signal(false);

  protected stamp(): void {
    this.stamping.set(true);
  }

  /** The stamp is over when the seal itself stops moving (the last stroke ends with it). */
  protected stamped(event: AnimationEvent): void {
    if (event.animationName.endsWith('logo-stamp')) this.stamping.set(false);
  }
}
