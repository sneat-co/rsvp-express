import { Route } from '@angular/router';
import { eventusRoutes } from '@sneat/extension-eventus-shared';

// Task 6 (personal-celebration#ac:create-redirects-to-host-view): the on-ramp
// forwards to the reused eventus create-event route, which on a successful
// create redirects to the event's host view. The create form and host view are
// library-internal (not part of the eventus-shared public API), and the redirect
// itself is tested in the eventus engine. What this app must guarantee is that
// the reused engine actually provides BOTH ends of that hop — so the redirect
// target is real and never an orphan. We assert that against the public
// eventusRoutes the app mounts.
describe('reused eventus engine: create → host-view route pair', () => {
  const route = (path: string): Route | undefined =>
    eventusRoutes.find((r) => r.path === path);

  it('exposes the create-event route the on-ramp forwards to (events/new)', () => {
    expect(typeof route('events/new')?.loadComponent).toBe('function');
  });

  it('exposes the event host-view route the create redirect lands on (events/:eventID)', () => {
    expect(typeof route('events/:eventID')?.loadComponent).toBe('function');
  });
});
