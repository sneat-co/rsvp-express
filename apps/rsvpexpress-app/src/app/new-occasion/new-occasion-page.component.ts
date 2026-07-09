import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { signInAnonymously } from '@angular/fire/auth';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import {
  ISneatUserState,
  SneatAuthStateService,
  SneatUserService,
  UserRecordService,
} from '@sneat/auth-core';
import {
  EVENTUS_EVENT_SERVICE,
  ICreateEventRequest,
  extractErrorMessage,
} from '@sneat/extension-eventus-contract';
import { SpaceService } from '@sneat/space-services';
import { firstValueFrom, filter, map, timeout, catchError, of } from 'rxjs';
import {
  clearNewOccasionDraft,
  loadNewOccasionDraft,
  saveNewOccasionDraft,
} from './new-occasion-draft';
import { resolveFamilySpaceID } from './resolve-family-space';

// The **Personal celebration** create form (personal-celebration feature) —
// the anonymous-first entry point for the marketing landing's CTAs
// (/new-occasion?vertical=personal).
//
// Anonymous-first, form-first: the route is NOT auth-guarded and the form
// renders immediately for everyone — a first-time visitor types their
// celebration with zero friction. All identity/space plumbing happens at
// submit time, invisibly when the platform allows it:
//
//   submit → ensureFamilySpace():
//     already signed in + family space        → use it
//     signed out                              → signInAnonymously()
//     signed in but no user record / spaces   → init_user_record (backend also
//                                               creates default family+private
//                                               spaces)
//     record exists but no family space       → spaces/create_space {family}
//   → createEvent(familySpaceID) → /space/family/:id/events/:eventID
//
// Only if invisible anonymous sign-in is unavailable (Firebase Anonymous
// provider disabled, or the backend rejects account-less users) does the page
// fall back to interactive /login — saving the visitor's draft first and
// restoring it when they return (login page treats the URL fragment as the
// post-login redirect target).
//
// See docs/anonymous-flow.md for the full flow map and the platform work that
// makes the anonymous path first-class.
@Component({
  selector: 'rsvpexpress-new-occasion-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // SpaceService is not root-provided (it is normally provided inside the
  // space-scoped routes); this page lives outside a space, so provide it here.
  providers: [SpaceService],
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonDatetime,
    IonTextarea,
    IonNote,
    IonButton,
    IonSpinner,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/" />
        </ion-buttons>
        <ion-title>New celebration</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-list>
        <ion-item>
          <ion-input
            label="Title"
            labelPlacement="stacked"
            placeholder="Sophie's 10th Birthday"
            [(ngModel)]="title"
            [disabled]="submitting()"
            required
          />
        </ion-item>

        <ion-item>
          <ion-input
            label="Location"
            labelPlacement="stacked"
            placeholder="123 Main St"
            [(ngModel)]="location"
            [disabled]="submitting()"
            required
          />
        </ion-item>

        <ion-item>
          <ion-textarea
            label="Description"
            labelPlacement="stacked"
            placeholder="Optional details"
            [(ngModel)]="description"
            [disabled]="submitting()"
            [autoGrow]="true"
          />
        </ion-item>
      </ion-list>

      <ion-list>
        <ion-item lines="none">
          <ion-note>Date &amp; time</ion-note>
        </ion-item>
        <ion-datetime
          aria-label="Celebration date and time"
          [(ngModel)]="start"
          presentation="date-time"
        />
        <ion-item>
          <ion-input
            label="Duration (minutes)"
            labelPlacement="stacked"
            type="number"
            min="1"
            [(ngModel)]="durationMinutes"
            [disabled]="submitting()"
          />
        </ion-item>
      </ion-list>

      @if (error()) {
        <ion-note color="danger" class="ion-padding-start">{{
          error()
        }}</ion-note>
      }

      <ion-button
        expand="block"
        class="ion-margin-top"
        [disabled]="!canSubmit"
        (click)="submit()"
      >
        @if (submitting()) {
          <ion-spinner name="dots" slot="start" aria-hidden="true" />
        }
        {{ submitLabel() }}
      </ion-button>
      <ion-note class="ion-padding-start">
        No account needed — you can sign up later to manage your celebrations
        from any device.
      </ion-note>
    </ion-content>
  `,
})
export class NewOccasionPageComponent {
  private readonly userService = inject(SneatUserService);
  private readonly authStateService = inject(SneatAuthStateService);
  private readonly userRecordService = inject(UserRecordService);
  private readonly spaceService = inject(SpaceService);
  private readonly eventService = inject(EVENTUS_EVENT_SERVICE);
  private readonly router = inject(Router);

  // Form model — mirrors the eventus CreateEventPageComponent fields so the
  // created entity is exactly a personal-celebration eventus event.
  protected title = '';
  protected start = '';
  protected location = '';
  protected description = '';
  protected durationMinutes = 60;

  protected readonly submitting = signal(false);
  protected readonly submitLabel = signal('Create celebration');
  protected readonly error = signal<string | undefined>(undefined);

  constructor() {
    // Returning from an interactive sign-in round-trip? Restore the draft the
    // visitor had already typed.
    const draft = loadNewOccasionDraft();
    if (draft) {
      this.title = draft.title;
      this.start = draft.start;
      this.location = draft.location;
      this.description = draft.description;
      this.durationMinutes = draft.durationMinutes;
    }
  }

  protected get canSubmit(): boolean {
    return (
      !this.submitting() &&
      this.title.trim().length > 0 &&
      this.start.trim().length > 0 &&
      this.location.trim().length > 0
    );
  }

  protected async submit(): Promise<void> {
    if (!this.canSubmit) {
      return;
    }
    const request: ICreateEventRequest = {
      title: this.title.trim(),
      start: this.start,
      location: this.location.trim(),
    };
    const description = this.description.trim();
    if (description) {
      request.description = description;
    }
    if (this.durationMinutes > 0) {
      request.durationMinutes = this.durationMinutes;
    }

    this.submitting.set(true);
    this.error.set(undefined);
    try {
      const spaceID = await this.ensureFamilySpace();
      if (!spaceID) {
        // Invisible sign-in unavailable — fall back to interactive login,
        // keeping the visitor's work.
        this.goToLoginKeepingDraft();
        return;
      }
      this.submitLabel.set('Creating your celebration…');
      const created = await firstValueFrom(
        this.eventService.createEvent(spaceID, request),
      );
      clearNewOccasionDraft();
      // Create → the new entity's details (host view), replaceUrl so Back
      // skips the stale form.
      await this.router.navigate(
        ['/space', 'family', spaceID, 'events', created.id],
        { replaceUrl: true },
      );
    } catch (err) {
      this.submitting.set(false);
      this.submitLabel.set('Create celebration');
      this.error.set(extractErrorMessage(err, 'Failed to create your celebration.'));
    }
  }

  /**
   * Resolve (creating, if needed) the family space the celebration lives in.
   * Returns `undefined` only when the visitor is signed out AND invisible
   * anonymous sign-in is unavailable — the caller then falls back to /login.
   */
  private async ensureFamilySpace(): Promise<string | undefined> {
    // 1. Wait for Firebase auth to settle (authenticating → yes/no).
    let state = await this.nextUserState(
      (s) => s.status !== 'authenticating',
      15_000,
    );
    if (!state) {
      throw new Error('Authentication state is taking too long to resolve.');
    }

    // 2. Signed out → invisible anonymous sign-in.
    if (state.status === 'notAuthenticated') {
      this.submitLabel.set('Getting you set up…');
      try {
        await this.signInAnonymously();
      } catch {
        // Anonymous provider disabled (auth/admin-restricted-operation) or any
        // other sign-in failure → interactive login fallback.
        return undefined;
      }
      state = await this.nextUserState((s) => s.status === 'authenticated', 15_000);
      if (!state) {
        return undefined;
      }
    }

    // 3. Family space already on the user record?
    const withRecord =
      (await this.nextUserState((s) => s.record !== undefined, 10_000)) ?? state;
    let familySpaceID: string | null | undefined = resolveFamilySpaceID(
      withRecord.record,
    );
    if (familySpaceID) {
      return familySpaceID;
    }

    this.submitLabel.set('Preparing your family space…');

    // 4. Record with other spaces but no family one → create just the family
    //    space. (A record fresh from init has family+private by default; this
    //    branch is for pre-existing ecosystem users.)
    const spaceCount = Object.keys(withRecord.record?.spaces ?? {}).length;
    if (withRecord.record && spaceCount > 0) {
      return await this.createFamilySpace();
    }

    // 5. No record (or an empty one) → init the user record; the backend also
    //    creates the default family+private spaces in the same transaction.
    try {
      await firstValueFrom(
        this.userRecordService.initUserRecord(
          withRecord.user?.isAnonymous
            ? { names: { fullName: 'Guest' } }
            : {
                authProvider: withRecord.user?.providerId,
                email: withRecord.user?.email || undefined,
                emailIsVerified: withRecord.user?.emailVerified,
              },
        ),
      );
    } catch {
      // The automatic init in SneatUserService may have won the race, or the
      // backend may not accept account-less users yet — fall through and give
      // the user-record watcher a chance to deliver a family space anyway.
    }
    familySpaceID = await this.nextFamilySpaceID(20_000);
    if (familySpaceID) {
      return familySpaceID;
    }

    // 6. Last resort: explicit create_space.
    return await this.createFamilySpace();
  }

  /** Instance seam over the Firebase SDK free function, overridable in tests. */
  protected signInAnonymously(): Promise<unknown> {
    return signInAnonymously(this.authStateService.fbAuth);
  }

  private async createFamilySpace(): Promise<string> {
    const space = await firstValueFrom(
      this.spaceService.createSpace({ type: 'family' }),
    );
    return space.id;
  }

  /** First user state matching `predicate`, or `undefined` after `ms`. */
  private nextUserState(
    predicate: (s: ISneatUserState) => boolean,
    ms: number,
  ): Promise<ISneatUserState | undefined> {
    return firstValueFrom(
      this.userService.userState.pipe(
        filter(predicate),
        timeout({ first: ms }),
        catchError(() => of(undefined)),
      ),
    );
  }

  /** First family-space id appearing on the user record, or `undefined`. */
  private nextFamilySpaceID(ms: number): Promise<string | undefined> {
    return firstValueFrom(
      this.userService.userState.pipe(
        map((s) => resolveFamilySpaceID(s.record) ?? undefined),
        filter((id): id is string => !!id),
        timeout({ first: ms }),
        catchError(() => of(undefined)),
      ),
    );
  }

  private goToLoginKeepingDraft(): void {
    saveNewOccasionDraft({
      title: this.title,
      start: this.start,
      location: this.location,
      description: this.description,
      durationMinutes: this.durationMinutes,
    });
    // Return to this form after sign-in (the login page reads the URL hash as
    // the post-login redirect target, mirroring GameBoard.live's new-game).
    void this.router.navigate(['/login'], {
      fragment: '/new-occasion',
      queryParams: { reason: 'Sign in to create your celebration' },
    });
  }
}
