import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { SneatUserService } from '@sneat/auth-core';
import { resolveFamilySpaceID } from './resolve-family-space';

type OnRampState = 'checking' | 'redirecting' | 'no-family-space';

// The **Personal celebration** on-ramp (personal-celebration feature). It is
// intentionally NOT an event form — the create form is the reused eventus
// `CreateEventPageComponent`. This page's only job is to resolve **auth** and
// the host's **family space**, then hand off to the eventus create-event flow
// inside that space.
//
// Anonymous-first: the route is not auth-guarded, but reaching the create flow
// requires sign-in (host-side gate). A signed-out visitor is sent to /login and
// returned here (fragment) to continue; a signed-in host is forwarded straight
// into `space/family/:spaceID/events/new`.
@Component({
  selector: 'rsvpexpress-new-occasion-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonMenuButton,
    IonContent,
    IonSpinner,
    IonNote,
    IonButton,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button />
        </ion-buttons>
        <ion-title>New celebration</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding ion-text-center">
      @switch (state()) {
        @case ('no-family-space') {
          <p>🎉</p>
          <h2>One quick step first</h2>
          <ion-note>
            A celebration lives in your <strong>family space</strong>, and you
            don't have one yet. Create a family space, then start your
            celebration.
          </ion-note>
          <div class="ion-margin-top">
            <ion-button routerLink="/">Go to my spaces ›</ion-button>
          </div>
        }
        @case ('redirecting') {
          <ion-spinner name="dots" aria-label="Taking you to sign in" />
          <ion-note class="block">Taking you to sign in…</ion-note>
        }
        @default {
          <ion-spinner name="dots" aria-label="Setting up your celebration" />
          <ion-note class="block">Setting up your celebration…</ion-note>
        }
      }
    </ion-content>
  `,
  styles: `
    .block {
      display: block;
      margin-top: 0.75rem;
    }
  `,
})
export class NewOccasionPageComponent {
  private readonly userService = inject(SneatUserService);
  private readonly router = inject(Router);

  protected readonly state = signal<OnRampState>('checking');

  // The one-shot decision (sign-in redirect, family-space hand-off, or the
  // no-family-space step) must run exactly once even though userState emits
  // multiple times (authenticating → authenticated, record arriving later).
  private decided = false;

  constructor() {
    this.userService.userState
      .pipe(takeUntilDestroyed())
      .subscribe((userState) => {
        if (this.decided) {
          return;
        }
        const status = userState?.status;

        if (status === 'notAuthenticated') {
          this.decided = true;
          this.goToLogin();
          return;
        }
        // 'authenticating' (or no state yet): keep waiting on the spinner.
        if (status !== 'authenticated') {
          this.state.set('checking');
          return;
        }
        // Authenticated but the user record (with spaces) hasn't arrived yet.
        const record = userState.record;
        if (!record) {
          this.state.set('checking');
          return;
        }

        this.decided = true;
        const familySpaceID = resolveFamilySpaceID(record);
        if (!familySpaceID) {
          this.state.set('no-family-space');
          return;
        }
        // Hand off to the reused eventus create-event flow in the family space.
        // replaceUrl: Back skips this on-ramp (and the sign-in round-trip).
        void this.router.navigate(
          ['/space', 'family', familySpaceID, 'events', 'new'],
          { replaceUrl: true },
        );
      });
  }

  private goToLogin(): void {
    this.state.set('redirecting');
    // Return to this on-ramp after sign-in (the login page reads the URL hash as
    // the post-login redirect target, mirroring GameBoard.live's new-game).
    void this.router.navigate(['/login'], {
      fragment: '/new-occasion',
      queryParams: { reason: 'Sign in to create your celebration' },
    });
  }
}
