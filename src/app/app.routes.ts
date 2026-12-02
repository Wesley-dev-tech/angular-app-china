import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: '福信 FuXin · Start',
    loadComponent: () => import('./start/start-page').then((m) => m.StartPage),
  },
  {
    // ?name=…&birthDate=YYYY-MM-DD&city=…: the whole result lives in the link, so it can be shared.
    path: 'horoscoop',
    title: '福信 FuXin · Mijn lot',
    loadComponent: () => import('./fortune/fortune-page').then((m) => m.FortunePage),
  },
  { path: '**', redirectTo: '' },
];
