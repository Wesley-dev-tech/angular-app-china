import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCakeCandles, faCalendarDays } from '@fortawesome/free-solid-svg-icons';
import type { Horoscope } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';

/** `n` modulo `m`, also correct for negative numbers. */
const mod = (n: number, m: number) => ((n % m) + m) % m;

const chineseCalendar = new Intl.DateTimeFormat('en-u-ca-chinese', {
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * The year of the Chinese calendar a date (YYYY-MM-DD) falls in: the same rule as the API.
 * Chinese New Year moves between late January and mid February, so the browser's own Chinese
 * calendar (ICU) decides; without one, New Year is taken as 5 February.
 */
export function chineseYearOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const parts = chineseCalendar.formatToParts(new Date(Date.UTC(y, m - 1, d, 12)));
  // 'relatedYear' is missing from the ES2024 lib types, but ICU does return it.
  const related = Number(parts.find((p) => (p.type as string) === 'relatedYear')?.value);
  if (Number.isInteger(related)) return related;
  return date.slice(5) < '02-05' ? y - 1 : y;
}

/** The first year from `thisYear` on that belongs to the same animal as `animalYear`. */
export function nextAnimalYear(animalYear: number, thisYear: number): number {
  return thisYear + mod(animalYear - thisYear, 12);
}

/**
 * The hero of the dashboard: the animal of the birth date with its picture, its place in the
 * cycle, its next year, its own fixed element and force, its years, traits and lucky numbers.
 */
@Component({
  selector: 'app-animal-card',
  imports: [AnimalPicture, FaIconComponent],
  template: `
    @let h = horoscope();
    <section class="card hero" aria-labelledby="animal-title">
      <p class="card-label">Je Chinese dier</p>

      <div class="head">
        <app-animal-picture [animal]="h.animal" size="clamp(88px, 8vw, 112px)" />
        <div class="names">
          <h2 id="animal-title" class="name">{{ h.animal.name }}</h2>
          <p class="pinyin">{{ h.animal.pinyin }}</p>
          <p class="year">
            <fa-icon class="icon" [icon]="faCalendarDays" />
            <span>
              Geboren in het <span class="hanzi" lang="zh-Hans">{{ h.yearName }}</span>: een
              {{ h.animal.name }} van het element {{ h.element.name }} (Chinees jaar
              {{ h.chineseYear }}).
            </span>
          </p>
        </div>
      </div>

      @if (h.beforeChineseNewYear) {
        <p class="note">
          Je bent geboren vóór Chinees Nieuwjaar, dus je hoort nog bij het Chinese jaar
          {{ h.chineseYear }}.
        </p>
      } @else {
        <p class="note">
          Je bent geboren op of na Chinees Nieuwjaar, dus je Chinese jaar is gewoon
          {{ h.chineseYear }}.
        </p>
      }

      <dl class="facts">
        <div class="fact">
          <dt>Plaats in de cyclus</dt>
          <dd class="value">
            {{ h.animal.order }} <span class="unit">van 12</span>
          </dd>
          <dd class="cycle" aria-hidden="true">
            @for (place of places; track place) {
              <span class="dot" [class.on]="place === h.animal.order"></span>
            }
          </dd>
        </div>
        <div class="fact">
          <dt>Volgend jaar van je dier</dt>
          <dd class="value">
            {{ nextYear() }}
            <span class="unit">
              @switch (yearsAway()) {
                @case (0) {
                  dit jaar
                }
                @case (1) {
                  volgend jaar
                }
                @default {
                  over {{ yearsAway() }} jaar
                }
              }
            </span>
          </dd>
        </div>
        <div class="fact">
          <dt>Vast element van je dier</dt>
          <dd class="value">
            <span class="swatch" [attr.data-element]="h.animal.element.key"></span>
            {{ h.animal.element.name }}
            <span class="unit" lang="zh-Hans">{{ h.animal.element.hanzi }}</span>
          </dd>
        </div>
        <div class="fact">
          <dt>Vaste kracht van je dier</dt>
          <dd class="value">
            {{ h.animal.force.name }}
            <span class="unit" lang="zh-Hans">{{ h.animal.force.hanzi }}</span>
          </dd>
        </div>
      </dl>

      <div class="group">
        <h3 id="years-title" class="section-title">Jaren van je dier</h3>
        <ul class="chips" aria-labelledby="years-title">
          @for (year of years(); track year) {
            <li
              class="year-pill"
              [class.mine]="year === h.chineseYear"
              [class.now]="year === thisYear()"
            >
              @if (year === h.chineseYear) {
                <fa-icon class="mark" [icon]="faCakeCandles" />
              }
              {{ year }}
              @if (year === h.chineseYear) {
                <span class="sr-only">(jouw jaar)</span>
              }
              @if (year === thisYear()) {
                <span class="pill-note">nu</span>
              }
            </li>
          }
        </ul>
      </div>

      <div class="groups">
        <div class="group">
          <h3 id="traits-title" class="section-title">Eigenschappen</h3>
          <ul class="chips" aria-labelledby="traits-title">
            @for (trait of h.animal.traits; track trait) {
              <li class="tag">{{ trait }}</li>
            }
          </ul>
        </div>
        <div class="group">
          <h3 id="lucky-title" class="section-title">Geluksgetallen</h3>
          <ul class="chips" aria-labelledby="lucky-title">
            @for (n of h.animal.luckyNumbers; track $index) {
              <li class="number">{{ n }}</li>
            }
          </ul>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
    }
    /* A flex column (from .card) with the normal 24px rhythm. When the row is taller than the
       content, the fact tiles grow (filled tiles, no empty bands between the blocks). */
    .hero {
      gap: 24px;
      height: 100%;
    }
    .card-label {
      margin: 0;
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px 24px;
    }
    .names {
      display: grid;
      flex: 1 1 16rem;
      gap: 6px;
      min-width: 0;
    }
    .name {
      font-size: clamp(1.75rem, 1.5rem + 0.8vw, 2.25rem);
      line-height: 1;
      letter-spacing: -0.03em;
      overflow-wrap: anywhere;
    }
    .year {
      display: flex;
      align-items: baseline;
      gap: 10px;
      margin-top: 4px;
      color: var(--text-2);
      font-size: 0.9375rem;
    }
    .icon {
      flex: none;
      color: var(--primary-ink);
    }
    .year .hanzi {
      font-weight: 700;
      color: var(--primary-ink);
    }
    .note {
      padding: 10px 16px;
      border-left: 3px solid var(--accent-ink);
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      background: var(--accent-soft);
      color: var(--text);
      font-size: 0.875rem;
    }

    /* Four facts about the animal, as small tiles (two by two on narrow cards). */
    .facts {
      display: grid;
      flex: 1 0 auto;
      grid-auto-rows: 1fr;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr));
      gap: 8px;
      margin: 0;
    }
    .fact {
      display: grid;
      align-content: center;
      gap: 4px;
      min-width: 0;
      padding: 12px 14px;
      border-radius: var(--radius);
      background: var(--surface-2);
    }
    dt {
      color: var(--text-2);
      font-size: 0.8125rem;
      overflow-wrap: anywhere;
    }
    dd {
      margin: 0;
    }
    .value {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 2px 6px;
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 700;
      line-height: 1.25;
      font-variant-numeric: tabular-nums;
    }
    .unit {
      font-family: var(--font);
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--text-2);
    }
    .unit[lang] {
      font-family: var(--font-hanzi);
    }
    .cycle {
      display: flex;
      gap: 4px;
      margin-top: 4px;
    }
    .dot {
      flex: 1 1 0;
      max-width: 10px;
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--line);
    }
    .dot.on {
      background: var(--primary);
    }
    .swatch {
      align-self: center;
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }
    .swatch[data-element='wood'] {
      background: var(--el-wood);
    }
    .swatch[data-element='fire'] {
      background: var(--el-fire);
    }
    .swatch[data-element='earth'] {
      background: var(--el-earth);
    }
    .swatch[data-element='metal'] {
      background: var(--el-metal);
    }
    .swatch[data-element='water'] {
      background: var(--el-water);
    }

    .groups {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
      gap: 20px 24px;
    }
    .group {
      display: grid;
      align-content: start;
      gap: 10px;
      min-width: 0;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tag {
      padding: 6px 14px;
      font-size: 0.875rem;
    }
    .year-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
      padding: 0 12px;
      border: 1px solid var(--line);
      border-radius: var(--radius-pill);
      font-size: 0.875rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    /* The birth year: filled, with a cake icon (not colour alone) and "(jouw jaar)" for readers. */
    .year-pill.mine {
      border-color: var(--primary);
      background: var(--primary);
      color: var(--on-primary);
    }
    .mark {
      font-size: 0.75rem;
    }
    .year-pill.now {
      border-color: var(--accent-ink);
    }
    .pill-note {
      padding: 0 6px;
      border-radius: var(--radius-pill);
      background: var(--accent-soft);
      color: var(--accent-ink);
      font-size: 0.6875rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .number {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--accent-soft);
      color: var(--accent-ink);
      font-family: var(--font-display);
      font-size: 1.0625rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class AnimalCard {
  readonly horoscope = input.required<Horoscope>();
  /** The current year of the Chinese calendar. */
  readonly thisYear = input.required<number>();

  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faCakeCandles = faCakeCandles;

  /** The 12 places of the cycle, for the little row of dots. */
  protected readonly places = Array.from({ length: 12 }, (_, i) => i + 1);

  /** The years of the animal, oldest first. */
  protected readonly years = computed(() =>
    [...this.horoscope().animal.years].sort((a, b) => a - b),
  );
  protected readonly nextYear = computed(() =>
    nextAnimalYear(this.horoscope().chineseYear, this.thisYear()),
  );
  protected readonly yearsAway = computed(() => this.nextYear() - this.thisYear());
}
