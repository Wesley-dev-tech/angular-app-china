/**
 * The name of the app, in one place: change it here and the logo, the page titles, the footer
 * and the share texts follow.
 */
export const BRAND = {
  /** Chinese characters: 吉日, "a lucky day". */
  hanzi: '吉日',
  /** Latin name. */
  latin: 'JiRi',
  pinyin: 'jí rì',
  /** What the name means, in Dutch. */
  meaning: 'geluksdag',
} as const;

/** "<page> | 吉日 JiRi" for the browser tab. */
export function pageTitle(page: string): string {
  return `${page} | ${BRAND.hanzi} ${BRAND.latin}`;
}
