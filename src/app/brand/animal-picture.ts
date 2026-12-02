import { Component, computed, input } from '@angular/core';
import type { Animal } from '../api/china.models';

/**
 * The picture of a zodiac animal: the animal on a round red paper cut with a gold rim,
 * and its character in a small seal. One image for screen readers.
 */
@Component({
  selector: 'app-animal-picture',
  host: {
    role: 'img',
    '[attr.aria-label]': 'label()',
    '[style.--size]': 'size() + "px"',
  },
  template: `
    <span class="emoji" aria-hidden="true">{{ animal().emoji }}</span>
    <span class="seal" lang="zh-Hans" aria-hidden="true">{{ animal().hanzi }}</span>
  `,
  styles: `
    :host {
      position: relative;
      display: inline-grid;
      place-items: center;
      flex: none;
      width: var(--size);
      height: var(--size);
      border-radius: 50%;
      background:
        radial-gradient(circle at 50% 50%, transparent 54%, rgb(255 255 255 / 0.18) 55% 57%, transparent 58%),
        repeating-conic-gradient(from 0deg, rgb(255 255 255 / 0.08) 0 15deg, transparent 15deg 30deg),
        radial-gradient(circle at 35% 30%, #ef5350, #c62828 70%, #8e1b1b);
      box-shadow:
        0 0 0 calc(var(--size) * 0.04) #e8b54a,
        0 8px 20px -10px rgb(142 27 27 / 0.8);
    }
    .emoji {
      font-size: calc(var(--size) * 0.52);
      line-height: 1;
      filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.25));
    }
    .seal {
      position: absolute;
      right: calc(var(--size) * -0.04);
      bottom: calc(var(--size) * -0.04);
      display: grid;
      place-items: center;
      width: calc(var(--size) * 0.34);
      height: calc(var(--size) * 0.34);
      border-radius: 22%;
      background: #fff8e1;
      color: #8e1b1b;
      box-shadow: 0 0 0 2px #e8b54a;
      font-family: var(--font-hanzi);
      font-size: calc(var(--size) * 0.2);
      font-weight: 700;
    }
  `,
})
export class AnimalPicture {
  readonly animal = input.required<Animal>();
  /** Width and height in px. */
  readonly size = input(120);

  protected readonly label = computed(
    () => `Afbeelding: ${this.animal().name} (${this.animal().hanzi}, ${this.animal().pinyin})`,
  );
}
