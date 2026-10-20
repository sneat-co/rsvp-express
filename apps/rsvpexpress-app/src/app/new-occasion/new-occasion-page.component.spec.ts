import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SneatUserService } from '@sneat/auth-core';
import { EVENTIUS_EVENT_SERVICE } from '@sneat/extension-eventius-contract';
import { SpaceService } from '@sneat/space-services';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';
import { NewOccasionPageComponent } from './new-occasion-page.component';

// The form-first create form (personal-celebration feature; design: sign-up at
// submit — see docs/anonymous-flow.md). These tests drive the page off a faked
// SneatUserService.userState — the same shape the real service emits — and
// assert:
//   1. the form renders immediately for EVERYONE (no login redirect on entry);
//   2. a signed-in host's submit creates the event directly (provisioning the
//      family space when needed);
//   3. a signed-out visitor's submit routes to /login WITH the draft
//      preserved, and the draft is restored on return.
function setup(userState: unknown) {
  const userState$ = new BehaviorSubject<unknown>(userState);
  const createEvent = vi.fn(() => of({ id: 'evt1' }));
  const createSpace = vi.fn(() => of({ id: 'fam9' }));
  TestBed.configureTestingModule({
    imports: [NewOccasionPageComponent],
    providers: [
      provideRouter([]),
      { provide: SneatUserService, useValue: { userState: userState$ } },
      { provide: SpaceService, useValue: { createSpace } },
      { provide: EVENTIUS_EVENT_SERVICE, useValue: { createEvent } },
    ],
  });
  // The component provides the real SpaceService at component level (it is not
  // root-provided); strip that so the mock above wins in tests.
  TestBed.overrideComponent(NewOccasionPageComponent, {
    set: { providers: [] },
  });
  const router = TestBed.inject(Router);
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(NewOccasionPageComponent);
  fixture.detectChanges();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cmp = fixture.componentInstance as any;
  const fillForm = () => {
    cmp.title = 'Sophie 10';
    cmp.start = '2026-08-01T15:00:00';
    cmp.location = 'Home';
  };
  return {
    fixture,
    cmp,
    navigate,
    userState$,
    createEvent,
    createSpace,
    fillForm,
  };
}

const familyUser = {
  status: 'authenticated',
  user: {
    uid: 'u1',
    isAnonymous: false,
    emailVerified: true,
    providerData: [],
  },
  record: {
    title: 'Test Host',
    spaces: { s1: { title: 'Family', type: 'family', roles: ['creator'] } },
  },
};

describe('NewOccasionPageComponent', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  // AC: anonymous-sees-form (founder 2026-07-09: CTA must lead to a form an
  // unauthenticated visitor can fill; sign-up happens at submit, not entry)
  it('renders the create form immediately for a signed-out visitor, with no login redirect', () => {
    const { fixture, navigate } = setup({ status: 'notAuthenticated' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-input')).toBeTruthy();
    expect(host.querySelector('ion-datetime')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });

  // AC: intentional-sign-in-handoff-copy
  it('tells a signed-out visitor that publishing needs sign-in and the draft is safe', () => {
    const { fixture } = setup({ status: 'notAuthenticated' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain(
      'Sign in to publish — your celebration is saved.',
    );
    // No no-account promises anywhere on the page.
    expect(host.textContent).not.toContain('No account needed');
  });

  it('renders the form for a signed-in host too, without the sign-in note', () => {
    const { fixture, navigate } = setup(familyUser);
    expect(navigate).not.toHaveBeenCalled();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-input')).toBeTruthy();
    expect(host.textContent).not.toContain('Sign in to publish');
  });

  // AC: creates-in-family-space + create-redirects-to-host-view
  it('creates the event in the signed-in host family space and redirects to its host view', async () => {
    const { cmp, navigate, createEvent, fillForm } = setup(familyUser);
    fillForm();
    await cmp.submit();
    expect(createEvent).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({ title: 'Sophie 10', location: 'Home' }),
    );
    const [commands, extras] = navigate.mock.calls[0];
    expect(commands).toEqual(['/space', 'family', 's1', 'events', 'evt1']);
    expect(extras?.replaceUrl).toBe(true);
  });

  // AC: no-family-space-is-provisioned-not-a-dead-end
  it('creates a family space for a host whose record has no family space', async () => {
    const { cmp, createEvent, createSpace, fillForm } = setup({
      status: 'authenticated',
      user: { uid: 'u1', isAnonymous: false, providerData: [] },
      record: {
        title: 'Host',
        spaces: { w1: { type: 'work', title: 'Work' } },
      },
    });
    fillForm();
    await cmp.submit();
    expect(createSpace).toHaveBeenCalledWith({ type: 'family' });
    expect(createEvent).toHaveBeenCalledWith('fam9', expect.anything());
  });

  // AC: signup-at-submit-preserves-draft (the design, not a fallback: submit
  // while signed out routes to login/sign-up with the draft saved)
  it('routes a signed-out visitor to /login on submit, preserving the draft', async () => {
    const { cmp, navigate, createEvent, fillForm } = setup({
      status: 'notAuthenticated',
    });
    fillForm();
    await cmp.submit();
    expect(createEvent).not.toHaveBeenCalled();
    const [commands, extras] = navigate.mock.calls[0];
    expect(commands).toEqual(['/login']);
    expect(extras?.fragment).toBe('/new-occasion');
    expect(extras?.queryParams).toEqual({
      mode: 'sign-up',
      reason: 'Sign in to publish — your celebration is saved',
    });
    const draft = JSON.parse(
      sessionStorage.getItem('rsvpexpress.new-occasion.draft') ?? 'null',
    );
    expect(draft?.title).toBe('Sophie 10');
    expect(draft?.location).toBe('Home');
  });

  it('restores the saved draft when the visitor returns from the login round-trip', () => {
    sessionStorage.setItem(
      'rsvpexpress.new-occasion.draft',
      JSON.stringify({
        title: 'Garden party',
        start: '2026-09-01T12:00:00',
        location: 'Back garden',
        description: 'BYO cake',
        durationMinutes: 120,
      }),
    );
    const { cmp } = setup({ status: 'notAuthenticated' });
    expect(cmp.title).toBe('Garden party');
    expect(cmp.location).toBe('Back garden');
    expect(cmp.durationMinutes).toBe(120);
  });

  it('stays on the form and shows the error when create fails', async () => {
    const { cmp, navigate, createEvent, fillForm } = setup(familyUser);
    createEvent.mockImplementation(() => {
      throw new Error('boom');
    });
    fillForm();
    await cmp.submit();
    expect(navigate).not.toHaveBeenCalled();
    expect(cmp.error()).toBeTruthy();
    expect(cmp.submitting()).toBe(false);
  });
});
