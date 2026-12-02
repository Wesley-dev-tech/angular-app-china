import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFacebookF, faWhatsapp, faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { faLink, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { BRAND } from '../brand/brand';
import { Profile } from '../profile/profile';
import { shareLinks } from './share-links';

type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Share the result: the details are in the link (query params), so whoever opens it sees the
 * same screen. The phone's own share sheet when there is one, else copy, WhatsApp, Facebook, X.
 */
@Component({
  selector: 'app-share-panel',
  imports: [FaIconComponent],
  template: `
    <section #card class="card share" aria-labelledby="share-title" tabindex="-1">
      <div class="intro">
        <p class="card-label">Delen</p>
        <h2 id="share-title">Deel je geluksbericht</h2>
        <p class="note">
          De link bevat je naam, geboortedatum en stad. Wie hem opent, ziet dit scherm.
        </p>
      </div>

      <div class="card-actions">
        @if (canShare) {
          <button type="button" class="btn btn-primary" (click)="share()">
            <fa-icon [icon]="faShareNodes" /> Delen...
          </button>
        }
        <button type="button" class="btn btn-secondary" (click)="copy()">
          <fa-icon [icon]="faLink" /> Link kopiëren
        </button>

        <ul class="networks" aria-label="Delen via">
          <li>
            <a
              class="btn btn-secondary net"
              [href]="links().whatsapp"
              target="_blank"
              rel="noopener noreferrer"
            >
              <fa-icon [icon]="faWhatsapp" />
              WhatsApp<span class="sr-only"> (opent in een nieuw venster)</span>
            </a>
          </li>
          <li>
            <a
              class="btn btn-secondary net"
              [href]="links().facebook"
              target="_blank"
              rel="noopener noreferrer"
            >
              <fa-icon [icon]="faFacebookF" />
              Facebook<span class="sr-only"> (opent in een nieuw venster)</span>
            </a>
          </li>
          <li>
            <a
              class="btn btn-secondary net"
              [href]="links().x"
              target="_blank"
              rel="noopener noreferrer"
            >
              <fa-icon [icon]="faXTwitter" />
              X<span class="sr-only"> (opent in een nieuw venster)</span>
            </a>
          </li>
        </ul>
      </div>

      <p class="status" role="status" [class.failed]="copyState() === 'failed'">
        @switch (copyState()) {
          @case ('copied') {
            Gekopieerd! Plak de link waar je wil.
          }
          @case ('failed') {
            Kopiëren lukte niet. Selecteer de link hieronder.
          }
        }
      </p>
      @if (copyState() === 'failed') {
        <input
          class="input manual"
          type="text"
          readonly
          [value]="url()"
          aria-label="Link om te delen"
        />
      }
    </section>
  `,
  styles: `
    /* The card is as wide as its grid cell: narrow (a third) on desktop, the full row on
       tablets and phones. A container query picks the layout from the card's own width. */
    :host {
      display: grid;
      min-width: 0;
      container-type: inline-size;
    }
    /* Narrow: a flex column (from .card), the buttons pinned to the bottom. */
    .share {
      gap: 12px;
      height: 100%;
    }
    .intro {
      display: grid;
      gap: 6px;
      min-width: 0;
    }
    .card-label {
      margin: 0;
    }
    .note {
      color: var(--text-2);
      font-size: 0.9375rem;
      max-width: 60ch;
    }
    .card-actions {
      gap: 8px;
      padding-top: 8px;
    }
    .card-actions > .btn {
      flex: 1 1 auto;
    }
    .networks {
      display: flex;
      flex: 1 1 100%;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .networks li {
      display: grid;
      flex: 1 1 auto;
    }
    .btn {
      gap: 8px;
    }
    .net {
      padding: 0 12px;
    }
    /* From a third of the desktop grid on: the three networks on one row. */
    @container (min-width: 20rem) {
      .networks {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
        gap: 6px;
      }
    }
    /* Wide: the text on the left, the buttons on the right, on one line. */
    @container (min-width: 46rem) {
      .share {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px 32px;
      }
      .card-actions {
        margin-top: 0;
        padding-top: 0;
        max-width: 30rem;
      }
      .status,
      .manual {
        grid-column: 1 / -1;
      }
    }
    .status {
      color: var(--secondary-ink);
      font-size: 0.875rem;
      font-weight: 600;
    }
    .status.failed {
      color: var(--danger);
    }
    .status:empty {
      display: none;
    }
    .manual {
      min-height: 44px;
      font-size: 0.875rem;
    }
  `,
})
export class SharePanel {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  readonly profile = input.required<Profile>();
  /** E.g. "Wesley is een Paard (马)". Without it, a general line. */
  readonly headline = input<string>();

  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');

  protected readonly faShareNodes = faShareNodes;
  protected readonly faLink = faLink;
  protected readonly faWhatsapp = faWhatsapp;
  protected readonly faFacebookF = faFacebookF;
  protected readonly faXTwitter = faXTwitter;

  protected readonly canShare = typeof navigator !== 'undefined' && 'share' in navigator;
  protected readonly copyState = signal<CopyState>('idle');

  /** The full link to this result, on this site. */
  protected readonly url = computed(() => {
    const tree = this.router.createUrlTree(['/horoscoop'], { queryParams: this.profile() });
    return new URL(this.router.serializeUrl(tree), this.document.baseURI).href;
  });

  private readonly text = computed(
    () =>
      `${this.headline() ?? 'Mijn Chinese horoscoop'}. Ontdek jouw dier en je weer op ${BRAND.hanzi} ${BRAND.latin}:`,
  );

  protected readonly links = computed(() => shareLinks(this.text(), this.url()));

  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  /** Scroll the card into view and move the keyboard focus to it (the "Delen" button above). */
  reveal(): void {
    const card = this.card().nativeElement;
    const still = this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  }

  protected async share(): Promise<void> {
    try {
      await navigator.share({
        title: `${BRAND.hanzi} ${BRAND.latin}`,
        text: this.text(),
        url: this.url(),
      });
    } catch {
      // Closed by the user, or not allowed: nothing to do, the other buttons stay.
    }
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.url());
      this.copyState.set('copied');
    } catch {
      this.copyState.set('failed');
    }
    clearTimeout(this.resetTimer);
    if (this.copyState() === 'copied') {
      this.resetTimer = setTimeout(() => this.copyState.set('idle'), 4000);
    }
  }
}
