import { Component, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TabIcon } from './brand/tab-icon';
import { ProfileStore } from './profile/profile.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TabIcon],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly profiles = inject(ProfileStore);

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
