// Main entry point for template.app
import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideRouter,
  withComponentInputBinding,
  withRouterConfig,
} from '@angular/router';
import {
  getStandardSneatProviders,
  provideAppInfo,
  provideRolesByType,
} from '@sneat/app';
import type { SneatApp } from '@sneat/core';
import { authRoutes } from '@sneat/auth-ui';
import { provideEventusInternal } from '@sneat/extension-eventus-internal';
import { provideRsvpexpressInternal } from '@sneat/extension-rsvpexpress-internal';
import { App } from './app/app';
import { appRoutes } from './app/app.routes';
import { rsvpexpressAppEnvironmentConfig } from './environments/environment';
import { registerIonicons } from './register-ionicons';

bootstrapApplication(App, {
  providers: [
    ...getStandardSneatProviders(rsvpexpressAppEnvironmentConfig),
    // Bind the template contract token (RSVPEXPRESS_SERVICE) to its concrete
    // implementation. The app is the composition root and may wire -internal.
    ...provideRsvpexpressInternal(),
    // `as SneatApp`: the template's placeholder appId isn't in @sneat/core's
    // SneatApp union yet. Remove the cast once @sneat/core allows any string
    // (or once the renamed app's id is registered).
    provideAppInfo({ appId: 'rsvpexpress' as SneatApp, appTitle: 'Rsvpexpress.app' }),
    // withComponentInputBinding(): the reused eventus pages read spaceID (and
    // eventID) via input.required(), bound from the route params.
    // paramsInheritanceStrategy 'always': events/:eventID pages inherit the
    // parent space route's :spaceType/:spaceID params. Mirrors eventus-app.
    provideRouter(
      [...appRoutes, ...authRoutes],
      withComponentInputBinding(),
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
    ),
    provideRolesByType(undefined),
    // Binds the concrete eventus services to their contract tokens so the reused
    // eventus pages/space-menu (which inject the I*Service tokens) resolve.
    ...provideEventusInternal(),
  ],
}).catch((err) => console.error(err));

registerIonicons();
