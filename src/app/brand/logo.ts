import { Component, input } from '@angular/core';
import { BRAND } from './brand';

/**
 * The logo: a seal (印章) with the character 吉 ("luck") in even seal-script strokes (士 above
 * 口), and the wordmark. The mark is inline SVG, not an image file, so it takes the colours of
 * the chosen theme: the seal in --primary, the rim in --accent, the character in --on-primary.
 * The static files in public/ (favicon, brand/jiri-mark.svg) use the house style colours.
 */
@Component({
  selector: 'app-logo',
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
      <rect class="rim" x="8" y="8" width="48" height="48" rx="10" />
      <g class="ji">
        <path d="M18 19.5h28M32 13v16.5M23.5 29.5h17" />
        <rect x="22.25" y="37" width="19.5" height="13.5" rx="1.5" />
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
  `,
})
export class Logo {
  protected readonly brand = BRAND;
  /** Width and height of the mark in px. */
  readonly size = input(36);
  readonly wordmark = input(true);
}
