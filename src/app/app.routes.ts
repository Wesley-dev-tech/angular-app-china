import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: '福信 FuXin · Start',
    loadComponent: () => import('./start/start-page').then((m) => m.StartPage),
  },
  { path: '**', redirectTo: '' },
];
