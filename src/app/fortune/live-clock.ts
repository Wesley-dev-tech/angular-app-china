import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faClock } from '@fortawesome/free-regular-svg-icons';

/**
 * Date and time right now, ticking every second, in the time zone of the city
 * (or of this browser until the weather is in). Under it the date in the Chinese calendar.
 */
@Component({
  selector: 'app-live-clock',
  imports: [FaIconComponent],
  template: `
    <p class="time">
      <fa-icon class="clock" [icon]="faClock" />
      <time [attr.datetime]="iso()">{{ time() }}</time>
      @if (zoneName(); as zone) {
        <span class="zone">{{ zone }}</span>
      }
    </p>
    <p class="date">{{ date() }}</p>
    <p class="lunar" lang="zh-Hans">{{ lunar() }}</p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 2px;
    }
    .time {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      font-size: 1.375rem;
      font-weight: 700;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
    }
    .clock {
      font-size: 1rem;
      color: var(--primary-ink);
    }
    .zone {
      padding: 2px 8px;
      border-radius: var(--radius-pill);
      background: var(--surface-2);
      color: var(--text-2);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0;
    }
    .date {
      color: var(--text-2);
      font-size: 0.875rem;
      font-weight: 600;
    }
    .lunar {
      color: var(--text-2);
      font-size: 0.8125rem;
    }
  `,
})
export class LiveClock {
  /** IANA time zone, e.g. "Asia/Shanghai". Empty: the browser's own. */
  readonly timeZone = input<string | undefined>();

  protected readonly faClock = faClock;

  private readonly now = signal(Date.now());

  constructor() {
    // Tick on every whole second, so the seconds never skip or lag.
    const untilNextSecond = () => 1000 - (Date.now() % 1000);
    const tick = () => {
      this.now.set(Date.now());
      timer = setTimeout(tick, untilNextSecond());
    };
    let timer = setTimeout(tick, untilNextSecond());
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }

  private readonly formats = computed(() => {
    const timeZone = safeZone(this.timeZone());
    return {
      time: new Intl.DateTimeFormat('nl-BE', { timeStyle: 'medium', timeZone }),
      date: new Intl.DateTimeFormat('nl-BE', { dateStyle: 'full', timeZone }),
      zone: new Intl.DateTimeFormat('nl-BE', { timeZoneName: 'short', timeZone }),
      lunar: new Intl.DateTimeFormat('zh-Hans-CN-u-ca-chinese', { dateStyle: 'long', timeZone }),
      weekday: new Intl.DateTimeFormat('zh-Hans-CN', { weekday: 'long', timeZone }),
    };
  });

  protected readonly time = computed(() => this.formats().time.format(this.now()));
  protected readonly date = computed(() => this.formats().date.format(this.now()));
  protected readonly lunar = computed(() => {
    const f = this.formats();
    // "2026丙午年十月廿四": the cycle name (丙午) already says the year, so drop the digits.
    const lunar = f.lunar.format(this.now()).replace(/^\d+/, '');
    // A space before the weekday, as a Chinese calendar writes it: "农历 丙午年十月廿四 星期三".
    return `农历 ${lunar} ${f.weekday.format(this.now())}`;
  });
  protected readonly iso = computed(() => new Date(this.now()).toISOString());
  /** Only for a city elsewhere: "GMT+8", "EST" and so on. */
  protected readonly zoneName = computed(() => {
    if (!this.timeZone() || safeZone(this.timeZone()) === undefined) return '';
    const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (this.timeZone() === own) return '';
    return (
      this.formats()
        .zone.formatToParts(this.now())
        .find((p) => p.type === 'timeZoneName')?.value ?? ''
    );
  });
}

/** The zone if this browser knows it, else undefined (the browser's own zone). */
function safeZone(zone: string | undefined): string | undefined {
  if (!zone) return undefined;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return zone;
  } catch {
    return undefined;
  }
}
