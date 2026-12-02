import { Component, computed, inject, input, linkedSignal, resource } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faQuoteLeft, faRotateRight, faStar } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage } from '../api/china-api';
import type { AnimalKey, Saying } from '../api/china.models';

/**
 * A random quote or characteristic of the animal, as a chat message. "Nieuwe quote" asks the
 * API for another one; a new horoscope starts again from the saying that came with it.
 */
@Component({
  selector: 'app-saying-bubble',
  imports: [FaIconComponent],
  template: `
    <div class="msg">
      <span class="avatar" lang="zh-Hans" aria-hidden="true">签</span>
      <div class="bubble">
        <p class="kind">
          @if (saying().kind === 'quote') {
            <fa-icon [icon]="faQuoteLeft" />
            <span lang="zh-Hans" aria-hidden="true">箴言</span> Wijsheid
          } @else {
            <fa-icon [icon]="faStar" />
            <span lang="zh-Hans" aria-hidden="true">特点</span> Eigenschap
          }
        </p>
        <p class="text" aria-live="polite">{{ saying().text }}</p>
        @if (next.error()) {
          <p class="error" role="alert">{{ problem() }}</p>
        }
        <button
          type="button"
          class="btn btn-secondary again"
          [disabled]="next.isLoading()"
          (click)="more()"
        >
          <fa-icon [icon]="faRotateRight" [animation]="next.isLoading() ? 'spin' : undefined" />
          {{ next.isLoading() ? 'Even schudden…' : 'Nieuwe quote' }}
          <span lang="zh-Hans" aria-hidden="true">换一句</span>
        </button>
      </div>
    </div>
  `,
  styles: `
    .bubble { display: grid; gap: 8px; justify-items: start; }
    .kind {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--red);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .text {
      font-family: var(--font-display);
      font-size: 1.0625rem;
      line-height: 1.5;
    }
    .again { min-height: 44px; padding: 0 16px; font-size: 0.9375rem; gap: 8px; }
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

  /** How many times "Nieuwe quote" was pressed for this horoscope: back to 0 for a new one. */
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
    this.asked.update((n) => n + 1);
  }
}
