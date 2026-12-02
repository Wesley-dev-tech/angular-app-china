/**
 * The name of the app, in one place: change it here and the logo, the page titles and the
 * share texts follow.
 */
export const BRAND = {
  /** Chinese characters, e.g. 福信. */
  hanzi: '福信',
  /** Latin name, e.g. FuXin. */
  latin: 'FuXin',
  pinyin: 'fú xìn',
  /** What the name means, in Dutch. */
  meaning: 'geluksbericht',
} as const;

/** "福信 FuXin · <page>" for the browser tab. */
export function pageTitle(page: string): string {
  return `${BRAND.hanzi} ${BRAND.latin} · ${page}`;
}
