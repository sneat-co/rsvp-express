import { Route } from '@angular/router';
import { AuthGuard } from '@angular/fire/auth-guard';
import { redirectToLoginIfNotSignedIn } from '@sneat/auth-core';

export const appRoutes: Route[] = [
  {
    // Authenticated landing: lists the user's spaces. Unauthenticated visitors
    // are redirected to /login by the auth guard. Replaces the previous
    // redirectTo:'login', which bounced signed-in users back to the login page.
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./home/rsvpexpress-home-page.component').then(
        (m) => m.RsvpexpressHomePageComponent,
      ),
    canActivate: [AuthGuard],
    data: { authGuardPipe: () => redirectToLoginIfNotSignedIn },
  },
  {
    // Personal-celebration on-ramp. Anonymous-first (NOT auth-guarded): a
    // first-time visitor lands here with zero friction; the page itself gates
    // sign-in and resolves the host's family space before handing off to the
    // reused eventus create-event flow (personal-celebration feature). Entry
    // point for the marketing landing's "Personal celebration → Create" CTA
    // (/app/new-occasion?vertical=personal).
    path: 'new-occasion',
    loadComponent: () =>
      import('./new-occasion/new-occasion-page.component').then(
        (m) => m.NewOccasionPageComponent,
      ),
    data: { title: 'New celebration' },
  },
  {
    // Space-scoped routes host the template pages, mirroring sneat-app's
    // space/:spaceType/:spaceID mount point.
    path: 'space/:spaceType/:spaceID',
    loadChildren: () =>
      import('./space/rsvpexpress-space.routes').then((m) => m.templateSpaceRoutes),
  },
  {
    // sneat-auth-menu-item navigates here on sign-out; mirror sneat-app and
    // redirect to the login page (where the sign-in form is shown).
    path: 'signed-out',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    // User profile (linked auth accounts, country). Linked from the side menu's
    // sneat-auth-menu-item "signed in as" row. Guarded like the home page.
    path: 'my',
    loadComponent: () =>
      import('./my/my-profile-page.component').then(
        (m) => m.MyProfilePageComponent,
      ),
    canActivate: [AuthGuard],
    data: { title: 'My profile', authGuardPipe: () => redirectToLoginIfNotSignedIn },
  },
];
