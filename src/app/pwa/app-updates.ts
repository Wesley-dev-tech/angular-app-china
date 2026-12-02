import { DOCUMENT } from '@angular/common';
import { DestroyRef, InjectionToken, Service, inject } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { SwUpdate, VersionEvent } from '@angular/service-worker';

/** How often a visible app asks the server for a new version. */
export const CHECK_INTERVAL_MS = 15 * 60 * 1000;

/**
 * After a start (or after coming back to the app) the user has not done anything yet for a
 * moment: a new version that is ready within this time is loaded at once.
 */
export const QUIET_WINDOW_MS = 3000;

/** sessionStorage: the version this tab last reloaded for, so it never reloads in a loop. */
export const RELOADED_FOR_KEY = 'jiri.update.reloadedFor';

/** sessionStorage: when this tab last reloaded after a broken service worker cache. */
export const UNRECOVERABLE_AT_KEY = 'jiri.update.unrecoverableAt';

/** Loading a page: the real `location` in the app, a spy in the tests. */
export interface PageLoader {
  /** Reload the current page. */
  reload(): void;
  /** Load another URL of the app as a full page (not a router navigation). */
  load(url: string): void;
}

export const PAGE_LOADER = new InjectionToken<PageLoader>('PAGE_LOADER', {
  providedIn: 'root',
  factory: () => {
    const location = inject(DOCUMENT).location;
    return { reload: () => location.reload(), load: (url) => location.assign(url) };
  },
});

/**
 * Keeps the installed app (home screen, desktop) on the newest version, without reinstalling.
 *
 * The Angular service worker downloads a new version in the background, but a page that is
 * already open keeps running the old one. This service asks for updates often (at the start,
 * when the app comes back to the foreground, when the device is online again and every 15
 * minutes while visible) and switches to a version that is ready at a moment that costs the user
 * nothing:
 *
 * - right away, when it is ready within a few seconds after the start or after coming back and
 *   the user has not touched anything yet;
 * - when the app goes to the background;
 * - at the next navigation inside the app: that one becomes a full page load of the new version.
 *
 * Going to the background or coming back never reloads while the user has typed something that
 * was not sent yet (an input since the last navigation): then the next navigation does it.
 * Nothing is shown, and the profile in localStorage is not touched.
 */
@Service()
export class AppUpdates {
  private readonly updates = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly pages = inject(PAGE_LOADER);
  private readonly destroyRef = inject(DestroyRef);

  private started = false;
  private checking = false;
  private reloading = false;
  /** Hash of a downloaded version that this page has not switched to yet. */
  private readyVersion: string | null = null;
  /** True for a moment after the start or coming back, until the user does something. */
  private quiet = false;
  private quietTimer: ReturnType<typeof setTimeout> | undefined;
  /** The user typed in a field since the last navigation (not sent yet). */
  private typed = false;

  /** Starts watching for updates; does nothing without a service worker (ng serve, old browsers). */
  start(): void {
    if (this.started || !this.updates.isEnabled) return;
    this.started = true;

    const versions = this.updates.versionUpdates.subscribe((event) => this.onVersion(event));
    const broken = this.updates.unrecoverable.subscribe(() => this.reloadAfterBrokenCache());
    const navigation = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) this.onNavigationStart(event.url);
      else if (event instanceof NavigationEnd) this.typed = false;
    });

    const doc = this.document;
    const win = doc.defaultView;
    const onVisibility = () =>
      doc.visibilityState === 'visible' ? this.onVisible() : this.onHidden();
    const onPageShow = (event: PageTransitionEvent) => event.persisted && this.onVisible();
    const onOnline = () => this.check();
    const onInteraction = () => this.endQuiet();
    const onInput = () => {
      this.typed = true;
      this.endQuiet();
    };
    const listen = { capture: true, passive: true };

    doc.addEventListener('visibilitychange', onVisibility);
    doc.addEventListener('pointerdown', onInteraction, listen);
    doc.addEventListener('keydown', onInteraction, listen);
    doc.addEventListener('input', onInput, listen);
    win?.addEventListener('pageshow', onPageShow);
    win?.addEventListener('online', onOnline);
    const interval = setInterval(() => {
      if (doc.visibilityState === 'visible') this.check();
    }, CHECK_INTERVAL_MS);

    this.destroyRef.onDestroy(() => {
      versions.unsubscribe();
      broken.unsubscribe();
      navigation.unsubscribe();
      doc.removeEventListener('visibilitychange', onVisibility);
      doc.removeEventListener('pointerdown', onInteraction, listen);
      doc.removeEventListener('keydown', onInteraction, listen);
      doc.removeEventListener('input', onInput, listen);
      win?.removeEventListener('pageshow', onPageShow);
      win?.removeEventListener('online', onOnline);
      clearInterval(interval);
      clearTimeout(this.quietTimer);
    });

    this.startQuiet();
    this.check();
  }

  /** Ask the service worker to look for a new version. Offline or a failing server: no problem. */
  private check(): void {
    if (this.checking || this.reloading) return;
    this.checking = true;
    this.updates
      .checkForUpdate()
      .catch(() => false)
      .finally(() => (this.checking = false));
  }

  private onVersion(event: VersionEvent): void {
    // VERSION_DETECTED: still downloading. VERSION_INSTALLATION_FAILED: the old version simply
    // keeps working, and the next check tries again.
    if (event.type !== 'VERSION_READY') return;
    const hash = event.latestVersion.hash;
    if (this.readSession(RELOADED_FOR_KEY) === hash) return; // already reloaded for it: no loop
    this.readyVersion = hash;
    if (this.quiet) this.switchVersion();
  }

  private onVisible(): void {
    this.startQuiet();
    if (this.readyVersion && !this.typed) this.switchVersion();
    else this.check();
  }

  private onHidden(): void {
    if (this.readyVersion && !this.typed) this.switchVersion();
  }

  private onNavigationStart(url: string): void {
    if (!this.readyVersion || this.reloading) return;
    // Instead of this in-app navigation: the same URL as a full page load of the new version.
    this.router.currentNavigation()?.abort();
    this.switchVersion(new URL(url.replace(/^\//, ''), this.document.baseURI).href);
  }

  /** Activate the ready version and load the page (or the navigation target) with it. */
  private switchVersion(target?: string): void {
    const hash = this.readyVersion;
    if (!hash || this.reloading) return;
    this.reloading = true;
    this.writeSession(RELOADED_FOR_KEY, hash);
    this.updates
      .activateUpdate()
      .catch(() => false)
      .then(() => (target ? this.pages.load(target) : this.pages.reload()));
  }

  /** The cached files of this version are gone: only a fresh load from the server helps. */
  private reloadAfterBrokenCache(): void {
    const last = Number(this.readSession(UNRECOVERABLE_AT_KEY));
    if (Number.isFinite(last) && Date.now() - last < 60_000) return; // just did that: no loop
    this.writeSession(UNRECOVERABLE_AT_KEY, String(Date.now()));
    this.reloading = true;
    this.pages.reload();
  }

  private startQuiet(): void {
    this.quiet = true;
    clearTimeout(this.quietTimer);
    this.quietTimer = setTimeout(() => (this.quiet = false), QUIET_WINDOW_MS);
  }

  private endQuiet(): void {
    this.quiet = false;
    clearTimeout(this.quietTimer);
  }

  private readSession(key: string): string | null {
    try {
      return this.document.defaultView?.sessionStorage.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  private writeSession(key: string, value: string): void {
    try {
      this.document.defaultView?.sessionStorage.setItem(key, value);
    } catch {
      // Storage blocked: the reload still happens, only the loop guard is missing.
    }
  }
}
