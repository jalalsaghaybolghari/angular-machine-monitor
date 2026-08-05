import {
  ApplicationConfig,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
  inject,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { AuthStore } from '@core/auth/auth-store';
import { authInterceptor } from '@core/auth/auth.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Zoneless is non-negotiable here. Stated explicitly so a future provider
    // edit can't quietly reintroduce Zone.js change detection.
    provideZonelessChangeDetection(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideRouter(routes, withComponentInputBinding()),
    // Rebuild any remembered session before the first route resolves, so a
    // reload keeps the user signed in instead of bouncing them to /login.
    provideAppInitializer(() => inject(AuthStore).restore()),
  ],
};
