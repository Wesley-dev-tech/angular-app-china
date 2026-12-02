import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCalendarDays } from '@fortawesome/free-solid-svg-icons';
import type { Horoscope } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';

/** The hero of the dashboard: the animal of the birth date, with its picture and traits. */
@Component({
  selector: 'app-animal-card',
  imports: [AnimalPicture, FaIconComponent],
  template: `
    @let h = horoscope();
    <section class="card hero" aria-labelledby="animal-title">
      <span class="watermark brush" lang="zh-Hans" aria-hidden="true">{{ h.animal.hanzi }}</span>

      <div class="head">
        <app-animal-picture [animal]="h.animal" size="clamp(112px, 18vw, 168px)" />
        <div class="names">
          <p class="eyebrow">Je Chinese dier</p>
          <h2 id="animal-title" class="name">{{ h.animal.name }}</h2>
          <p class="sub">
            <span class="brush big" lang="zh-Hans">{{ h.animal.hanzi }}</span>
            <span class="pinyin">{{ h.animal.pinyin }}</span>
          </p>
        </div>
      </div>

      <p class="year">
        <fa-icon class="icon" [icon]="faCalendarDays" />
        <span>
          Geboren in het <span class="hanzi" lang="zh-Hans">{{ h.yearName }}</span>: een
          {{ h.animal.name }} van het element {{ h.element.name }} (Chinees jaar
          {{ h.chineseYear }}).
        </span>
      </p>
      @if (h.beforeChineseNewYear) {
        <p class="note">
          Je bent geboren vóór Chinees Nieuwjaar, dus je hoort nog bij het Chinese jaar
          {{ h.chineseYear }}.
        </p>
      }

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
    .hero {
      position: relative;
      display: grid;
      align-content: start;
      gap: 24px;
      overflow: hidden;
      isolation: isolate;
    }
    /* A big, quiet brush character behind the content: decoration only. */
    .watermark {
      position: absolute;
      z-index: -1;
      right: -0.08em;
      bottom: -0.2em;
      font-size: clamp(10rem, 8rem + 10vw, 18rem);
      line-height: 1;
      color: var(--primary-soft);
      pointer-events: none;
      user-select: none;
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 20px 28px;
    }
    .names {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .name {
      font-size: clamp(2.5rem, 2rem + 2.2vw, 3.75rem);
      line-height: 1;
      letter-spacing: -0.03em;
      overflow-wrap: anywhere;
    }
    .sub {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 10px;
    }
    .big {
      font-size: 2rem;
      line-height: 1;
      color: var(--primary-ink);
    }
    .year {
      display: flex;
      align-items: baseline;
      gap: 10px;
      font-size: 1rem;
      max-width: 60ch;
    }
    .icon {
      flex: none;
      color: var(--primary-ink);
    }
    .year .hanzi {
      font-size: 1.125rem;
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
      max-width: 60ch;
    }
    .groups {
      display: grid;
      gap: 20px;
    }
    .group {
      display: grid;
      gap: 10px;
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
    .number {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--accent-soft);
      color: var(--accent-ink);
      font-family: var(--font-display);
      font-size: 1.125rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class AnimalCard {
  readonly horoscope = input.required<Horoscope>();

  protected readonly faCalendarDays = faCalendarDays;
}
