import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';

/**
 * The FuXin logo: the seal with the lucky coin (public/brand/fuxin-mark.svg) and the
 * wordmark 福信 FuXin. The image is decorative; the wordmark carries the name.
 */
@Component({
  selector: 'app-logo',
  imports: [NgOptimizedImage],
  template: `
    <img
      ngSrc="brand/fuxin-mark.svg"
      [width]="size()"
      [height]="size()"
      alt=""
      [priority]="priority()"
    />
    @if (wordmark()) {
      <span class="wordmark">
        <span class="hanzi" lang="zh-Hans">福信</span>
        <span class="latin">FuXin</span>
      </span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    img {
      display: block;
      flex: none;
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
      color: var(--red);
    }
    .latin {
      font-family: var(--font-display);
      font-weight: 900;
      font-size: 1.125em;
      letter-spacing: 0.02em;
      color: var(--ink);
    }
  `,
})
export class Logo {
  /** Width and height of the mark in px. */
  readonly size = input(36);
  readonly wordmark = input(true);
  /** Above the fold (the navbar): load the mark eagerly. */
  readonly priority = input(false);
}
