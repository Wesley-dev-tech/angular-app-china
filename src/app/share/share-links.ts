/** Links that open the share screen of a social network with our text and link filled in. */
export interface ShareLinks {
  whatsapp: string;
  facebook: string;
  x: string;
}

export function shareLinks(text: string, url: string): ShareLinks {
  const enc = encodeURIComponent;
  return {
    // WhatsApp has one text field: the link goes at the end, where it becomes clickable.
    whatsapp: `https://wa.me/?text=${enc(`${text} ${url}`)}`,
    // Facebook only takes the link; it shows the page title and description from it.
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
    x: `https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`,
  };
}
