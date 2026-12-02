import { DOCUMENT, inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { BRAND } from '../brand/brand';
import { Profile } from '../profile/profile';
import { ShareLinks, shareLinks } from './share-links';

/** What we share: the same for the share sheet, the copied link and the networks. */
export interface ShareMessage {
  title: string;
  text: string;
  url: string;
}

/**
 * How a share ended: the sheet was used, the user closed it, the link was copied instead, or
 * neither worked (then the share card with its manual copy field is the way out).
 */
export type ShareOutcome = 'shared' | 'cancelled' | 'copied' | 'failed';

/**
 * Sharing a result, in one place for the "Delen" button in the page head and the share card:
 * the message (the details travel in the link), the device's share sheet and the clipboard.
 */
@Service()
export class ShareService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  /** True when the device has its own share sheet. */
  canShare(): boolean {
    return typeof this.document.defaultView?.navigator.share === 'function';
  }

  /** The message for a profile. The headline is e.g. "Wesley is een Paard (马)". */
  message(profile: Profile, headline?: string): ShareMessage {
    const tree = this.router.createUrlTree(['/horoscoop'], { queryParams: profile });
    return {
      title: `${BRAND.hanzi} ${BRAND.latin}`,
      text: `${headline ?? 'Mijn Chinese horoscoop'}. Ontdek jouw dier en je weer op ${BRAND.hanzi} ${BRAND.latin}:`,
      url: new URL(this.router.serializeUrl(tree), this.document.baseURI).href,
    };
  }

  /** The share links of the networks for a message. */
  links(message: ShareMessage): ShareLinks {
    return shareLinks(message.text, message.url);
  }

  /** Opens the share sheet. Closing it (AbortError) is the user's choice, not an error. */
  async share(message: ShareMessage): Promise<'shared' | 'cancelled' | 'failed'> {
    try {
      await this.document.defaultView!.navigator.share(message);
      return 'shared';
    } catch (error) {
      return isAbort(error) ? 'cancelled' : 'failed';
    }
  }

  /** Puts the link on the clipboard; false when the browser does not allow it. */
  async copy(url: string): Promise<boolean> {
    try {
      await this.document.defaultView!.navigator.clipboard.writeText(url);
      return true;
    } catch {
      return false;
    }
  }

  /** The share sheet when there is one; without it (or when it fails) the link is copied. */
  async shareOrCopy(message: ShareMessage): Promise<ShareOutcome> {
    if (this.canShare()) {
      const outcome = await this.share(message);
      if (outcome !== 'failed') return outcome;
    }
    return (await this.copy(message.url)) ? 'copied' : 'failed';
  }
}

function isAbort(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}
