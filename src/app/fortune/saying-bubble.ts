import { Component, input } from '@angular/core';
import type { AnimalKey, Saying } from '../api/china.models';
import { SayingBox } from '../ui/saying-box/saying-box';

/**
 * Two dashboard cards in the bento, built like Element and Kracht: "Spreuk voor jou" (a quote)
 * and "Eigenschap van je dier" (a feature), each with its own button and shuffled stack. The
 * saying of the horoscope starts in the card of its kind; the other card loads the first of its
 * stack.
 *
 * The host takes a full bento row (fortune-page.css) and shares the columns of the bento
 * (subgrid): from 768px the cards are 6 + 6 columns, with the same edges and gap as Element and
 * Kracht, and equally tall. Below that they stack with the gap of the bento.
 */
@Component({
  selector: 'app-saying-bubble',
  imports: [SayingBox],
  template: `
    <app-saying-box
      class="quote"
      variant="card"
      [animal]="animal()"
      kind="quote"
      [initial]="initial().kind === 'quote' ? initial() : undefined"
    />
    <app-saying-box
      class="feature"
      variant="card"
      [animal]="animal()"
      kind="feature"
      [initial]="initial().kind === 'feature' ? initial() : undefined"
    />
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--gap);
      min-width: 0;
    }
    @media (min-width: 768px) {
      :host {
        grid-template-columns: subgrid;
      }
      .quote {
        grid-column: 1 / span 6;
      }
      .feature {
        grid-column: 7 / span 6;
      }
    }
  `,
})
export class SayingBubble {
  readonly animal = input.required<AnimalKey>();
  /** The saying that came with the horoscope. */
  readonly initial = input.required<Saying>();
}
