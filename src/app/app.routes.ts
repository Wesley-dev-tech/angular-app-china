import { Routes } from '@angular/router';
import { pageTitle } from './brand/brand';

export const routes: Routes = [
  {
    path: '',
    title: pageTitle('Start'),
    loadComponent: () => import('./start/start-page').then((m) => m.StartPage),
  },
  {
    // ?name=…&birthDate=YYYY-MM-DD&city=…: the whole result lives in the link, so it can be shared.
    path: 'horoscoop',
    title: pageTitle('Mijn lot'),
    loadComponent: () => import('./fortune/fortune-page').then((m) => m.FortunePage),
  },
  {
    // ?dier=<key>: the chosen animal lives in the link, so it can be shared.
    path: 'dierenriem',
    title: pageTitle('Dierenriem'),
    loadComponent: () => import('./zodiac/zodiac-page').then((m) => m.ZodiacPage),
  },
  {
    // The colour palettes from coolors.co, applied to the app as a live example.
    path: 'stijlen',
    title: pageTitle('Stijlen'),
    loadComponent: () => import('./theme/theme-page').then((m) => m.ThemePage),
  },
  { path: '**', redirectTo: '' },
];
