import { Component, computed, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowsSpin,
  faCalculator,
  faScaleBalanced,
  faYinYang,
} from '@fortawesome/free-solid-svg-icons';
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
 * One dashboard tile: the element or the force (yin/yang) of the birth year, with the rule that
 * gives it (last digit of the Chinese year; even or odd) at the bottom of the card.
 */
@Component({
  selector: 'app-element-force',
  imports: [FaIconComponent],
  template: `
    @let h = horoscope();
    @if (kind() === 'element') {
      <section class="card tile" aria-labelledby="element-title">
        <h2 id="element-title" class="card-label">Element van je geboortejaar</h2>
        <div class="main">
          <span
            class="badge element"
            [attr.data-element]="h.element.key"
            lang="zh-Hans"
            aria-hidden="true"
          >
            {{ h.element.hanzi }}
          </span>
          <div class="body">
            <p class="name">
              {{ h.element.name }}
              <span class="pinyin"
                ><span lang="zh-Hans">{{ h.element.hanzi }}</span> {{ h.element.pinyin }}</span
              >
            </p>
            <p class="description">{{ h.element.description }}</p>
            <p class="link">
              <fa-icon class="link-icon" [icon]="faArrowsSpin" />
              <span>Gevoed door {{ cycle().from }}, voedt {{ cycle().to }}.</span>
            </p>
          </div>
        </div>
        <p class="rule">
          <fa-icon class="rule-icon" [icon]="faCalculator" />
          <span>
            Het Chinese jaar {{ h.chineseYear }} eindigt op {{ lastDigit() }}: dat geeft
            {{ h.element.name }}.
          </span>
        </p>
      </section>
    } @else {
      <section class="card tile" aria-labelledby="force-title">
        <h2 id="force-title" class="card-label">Kracht van je geboortejaar</h2>
        <div class="main">
          <span class="badge force" [class.yang]="h.force.key === 'yang'" aria-hidden="true">
            <fa-icon class="taiji" [icon]="faYinYang" />
            <span lang="zh-Hans">{{ h.force.hanzi }}</span>
          </span>
          <div class="body">
            <p class="name">
              {{ h.force.name }}
              <span class="pinyin"
                ><span lang="zh-Hans">{{ h.force.hanzi }}</span> {{ h.force.pinyin }}</span
              >
            </p>
            <p class="description">{{ h.force.description }}</p>
            <p class="link">
              <fa-icon class="link-icon" [icon]="faScaleBalanced" />
              <!-- True for every year: the twelve animals alternate yang and yin like even and
                   odd years, so an animal always comes with the same force. -->
              <span
                >Elk {{ h.animal.name }}-jaar is {{ h.force.name }}: dier en kracht horen altijd
                samen.</span
              >
            </p>
          </div>
        </div>
        <p class="rule">
          <fa-icon class="rule-icon" [icon]="faCalculator" />
          <span>
            {{ h.chineseYear }} is een {{ even() ? 'even' : 'oneven' }} jaar: even jaren zijn
            yang, oneven jaren yin.
          </span>
        </p>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
    }
    /* A flex column (from .card): label, the filled panel, the rule at the bottom. */
    .tile {
      gap: 16px;
      height: 100%;
    }
    .card-label {
      margin: 0;
      font-family: var(--font);
      line-height: 1.6;
    }
    /* A filled panel: when the row is taller than the text, the panel grows (no empty band). */
    .main {
      display: flex;
      flex: 1 0 auto;
      align-items: center;
      gap: 16px;
      min-width: 0;
      padding: 16px;
      border-radius: var(--radius);
      background: var(--surface-2);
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
      gap: 2px 10px;
      font-family: var(--font-display);
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1.15;
    }
    .name .pinyin {
      font-family: var(--font);
      font-size: 0.9375rem;
      font-weight: 400;
    }
    .description {
      color: var(--text-2);
      font-size: 0.9375rem;
    }
    /* One more fact in the panel: the cycle of the elements, or the force of the animal. */
    .link {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-top: 2px;
      color: var(--text);
      font-size: 0.875rem;
      font-weight: 600;
    }
    .link-icon {
      flex: none;
      color: var(--primary-ink);
    }
    .rule {
      display: flex;
      align-items: baseline;
      gap: 10px;
      color: var(--text-2);
      font-size: 0.875rem;
    }
    .rule-icon {
      flex: none;
      color: var(--accent-ink);
    }
    .badge {
      position: relative;
      flex: none;
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius);
      font-family: var(--font-brush);
      font-size: 1.75rem;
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
      top: 5px;
      right: 5px;
      font-size: 0.6875rem;
      color: var(--accent);
    }
    .force.yang .taiji {
      color: var(--accent-ink);
    }
    @media (max-width: 400px) {
      .main {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `,
})
export class ElementForce {
  readonly horoscope = input.required<Horoscope>();
  /** Which tile: the element or the force of the birth year. */
  readonly kind = input.required<'element' | 'force'>();

  protected readonly faYinYang = faYinYang;
  protected readonly faCalculator = faCalculator;
  protected readonly faArrowsSpin = faArrowsSpin;
  protected readonly faScaleBalanced = faScaleBalanced;

  /** Where the element of the year sits in the cycle of the five elements (wu xing). */
  protected readonly cycle = computed(() => elementCycle(this.horoscope().element.key));

  protected readonly lastDigit = computed(() => this.horoscope().chineseYear % 10);
  protected readonly even = computed(() => this.horoscope().chineseYear % 2 === 0);
}
