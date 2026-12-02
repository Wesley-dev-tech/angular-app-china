import { Component, input } from '@angular/core';

export type TabIconName = 'home' | 'fortune' | 'zodiac';

/** The three tab bar icons, line style like WeChat; filled when the tab is active. */
@Component({
  selector: 'app-tab-icon',
  template: `
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('home') {
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
        }
        @case ('fortune') {
          <path
            d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"
          />
          <path class="detail" d="m12 7 1.1 2.3 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z" />
        }
        @case ('zodiac') {
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="7" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" />
          <rect x="13" y="13" width="7" height="7" rx="1.5" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      line-height: 0;
    }
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    :host(.filled) svg {
      fill: currentColor;
    }
    :host(.filled) .detail {
      fill: #fff;
      stroke: #fff;
    }
  `,
})
export class TabIcon {
  readonly name = input.required<TabIconName>();
}
