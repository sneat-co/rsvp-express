import { Route } from '@angular/router';
import { templateRoutes } from '@sneat/extension-rsvpexpress-shared';
import { SpaceComponentBaseParams } from '@sneat/space-components';

// Thin, rsvpexpress-only space shell. It provides SpaceComponentBaseParams
// (which resolves the active space from the :spaceType/:spaceID route params) to
// all children, then mounts the reused **eventus** engine — a personal
// celebration IS an eventus event (a happening in the host's family space). This
// mirrors eventus-app's eventusSpaceRoutes so the published
// @sneat/extension-eventus-shared pages (create-event, event view, list, …)
// resolve here unchanged.
//
// @sneat/extension-eventus-shared is referenced ONLY via dynamic import() here,
// satisfying nx's enforce-module-boundaries rule that forbids mixing static +
// lazy imports of one lib.
export const templateSpaceRoutes: Route[] = [
  {
    path: '',
    providers: [SpaceComponentBaseParams],
    children: [
      {
        // eventus-specific side menu (space selector + Events nav) from the
        // engine, instead of the generic SpaceMenuComponent (which hardcodes
        // every sneat-app extension — none of which exist here).
        path: '',
        outlet: 'menu',
        loadComponent: () =>
          import('@sneat/extension-eventus-shared').then(
            (m) => m.EventusSpaceMenuComponent,
          ),
      },
      {
        // Land the space on the eventus events list (the section home).
        path: '',
        pathMatch: 'full',
        redirectTo: 'events',
      },
      {
        // eventus host pages (events list, events/new create form,
        // events/:eventID host view, invitees, share-links, responses,
        // bring-along), mounted at this same space level via their relative
        // paths.
        path: '',
        loadChildren: () =>
          import('@sneat/extension-eventus-shared').then((m) => m.eventusRoutes),
      },
      // The original rsvpexpress lists scaffold stays reachable by explicit URL
      // (/lists, /list/:type/:id) for backward-compatibility; it is no longer
      // the space's default surface.
      ...templateRoutes,
    ],
  },
];
