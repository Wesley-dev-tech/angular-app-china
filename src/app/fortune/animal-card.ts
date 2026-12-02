import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCalendarDays, faHashtag } from '@fortawesome/free-solid-svg-icons';
import type { Horoscope } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';

/** "You are a snake": the animal of the birth date, with its picture and traits. */
@Component({
  selector: 'app-animal-card',
  imports: [AnimalPicture, FaIconComponent],
  template: `
    @let h = horoscope();
    <div class="head">
      <app-animal-picture [animal]="h.animal" [size]="104" />
      <div class="names">
        <p class="kicker"><span lang="zh-Hans">你属{{ h.animal.hanzi }}</span> · je Chinese dier</p>
        <h2>{{ h.animal.name }}</h2>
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
        {{ h.animal.name }} van het element {{ h.element.name }} (Chinees jaar {{ h.chineseYear }}).
      </span>
    </p>
    @if (h.beforeChineseNewYear) {
      <p class="note">
        Je bent geboren vóór Chinees Nieuwjaar, dus je hoort nog bij het Chinese jaar
        {{ h.chineseYear }}.
      </p>
    }

    <ul class="traits" aria-label="Eigenschappen">
      @for (trait of h.animal.traits; track trait) {
        <li class="tag">{{ trait }}</li>
      }
    </ul>
    <p class="lucky">
      <fa-icon class="icon" [icon]="faHashtag" />
      <span>
        <span lang="zh-Hans" aria-hidden="true">幸运数字</span>
        Geluksgetallen: <strong>{{ h.animal.luckyNumbers.join(', ') }}</strong>
      </span>
    </p>
  `,
  styles: `
    :host { display: grid; gap: 16px; }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; }
    .names { display: grid; gap: 4px; min-width: 0; }
    .kicker {
      color: var(--ink-2);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h2 { font-family: var(--font-display); font-size: 1.75rem; font-weight: 700; }
    .sub { display: flex; align-items: baseline; gap: 8px; }
    .big { font-size: 2rem; line-height: 1; color: var(--red); }
    .year,
    .lucky {
      display: flex;
      align-items: baseline;
      gap: 8px;
      font-size: 0.9375rem;
    }
    .icon { flex: none; color: var(--red); }
    .year .hanzi { font-size: 1.125rem; font-weight: 700; color: var(--red); }
    .note {
      padding: 8px 16px;
      border-left: 3px solid var(--gold);
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      background: var(--gold-soft);
      color: var(--ink-2);
      font-size: 0.875rem;
    }
    .traits { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .lucky { color: var(--ink-2); font-size: 0.875rem; }
    .lucky strong { color: var(--ink); }
    @media (max-width: 420px) {
      .head { gap: 16px; }
    }
  `,
})
export class AnimalCard {
  readonly horoscope = input.required<Horoscope>();

  protected readonly faCalendarDays = faCalendarDays;
  protected readonly faHashtag = faHashtag;
}
