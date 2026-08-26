import { Route } from '@angular/router';
import { templateSpaceRoutes } from './rsvpexpress-space.routes';

// Task 2 (personal-celebration#ac:engine-mounted): the space shell must provide
// the space-context params and mount the reused eventius engine — its menu, a
// default landing on the events list, and the eventius child routes — so the
// published create-event / event-view pages resolve under
// space/:spaceType/:spaceID.
describe('templateSpaceRoutes', () => {
  const shell = templateSpaceRoutes[0];
  const children = shell.children ?? [];

  it('provides SpaceComponentBaseParams to resolve the active space', () => {
    expect(shell.providers).toBeDefined();
    expect(shell.providers?.length).toBeGreaterThan(0);
  });

  it('lazily loads the eventius space menu into the menu outlet', () => {
    const menu = children.find((r: Route) => r.outlet === 'menu');
    expect(menu).toBeDefined();
    expect(typeof menu?.loadComponent).toBe('function');
  });

  it('lands the space on the eventius events list by default', () => {
    const index = children.find(
      (r: Route) => r.path === '' && r.pathMatch === 'full',
    );
    expect(index?.redirectTo).toBe('events');
  });

  it('lazily mounts the eventius child routes (events/new, events/:id, …)', () => {
    const eventius = children.find(
      (r: Route) =>
        r.path === '' && !r.outlet && typeof r.loadChildren === 'function',
    );
    expect(eventius).toBeDefined();
  });
});
