import { inject, linkedSignal, Service } from '@angular/core';
import type { Profile } from '../profile/profile';
import { ProfileStore } from '../profile/profile.store';

/** An empty start form. */
export const EMPTY_PROFILE: Profile = { name: '', birthDate: '', city: '' };

/**
 * What the start form holds. It follows the saved profile (ProfileStore): filled with it, empty
 * when there is none, and reset to it whenever it changes (sent, opened from a link, cleared).
 * What you type without sending stays here (in memory) while you visit other pages, but never
 * changes the saved profile.
 */
@Service()
export class StartDraft {
  private readonly profiles = inject(ProfileStore);

  readonly profile = linkedSignal<Profile>(() => this.profiles.last() ?? { ...EMPTY_PROFILE });

  /** "Wissen" and "Opnieuw": no saved profile and an empty form. */
  clear(): void {
    this.profiles.clear();
    this.profile.set({ ...EMPTY_PROFILE });
  }
}
