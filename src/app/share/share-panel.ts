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
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faFacebookF,
  faFacebookMessenger,
  faLinkedinIn,
  faWhatsapp,
} from '@fortawesome/free-brands-svg-icons';
import { faShareNodes } from '@fortawesome/free-solid-svg-icons';
import { Profile } from '../profile/profile';
import { MessengerOutcome, ShareService } from './share.service';

/**
 * What the line under the buttons says after "Messenger":
 * - `paste`: Facebook opened and the link is on the clipboard, to paste in a chat (computer).
 * - `app`: the Messenger app did not open; the link is on the clipboard, to paste in a chat.
 * - `app-manual`: the app did not open and copying failed: the field with the link is the way out.
 * - `failed`: Facebook opened without the link and copying failed: select it in the field.
 */
type Note = 'idle' | 'paste' | 'app' | 'app-manual' | 'failed';

/** How long a message that needs no action stays (two short sentences to read). */
const NOTE_MS = 8000;

/**
 * How long the page waits for the Messenger app on a phone. An app that opens puts this page in
 * the background well within this time, and then nothing is said: it worked. Only a page that is
 * still in front after it (no Messenger on the device) tells where the link is.
 */
export const APP_WAIT_MS = 2500;

/**
 * Share the result: the details are in the link (query params), so whoever opens it sees the
 * same screen. The phone's own share sheet when there is one, then Messenger, WhatsApp, Facebook
 * and LinkedIn.
 */
@Component({
  selector: 'app-share-panel',
  imports: [FaIconComponent],
  host: { '(document:visibilitychange)': 'onVisibility()' },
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
        <!-- One row of equal buttons with icon and text. Where the card is too narrow for the
             text, all buttons show only their icon; the text stays in their name. -->
        <div class="actions" [class.four]="!canShare">
          @if (canShare) {
            <button type="button" class="btn btn-primary" title="Delen" (click)="share()">
              <fa-icon [icon]="faShareNodes" />
              <span class="label">Delen</span>
            </button>
          }
          <!-- Messenger has no share address that works everywhere, so it is a button: the app
               on a phone, Facebook in a new window on a computer. Without the share sheet it is
               the main action. -->
          <button
            type="button"
            class="btn"
            [class.btn-primary]="!canShare"
            [class.btn-secondary]="canShare"
            title="Delen via Messenger"
            [attr.aria-label]="
              onPhone ? 'Delen via Messenger' : 'Delen via Messenger (opent in een nieuw venster)'
            "
            (click)="messenger()"
          >
            <fa-icon [icon]="faFacebookMessenger" />
            <span class="label">Messenger</span>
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

        <p class="status" role="status" [class.failed]="note() === 'failed'">
          @switch (note()) {
            @case ('paste') {
              Link gekopieerd. Plak hem in je gesprek op Messenger.
            }
            @case ('app') {
              Opent Messenger niet? De link is gekopieerd: plak hem in een gesprek.
            }
            @case ('app-manual') {
              Opent Messenger niet? Kopieer dan de link hieronder.
            }
            @case ('failed') {
              Kopiëren lukte niet. Selecteer de link hieronder en plak hem in Messenger.
            }
          }
        </p>
        @if (note() === 'failed' || note() === 'app-manual') {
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
    /* The buttons, then the message about Messenger and the manual field, 12px apart. */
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
    /* Icon (15px) and text in every button once a column is about 147px wide: from 53rem with
       five columns, from 43rem with four. That width was measured for "Link kopiëren", the
       button "Messenger" took the place of, so every text of today fits on one line with room
       to spare ("WhatsApp" needs about 124px). */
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
  private readonly sharer = inject(ShareService);

  readonly profile = input.required<Profile>();
  /** E.g. "Wesley is een Paard (马)". Without it, a general line. */
  readonly headline = input<string>();

  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');

  protected readonly faShareNodes = faShareNodes;
  protected readonly faFacebookMessenger = faFacebookMessenger;

  protected readonly canShare = this.sharer.canShare();
  /** On a phone Messenger is the app; on a computer it opens a new window (said in its name). */
  protected readonly onPhone = this.sharer.onPhone();
  protected readonly note = signal<Note>('idle');

  /** Title, text and link of this result (the same as "Delen" in the page head uses). */
  private readonly message = computed(() => this.sharer.message(this.profile(), this.headline()));
  /** The full link to this result, on this site. */
  protected readonly url = computed(() => this.message().url);

  protected readonly links = computed(() => this.sharer.links(this.message()));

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
  /** Runs while the page waits to see whether the Messenger app opens (APP_WAIT_MS). */
  private appTimer: ReturnType<typeof setTimeout> | undefined;
  /** True once the page went to the background after "Messenger": the app took over. */
  private leftForApp = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.resetTimer);
      clearTimeout(this.appTimer);
    });
  }

  /** Scroll the card into view and move the keyboard focus to it (the "Delen" button above). */
  reveal(): void {
    const card = this.card().nativeElement;
    const still = this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  }

  protected async share(): Promise<void> {
    // Closed by the user, or not allowed: nothing to do, the other buttons stay.
    await this.sharer.share(this.message());
  }

  protected async messenger(): Promise<void> {
    this.leftForApp = false;
    clearTimeout(this.appTimer);
    const note = noteFor(await this.sharer.messenger(this.message()));
    if (note !== 'app' && note !== 'app-manual') return this.show(note);
    // On a phone: say nothing while Messenger opens. Only when this page is still in front after
    // a moment (no Messenger here) does it tell where the link is.
    this.show('idle');
    if (this.leftForApp) return;
    this.appTimer = setTimeout(() => {
      if (!this.leftForApp && this.document.visibilityState !== 'hidden') this.show(note);
    }, APP_WAIT_MS);
  }

  /** The page went to the background: Messenger opened, so there is nothing left to say. */
  protected onVisibility(): void {
    if (this.document.visibilityState !== 'hidden') return;
    this.leftForApp = true;
    clearTimeout(this.appTimer);
    if (this.note() === 'app' || this.note() === 'app-manual') this.show('idle');
  }

  private show(note: Note): void {
    this.note.set(note);
    clearTimeout(this.resetTimer);
    // A message with the field under it stays: the link in it is still needed.
    if (note === 'paste' || note === 'app') {
      this.resetTimer = setTimeout(() => this.note.set('idle'), NOTE_MS);
    }
  }
}

/** Facebook's own dialog holds the link: nothing to say. Else: where the link is now. */
function noteFor({ kind, copied }: MessengerOutcome): Note {
  if (kind === 'dialog') return 'idle';
  if (kind === 'app') return copied ? 'app' : 'app-manual';
  return copied ? 'paste' : 'failed';
}
