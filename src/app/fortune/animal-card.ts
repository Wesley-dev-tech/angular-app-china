import { Component, input } from '@angular/core';
import type { Horoscope } from '../api/china.models';
import { AnimalPicture } from '../brand/animal-picture';

/** "You are a snake": the animal of the birth date, with its picture and traits. */
@Component({
  selector: 'app-animal-card',
  imports: [AnimalPicture],
  template: `
    @let h = horoscope();
    <div class="head">
      <app-animal-picture [animal]="h.animal" [size]="112" />
      <div class="names">
        <p class="kicker"><span lang="zh-Hans">你属{{ h.animal.hanzi }}</span> · je Chinese dier</p>
        <h2>{{ h.animal.name }}</h2>
        <p>
          <span class="hanzi big" lang="zh-Hans">{{ h.animal.hanzi }}</span>
          <span class="pinyin">{{ h.animal.pinyin }}</span>
        </p>
      </div>
    </div>

    <p class="year">
      Geboren in het <span class="hanzi" lang="zh-Hans">{{ h.yearName }}</span>: een
      {{ h.animal.name }} van het element {{ h.element.name }} (Chinees jaar {{ h.chineseYear }}).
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
      <span lang="zh-Hans" aria-hidden="true">幸运数字</span>
      Geluksgetallen: <strong>{{ h.animal.luckyNumbers.join(', ') }}</strong>
    </p>
  `,
  styles: `
    :host { display: grid; gap: 12px; }
    .head { display: flex; align-items: center; gap: 18px; }
    .kicker { color: var(--text-2); font-size: 14px; }
    h2 { font-size: 26px; font-weight: 600; line-height: 1.2; }
    .big { font-size: 22px; margin-right: 6px; }
    .year { font-size: 15px; }
    .year .hanzi { font-size: 18px; font-weight: 600; color: var(--red); }
    .note { font-size: 14px; color: var(--text-2); }
    .traits { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .lucky { font-size: 14px; color: var(--text-2); }
    .lucky strong { color: var(--text); }
  `,
})
export class AnimalCard {
  readonly horoscope = input.required<Horoscope>();
}
