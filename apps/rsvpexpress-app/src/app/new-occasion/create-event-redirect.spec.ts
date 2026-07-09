import { Route } from '@angular/router';
import { eventusRoutes } from '@sneat/extension-eventus-shared';

// personal-celebration#ac:create-redirects-to-host-view: after a successful
// create, the /new-occasion form redirects to the event's HOST VIEW
// (space/family/:spaceID/events/:eventID). That target is provided by the
// reused eventus engine, so what this app must guarantee is that the mounted
// engine actually exposes it — the redirect target is real, never an orphan.
// The engine's own space-scoped create form (events/new) also stays mounted
// for in-app use (events list "New" button).
describe('reused eventus engine: create-form + host-view routes', () => {
  const route = (path: string): Route | undefined =>
    eventusRoutes.find((r) => r.path === path);

  it('exposes the event host-view route the create redirect lands on (events/:eventID)', () => {
    expect(typeof route('events/:eventID')?.loadComponent).toBe('function');
  });

  it('still exposes the space-scoped create-event route for in-app use (events/new)', () => {
    expect(typeof route('events/new')?.loadComponent).toBe('function');
  });
});
