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
import { faFacebookF, faLinkedinIn, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { faLink, faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { BRAND } from '../brand/brand';
import { Profile } from '../profile/profile';
import { shareLinks } from './share-links';

type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Share the result: the details are in the link (query params), so whoever opens it sees the
 * same screen. The phone's own share sheet when there is one, else copy, WhatsApp, Facebook, LinkedIn.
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

      <div class="tools">
        <!-- One row of equal buttons with icon and text. Where the card is too narrow for
             "Link kopiëren", all buttons show only their icon; the text stays in their name. -->
        <div class="actions" [class.four]="!canShare">
          @if (canShare) {
            <button type="button" class="btn btn-primary" title="Delen" (click)="share()">
              <fa-icon [icon]="faShareNodes" />
              <span class="label">Delen</span>
            </button>
          }
          <!-- Without the share sheet, copying the link is the main action. -->
          <button
            type="button"
            class="btn"
            [class.btn-primary]="!canShare"
            [class.btn-secondary]="canShare"
            title="Link kopiëren"
            (click)="copy()"
          >
            <fa-icon [icon]="faLink" />
            <span class="label">Link kopiëren</span>
          </button>
          @for (net of networks(); track net.name) {
            <!-- The name holds the visible text word for word (WCAG 2.5.3, label in name). -->
            <a
              class="btn btn-secondary net"
              [href]="net.href"
              [title]="'Delen via ' + net.name"
              [attr.aria-label]="'Delen via ' + net.name + ' (opent in een nieuw venster)'"
              target="_blank"
              rel="noopener noreferrer"
            >
              <fa-icon [icon]="net.icon" />
              <span class="label">{{ net.name }}</span>
            </a>
          }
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
      </div>
    </section>
  `,
  styles: `
    /* The card takes the full row; container queries pick the buttons from its own width. */
    :host {
      display: grid;
      min-width: 0;
      container-type: inline-size;
    }
    /* A flex column (from .card): the text on top, the row of buttons pinned to the bottom. */
    .share {
      gap: 20px;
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
    /* The buttons, then the copy message and the manual field, 12px apart. */
    .tools {
      display: grid;
      gap: 12px;
      min-width: 0;
      margin-top: auto;
    }
    /* Always one row of equally wide columns (five, or four without the share sheet), 40px
       high like every button. 8px apart on the narrowest cards, 12px from 22rem. */
    .actions {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: 8px;
      min-width: 0;
    }
    .actions .btn {
      min-width: 0;
      padding: 0;
    }
    /* Icon only: an 18px icon. */
    .actions fa-icon {
      font-size: 1.125rem;
    }
    /* Icon only: the text is hidden visually, but stays in the button's name. */
    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    @container (min-width: 22rem) {
      .actions {
        gap: 12px;
      }
    }
    /* Icon (15px) and text in every button once a column fits the longest text, "Link
       kopiëren", on one line (about 147px with 12px padding; "WhatsApp" needs about 124px):
       from 53rem with five columns, from 43rem with four. */
    @container (min-width: 53rem) {
      .actions .label {
        position: static;
        width: auto;
        height: auto;
        margin: 0;
        overflow: visible;
        clip-path: none;
      }
      .actions .btn {
        padding: 0 12px;
      }
      .actions fa-icon {
        font-size: 0.9375rem;
      }
    }
    @container (min-width: 43rem) {
      .four .label {
        position: static;
        width: auto;
        height: auto;
        margin: 0;
        overflow: visible;
        clip-path: none;
      }
      .four .btn {
        padding: 0 12px;
      }
      .four fa-icon {
        font-size: 0.9375rem;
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

  /** The networks, as icon buttons in this order. */
  protected readonly networks = computed(() => {
    const links = this.links();
    return [
      { name: 'WhatsApp', icon: faWhatsapp, href: links.whatsapp },
      { name: 'Facebook', icon: faFacebookF, href: links.facebook },
      { name: 'LinkedIn', icon: faLinkedinIn, href: links.linkedin },
    ];
  });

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
