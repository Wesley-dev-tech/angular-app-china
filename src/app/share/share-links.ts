/** The public site: what every shared link points to. */
export const PUBLIC_ORIGIN = 'https://angular-app-china.vercel.app';

/**
 * A shared link for a route of the app (path and query), always on the public site and never on
 * the host the app happens to run on. That host can be this computer (localhost) or one Vercel
 * deployment (`angular-app-china-<hash>-<team>.vercel.app`): Vercel puts a login in front of
 * those, so the receiver, and the link preview of WhatsApp, would get "Log in to Vercel".
 */
export function shareUrl(route: string): string {
  return new URL(route, `${PUBLIC_ORIGIN}/`).href;
}

/**
 * The Facebook app ID of this site: the app "JiRi" on developers.facebook.com. It is public (it
 * travels in the address of the dialog); the app secret is not, and is not needed here. Only
 * Messenger on a computer needs the ID: Facebook's send dialog does not open without one. Empty
 * it and that button opens the chats on Facebook instead, with the link on the clipboard.
 */
export const FACEBOOK_APP_ID = '29400340769659737';

/** Messenger on a computer. messenger.com and the desktop apps are gone: the chats live here. */
export const MESSENGER_INBOX = 'https://www.facebook.com/messages/';

/** True on a phone or tablet, where the Messenger app takes a link by itself. */
export function isPhoneOrTablet(userAgent: string, maxTouchPoints = 0): boolean {
  // An iPad says it is a Mac; its touch screen gives it away.
  return (
    /Android|iPhone|iPad|iPod/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)
  );
}

/**
 * How a link gets into Messenger, which has no share address that works everywhere:
 * - `app`: a phone or tablet. The Messenger app opens with the link ready to send.
 * - `dialog`: a computer, with an app ID. Facebook's send dialog opens with the link in it.
 * - `inbox`: a computer, without an app ID. The chats on Facebook open; the link is not in the
 *   address, so it goes on the clipboard to paste.
 */
export interface MessengerShare {
  kind: 'app' | 'dialog' | 'inbox';
  href: string;
}

export function messengerShare(
  url: string,
  onPhone: boolean,
  appId: string = FACEBOOK_APP_ID,
): MessengerShare {
  const enc = encodeURIComponent;
  if (onPhone) return { kind: 'app', href: `fb-messenger://share/?link=${enc(url)}` };
  if (!appId) return { kind: 'inbox', href: MESSENGER_INBOX };
  return {
    kind: 'dialog',
    // After sending (or closing) Facebook goes to redirect_uri: back to the public site.
    href: `https://www.facebook.com/dialog/send?app_id=${enc(appId)}&link=${enc(url)}&redirect_uri=${enc(`${PUBLIC_ORIGIN}/`)}`,
  };
}

/** Links that open the share screen of a social network with our text and link filled in. */
export interface ShareLinks {
  whatsapp: string;
  facebook: string;
  linkedin: string;
}

export function shareLinks(text: string, url: string): ShareLinks {
  const enc = encodeURIComponent;
  return {
    // WhatsApp has one text field: the link goes at the end, where it becomes clickable.
    whatsapp: `https://wa.me/?text=${enc(`${text} ${url}`)}`,
    // Facebook only takes the link; it shows the page title and description from it.
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
    // LinkedIn only takes the link, like Facebook.
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
  };
}
