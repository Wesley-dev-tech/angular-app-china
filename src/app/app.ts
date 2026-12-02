import { Component, computed, inject, signal, viewChild, viewChildren } from '@angular/core';
import {
  IsActiveMatchOptions,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faDragon, faHouse, faScroll } from '@fortawesome/free-solid-svg-icons';
import { BRAND } from './brand/brand';
import { Logo } from './brand/logo';
import { ProfileStore } from './profile/profile.store';
import { SwipeTabs } from './ui/swipe-tabs/swipe-tabs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FaIconComponent, Logo, SwipeTabs],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly profiles = inject(ProfileStore);
  private readonly router = inject(Router);

  /** The app's name and its meaning, for the footer. */
  protected readonly brand = BRAND;

  /** Menu icons (decorative: Font Awesome renders them with aria-hidden="true"). */
  protected readonly faHouse = faHouse;
  protected readonly faScroll = faScroll;
  protected readonly faDragon = faDragon;

  /** "Mijn geluk" opens the last result; without one, its page asks for your details. */
  protected readonly lastProfile = this.profiles.last;

  /** A tab is active on its page, whatever the query params (a shared link has others). */
  protected readonly tabMatch: IsActiveMatchOptions = {
    paths: 'subset',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };
  protected readonly homeMatch: IsActiveMatchOptions = { ...this.tabMatch, paths: 'exact' };

  /** The tab links in menu order: a swipe follows exactly the same links as a tap. */
  private readonly tabs = viewChildren('tab', { read: RouterLink });
  private readonly swipe = viewChild(SwipeTabs);

  /** The index of the current page's tab (-1: none), as routerLinkActive sees it. */
  protected readonly activeTab = signal(-1);
  /** The tab a swipe is on its way to, until that navigation is done. */
  private readonly swipeTarget = signal<number | null>(null);

  /** Start, Mijn geluk, Dierenriem. */
  protected readonly tabCount = 3;

  /** Where the indicator in the tab bar stands, in tabs; it follows a swipe in progress. */
  protected readonly indicatorPosition = computed(
    () => (this.swipeTarget() ?? this.activeTab()) + (this.swipe()?.progress() ?? 0),
  );
  protected readonly swiping = computed(() => this.swipe()?.dragging() ?? false);

  /** For the copyright line in the footer. */
  protected readonly year = new Date().getFullYear();

  protected tabActive(index: number, active: boolean): void {
    if (active) this.activeTab.set(index);
    else if (this.activeTab() === index) this.activeTab.set(-1);
  }

  /** A swipe over the page: the same navigation as a tap on the neighbouring tab. */
  protected swipeTo(direction: 1 | -1): void {
    const current = this.activeTab();
    const target = current + direction;
    const tree = this.tabs()[target]?.urlTree;
    if (current < 0 || !tree) return;
    this.swipeTarget.set(target);
    void this.router.navigateByUrl(tree).finally(() => this.swipeTarget.set(null));
  }
}
