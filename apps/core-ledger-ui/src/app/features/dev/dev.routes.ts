import { Routes } from '@angular/router';

export const DEV_ROUTES: Routes = [
  {
    path: 'assistente-panel',
    loadComponent: () =>
      import('./assistente-panel-test').then((m) => m.AssistentePanelTestComponent),
  },
];
