import { Component, computed, input } from '@angular/core';
import type { Animal } from '../api/china.models';

/**
 * The picture of a zodiac animal: the animal on a round seal in the primary colour with an
 * accent ring, and its character in a small stamp. One image for screen readers.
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
  template: `
    <span class="emoji" aria-hidden="true">{{ animal().emoji }}</span>
    <span class="stamp" lang="zh-Hans" aria-hidden="true">{{ animal().hanzi }}</span>
  `,
  styles: `
    :host {
      --seal-deep: color-mix(in oklab, var(--primary), rgb(var(--shadow-colour)) 35%);
      position: relative;
      display: inline-grid;
      place-items: center;
      flex: none;
      width: var(--size);
      height: var(--size);
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, var(--primary), var(--seal-deep));
      color: var(--on-primary);
      box-shadow:
        inset 0 0 0 calc(var(--size) * 0.06) var(--seal-deep),
        inset 0 0 0 calc(var(--size) * 0.075) var(--accent),
        0 0 0 calc(var(--size) * 0.03) var(--accent),
        var(--shadow);
    }
    .emoji {
      font-size: calc(var(--size) * 0.5);
      line-height: 1;
    }
    .stamp {
      position: absolute;
      right: calc(var(--size) * -0.04);
      bottom: calc(var(--size) * -0.04);
      display: grid;
      place-items: center;
      width: calc(var(--size) * 0.34);
      height: calc(var(--size) * 0.34);
      border-radius: var(--radius-sm);
      background: var(--surface);
      color: var(--primary-ink);
      box-shadow:
        0 0 0 2px var(--accent),
        var(--shadow-sm);
      font-family: var(--font-brush);
      font-size: calc(var(--size) * 0.22);
      line-height: 1;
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

  protected readonly label = computed(
    () => `Afbeelding: ${this.animal().name} (${this.animal().hanzi}, ${this.animal().pinyin})`,
  );
}
