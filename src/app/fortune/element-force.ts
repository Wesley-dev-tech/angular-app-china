import { Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faYinYang } from '@fortawesome/free-solid-svg-icons';
import type { Horoscope } from '../api/china.models';

/** The element and the force (yin/yang) of the birthday, as two dashboard tiles side by side. */
@Component({
  selector: 'app-element-force',
  imports: [FaIconComponent],
  template: `
    @let h = horoscope();
    <section class="card tile" aria-labelledby="element-title">
      <span
        class="badge element"
        [attr.data-element]="h.element.key"
        lang="zh-Hans"
        aria-hidden="true"
      >
        {{ h.element.hanzi }}
      </span>
      <div class="body">
        <h2 id="element-title" class="section-title">Element van je verjaardag</h2>
        <p class="name">
          {{ h.element.name }}
          <span class="pinyin"
            ><span lang="zh-Hans">{{ h.element.hanzi }}</span> {{ h.element.pinyin }}</span
          >
        </p>
        <p class="description">{{ h.element.description }}</p>
      </div>
    </section>

    <section class="card tile" aria-labelledby="force-title">
      <span class="badge force" [class.yang]="h.force.key === 'yang'" aria-hidden="true">
        <fa-icon class="taiji" [icon]="faYinYang" />
        <span lang="zh-Hans">{{ h.force.hanzi }}</span>
      </span>
      <div class="body">
        <h2 id="force-title" class="section-title">Kracht van je verjaardag</h2>
        <p class="name">
          {{ h.force.name }}
          <span class="pinyin"
            ><span lang="zh-Hans">{{ h.force.hanzi }}</span> {{ h.force.pinyin }}</span
          >
        </p>
        <p class="description">{{ h.force.description }}</p>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--bento-gap, 24px);
      min-width: 0;
    }
    @media (min-width: 768px) {
      :host {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .tile {
      display: flex;
      align-items: flex-start;
      gap: 20px;
      min-width: 0;
    }
    .body {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .name {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 12px;
      font-family: var(--font-display);
      font-size: 1.75rem;
      font-weight: 700;
      line-height: 1.15;
    }
    .name .pinyin {
      font-family: var(--font);
      font-weight: 400;
    }
    .description {
      color: var(--text-2);
      max-width: 60ch;
    }
    .badge {
      position: relative;
      flex: none;
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      border-radius: var(--radius);
      font-family: var(--font-brush);
      font-size: 2.25rem;
      line-height: 1;
    }
    /* The five elements: fixed fills that carry --on-element (white) at 4.5:1 or more. */
    .element {
      color: var(--on-element);
    }
    .element[data-element='wood'] {
      background: var(--el-wood);
    }
    .element[data-element='fire'] {
      background: var(--el-fire);
    }
    .element[data-element='earth'] {
      background: var(--el-earth);
    }
    .element[data-element='metal'] {
      background: var(--el-metal);
    }
    .element[data-element='water'] {
      background: var(--el-water);
    }
    /* Yin: the text colour as a fill (dark in light themes); yang: the surface with an accent ring. */
    .force {
      background: var(--text);
      color: var(--surface);
    }
    .force.yang {
      background: var(--surface);
      color: var(--text);
      box-shadow: inset 0 0 0 2px var(--accent);
    }
    .taiji {
      position: absolute;
      top: 6px;
      right: 6px;
      font-size: 0.75rem;
      color: var(--accent);
    }
    .force.yang .taiji {
      color: var(--accent-ink);
    }
    @media (max-width: 400px) {
      .tile {
        flex-direction: column;
        gap: 16px;
      }
    }
  `,
})
export class ElementForce {
  readonly horoscope = input.required<Horoscope>();

  protected readonly faYinYang = faYinYang;
}
