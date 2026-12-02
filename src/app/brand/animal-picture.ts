import { Component, computed, input } from '@angular/core';
import type { Animal } from '../api/china.models';

/**
 * The picture of a zodiac animal: the animal on a round lacquer-red seal with a gold ring,
 * and its character in a small paper stamp. One image for screen readers.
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
    <span class="stamp" lang="zh-Hans" aria-hidden="true">{{ animal().hanzi }}</span>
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
      background: radial-gradient(circle at 35% 30%, var(--red), var(--red-deep));
      box-shadow:
        inset 0 0 0 calc(var(--size) * 0.06) var(--red-deep),
        inset 0 0 0 calc(var(--size) * 0.075) var(--gold),
        0 0 0 calc(var(--size) * 0.03) var(--gold),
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
      background: var(--paper);
      color: var(--red);
      box-shadow:
        0 0 0 2px var(--gold),
        var(--shadow-sm);
      font-family: var(--font-brush);
      font-size: calc(var(--size) * 0.22);
      line-height: 1;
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
