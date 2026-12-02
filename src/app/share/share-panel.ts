import { Component, computed, DestroyRef, DOCUMENT, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFacebookF, faWhatsapp, faXTwitter } from '@fortawesome/free-brands-svg-icons';
import { faLink, faShareNodes } from '@fortawesome/free-solid-svg-icons';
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
    <section class="card share" aria-labelledby="share-title">
      <h2 id="share-title">
        <span class="brush" lang="zh-Hans" aria-hidden="true">分享</span> Deel je geluksbericht
      </h2>
      <p class="cell-note">
        De link bevat je naam, geboortedatum en stad. Wie hem opent, ziet dit scherm.
      </p>

      <div class="actions">
        @if (canShare) {
          <button type="button" class="btn btn-primary" (click)="share()">
            <fa-icon [icon]="faShareNodes" /> Delen…
          </button>
        }
        <button type="button" class="btn btn-secondary" (click)="copy()">
          <fa-icon [icon]="faLink" /> Link kopiëren
        </button>
      </div>

      <ul class="networks">
        <li>
          <a class="net whatsapp" [href]="links().whatsapp" target="_blank" rel="noopener noreferrer">
            <fa-icon [icon]="faWhatsapp" />
            WhatsApp<span class="sr-only"> (opent in een nieuw venster)</span>
          </a>
        </li>
        <li>
          <a class="net facebook" [href]="links().facebook" target="_blank" rel="noopener noreferrer">
            <fa-icon [icon]="faFacebookF" />
            Facebook<span class="sr-only"> (opent in een nieuw venster)</span>
          </a>
        </li>
        <li>
          <a class="net x" [href]="links().x" target="_blank" rel="noopener noreferrer">
            <fa-icon [icon]="faXTwitter" />
            X<span class="sr-only"> (opent in een nieuw venster)</span>
          </a>
        </li>
      </ul>

      <p class="status" role="status" [class.failed]="copyState() === 'failed'">
        @switch (copyState()) {
          @case ('copied') { Gekopieerd! Plak de link waar je wil. }
          @case ('failed') { Kopiëren lukte niet. Selecteer de link hieronder. }
        }
      </p>
      @if (copyState() === 'failed') {
        <input class="manual" type="text" readonly [value]="url()" aria-label="Link om te delen" />
      }
    </section>
  `,
  styles: `
    .share { display: grid; gap: 16px; }
    h2 {
      display: flex;
      align-items: baseline;
      gap: 8px;
      font-family: var(--font-display);
      font-size: 1.125rem;
    }
    h2 .brush { color: var(--red); font-size: 1.5rem; line-height: 1; }
    .actions,
    .networks { display: flex; flex-wrap: wrap; gap: 8px; }
    .networks { margin: 0; padding: 0; list-style: none; }
    .actions .btn { gap: 8px; }
    .net {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      padding: 0 16px;
      border-radius: var(--radius-pill);
      color: #fff;
      font-weight: 700;
      text-decoration: none;
      transition: filter 0.18s var(--ease);
    }
    .net:hover { color: #fff; filter: brightness(0.9); }
    /*
     * Brand colours stay hard-coded on purpose: they are the networks' own colours, not ours.
     * Each is darkened where needed so white text keeps at least 4.5:1 (WCAG AA):
     * WhatsApp #0f7a40 (5.4:1), Facebook #1565d8 (5.4:1), X #000 (21:1).
     */
    .whatsapp { background: #0f7a40; }
    .facebook { background: #1565d8; }
    .x { background: #000; }
    .status { min-height: 1.5em; color: var(--jade); font-size: 0.875rem; font-weight: 600; }
    .status.failed { color: var(--red); }
    .status:empty { min-height: 0; }
    .manual {
      width: 100%;
      min-height: 44px;
      padding: 8px 12px;
      border: 1px solid var(--ink-2);
      border-radius: var(--radius-sm);
      background: var(--surface);
      font-size: 0.875rem;
    }
  `,
})
export class SharePanel {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  readonly profile = input.required<Profile>();
  /** E.g. "Wesley is een Paard 🐴 (马)". Without it, a general line. */
  readonly headline = input<string>();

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
    () => `${this.headline() ?? 'Mijn Chinese horoscoop'} · Ontdek jouw dier en je weer op 福信 FuXin:`,
  );

  protected readonly links = computed(() => shareLinks(this.text(), this.url()));

  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  protected async share(): Promise<void> {
    try {
      await navigator.share({ title: '福信 FuXin', text: this.text(), url: this.url() });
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
