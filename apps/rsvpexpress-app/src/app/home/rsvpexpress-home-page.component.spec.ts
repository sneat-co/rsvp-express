import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { getStandardSneatProviders } from '@sneat/app';
import { SneatUserService } from '@sneat/auth-core';
import { BehaviorSubject } from 'rxjs';
import { rsvpexpressAppEnvironmentConfig } from '../../environments/environment';
import { RsvpexpressHomePageComponent } from './rsvpexpress-home-page.component';

// Renders the home page for an AUTHENTICATED user who HAS spaces, so the
// embedded SpacesCard -> SpacesList chain is actually constructed. That chain
// needs SpaceService + UserRequiredFieldsService, which only surface at runtime
// as NG0201 ("Failed to navigate back to /") — not at build time. A home-page
// spec with the default (signed-out) user does NOT render the list and would
// miss this, so we inject a user-with-spaces here.
describe('RsvpexpressHomePageComponent', () => {
  const userState$ = new BehaviorSubject<unknown>({
    status: 'authenticated',
    user: { uid: 'u1', isAnonymous: false, emailVerified: true, providerData: [] },
    record: {
      title: 'Test User',
      spaces: { s1: { title: 'Family', type: 'family', roles: ['creator'] } },
    },
  });

  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [RsvpexpressHomePageComponent],
      providers: [
        ...getStandardSneatProviders(rsvpexpressAppEnvironmentConfig),
        provideRouter([]),
        // Override after the spread so the card sees a user with spaces.
        {
          provide: SneatUserService,
          useValue: { userState: userState$, currentUserID: 'u1' },
        },
      ],
    }),
  );

  it('renders the spaces list for a user with spaces (all DI resolves, no NG0201)', () => {
    const fixture = TestBed.createComponent(RsvpexpressHomePageComponent);
    // detectChanges constructs the embedded SpacesListComponent; if a provider
    // (SpaceService / UserRequiredFieldsService) is missing this throws NG0201.
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('sneat-spaces-card')).toBeTruthy();
    expect(host.querySelector('sneat-spaces-list')).toBeTruthy();
  });

  it('shows a "RSVP.express / App" breadcrumb with RSVP.express → site root', () => {
    const fixture = TestBed.createComponent(RsvpexpressHomePageComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const links = Array.from(host.querySelectorAll('ion-title a'));
    const texts = links.map((a) => a.textContent?.trim());
    expect(texts).toContain('RSVP.express');
    expect(texts).toContain('App');
    // RSVP.express must be a plain href="/" so it escapes the app's /app/ base
    // href to the real site root (a routerLink would resolve back to /app/).
    const siteLink = links.find((a) => a.textContent?.trim() === 'RSVP.express');
    expect(siteLink?.getAttribute('href')).toBe('/');
  });
});
