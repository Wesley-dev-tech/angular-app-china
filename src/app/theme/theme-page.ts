import { Component, computed, inject, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowUpRightFromSquare,
  faCheck,
  faMoon,
  faPalette,
  faSun,
} from '@fortawesome/free-solid-svg-icons';
import { Logo } from '../brand/logo';
import { contrast } from './color';
import { ThemeStore } from './theme.store';
import { coolorsUrl, Theme, themeVars } from './themes';

/** WCAG AA for normal text. */
const AA = 4.5;

const ratioFormat = new Intl.NumberFormat('nl-BE', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** A contrast ratio as "15,6:1", rounded DOWN so it is never better than it really is. */
export function formatRatio(ratio: number): string {
  return `${ratioFormat.format(Math.floor(ratio * 10) / 10)}:1`;
}

/** Everything a theme card shows, computed once per theme. */
export interface ThemeCard {
  theme: Theme;
  /** All CSS custom properties of the theme, for the live mini preview. */
  style: Record<string, string>;
  url: string;
  /** Body text on the page background. */
  textRatio: string;
  /** Button text on a primary button. */
  buttonRatio: string;
  /** Both ratios reach WCAG AA (4.5:1). */
  passes: boolean;
}

export function themeCard(theme: Theme): ThemeCard {
  const vars = themeVars(theme);
  const text = contrast(vars['--text']!, vars['--bg']!);
  const button = contrast(vars['--on-primary']!, vars['--primary']!);
  return {
    theme,
    style: vars,
    url: coolorsUrl(theme),
    textRatio: formatRatio(text),
    buttonRatio: formatRatio(button),
    passes: text >= AA && button >= AA,
  };
}

/** The Stijlen page: the coolors.co palettes, each shown as a live preview of the app. */
@Component({
  selector: 'app-theme-page',
  imports: [FaIconComponent, Logo],
  templateUrl: './theme-page.html',
  styleUrl: './theme-page.css',
})
export class ThemePage {
  private readonly store = inject(ThemeStore);

  /** Decorative icons (Font Awesome renders them with aria-hidden="true"). */
  protected readonly faPalette = faPalette;
  protected readonly faCheck = faCheck;
  protected readonly faMoon = faMoon;
  protected readonly faSun = faSun;
  protected readonly faExternal = faArrowUpRightFromSquare;

  protected readonly cards = computed(() => this.store.themes.map(themeCard));
  protected readonly activeId = this.store.id;
  protected readonly current = computed(() => {
    const theme = this.store.theme();
    return { theme, url: coolorsUrl(theme) };
  });

  /** Read out by the polite live region after a choice. */
  protected readonly announcement = signal('');

  protected apply(theme: Theme): void {
    if (this.store.id() === theme.id) {
      this.announcement.set(`Palet ${theme.name} is al actief.`);
      return;
    }
    this.store.use(theme.id);
    this.announcement.set(`Palet ${theme.name} toegepast op de hele app.`);
  }
}
