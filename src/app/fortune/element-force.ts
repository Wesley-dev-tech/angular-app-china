import { Component, computed, input } from '@angular/core';
import type { ElementKey, Horoscope } from '../api/china.models';

/** The five elements in the order of the generating cycle: each one feeds the next. */
const CYCLE: readonly { key: ElementKey; name: string }[] = [
  { key: 'wood', name: 'Hout' },
  { key: 'fire', name: 'Vuur' },
  { key: 'earth', name: 'Aarde' },
  { key: 'metal', name: 'Metaal' },
  { key: 'water', name: 'Water' },
];

/** The element that feeds `key` and the element that `key` feeds (wood feeds fire, ...). */
export function elementCycle(key: ElementKey): { from: string; to: string } {
  const i = CYCLE.findIndex((e) => e.key === key);
  const at = (n: number) => CYCLE[(n + CYCLE.length) % CYCLE.length]!.name;
  return { from: at(i - 1), to: at(i + 1) };
}

/**
 * One dashboard tile: the element or the force (yin/yang) of the birth year. On top the seal
 * with the name, then what it means, then a panel with two facts: how it relates to the rest,
 * and the rule that gives it (last digit of the Chinese year; even or odd).
 */
@Component({
  selector: 'app-element-force',
  template: `
    @let h = horoscope();
    @if (kind() === 'element') {
      <section class="card tile" aria-labelledby="element-title">
        <h2 id="element-title" class="card-label">Element van je geboortejaar</h2>
        <div class="head">
          <span
            class="badge element"
            [attr.data-element]="h.element.key"
            lang="zh-Hans"
            aria-hidden="true"
            >{{ h.element.hanzi }}</span
          >
          <p class="name">
            {{ h.element.name }}
            <span class="pinyin"
              ><span lang="zh-Hans">{{ h.element.hanzi }}</span> {{ h.element.pinyin }}</span
            >
          </p>
        </div>
        <p class="description">{{ h.element.description }}</p>
        <div class="facts">
          <p class="link">Gevoed door {{ cycle().from }}, voedt {{ cycle().to }}.</p>
          <p class="rule">
            Het Chinese jaar {{ h.chineseYear }} eindigt op {{ lastDigit() }}: dat geeft
            {{ h.element.name }}.
          </p>
        </div>
      </section>
    } @else {
      <section class="card tile" aria-labelledby="force-title">
        <h2 id="force-title" class="card-label">Kracht van je geboortejaar</h2>
        <div class="head">
          <span
            class="badge force"
            [class.yang]="h.force.key === 'yang'"
            lang="zh-Hans"
            aria-hidden="true"
            >{{ h.force.hanzi }}</span
          >
          <p class="name">
            {{ h.force.name }}
            <span class="pinyin"
              ><span lang="zh-Hans">{{ h.force.hanzi }}</span> {{ h.force.pinyin }}</span
            >
          </p>
        </div>
        <p class="description">{{ h.force.description }}</p>
        <div class="facts">
          <!-- True for every year: the twelve animals alternate yang and yin like even and
               odd years, so an animal always comes with the same force. -->
          <p class="link">
            Elk {{ h.animal.name }}-jaar is {{ h.force.name }}: dier en kracht horen altijd samen.
          </p>
          <p class="rule">
            {{ h.chineseYear }} is een {{ even() ? 'even' : 'oneven' }} jaar: even jaren zijn
            yang, oneven jaren yin.
          </p>
        </div>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
    }
    /* A flex column (from .card) with one rhythm: label, head, text, the panel with the facts.
       When the row is taller than the card, the panel grows (a filled part, no empty band). */
    .tile {
      gap: 16px;
      height: 100%;
    }
    .card-label {
      margin: 0;
      font-family: var(--font);
      line-height: 1.6;
    }

    /* Seal and name side by side, the seal as high as the two lines of the name. */
    .head {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }
    .badge {
      flex: none;
      display: grid;
      place-items: center;
      width: 52px;
      height: 52px;
      border-radius: var(--radius-sm);
      font-family: var(--font-brush);
      font-size: 1.875rem;
      line-height: 1;
    }
    .name {
      display: grid;
      gap: 2px;
      min-width: 0;
      font-family: var(--font-display);
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1.1;
      overflow-wrap: anywhere;
    }
    .name .pinyin {
      font-family: var(--font);
      font-size: 0.875rem;
      font-weight: 400;
      line-height: 1.3;
    }
    .description {
      color: var(--text-2);
      font-size: 0.9375rem;
    }

    /* The two facts in one quiet panel, divided by a hairline: how it relates to the rest, then
       the rule that gives it. */
    .facts {
      display: grid;
      flex: 1 0 auto;
      align-content: center;
      padding: 0 16px;
      border-radius: var(--radius);
      background: var(--surface-2);
      font-size: 0.875rem;
    }
    .facts p {
      padding: 12px 0;
    }
    .link {
      font-weight: 600;
    }
    .rule {
      border-top: 1px solid var(--line);
      color: var(--text-2);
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
  `,
})
export class ElementForce {
  readonly horoscope = input.required<Horoscope>();
  /** Which tile: the element or the force of the birth year. */
  readonly kind = input.required<'element' | 'force'>();

  /** Where the element of the year sits in the cycle of the five elements (wu xing). */
  protected readonly cycle = computed(() => elementCycle(this.horoscope().element.key));

  protected readonly lastDigit = computed(() => this.horoscope().chineseYear % 10);
  protected readonly even = computed(() => this.horoscope().chineseYear % 2 === 0);
}
