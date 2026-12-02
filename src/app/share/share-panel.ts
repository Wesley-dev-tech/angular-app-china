import { Component, computed, DestroyRef, DOCUMENT, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Profile } from '../profile/profile';
import { shareLinks } from './share-links';

type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Share the result: the details are in the link (query params), so whoever opens it sees the
 * same screen. The phone's own share sheet when there is one, else copy, WhatsApp, Facebook, X.
 */
@Component({
  selector: 'app-share-panel',
  template: `
    <section class="card share" aria-labelledby="share-title">
      <h2 id="share-title">
        <span lang="zh-Hans" aria-hidden="true">分享</span> Deel je geluksbericht
      </h2>
      <p class="cell-note">
        De link bevat je naam, geboortedatum en stad. Wie hem opent, ziet dit scherm.
      </p>

      <div class="actions">
        @if (canShare) {
          <button type="button" class="btn btn-primary" (click)="share()">
            <span aria-hidden="true">📤</span> Delen…
          </button>
        }
        <button type="button" class="btn btn-secondary" (click)="copy()">
          <span aria-hidden="true">🔗</span> Link kopiëren
        </button>
      </div>

      <ul class="networks">
        <li>
          <a class="net whatsapp" [href]="links().whatsapp" target="_blank" rel="noopener noreferrer">
            WhatsApp<span class="sr-only"> (opent in een nieuw venster)</span>
          </a>
        </li>
        <li>
          <a class="net facebook" [href]="links().facebook" target="_blank" rel="noopener noreferrer">
            Facebook<span class="sr-only"> (opent in een nieuw venster)</span>
          </a>
        </li>
        <li>
          <a class="net x" [href]="links().x" target="_blank" rel="noopener noreferrer">
            X<span class="sr-only"> (opent in een nieuw venster)</span>
          </a>
        </li>
      </ul>

      <p class="status" role="status">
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
    .share { display: grid; gap: 10px; }
    h2 { font-size: 17px; font-weight: 600; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .networks { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .net {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 16px;
      border-radius: 999px;
      color: #fff;
      font-weight: 600;
      text-decoration: none;
    }
    .net:hover { filter: brightness(0.92); }
    /* Brand colours, darkened where white text needs it (AA). */
    .whatsapp { background: #0f7a40; }
    .facebook { background: #1565d8; }
    .x { background: #000; }
    .status { min-height: 1.5em; color: var(--green-ink); font-size: 14px; }
    .status:empty { min-height: 0; }
    .manual {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      font-size: 14px;
    }
  `,
})
export class SharePanel {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  readonly profile = input.required<Profile>();
  /** E.g. "Wesley is een Paard 🐴 (马)". Without it, a general line. */
  readonly headline = input<string>();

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
