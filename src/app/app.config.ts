import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AppUpdates } from './pwa/app-updates';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(), // query params -> input() signals
      withViewTransitions(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    // PWA: installable, offline start and fast reloads; only in production builds (ng serve stays plain).
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
      // The browser asks the server for ngsw-worker.js itself, never its own HTTP cache.
      updateViaCache: 'none',
    }),
    // Installed app: fetch new versions and switch to them by itself (src/app/pwa/app-updates.ts).
    provideAppInitializer(() => inject(AppUpdates).start()),
  ],
};
