import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faCakeCandles,
  faCalendarDays,
  faHashtag,
  faTags,
} from '@fortawesome/free-solid-svg-icons';
import type { Horoscope } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';
import { article } from '../zodiac/zodiac';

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
 *
 * The layout follows the width of the card (container queries), so it is the same in a wide
 * column and full width: every block fills its row, nothing is stretched.
 */
@Component({
  selector: 'app-animal-card',
  imports: [AnimalPicture, FaIconComponent],
  template: `
    @let h = horoscope();
    <section class="card hero" aria-labelledby="animal-title">
      <p class="card-label">Je Chinese dier</p>

      <div class="head">
        <app-animal-picture class="picture" [animal]="h.animal" size="clamp(64px, 16cqi, 128px)" />
        <div class="names">
          <h2 id="animal-title" class="name">{{ h.animal.name }}</h2>
          <!-- The character before its pinyin, as on Dierenriem; both only to look at, the name
               is in the heading. -->
          <span class="pinyin" lang="zh-Latn-pinyin" aria-hidden="true"
            ><span class="char" lang="zh-Hans">{{ h.animal.hanzi }}</span> {{ h.animal.pinyin }}</span
          >
        </div>
        <p class="year">
          Geboren in het jaar van {{ article() }}
          <span class="kind">{{ h.element.name }}-{{ h.animal.name }}</span> (Chinees jaar
          {{ h.chineseYear }}).
        </p>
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
      </div>

      <dl class="facts">
        <div class="fact">
          <dt>Plaats in de cyclus</dt>
          <dd class="value">
            {{ h.animal.order }} <span class="unit">van 12</span>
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
            {{ h.animal.element.name }}
          </dd>
        </div>
        <div class="fact">
          <dt>Vaste kracht van je dier</dt>
          <dd class="value">
            {{ h.animal.force.name }}
          </dd>
        </div>
      </dl>

      <div class="lists">
        <div class="group years">
          <h3 id="years-title" class="section-title">
            <span class="group-icon"><fa-icon [icon]="faCalendarDays" /></span>Jaren van je dier
          </h3>
          <ul class="year-grid" aria-labelledby="years-title">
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
        <div class="group traits">
          <h3 id="traits-title" class="section-title">
            <span class="group-icon"><fa-icon [icon]="faTags" /></span>Eigenschappen
          </h3>
          <ul class="trait-grid" aria-labelledby="traits-title">
            @for (trait of h.animal.traits; track trait) {
              <li class="tag">{{ trait }}</li>
            }
          </ul>
        </div>
        <div class="group lucky">
          <h3 id="lucky-title" class="section-title">
            <span class="group-icon"><fa-icon [icon]="faHashtag" /></span>Geluksgetallen
          </h3>
          <ul class="numbers" aria-labelledby="lucky-title">
            @for (n of h.animal.luckyNumbers; track $index) {
              <li class="number">{{ n }}</li>
            }
          </ul>
        </div>
      </div>
    </section>
  `,
  styles: `
    /* The card measures itself: the blocks below change their columns with its width. */
    :host {
      display: grid;
      min-width: 0;
      container-type: inline-size;
    }
    /* A flex column (from .card) with one rhythm: the page gap between the blocks. */
    .hero {
      gap: var(--gap);
      height: 100%;
    }
    .card-label {
      margin: 0;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    /* Head. Narrow: picture and name side by side, the sentence and the note below them.
       From 480px: the sentence next to the picture. From 760px: the note fills the right. */
    .head {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-areas:
        'picture names'
        'year year'
        'note note';
      align-items: center;
      gap: 12px 16px;
    }
    .picture {
      grid-area: picture;
    }
    .names {
      grid-area: names;
      display: grid;
      gap: 2px;
      min-width: 0;
    }
    .name {
      font-size: clamp(1.75rem, 1.4rem + 2cqi, 2.25rem);
      line-height: 1.05;
      letter-spacing: -0.03em;
      overflow-wrap: anywhere;
    }
    /* The character of the animal, then its pinyin: the same size and colour, centred on one
       line with 6px between them (a gap, not a space that the hanzi font would swallow). */
    .pinyin {
      display: inline-flex;
      align-items: baseline;
      gap: 6px;
      font-size: 0.9375rem;
      white-space: nowrap;
    }
    .char {
      font-family: var(--font-hanzi);
      font-size: 1em;
      font-style: normal;
      font-weight: 400;
      line-height: 1;
    }
    .year {
      grid-area: year;
      color: var(--text-2);
      font-size: 0.9375rem;
    }
    /* Element and animal stay on one line: "Vuur-Tijger" never breaks at the hyphen. */
    .kind {
      white-space: nowrap;
      font-weight: 700;
      color: var(--primary-ink);
    }
    .note {
      grid-area: note;
      padding: 10px 14px;
      border-left: 3px solid var(--accent-ink);
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      background: var(--accent-soft);
      color: var(--text);
      font-size: 0.875rem;
    }
    @container (min-width: 480px) {
      .head {
        grid-template-areas:
          'picture names'
          'picture year'
          'note note';
        gap: 6px 20px;
      }
      .names {
        align-self: end;
      }
      .year {
        align-self: start;
      }
      .note {
        margin-top: 10px;
      }
    }
    @container (min-width: 760px) {
      .head {
        grid-template-columns: auto minmax(0, 1fr) minmax(0, 16rem);
        grid-template-areas:
          'picture names note'
          'picture year note';
        column-gap: 24px;
      }
      .note {
        display: grid;
        align-items: center;
        align-self: stretch;
        margin-top: 0;
      }
    }

    /* Four facts as tiles: two by two (one column on the smallest phones), four in one row from
       600px. When the row of the bento is
       taller than the card, the tiles grow (filled tiles, never an empty band). */
    .facts {
      display: grid;
      flex: 1 0 auto;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-auto-rows: 1fr;
      gap: 8px;
      margin: 0;
    }
    @container (max-width: 299px) {
      .facts {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @container (min-width: 600px) {
      .facts {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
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

    /* Years, traits and lucky numbers. Each list is a grid with equal cells, so every row is
       full. Narrow: one box under the other (see the end of these styles).
       From 600px the years in one row of eight, from 560px the traits in one row of four, and
       from 760px traits and lucky numbers side by side. */
    .lists {
      display: grid;
      gap: 20px 24px;
    }
    .group {
      display: grid;
      align-content: start;
      gap: 10px;
      min-width: 0;
    }
    .lucky {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      column-gap: 16px;
    }
    @container (min-width: 760px) {
      .lists {
        grid-template-columns: minmax(0, 1fr) auto;
      }
      .years {
        grid-column: 1 / -1;
      }
      .lucky {
        grid-template-columns: auto;
      }
    }
    .year-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    @container (min-width: 340px) {
      .year-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    @container (min-width: 600px) {
      .year-grid {
        grid-template-columns: repeat(8, minmax(0, 1fr));
      }
    }
    .year-pill {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0 6px;
      min-height: 36px;
      padding: 4px 6px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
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
    /* This year: a darker border and the word "nu". */
    .year-pill.now {
      border-color: var(--accent-ink);
    }
    .pill-note {
      color: var(--accent-ink);
      font-size: 0.6875rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .year-pill.mine .pill-note {
      color: inherit;
    }
    .trait-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    @container (min-width: 300px) {
      .trait-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @container (min-width: 560px) {
      .trait-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
    .tag {
      justify-content: center;
      min-height: 36px;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      font-size: 0.875rem;
      text-align: center;
      hyphens: auto;
      overflow-wrap: anywhere;
    }
    .numbers {
      display: flex;
      gap: 8px;
    }
    .number {
      display: grid;
      place-items: center;
      width: 40px;
      height: 36px;
      border-radius: var(--radius-sm);
      background: var(--accent-soft);
      color: var(--accent-ink);
      font-family: var(--font-display);
      font-size: 1.0625rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    /* The icon in front of each heading only shows on a narrow card. */
    .group-icon {
      display: none;
    }

    /* Narrow card (below 760px): every list in a box of its own, like the fact boxes on the
       zodiac page. A small icon in a square and the heading, the list below it, left aligned,
       the boxes one under the other with --stack-sm between them. The lucky numbers share the
       width of their box in equal cells. The wide card keeps the layout above. */
    @container (max-width: 759.98px) {
      .lists {
        gap: var(--stack-sm);
      }
      .group {
        gap: var(--stack-sm);
        padding: 16px;
        border: 1px solid var(--line);
        border-radius: var(--radius);
      }
      .lucky {
        grid-template-columns: minmax(0, 1fr);
      }
      .section-title {
        display: flex;
        align-items: center;
        gap: 10px;
        min-height: 32px;
      }
      .group-icon {
        display: grid;
        place-items: center;
        flex: none;
        width: 32px;
        height: 32px;
        border-radius: var(--radius-sm);
        background: var(--primary-soft);
        color: var(--primary-ink);
        font-size: 0.875rem;
      }
      .numbers {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: minmax(0, 1fr);
      }
      .number {
        width: auto;
      }
      /* The box takes 34px of the width: a little less padding in the year cells and four or
         eight columns a bit later, so the birth year with its cake icon stays on one line. */
      .year-pill {
        gap: 0 4px;
        padding-inline: 4px;
      }
    }
    @container (max-width: 349.98px) {
      .year-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @container (min-width: 350px) and (max-width: 625.98px) {
      .year-grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }
  `,
})
export class AnimalCard {
  readonly horoscope = input.required<Horoscope>();
  /** The current year of the Chinese calendar. */
  readonly thisYear = input.required<number>();

  protected readonly faCakeCandles = faCakeCandles;
  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faTags = faTags;
  protected readonly faHashtag = faHashtag;

  /** "de" or "het" before the animal: de Vuur-Tijger, het Metaal-Paard. */
  protected readonly article = computed(() => article(this.horoscope().animal.key));

  /** The years of the animal, oldest first. */
  protected readonly years = computed(() =>
    [...this.horoscope().animal.years].sort((a, b) => a - b),
  );
  protected readonly nextYear = computed(() =>
    nextAnimalYear(this.horoscope().chineseYear, this.thisYear()),
  );
  protected readonly yearsAway = computed(() => this.nextYear() - this.thisYear());
}
