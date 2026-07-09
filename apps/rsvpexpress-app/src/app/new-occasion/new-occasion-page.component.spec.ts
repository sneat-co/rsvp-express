import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import {
  SneatAuthStateService,
  SneatUserService,
  UserRecordService,
} from '@sneat/auth-core';
import { EVENTUS_EVENT_SERVICE } from '@sneat/extension-eventus-contract';
import { SpaceService } from '@sneat/space-services';
import { BehaviorSubject, of } from 'rxjs';
import { vi } from 'vitest';
import { NewOccasionPageComponent } from './new-occasion-page.component';

// The anonymous-first create form (personal-celebration feature). These tests
// drive the page off a faked SneatUserService.userState — the same shape the
// real service emits — and assert:
//   1. the form renders immediately for EVERYONE (no login redirect on entry);
//   2. submit resolves identity/space invisibly (anonymous sign-in, user-record
//      init, create_space) before creating the event;
//   3. only when invisible sign-in is unavailable does it fall back to /login,
//      preserving the visitor's draft.
// The Firebase signInAnonymously SDK call is stubbed via the component's
// protected instance seam (spied per test as `signInAnonymouslyMock`).
function setup(userState: unknown) {
  const userState$ = new BehaviorSubject<unknown>(userState);
  const createEvent = vi.fn(() => of({ id: 'evt1' }));
  const initUserRecord = vi.fn(() => of({}));
  const createSpace = vi.fn(() => of({ id: 'fam9' }));
  TestBed.configureTestingModule({
    imports: [NewOccasionPageComponent],
    providers: [
      provideRouter([]),
      { provide: SneatUserService, useValue: { userState: userState$ } },
      { provide: SneatAuthStateService, useValue: { fbAuth: {} } },
      { provide: UserRecordService, useValue: { initUserRecord } },
      { provide: SpaceService, useValue: { createSpace } },
      { provide: EVENTUS_EVENT_SERVICE, useValue: { createEvent } },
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
  const signInAnonymouslyMock = vi
    .spyOn(cmp, 'signInAnonymously')
    .mockRejectedValue(new Error('signInAnonymously not stubbed in this test'));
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
    initUserRecord,
    createSpace,
    fillForm,
    signInAnonymouslyMock,
  };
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
  beforeEach(() => sessionStorage.clear());
  afterEach(() => TestBed.resetTestingModule());

  // AC: anonymous-sees-form (founder 2026-07-09: CTA must lead to a form an
  // anonymous user can fill, not a login page)
  it('renders the create form immediately for a signed-out visitor, with no login redirect', () => {
    const { fixture, navigate } = setup({ status: 'notAuthenticated' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('ion-input')).toBeTruthy();
    expect(host.querySelector('ion-datetime')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('renders the form for a signed-in host too (no auto-redirect on entry)', () => {
    const { fixture, navigate } = setup(familyUser);
    expect(navigate).not.toHaveBeenCalled();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('ion-input'),
    ).toBeTruthy();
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

  // AC: anonymous-submit-signs-in-invisibly
  it('signs a signed-out visitor in anonymously at submit time and creates the event', async () => {
    const { cmp, navigate, createEvent, userState$, fillForm, signInAnonymouslyMock } =
      setup({ status: 'notAuthenticated' });
    signInAnonymouslyMock.mockImplementation(async () => {
      userState$.next(familyUser);
      return {};
    });
    fillForm();
    await cmp.submit();
    expect(signInAnonymouslyMock).toHaveBeenCalledTimes(1);
    expect(createEvent).toHaveBeenCalledWith('s1', expect.anything());
    // Never bounced through /login.
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][0]).toEqual([
      '/space',
      'family',
      's1',
      'events',
      'evt1',
    ]);
  });

  // AC: fresh-anonymous-user-gets-family-space (init_user_record creates the
  // default family+private spaces server-side)
  it('inits the user record for a fresh anonymous user, then creates in the new family space', async () => {
    const { cmp, createEvent, initUserRecord, userState$, fillForm, signInAnonymouslyMock } =
      setup({ status: 'notAuthenticated' });
    const anonNoRecord = {
      status: 'authenticated',
      user: { uid: 'anon1', isAnonymous: true, providerData: [] },
      record: null,
    };
    signInAnonymouslyMock.mockImplementation(async () => {
      userState$.next(anonNoRecord);
      return {};
    });
    initUserRecord.mockImplementation(() => {
      userState$.next({
        ...anonNoRecord,
        record: { spaces: { f1: { type: 'family', title: 'Family' } } },
      });
      return of({});
    });
    fillForm();
    await cmp.submit();
    expect(initUserRecord).toHaveBeenCalledWith(
      expect.objectContaining({ names: { fullName: 'Guest' } }),
    );
    expect(createEvent).toHaveBeenCalledWith('f1', expect.anything());
  });

  // AC: no-family-space-is-provisioned-not-a-dead-end
  it('creates a family space for a host whose record has no family space', async () => {
    const { cmp, createEvent, createSpace, fillForm } = setup({
      status: 'authenticated',
      user: { uid: 'u1', isAnonymous: false, providerData: [] },
      record: { title: 'Host', spaces: { w1: { type: 'work', title: 'Work' } } },
    });
    fillForm();
    await cmp.submit();
    expect(createSpace).toHaveBeenCalledWith({ type: 'family' });
    expect(createEvent).toHaveBeenCalledWith('fam9', expect.anything());
  });

  // AC: login-fallback-preserves-draft (only when invisible sign-in is
  // unavailable, e.g. the Firebase Anonymous provider is disabled)
  it('falls back to /login preserving the draft when anonymous sign-in is unavailable', async () => {
    const { cmp, navigate, createEvent, fillForm, signInAnonymouslyMock } = setup({
      status: 'notAuthenticated',
    });
    signInAnonymouslyMock.mockRejectedValue(
      Object.assign(new Error('admin restricted'), {
        code: 'auth/admin-restricted-operation',
      }),
    );
    fillForm();
    await cmp.submit();
    expect(createEvent).not.toHaveBeenCalled();
    const [commands, extras] = navigate.mock.calls[0];
    expect(commands).toEqual(['/login']);
    expect(extras?.fragment).toBe('/new-occasion');
    const draft = JSON.parse(
      sessionStorage.getItem('rsvpexpress.new-occasion.draft') ?? 'null',
    );
    expect(draft?.title).toBe('Sophie 10');
    expect(draft?.location).toBe('Home');
  });

  it('restores a saved draft when the visitor returns (e.g. after the login round-trip)', () => {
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
