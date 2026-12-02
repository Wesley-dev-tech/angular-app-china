import { Component, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faArrowUpRightFromSquare,
  faDragon,
  faHouse,
  faPalette,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';
import { BRAND } from './brand/brand';
import { Logo } from './brand/logo';
import { ProfileStore } from './profile/profile.store';
import { ThemeStore } from './theme/theme.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FaIconComponent, Logo],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly profiles = inject(ProfileStore);
  /** Created at start-up, so the chosen colour theme applies on every page. */
  protected readonly themes = inject(ThemeStore);

  /** The app's name and its meaning, for the footer. */
  protected readonly brand = BRAND;

  /** Menu icons (decorative: Font Awesome renders them with aria-hidden="true"). */
  protected readonly faHouse = faHouse;
  protected readonly faWandMagicSparkles = faWandMagicSparkles;
  protected readonly faDragon = faDragon;
  protected readonly faPalette = faPalette;
  protected readonly faArrowUpRightFromSquare = faArrowUpRightFromSquare;

  /** "Mijn lot" opens the last result; without one, its page asks for your details. */
  protected readonly lastProfile = this.profiles.last;

  /** A tab is active on its page, whatever the query params (a shared link has others). */
  protected readonly tabMatch: IsActiveMatchOptions = {
    paths: 'subset',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };
  protected readonly homeMatch: IsActiveMatchOptions = { ...this.tabMatch, paths: 'exact' };

  /** For the copyright line in the footer. */
  protected readonly year = new Date().getFullYear();
}
