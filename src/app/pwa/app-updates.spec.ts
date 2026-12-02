import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SwUpdate, UnrecoverableStateEvent, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import {
  AppUpdates,
  CHECK_INTERVAL_MS,
  PAGE_LOADER,
  QUIET_WINDOW_MS,
  RELOADED_FOR_KEY,
} from './app-updates';

@Component({ template: '' })
class Blank {}

const ready = (hash: string): VersionEvent => ({
  type: 'VERSION_READY',
  currentVersion: { hash: 'old' },
  latestVersion: { hash },
});

describe('AppUpdates', () => {
  let versionUpdates: Subject<VersionEvent>;
  let unrecoverable: Subject<UnrecoverableStateEvent>;
  let swUpdate: {
    isEnabled: boolean;
    versionUpdates: Subject<VersionEvent>;
    unrecoverable: Subject<UnrecoverableStateEvent>;
    checkForUpdate: ReturnType<typeof vi.fn>;
    activateUpdate: ReturnType<typeof vi.fn>;
  };
  let pages: { reload: ReturnType<typeof vi.fn>; load: ReturnType<typeof vi.fn> };
  let visibility: DocumentVisibilityState;

  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
    });
    sessionStorage.clear();
    versionUpdates = new Subject();
    unrecoverable = new Subject();
    swUpdate = {
      isEnabled: true,
      versionUpdates,
      unrecoverable,
      checkForUpdate: vi.fn(() => Promise.resolve(false)),
      activateUpdate: vi.fn(() => Promise.resolve(true)),
    };
    pages = { reload: vi.fn(), load: vi.fn() };
    visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibility,
    });

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Blank },
          { path: 'dierenriem', component: Blank },
        ]),
        { provide: SwUpdate, useValue: swUpdate },
        { provide: PAGE_LOADER, useValue: pages },
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule(); // removes the listeners (DestroyRef)
    delete (document as { visibilityState?: unknown }).visibilityState;
    sessionStorage.clear();
    vi.useRealTimers();
  });

  function start(): AppUpdates {
    const updates = TestBed.inject(AppUpdates);
    updates.start();
    return updates;
  }

  /** Let pending promises (checkForUpdate, activateUpdate) settle. */
  const settle = () => vi.advanceTimersByTimeAsync(0);

  function setVisibility(state: DocumentVisibilityState): void {
    visibility = state;
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('checks for an update at the start and every time the app is visible again', async () => {
    start();
    await settle();
    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(1);

    setVisibility('hidden');
    setVisibility('visible');
    await settle();
    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(2);

    window.dispatchEvent(new Event('online'));
    await settle();
    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(3);
  });

  it('checks every 15 minutes, but only while the app is visible', async () => {
    start();
    await settle();
    await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS);
    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(2);

    visibility = 'hidden';
    await vi.advanceTimersByTimeAsync(CHECK_INTERVAL_MS);
    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a service worker', async () => {
    swUpdate.isEnabled = false;
    start();
    versionUpdates.next(ready('new'));
    setVisibility('hidden');
    await settle();

    expect(swUpdate.checkForUpdate).not.toHaveBeenCalled();
    expect(swUpdate.activateUpdate).not.toHaveBeenCalled();
    expect(pages.reload).not.toHaveBeenCalled();
  });

  it('survives a failing check (offline) and simply checks again later', async () => {
    swUpdate.checkForUpdate.mockRejectedValue(new Error('offline'));
    expect(() => start()).not.toThrow();
    await settle();

    setVisibility('hidden');
    setVisibility('visible');
    await settle();
    expect(swUpdate.checkForUpdate).toHaveBeenCalledTimes(2);
    expect(pages.reload).not.toHaveBeenCalled();
  });

  it('switches at once when the new version is ready right after the start', async () => {
    start();
    await vi.advanceTimersByTimeAsync(QUIET_WINDOW_MS - 1000);
    versionUpdates.next(ready('v2'));
    await settle();

    expect(swUpdate.activateUpdate).toHaveBeenCalledTimes(1);
    expect(pages.reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(RELOADED_FOR_KEY)).toBe('v2');
  });

  it('waits when the user is busy and switches when the app goes to the background', async () => {
    start();
    await vi.advanceTimersByTimeAsync(QUIET_WINDOW_MS + 1);
    versionUpdates.next(ready('v2'));
    await settle();
    expect(pages.reload).not.toHaveBeenCalled();

    setVisibility('hidden');
    await settle();
    expect(swUpdate.activateUpdate).toHaveBeenCalledTimes(1);
    expect(pages.reload).toHaveBeenCalledTimes(1);
  });

  it('does not switch right away once the user did something in the first seconds', async () => {
    start();
    document.dispatchEvent(new Event('pointerdown'));
    versionUpdates.next(ready('v2'));
    await settle();
    expect(pages.reload).not.toHaveBeenCalled();
  });

  it('turns the next navigation into a full page load of the new version', async () => {
    start();
    await vi.advanceTimersByTimeAsync(QUIET_WINDOW_MS + 1);
    versionUpdates.next(ready('v2'));
    await settle();

    const router = TestBed.inject(Router);
    const navigated = router.navigateByUrl('/dierenriem?dier=rat');
    await settle();

    expect(await navigated).toBe(false); // the in-app navigation is cancelled
    expect(swUpdate.activateUpdate).toHaveBeenCalledTimes(1);
    expect(pages.load).toHaveBeenCalledWith(new URL('/dierenriem?dier=rat', document.baseURI).href);
    expect(pages.reload).not.toHaveBeenCalled();
  });

  it('keeps typed but unsent input: no reload in the background, the navigation does it', async () => {
    start();
    await vi.advanceTimersByTimeAsync(QUIET_WINDOW_MS + 1);
    versionUpdates.next(ready('v2'));
    document.dispatchEvent(new Event('input'));

    setVisibility('hidden');
    setVisibility('visible');
    await settle();
    expect(pages.reload).not.toHaveBeenCalled();

    await TestBed.inject(Router).navigateByUrl('/dierenriem');
    await settle();
    expect(pages.load).toHaveBeenCalledTimes(1);
  });

  it('never reloads in a loop for a version it already reloaded for', async () => {
    sessionStorage.setItem(RELOADED_FOR_KEY, 'v2');
    start();
    versionUpdates.next(ready('v2'));
    setVisibility('hidden');
    await settle();

    expect(swUpdate.activateUpdate).not.toHaveBeenCalled();
    expect(pages.reload).not.toHaveBeenCalled();
  });

  it('reloads once when the service worker cache is broken', async () => {
    start();
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'gone' });
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'gone' });
    expect(pages.reload).toHaveBeenCalledTimes(1);
  });

  it('ignores a failed installation: the old version keeps working', async () => {
    start();
    versionUpdates.next({
      type: 'VERSION_INSTALLATION_FAILED',
      version: { hash: 'v2' },
      error: 'download failed',
    });
    setVisibility('hidden');
    await settle();
    expect(swUpdate.activateUpdate).not.toHaveBeenCalled();
    expect(pages.reload).not.toHaveBeenCalled();
  });
});
