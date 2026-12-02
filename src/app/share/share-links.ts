/** The public site: what a shared link points to when the app runs on this computer. */
export const PUBLIC_ORIGIN = 'https://angular-app-china.vercel.app';

/** True for a host that only exists on this computer (a link to it is useless to anyone else). */
export function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    host === '0:0:0:0:0:0:0:1' ||
    /^127(\.\d{1,3}){3}$/.test(host)
  );
}

/**
 * The base a shared link is built on: the public site when the app runs locally, else the page's
 * own base (production and every preview share themselves).
 */
export function shareBase(baseURI: string): string {
  return isLocalHost(new URL(baseURI).hostname) ? `${PUBLIC_ORIGIN}/` : baseURI;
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
