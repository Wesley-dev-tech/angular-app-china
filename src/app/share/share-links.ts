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
