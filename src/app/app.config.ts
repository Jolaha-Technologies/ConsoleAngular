import { APP_INITIALIZER, ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { authInterceptor } from './core/auth/auth.interceptor';
import { Website } from './core/website-context/website.model';
import { WebsiteContextService } from './core/website-context/website-context.service';

// Fetches the website list before the app renders, so it's always ready synchronously.
function initializeWebsites(http: HttpClient, context: WebsiteContextService) {
  return () =>
    firstValueFrom(http.get<Website[]>(`${environment.apiUrl}api/websites`))
      .then((websites) => context.initialize(websites))
      .catch((err) => {
        console.error('Failed to load website list', err);
        context.initialize([]);
      });
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeWebsites,
      deps: [HttpClient, WebsiteContextService],
      multi: true,
    },
  ],
};
