import { DOCUMENT, inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { BRAND } from '../brand/brand';
import { Profile } from '../profile/profile';
import { PAGE_LOADER } from '../pwa/app-updates';
import {
  isPhoneOrTablet,
  MessengerShare,
  messengerShare,
  ShareLinks,
  shareLinks,
  shareUrl,
} from './share-links';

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
 * How sending to Messenger went: the way it opened (see MessengerShare) and whether the link is
 * on the clipboard as well (`null`: not tried, Facebook's dialog already holds the link).
 */
export interface MessengerOutcome {
  kind: MessengerShare['kind'];
  copied: boolean | null;
}

/**
 * Sharing a result, in one place for the "Delen" button in the page head and the share card:
 * the message (the details travel in the link), the device's share sheet, the clipboard and
 * Messenger.
 */
@Service()
export class ShareService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly pages = inject(PAGE_LOADER);

  /** True when the device has its own share sheet. */
  canShare(): boolean {
    return typeof this.document.defaultView?.navigator.share === 'function';
  }

  /**
   * The message for a profile, in plain Latin letters only: "Wesley is een Paard. Ontdek jouw dier
   * en je weer op JiRi:" and the link. A character in the headline, e.g. "(马)", is left out.
   */
  message(profile: Profile, headline?: string): ShareMessage {
    const tree = this.router.createUrlTree(['/horoscoop'], { queryParams: profile });
    const first = withoutHanzi(headline ?? '') || 'Mijn Chinese horoscoop';
    return {
      title: BRAND.latin,
      text: `${first}. Ontdek jouw dier en je weer op ${BRAND.latin}:`,
      // Always the public site, never this host: a local copy and a single Vercel deployment
      // (which asks for a login) are both useless to whoever gets the link.
      url: shareUrl(this.router.serializeUrl(tree)),
    };
  }

  /** The share links of the networks for a message. */
  links(message: ShareMessage): ShareLinks {
    return shareLinks(message.text, message.url);
  }

  /** True on a phone or tablet: there Messenger is an app, on a computer a window of Facebook. */
  onPhone(): boolean {
    const nav = this.document.defaultView?.navigator;
    return !!nav && isPhoneOrTablet(nav.userAgent, nav.maxTouchPoints);
  }

  /**
   * Sends the link to Messenger: the app on a phone or tablet, Facebook in a new window on a
   * computer. The link also goes on the clipboard, except when Facebook's dialog holds it: on a
   * computer without an app ID that is the only way to get it into a chat, and on a phone it is
   * the way out when the Messenger app is not installed.
   */
  async messenger(message: ShareMessage): Promise<MessengerOutcome> {
    const target = messengerShare(message.url, this.onPhone());
    // Copy first and do not wait for it: the clipboard, an app and a new window all only work
    // inside the click, while this page still has the focus.
    const copying = target.kind === 'dialog' ? null : this.copy(message.url);
    if (target.kind === 'app') this.pages.load(target.href);
    else this.document.defaultView!.open(target.href, '_blank', 'noopener,noreferrer');
    return { kind: target.kind, copied: copying ? await copying : null };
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

/** The text without Chinese characters (and without the brackets that held only those). */
export function withoutHanzi(text: string): string {
  return text
    .replace(/\s*\([\p{Script=Han}\s]*\)/gu, '')
    .replace(/\p{Script=Han}+/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isAbort(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}
