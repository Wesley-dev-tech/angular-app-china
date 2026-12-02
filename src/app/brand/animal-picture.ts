import { Component, computed, input } from '@angular/core';
import type { Animal } from '../api/china.models';
import { article } from '../zodiac/zodiac';

/**
 * The picture of a zodiac animal: a seal (印章) like the JiRi logo, a flat square in the primary
 * colour with a thin accent rim and the animal's character in brush script. One image for
 * screen readers.
 *
 * Every colour is a role token, so the seal follows the theme (light and dark).
 */
@Component({
  selector: 'app-animal-picture',
  host: {
    role: 'img',
    '[attr.aria-label]': 'label()',
    '[style.--size]': 'cssSize()',
  },
  template: `<span class="hanzi" lang="zh-Hans" aria-hidden="true">{{ animal().hanzi }}</span>`,
  styles: `
    :host {
      position: relative;
      display: inline-grid;
      place-items: center;
      flex: none;
      width: var(--size);
      height: var(--size);
      border-radius: calc(var(--size) * 0.25);
      background: var(--primary);
      color: var(--on-primary);
      box-shadow: var(--shadow-sm);
    }
    /* The rim of the seal, as on the logo. */
    :host::before {
      content: '';
      position: absolute;
      inset: calc(var(--size) * 0.07);
      border: max(1px, calc(var(--size) * 0.02)) solid var(--accent);
      border-radius: calc(var(--size) * 0.19);
    }
    .hanzi {
      font-family: var(--font-brush);
      font-size: calc(var(--size) * 0.56);
      line-height: 1;
      /* Brush characters sit a little high in their box. */
      transform: translateY(calc(var(--size) * 0.03));
    }
  `,
})
export class AnimalPicture {
  readonly animal = input.required<Animal>();
  /** Width and height: a number in px, or any CSS length such as "clamp(112px, 20vw, 176px)". */
  readonly size = input<number | string>(120);

  protected readonly cssSize = computed(() => {
    const size = this.size();
    return typeof size === 'number' ? `${size}px` : size;
  });

  /** "Zegel van het Paard (马, mǎ)", "Zegel van de Tijger (虎, hǔ)": the article per animal. */
  protected readonly label = computed(() => {
    const a = this.animal();
    return `Zegel van ${article(a.key)} ${a.name} (${a.hanzi}, ${a.pinyin})`;
  });
}
