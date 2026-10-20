import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonBackButton } from '@ionic/angular/ion-back-button';
import { IonButton } from '@ionic/angular/ion-button';
import { IonButtons } from '@ionic/angular/ion-buttons';
import { IonContent } from '@ionic/angular/ion-content';
import { IonDatetime } from '@ionic/angular/ion-datetime';
import { IonHeader } from '@ionic/angular/ion-header';
import { IonInput } from '@ionic/angular/ion-input';
import { IonItem } from '@ionic/angular/ion-item';
import { IonList } from '@ionic/angular/ion-list';
import { IonNote } from '@ionic/angular/ion-note';
import { IonSpinner } from '@ionic/angular/ion-spinner';
import { IonTextarea } from '@ionic/angular/ion-textarea';
import { IonTitle } from '@ionic/angular/ion-title';
import { IonToolbar } from '@ionic/angular/ion-toolbar';
import { ISneatUserState, SneatUserService } from '@sneat/auth-core';
import {
  EVENTIUS_EVENT_SERVICE,
  ICreateEventRequest,
  extractErrorMessage,
} from '@sneat/extension-eventius-contract';
import { SpaceService } from '@sneat/space-services';
import { firstValueFrom, filter, map, timeout, catchError, of } from 'rxjs';
import {
  clearNewOccasionDraft,
  loadNewOccasionDraft,
  saveNewOccasionDraft,
} from './new-occasion-draft';
import { resolveFamilySpaceID } from './resolve-family-space';

// The **Personal celebration** create form (personal-celebration feature) —
// the entry point for the marketing landing's CTAs
// (/new-occasion?vertical=personal).
//
// Design: **form-first, sign-up at submit** (founder decision, 2026-07-09 —
// see docs/anonymous-flow.md). The route is NOT auth-guarded and the form
// renders immediately for everyone — a first-time visitor types their
// celebration with zero friction. Publishing requires a real account: on
// submit a signed-out visitor's draft is saved (sessionStorage) and they are
// routed to /login to sign in or sign up; on return the draft is restored and
// they publish. There is no anonymous-auth path — rejected on principle
// (real users, real graph).
//
//   submit → signed out → save draft → /login#/new-occasion
//                          "Sign in to publish — your celebration is saved."
//          → signed in  → ensureFamilySpace():
//                family space on the user record → use it
//                record with spaces but no family → spaces/create_space
//                no record yet (fresh sign-up)    → wait for the platform's
//                    automatic init_user_record (creates the default
//                    family+private spaces), create_space as last resort
//          → createEvent(familySpaceID) → /space/family/:id/events/:eventID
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
      @if (signedOut()) {
        <ion-note class="ion-padding-start">
          Sign in to publish — your celebration is saved.
        </ion-note>
      }
    </ion-content>
  `,
})
export class NewOccasionPageComponent {
  private readonly userService = inject(SneatUserService);
  private readonly spaceService = inject(SpaceService);
  private readonly eventService = inject(EVENTIUS_EVENT_SERVICE);
  private readonly router = inject(Router);

  // Form model — mirrors the eventius CreateEventPageComponent fields so the
  // created entity is exactly a personal-celebration eventius event.
  protected title = '';
  protected start = '';
  protected location = '';
  protected description = '';
  protected durationMinutes = 60;

  protected readonly submitting = signal(false);
  protected readonly submitLabel = signal('Create celebration');
  protected readonly error = signal<string | undefined>(undefined);
  // Drives the intentional sign-in handoff note under the submit button.
  protected readonly signedOut = signal(false);

  constructor() {
    // Returning from the sign-in round-trip? Restore the draft the visitor had
    // already typed before they were sent to /login.
    const draft = loadNewOccasionDraft();
    if (draft) {
      this.title = draft.title;
      this.start = draft.start;
      this.location = draft.location;
      this.description = draft.description;
      this.durationMinutes = draft.durationMinutes;
    }
    this.userService.userState
      .pipe(takeUntilDestroyed())
      .subscribe((s) => this.signedOut.set(s?.status === 'notAuthenticated'));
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
        // Signed out → the intentional sign-up step: keep the visitor's work
        // and route to login; they return here with the draft restored.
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
      this.error.set(
        extractErrorMessage(err, 'Failed to create your celebration.'),
      );
    }
  }

  /**
   * Resolve (creating, if needed) the family space the celebration lives in.
   * Returns `undefined` when the visitor is signed out — the caller then
   * routes to /login with the draft preserved.
   */
  private async ensureFamilySpace(): Promise<string | undefined> {
    // 1. Wait for Firebase auth to settle (authenticating → yes/no).
    const state = await this.nextUserState(
      (s) => s.status !== 'authenticating',
      15_000,
    );
    if (!state) {
      throw new Error('Authentication state is taking too long to resolve.');
    }

    // 2. Signed out → sign-up step (handled by the caller).
    if (state.status !== 'authenticated') {
      return undefined;
    }

    // 3. Family space already on the user record?
    const withRecord =
      (await this.nextUserState((s) => s.record !== undefined, 10_000)) ??
      state;
    let familySpaceID: string | null | undefined = resolveFamilySpaceID(
      withRecord.record,
    );
    if (familySpaceID) {
      return familySpaceID;
    }

    this.submitLabel.set('Preparing your family space…');

    // 4. Record with other spaces but no family one → create just the family
    //    space (pre-existing ecosystem users).
    const spaceCount = Object.keys(withRecord.record?.spaces ?? {}).length;
    if (withRecord.record && spaceCount > 0) {
      return await this.createFamilySpace();
    }

    // 5. Fresh sign-up: the platform's automatic init_user_record (fired by
    //    SneatUserService on first sign-in) creates the user record AND the
    //    default family+private spaces — wait for the family space to appear
    //    on the record.
    familySpaceID = await this.nextFamilySpaceID(20_000);
    if (familySpaceID) {
      return familySpaceID;
    }

    // 6. Last resort: explicit create_space.
    return await this.createFamilySpace();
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
      // mode=sign-up: first-time hosts reach login from this signup-at-submit
      // form, so open the shared login form on its Sign up tab.
      queryParams: {
        mode: 'sign-up',
        reason: 'Sign in to publish — your celebration is saved',
      },
    });
  }
}
