# Anonymous create-occasion flow

**Decision (2026-07-09).** Founder feedback: the landing CTAs must lead to a
form an anonymous visitor can fill — not to the login page. `/new-occasion` is
now that form (form-first, anonymous-first); all identity and space plumbing
happens invisibly at **submit** time. Interactive login is a *fallback only*,
used when invisible anonymous sign-in is unavailable, and it always preserves
the visitor's draft.

## Flow map

### Before (login wall)

```
landing / ──"Create"──▶ /new-occasion (spinner-only on-ramp, no form)
    signed out            ──▶ /login#/new-occasion            ❌ login wall
    signed in + family    ──▶ /space/family/:id/events/new    (eventus form)
    signed in, no family  ──▶ "create a family space" dead-end
```

### After (form first, auth at submit)

```
landing / ──"Create"──▶ /new-occasion  = THE CREATE FORM
    renders instantly for everyone (no guard, no auth wait)
    fields: title, location, description, date&time, duration
      │ submit
      ▼
    ensureFamilySpace()  — invisible, in order:
      1. wait for auth to settle
      2. signed out            → signInAnonymously()
           unavailable/fails   → save draft (sessionStorage)
                                 → /login#/new-occasion (reason shown)
                                 → returns here, draft restored  ← only fallback
      3. family space on user record → use it
      4. record with spaces but no family → POST spaces/create_space {family}
      5. no record / empty record → POST users/init_user_record
           (backend creates the user record AND default family+private
            spaces in one transaction; anonymous users are sent
            names.fullName = "Guest")
      │
      ▼
    eventService.createEvent(familySpaceID, request)
      success ──▶ /space/family/:id/events/:eventID  (host view, replaceUrl)
      error   ──▶ stay on form + inline error
```

Entry points: landing CTAs (`/new-occasion?vertical=personal`), post-login
return (`/login` treats the URL fragment as the redirect target), cold
deep-link/refresh (no required params; draft restored from sessionStorage).
Exit points: event host view on success; landing via the header back button.

## What works today in production

- The form renders for anonymous visitors — the founder's complaint is fixed
  at the entry step unconditionally.
- Signed-in hosts (with or without a family space) create end-to-end.
- Anonymous **submit** currently takes the login fallback (draft preserved),
  because of the two platform gaps below. Once they land, the same code goes
  fully invisible — no app change needed.

## Platform work to make anonymous first-class

1. **Enable the Anonymous provider on `sneat-eur3-1`** (Firebase console →
   Authentication → Sign-in method → Anonymous, or
   `curl -X PATCH -H "Authorization: Bearer $(gcloud auth print-access-token)" \
     -H 'Content-Type: application/json' \
     'https://identitytoolkit.googleapis.com/admin/v2/projects/sneat-eur3-1/config?updateMask=signIn.anonymous.enabled' \
     -d '{"signIn":{"anonymous":{"enabled":true}}}'`).
   Today `accounts:signUp` returns `ADMIN_ONLY_OPERATION`. *Owner action —
   could not be done non-interactively (gcloud needed re-auth).*
2. **sneat-core-modules: accept account-less (anonymous) users in
   `init_user_record`.** `facade4auth.createUserRecord` unconditionally calls
   `user.Data.AddAccount(userToCreate.AuthAccount)`; for an anonymous Firebase
   user the account key is empty (no email, empty `ProviderUserInfo`) and
   `AccountsOfUser.AddAccount` panics on an empty ID
   (`strongoapp/appuser/models.go`). Guard it:
   `if !userToCreate.AuthAccount.IsEmpty() { … }` (+ test with a
   provider-less Firebase user).
3. **sneat-libs `@sneat/auth-core`: anonymous-aware automatic init.**
   `SneatUserService.initUserRecordFromAuthUser` sends
   `authProvider: 'firebase'` for anonymous users (empty `providerData` →
   falls back to `fbUser.providerId`), which the backend rejects
   (`strongoauth.ValidateAuthProviderID`) — and the failed call surfaces an
   error toast. Omit `authProvider` (and send placeholder names) when
   `fbUser.isAnonymous`. Optionally expose `signInAnonymously()` on
   `SneatAuthStateService` so apps don't need their own seam.
4. **Account upgrade/linking.** When an anonymous host later signs in, link the
   credential (`linkWithCredential` / `linkWithPopup`) instead of replacing the
   session, so their celebrations survive. Deferred; the login page currently
   performs a plain sign-in.

## App-side seam (this repo)

`apps/rsvpexpress-app/src/app/new-occasion/new-occasion-page.component.ts`
holds the whole flow (fields mirror the eventus `CreateEventPageComponent`, so
the created entity is exactly a personal-celebration eventus event); draft
persistence lives in `new-occasion-draft.ts`. The eventus space-scoped create
form (`/space/…/events/new`) stays mounted for in-app use. When platform items
1–3 land, this page needs no changes; item 3 lets us delete the explicit
`initUserRecord` call and `signInAnonymously` wrapper here.

## Founder decision (2026-07-09): anonymous sign-in DEFERRED

Concern: anonymous auth risks accumulating unused user records + Guest spaces (graph pollution, analytics distortion). Decision: do NOT enable the Anonymous provider yet. The shipped state (form-first, submit-time login fallback with draft preservation) already fixes the CTA complaint.

Gate to revisit: GA4 funnel data on the submit→login-fallback step. If drop-off there is material, enable anonymous WITH guardrails: submit-time-only sign-in (already how the code works), Firebase 30-day anonymous auto-cleanup toggle, scheduled purge of orphaned user-record+Guest-space pairs, ephemeral-until-claimed marking on Guest spaces, segmented analytics for anonymous cohort. Platform work items 1–4 above stay relevant only if this gate opens.
