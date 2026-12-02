import { Component, input } from '@angular/core';
import type { Horoscope } from '../api/china.models';

/** The element and the force (yin/yang) of the birthday, as two WeChat list cells. */
@Component({
  selector: 'app-element-force',
  template: `
    @let h = horoscope();
    <h2 class="section-title">
      <span lang="zh-Hans" aria-hidden="true">五行与阴阳</span> Element en kracht van je verjaardag
    </h2>
    <ul class="cells">
      <li class="cell">
        <span class="glyph element" [attr.data-element]="h.element.key" lang="zh-Hans" aria-hidden="true">
          {{ h.element.hanzi }}
        </span>
        <div class="cell-body">
          <p class="title">
            Element: <strong>{{ h.element.name }}</strong>
            <span class="pinyin">{{ h.element.hanzi }} {{ h.element.pinyin }}</span>
          </p>
          <p class="cell-note">{{ h.element.description }}</p>
        </div>
      </li>
      <li class="cell">
        <span class="glyph force" [class.yang]="h.force.key === 'yang'" aria-hidden="true">
          <span class="taiji">☯</span>
          <span lang="zh-Hans">{{ h.force.hanzi }}</span>
        </span>
        <div class="cell-body">
          <p class="title">
            Kracht: <strong>{{ h.force.name }}</strong>
            <span class="pinyin">{{ h.force.hanzi }} {{ h.force.pinyin }}</span>
          </p>
          <p class="cell-note">{{ h.force.description }}</p>
        </div>
      </li>
    </ul>
  `,
  styles: `
    :host { display: grid; gap: 8px; }
    ul { margin: 0; padding: 0; list-style: none; }
    .cell { align-items: flex-start; }
    .title strong { font-weight: 600; }
    .title .pinyin { margin-left: 6px; }
    .glyph {
      flex: none;
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: 10px;
      color: #fff;
      font-family: var(--font-hanzi);
      font-size: 26px;
      font-weight: 700;
    }
    .element[data-element='wood'] { background: #2e7d32; }
    .element[data-element='fire'] { background: #c62828; }
    .element[data-element='earth'] { background: #8d6e00; }
    .element[data-element='metal'] { background: #546e7a; }
    .element[data-element='water'] { background: #1565c0; }
    .force { position: relative; background: #191919; }
    .force.yang { background: #fff8e1; color: #191919; box-shadow: inset 0 0 0 1px #e0c97a; }
    .taiji { position: absolute; top: 1px; right: 3px; font-size: 12px; font-family: var(--font); }
  `,
})
export class ElementForce {
  readonly horoscope = input.required<Horoscope>();
}
