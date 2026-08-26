import { Route } from '@angular/router';
import { templateRoutes } from '@sneat/extension-rsvpexpress-ui';
import { SpaceComponentBaseParams } from '@sneat/space-components';

// Thin, rsvpexpress-only space shell. It provides SpaceComponentBaseParams
// (which resolves the active space from the :spaceType/:spaceID route params) to
// all children, then mounts the reused **eventius** engine — a personal
// celebration IS an eventius event (a happening in the host's family space). This
// mirrors eventius-app's eventiusSpaceRoutes so the published
// @sneat/extension-eventius-ui pages (create-event, event view, list, …)
// resolve here unchanged.
//
// @sneat/extension-eventius-ui is referenced ONLY via dynamic import() here,
// satisfying nx's enforce-module-boundaries rule that forbids mixing static +
// lazy imports of one lib.
export const templateSpaceRoutes: Route[] = [
  {
    path: '',
    providers: [SpaceComponentBaseParams],
    children: [
      {
        // eventius-specific side menu (space selector + Events nav) from the
        // engine, instead of the generic SpaceMenuComponent (which hardcodes
        // every sneat-app extension — none of which exist here).
        path: '',
        outlet: 'menu',
        loadComponent: () =>
          import('@sneat/extension-eventius-ui').then(
            (m) => m.EventiusSpaceMenuComponent,
          ),
      },
      {
        // Land the space on the eventius events list (the section home).
        path: '',
        pathMatch: 'full',
        redirectTo: 'events',
      },
      {
        // eventius host pages (events list, events/new create form,
        // events/:eventID host view, invitees, share-links, responses,
        // bring-along), mounted at this same space level via their relative
        // paths.
        path: '',
        loadChildren: () =>
          import('@sneat/extension-eventius-ui').then((m) => m.eventiusRoutes),
      },
      // The original rsvpexpress lists scaffold stays reachable by explicit URL
      // (/lists, /list/:type/:id) for backward-compatibility; it is no longer
      // the space's default surface.
      ...templateRoutes,
    ],
  },
];
