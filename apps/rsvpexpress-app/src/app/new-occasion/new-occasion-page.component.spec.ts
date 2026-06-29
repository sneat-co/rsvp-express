import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SneatUserService } from '@sneat/auth-core';
import { BehaviorSubject } from 'rxjs';
import { vi } from 'vitest';
import { NewOccasionPageComponent } from './new-occasion-page.component';

// Integration tests for the Personal-celebration on-ramp (Tasks 3 & 5).
// They drive the page off a faked SneatUserService.userState — the same shape
// the real service emits — and assert the routing decisions, without a backend.
function setup(userState: unknown) {
  const userState$ = new BehaviorSubject<unknown>(userState);
  TestBed.configureTestingModule({
    imports: [NewOccasionPageComponent],
    providers: [
      provideRouter([]),
      {
        provide: SneatUserService,
        useValue: { userState: userState$, currentUserID: 'u1' },
      },
    ],
  });
  const router = TestBed.inject(Router);
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(NewOccasionPageComponent);
  fixture.detectChanges();
  return { fixture, navigate, userState$ };
}

const familyUser = {
  status: 'authenticated',
  user: { uid: 'u1', isAnonymous: false, emailVerified: true, providerData: [] },
  record: {
    title: 'Test Host',
    spaces: { s1: { title: 'Family', type: 'family', roles: ['creator'] } },
  },
};

describe('NewOccasionPageComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  // AC: on-ramp-routes-without-duplicate-form
  it('renders no event form of its own (it is an on-ramp, not the create form)', () => {
    const { fixture } = setup(familyUser);
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-input')).toBeNull();
    expect(host.querySelector('ion-datetime')).toBeNull();
    expect(host.querySelector('ion-textarea')).toBeNull();
  });

  // AC: signed-out-routes-through-signin
  it('routes a signed-out visitor to /login, returning to the on-ramp', () => {
    const { navigate } = setup({ status: 'notAuthenticated' });
    expect(navigate).toHaveBeenCalledTimes(1);
    const [commands, extras] = navigate.mock.calls[0];
    expect(commands).toEqual(['/login']);
    expect(extras?.fragment).toBe('/new-occasion');
    // It must NOT attempt the space hand-off when signed out.
  });

  it('does not decide while authentication is still in progress', () => {
    const { navigate, fixture } = setup({ status: 'authenticating' });
    expect(navigate).not.toHaveBeenCalled();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-spinner')).toBeTruthy();
  });

  // AC: lands-on-eventus-create-form (+ creates-in-family-space)
  it('forwards a signed-in host into the eventus create-event flow in their family space', () => {
    const { navigate } = setup(familyUser);
    expect(navigate).toHaveBeenCalledTimes(1);
    const [commands, extras] = navigate.mock.calls[0];
    expect(commands).toEqual(['/space', 'family', 's1', 'events', 'new']);
    expect(extras?.replaceUrl).toBe(true);
  });

  // AC: creates-in-family-space (no-family-space branch never dead-ends)
  it('shows a create-a-family-space step when the host has no family space', () => {
    const { navigate, fixture } = setup({
      status: 'authenticated',
      user: { uid: 'u1' },
      record: { title: 'Test Host', spaces: {} },
    });
    expect(navigate).not.toHaveBeenCalled();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('family space');
    // Offers a way forward (link to spaces) — not a dead end.
    expect(host.querySelector('ion-button[routerLink="/"]')).toBeTruthy();
  });
});
