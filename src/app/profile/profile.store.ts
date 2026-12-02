import { Service, signal } from '@angular/core';
import { Profile } from './profile';

const STORAGE_KEY = 'jiri.profile';
/** The key from before the app was renamed (from FuXin to JiRi): still read, so nobody loses it. */
const LEGACY_KEY = 'fuxin.profile';

/**
 * The profile that was sent last (or opened from a link). The start form and the "Mijn geluk" tab
 * follow it: filled with it, or both empty when there is none. Kept in localStorage, on this
 * device only, so it is still there after a reload or on the next visit; "Wissen" on the start
 * and "Opnieuw" on Mijn geluk remove it.
 */
@Service()
export class ProfileStore {
  private readonly _last = signal<Profile | null>(read());
  readonly last = this._last.asReadonly();

  remember(profile: Profile): void {
    this._last.set(profile);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Private mode or storage full: remembering is a nicety, not a must.
    }
  }

  /** Forget the profile, here and in localStorage (the old key too). */
  clear(): void {
    this._last.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      // Storage not available: there is nothing stored then either.
    }
  }
}

function read(): Profile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    const data: unknown = raw ? JSON.parse(raw) : null;
    return isProfile(data) ? data : null;
  } catch {
    return null;
  }
}

function isProfile(data: unknown): data is Profile {
  if (typeof data !== 'object' || data === null) return false;
  const p = data as Record<string, unknown>;
  return (
    typeof p['name'] === 'string' &&
    typeof p['birthDate'] === 'string' &&
    typeof p['city'] === 'string'
  );
}
