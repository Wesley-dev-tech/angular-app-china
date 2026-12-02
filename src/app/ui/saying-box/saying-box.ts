import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  resource,
  untracked,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPaw, faQuoteLeft, faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { ChinaApi, errorMessage, type SayingKind } from '../../api/china-api';
import type { AnimalKey, Saying } from '../../api/china.models';

let nextId = 0;

/** The box shows sayings for one animal and kind, and maybe starts from a given one. */
interface Context {
  animal: AnimalKey;
  kind: SayingKind;
  initial: Saying | undefined;
}

/**
 * One box with a quote ("Spreuk") or a feature ("Eigenschap") of an animal and a button for the
 * next one. Quotes and features each come from their own shuffled stack (ChinaApi.saying): all
 * of them once before any comes back, and the one on screen never comes right back. Without an
 * `initial` saying the box loads the first one itself. Only the result is announced (a polite,
 * atomic live region per box).
 */
@Component({
  selector: 'app-saying-box',
  imports: [FaIconComponent],
  template: `
    <section class="box" [attr.aria-labelledby]="titleId">
      <h3 class="title" [id]="titleId">
        <span class="icon"><fa-icon [icon]="kind() === 'quote' ? faQuoteLeft : faPaw" /></span>
        {{ kind() === 'quote' ? 'Spreuk' : 'Eigenschap' }}
      </h3>
      <div class="panel">
        <div class="saying" aria-live="polite" aria-atomic="true">
          @if (saying(); as s) {
            <p class="text">{{ s.text }}</p>
          }
        </div>
        @if (!saying() && next.isLoading()) {
          <p class="note">Even geduld, de {{ noun() }} wordt geladen.</p>
        }
        @if (next.error()) {
          <p class="error" role="alert">{{ problem() }}</p>
        }
      </div>
      <button
        type="button"
        class="btn again"
        [class.btn-primary]="primary()"
        [class.btn-secondary]="!primary()"
        [attr.aria-disabled]="next.isLoading()"
        (click)="more()"
      >
        <fa-icon [icon]="faRotateRight" [animation]="next.isLoading() ? 'spin' : undefined" />
        Nieuwe {{ noun() }}
      </button>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      min-width: 0;
    }
    /* A flex column: title, the filled panel, the button. When the row is taller than the box,
       the panel grows (a filled part, never an empty band). */
    .box {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 16px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: var(--surface);
    }
    .title {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      color: var(--text-2);
      font-family: var(--font);
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.2;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .icon {
      display: grid;
      place-items: center;
      flex: none;
      width: 32px;
      height: 32px;
      border-radius: var(--radius-sm);
      background: var(--primary-soft);
      color: var(--primary-ink);
      font-size: 0.875rem;
    }
    .panel {
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
      justify-content: center;
      gap: 8px;
      padding: 16px;
      border-radius: var(--radius-sm);
      background: var(--surface-2);
    }
    .text {
      font-family: var(--font-display);
      font-size: 1.125rem;
      font-weight: 600;
      line-height: 1.45;
      text-wrap: pretty;
      overflow-wrap: anywhere;
    }
    .note {
      color: var(--text-2);
      font-size: 0.9375rem;
    }
    .again {
      align-self: flex-start;
    }
  `,
})
export class SayingBox {
  private readonly api = inject(ChinaApi);

  protected readonly faQuoteLeft = faQuoteLeft;
  protected readonly faPaw = faPaw;
  protected readonly faRotateRight = faRotateRight;
  protected readonly titleId = `saying-box-${nextId++}`;

  readonly animal = input.required<AnimalKey>();
  readonly kind = input.required<SayingKind>();
  /** The saying to start with (the one of the horoscope); it counts as seen in its stack. */
  readonly initial = input<Saying>();
  /** A green button (the main action) instead of a white one. */
  readonly primary = input(false);

  protected readonly noun = computed(() => (this.kind() === 'quote' ? 'spreuk' : 'eigenschap'));

  private readonly context = computed<Context>(() => ({
    animal: this.animal(),
    kind: this.kind(),
    initial: this.initial(),
  }));

  /** How many times the button was pressed: back to 0 for another animal, kind or start. */
  private readonly asked = linkedSignal({ source: this.context, computation: () => 0 });

  /** The next saying from the stack; nothing to load while the given start is on screen. */
  protected readonly next = resource({
    params: () => {
      const { animal, kind, initial } = this.context();
      const n = this.asked();
      return n === 0 && initial ? undefined : { animal, kind, n };
    },
    loader: ({ params, abortSignal }): Promise<Saying> =>
      this.api.saying(params.animal, params.kind, abortSignal, untracked(this.saying)),
  });

  /**
   * What is on screen: the start (if any), then the last new one. A failed request keeps what
   * was shown; another animal, kind or start begins again.
   */
  private readonly shown: WritableSignal<Saying | undefined> = linkedSignal<
    { context: Context; fresh: Saying | undefined },
    Saying | undefined
  >({
    source: () => ({
      context: this.context(),
      fresh: this.next.hasValue() ? this.next.value() : undefined,
    }),
    computation: ({ context, fresh }, previous) =>
      fresh ?? (previous?.source.context === context ? previous.value : context.initial),
  });
  protected readonly saying: Signal<Saying | undefined> = this.shown.asReadonly();

  protected readonly problem = computed(() => errorMessage(this.next.error()));

  protected more(): void {
    if (this.next.isLoading()) return;
    this.asked.update((n) => n + 1);
  }
}
