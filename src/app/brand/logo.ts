import { Component, input } from '@angular/core';
import { BRAND } from './brand';

/**
 * The logo: a seal with a lucky coin (round with a square hole) and the wordmark. The mark is
 * inline SVG, not an image file, so it takes the colours of the chosen theme: the seal in
 * --primary, the coin in --accent. The static files in public/ (favicon, brand/jiri-mark.svg)
 * keep the original colours for places outside the app.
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
      <circle class="coin" cx="32" cy="32" r="18" />
      <circle class="ring" cx="32" cy="32" r="14" />
      <rect class="seal" x="25.5" y="25.5" width="13" height="13" rx="2" />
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
    /* The rim in --on-primary keeps the coin visible when --accent is close to --primary
       (e.g. gold on gold in the dark theme). */
    .coin {
      fill: var(--accent);
      stroke: var(--on-primary);
      stroke-width: 2.5;
    }
    .ring {
      fill: none;
      stroke: var(--primary);
      stroke-width: 1.5;
      opacity: 0.35;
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
