import { Component, input } from '@angular/core';
import type { AnimalKey, Saying } from '../api/china.models';
import { SayingBox } from '../ui/saying-box/saying-box';

/**
 * Dashboard card "Wijsheid voor jou": a box with a quote ("Spreuk") and a box with a feature
 * ("Eigenschap") of the animal, each with its own button and its own shuffled stack. The saying
 * of the horoscope starts in the box of its kind; the other box loads the first of its stack.
 * Side by side where there is room (equally tall), one below the other on a phone.
 */
@Component({
  selector: 'app-saying-bubble',
  imports: [SayingBox],
  template: `
    <section class="card wisdom" aria-labelledby="wisdom-title">
      <h2 id="wisdom-title" class="card-label">Wijsheid voor jou</h2>
      <div class="boxes">
        <app-saying-box
          [animal]="animal()"
          kind="quote"
          [initial]="initial().kind === 'quote' ? initial() : undefined"
        />
        <app-saying-box
          [animal]="animal()"
          kind="feature"
          [initial]="initial().kind === 'feature' ? initial() : undefined"
        />
      </div>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
    }
    /* A flex column (from .card): the label, then the boxes fill the rest of the card. */
    .wisdom {
      gap: 12px;
      height: 100%;
    }
    .card-label {
      margin: 0;
    }
    /* Two columns once both boxes get 16rem; in a row they are equally tall. */
    .boxes {
      display: grid;
      flex: 1 0 auto;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
      gap: 12px;
    }
  `,
})
export class SayingBubble {
  readonly animal = input.required<AnimalKey>();
  /** The saying that came with the horoscope. */
  readonly initial = input.required<Saying>();
}
