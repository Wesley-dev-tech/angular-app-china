import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faYinYang } from '@fortawesome/free-solid-svg-icons';
import type { Horoscope } from '../api/china.models';

/** The element and the force (yin/yang) of the birthday, as two list cells. */
@Component({
  selector: 'app-element-force',
  imports: [FaIconComponent],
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
          <fa-icon class="taiji" [icon]="faYinYang" />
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
    .cell { align-items: flex-start; gap: 16px; padding-block: 16px; }
    .cell-body { display: grid; gap: 4px; }
    .title { font-weight: 600; }
    .title strong { font-family: var(--font-display); font-weight: 700; }
    .title .pinyin { margin-left: 8px; }
    .glyph {
      position: relative;
      flex: none;
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius-sm);
      color: #fff;
      font-family: var(--font-brush);
      font-size: 1.75rem;
      line-height: 1;
    }
    /* The five elements: every --el-* colour carries white text at 4.5:1 or more. */
    .element[data-element='wood'] { background: var(--el-wood); }
    .element[data-element='fire'] { background: var(--el-fire); }
    .element[data-element='earth'] { background: var(--el-earth); }
    .element[data-element='metal'] { background: var(--el-metal); }
    .element[data-element='water'] { background: var(--el-water); }
    /* Yin: ink with white; yang: paper with ink and a gold ring. */
    .force { background: var(--ink); box-shadow: inset 0 0 0 2px var(--ink); }
    .force.yang { background: var(--paper); color: var(--ink); box-shadow: inset 0 0 0 2px var(--gold); }
    .taiji { position: absolute; top: 4px; right: 4px; font-size: 0.625rem; color: var(--gold); }
    .force.yang .taiji { color: var(--gold-ink); }
  `,
})
export class ElementForce {
  readonly horoscope = input.required<Horoscope>();

  protected readonly faYinYang = faYinYang;
}
