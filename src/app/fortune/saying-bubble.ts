import { Component, computed, inject, input, linkedSignal, resource } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faQuoteLeft, faRotateRight, faStar } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { AnimalKey, Saying } from '../api/china.models';

/**
 * Dashboard card: a random quote or characteristic of the animal, set large. "Nieuwe wijsheid"
 * asks the API for another one; a new horoscope starts again from the saying that came with it.
 */
@Component({
  selector: 'app-saying-bubble',
  imports: [FaIconComponent],
  template: `
    <section class="card wisdom" aria-labelledby="wisdom-title">
      <h2 id="wisdom-title" class="section-title">
        {{ saying().kind === 'quote' ? 'Wijsheid voor jou' : 'Eigenschap van je dier' }}
      </h2>
      <div class="quote">
        <fa-icon class="mark" [icon]="saying().kind === 'quote' ? faQuoteLeft : faStar" />
        <p class="text" aria-live="polite">{{ saying().text }}</p>
      </div>
      @if (next.error()) {
        <p class="error" role="alert">{{ problem() }}</p>
      }
      <button
        type="button"
        class="btn btn-secondary again"
        [attr.aria-disabled]="next.isLoading()"
        (click)="more()"
      >
        <fa-icon [icon]="faRotateRight" [animation]="next.isLoading() ? 'spin' : undefined" />
        {{ next.isLoading() ? 'Even schudden…' : 'Nieuwe wijsheid' }}
      </button>
    </section>
  `,
  styles: `
    :host {
      display: grid;
      min-width: 0;
    }
    .wisdom {
      display: grid;
      grid-template-rows: auto 1fr auto;
      justify-items: start;
      gap: 16px;
    }
    .quote {
      display: grid;
      gap: 12px;
      align-content: start;
    }
    .mark {
      font-size: 2rem;
      line-height: 1;
      color: var(--accent-ink);
    }
    .text {
      font-family: var(--font-display);
      font-size: clamp(1.25rem, 1.1rem + 0.6vw, 1.5rem);
      font-weight: 600;
      line-height: 1.4;
      letter-spacing: -0.01em;
      text-wrap: pretty;
      overflow-wrap: anywhere;
    }
    .again {
      gap: 8px;
    }
    /* aria-disabled instead of disabled: the button keeps the keyboard focus while it loads. */
    .again[aria-disabled='true'] {
      cursor: progress;
      opacity: 0.7;
    }
  `,
})
export class SayingBubble {
  private readonly api = inject(ChinaApi);

  protected readonly faQuoteLeft = faQuoteLeft;
  protected readonly faStar = faStar;
  protected readonly faRotateRight = faRotateRight;

  readonly animal = input.required<AnimalKey>();
  /** The saying that came with the horoscope. */
  readonly initial = input.required<Saying>();

  /** How many times "Nieuwe wijsheid" was pressed for this horoscope: back to 0 for a new one. */
  private readonly asked = linkedSignal({ source: this.initial, computation: () => 0 });

  protected readonly next = resource({
    params: () => (this.asked() > 0 ? { animal: this.animal(), n: this.asked() } : undefined),
    loader: ({ params, abortSignal }) => this.api.saying(params.animal, abortSignal),
  });

  /** The last new saying, or the first one; a failed request keeps what was shown. */
  private readonly shown = linkedSignal<Saying | undefined, Saying>({
    source: () => (this.next.hasValue() ? this.next.value() : undefined),
    computation: (fresh, previous) => fresh ?? previous?.value ?? this.initial(),
  });
  protected readonly saying = computed(() => (this.asked() === 0 ? this.initial() : this.shown()));

  protected readonly problem = computed(() => errorMessage(this.next.error()));

  protected more(): void {
    if (this.next.isLoading()) return;
    this.asked.update((n) => n + 1);
  }
}
