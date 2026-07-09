# Create-occasion flow: form-first, sign-up at submit

**Design decision (founder, 2026-07-09 — definitive).**
Form-first, sign-up at submit. **Anonymous auth is rejected on principle**:
"We need to get real users and build their graph. I do not see how it would
work with anonymous users. If our service is not good enough for the user to
sign up we are probably not a good match."

So:

- The landing CTAs lead **directly to the create form** — an unauthenticated
  visitor fills it freely, no login wall on entry.
- **Publishing requires signing in.** On submit, a signed-out visitor's draft
  is saved and they are routed to login/sign-up; on return the draft is
  restored and they publish. The handoff is intentional and labelled: the form
  shows "Sign in to publish — your celebration is saved." to signed-out
  visitors.
- The only preserved mechanics from the earlier anonymous experiment:
  **draft persistence across the login round-trip** (sessionStorage,
  `new-occasion-draft.ts`). There is no `signInAnonymously` call anywhere in
  this app, and no "no account needed" copy.

## Flow map

### Before (login wall)

```
landing / ──"Create"──▶ /new-occasion (spinner-only on-ramp, no form)
    signed out            ──▶ /login#/new-occasion            ❌ login wall
    signed in + family    ──▶ /space/family/:id/events/new    (eventus form)
    signed in, no family  ──▶ "create a family space" dead-end
```

### Now (form first, sign-up at submit)

```
landing / ──"Create"──▶ /new-occasion  = THE CREATE FORM
    renders instantly for everyone (no guard, no auth wait)
    fields: title, location, description, date&time, duration
    signed-out visitors see: "Sign in to publish — your celebration is saved."
      │ submit
      ▼
    signed out ──▶ save draft (sessionStorage) ──▶ /login#/new-occasion
                    │  (login page shows the reason and treats the URL
                    │   fragment as the post-login redirect target)
                    └──▶ returns here, draft restored ──▶ user submits again
    signed in ──▶ ensureFamilySpace():
      1. family space on the user record        → use it
      2. record with spaces but no family       → POST spaces/create_space
      3. fresh sign-up (no record yet)          → the platform's automatic
         init_user_record creates the record AND the default family+private
         spaces; wait for the family space, create_space as last resort
      │
      ▼
    eventService.createEvent(familySpaceID, request)
      success ──▶ /space/family/:id/events/:eventID  (host view, replaceUrl)
      error   ──▶ stay on form + inline error
```

Entry points: landing CTAs (`/new-occasion?vertical=personal`), post-login
return (`/login` fragment → redirect target), cold deep-link/refresh (no
required params; draft restored from sessionStorage). Exit points: event host
view on success; `/login` on signed-out submit; landing via the header back
button.

## Implementation

- `apps/rsvpexpress-app/src/app/new-occasion/new-occasion-page.component.ts` —
  the form + submit flow (fields mirror the eventus `CreateEventPageComponent`,
  so the created entity is exactly a personal-celebration eventus event).
- `apps/rsvpexpress-app/src/app/new-occasion/new-occasion-draft.ts` — draft
  save/load/clear (sessionStorage; per-tab, survives the same-tab login
  redirect; cleared on successful create).
- The eventus space-scoped create form (`/space/…/events/new`) stays mounted
  for in-app use (events list → "New").

## Note on new-user provisioning (unrelated to auth policy)

When a brand-new user signs up mid-flow and returns, the family space comes
from the platform's automatic `init_user_record` (which creates the default
family+private spaces). The page waits for it and falls back to an explicit
`spaces/create_space {type: family}` — no dead-ends.
