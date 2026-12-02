import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Service, signal } from '@angular/core';
import { DEFAULT_THEME, Theme, themeById, ThemeId, THEMES, themeVars } from './themes';

const STORAGE_KEY = 'jiri.theme';

/**
 * The colour theme of the whole app. Choosing one sets its CSS custom properties on <html>, so
 * every component (they only use role tokens like --primary) follows at once. The choice is
 * kept in localStorage, on this device only.
 */
@Service()
export class ThemeStore {
  private readonly document = inject(DOCUMENT);

  /**
   * `?thema=<id>` in the address previews a theme in this tab only (handy to compare palettes
   * side by side in several tabs); it is not remembered. Otherwise the saved choice applies.
   */
  private readonly preview = themeById(
    new URLSearchParams(this.document.location?.search ?? '').get('thema'),
  )?.id;

  private readonly _id = signal<ThemeId>(this.preview ?? themeById(read())?.id ?? DEFAULT_THEME);
  readonly id = this._id.asReadonly();
  readonly theme = computed<Theme>(() => themeById(this._id())!);
  readonly themes = THEMES;

  private readonly applied: string[] = [];

  constructor() {
    effect(() => this.apply(this.theme()));
  }

  use(id: ThemeId): void {
    this._id.set(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Private mode or storage full: the theme still applies for this visit.
    }
  }

  private apply(theme: Theme): void {
    const root = this.document.documentElement;
    for (const name of this.applied.splice(0)) root.style.removeProperty(name);
    for (const [name, value] of Object.entries(themeVars(theme))) {
      root.style.setProperty(name, value);
      this.applied.push(name);
    }
    root.dataset['theme'] = theme.id;
    this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.base.bg);
  }
}

function read(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
