---
format: https://specscore.org/plan-specification
status: Draft
---
# Plan: Create Personal Celebration

**Status:** Draft
**Source Feature:** personal-celebration
**Date:** 2026-06-29
**Owner:** alex
**Supersedes:** —

## Summary

Implement the [`personal-celebration`](../features/personal-celebration/README.md)
feature by **reusing the eventus engine** inside `rsvpexpress-app`. The work is
integration, not a new form: raise `@sneat/*` deps and add the published
`@sneat/extension-eventus-*` libs, mount the engine under the space shell, add a
thin `new-occasion` **on-ramp** that gates auth and resolves the host's **family**
space before handing off to the eventus create-event page, wire the landing CTA,
and stand up Cloudflare hosting for the app under `/app` so the flow is
deployable and verifiable end-to-end.

## Approach

Bottom-up and TDD. Foundation first (dependencies, then the engine mount) so the
reused eventus pages resolve; then the on-ramp built in thin slices (auth gate →
family-space resolution → hand-off), each with unit/integration tests written
before the implementation; then the landing wiring and the end-to-end redirect
check; finally app hosting + a real deploy/verify. Each task maps to at least one
feature AC for traceability. Tests live with the task that introduces the
behavior (vitest, mirroring gameboard/eventus `*.spec.ts` patterns) rather than
in a separate phase.

## Tasks

### Task 1: Reconcile dependencies — add eventus libs + raise `@sneat/*`

**Verifies:** personal-celebration#ac:engine-mounted
**Depends-On:** —
**Status:** complete

Add `@sneat/extension-eventus-contract`, `-internal`, and `-shared` (`^0.0.1`)
to `apps/rsvpexpress-app` and raise the app's `@sneat/*` deps from the `0.9.0`
line to one compatible with the eventus libs' `^0.11.0` peer range (current
latest is `0.15.x`), keeping `@sneat/extension-*` peers consistent. Done when
`pnpm install` resolves with no unmet eventus peers and `nx build rsvpexpress-app`
is green (a smoke build, before any code change), confirming the version bump
didn't break the existing app.

### Task 2: Mount the eventus engine (space shell + app bootstrap)

**Verifies:** personal-celebration#ac:engine-mounted
**Depends-On:** 1
**Status:** complete

Rewrite `apps/rsvpexpress-app/src/app/space/rsvpexpress-space.routes.ts` to
mirror eventus-app's `eventusSpaceRoutes`: a `providers: [SpaceComponentBaseParams]`
wrapper with a `menu`-outlet loading `EventusSpaceMenuComponent` and a lazy
`loadChildren` of `eventusRoutes`, both dynamically imported from
`@sneat/extension-eventus-shared`. Update `main.ts` to add
`provideEventusInternal()`, `withComponentInputBinding()`,
`withRouterConfig({ paramsInheritanceStrategy: 'always' })`, and an
`EVENTUS_API_BASE_URL` binding (from the environment config). Cover with an
`app.routes.spec.ts` assertion that a `space/family/:spaceID/events/new` route
resolves the eventus page.

### Task 3: `new-occasion` on-ramp — component shell + auth gate

**Verifies:** personal-celebration#ac:on-ramp-routes-without-duplicate-form, personal-celebration#ac:signed-out-routes-through-signin
**Depends-On:** 2
**Status:** complete

Add a `new-occasion` route + `NewOccasionPageComponent` (OnPush, signal-driven)
that reads `vertical=personal`, renders a lightweight "setting up…" surface (no
duplicate event form), and on activation checks `SneatAuthStateService`: if not
signed in, navigate to `/login` with a fragment return to `/new-occasion`; if
signed in, proceed to space resolution (Task 4). Unit/integration tests: a
signed-out visitor is routed to `/login` and returned; the page renders no event
form of its own.

### Task 4: Family-space resolution (with no-family-space step)

**Verifies:** personal-celebration#ac:creates-in-family-space
**Depends-On:** 2
**Status:** complete

Add a `resolveFamilySpace()` helper that reads the signed-in user's space briefs
(via `@sneat/space-services`/auth) and selects the host's `family` space — exactly
one → use it; multiple → deterministic default (preferred space if family, else
first by id); none → route to a create-a-family-space step rather than failing.
Unit-test each branch (one/many/none) against a faked space source so the
selection is deterministic and the empty case never dead-ends.

### Task 5: Hand-off into the eventus create-event form + landing wiring

**Verifies:** personal-celebration#ac:lands-on-eventus-create-form
**Depends-On:** 3, 4
**Status:** complete

Once auth + family space resolve, `NewOccasionPageComponent` navigates to
`['/space', 'family', spaceID, 'events', 'new']` with `replaceUrl: true` (so Back
skips the on-ramp). Confirm the reused `CreateEventPageComponent` mounts bound to
`spaceType=family` + the resolved `spaceID`. Keep the landing's
`/app/new-occasion?vertical=personal` link as the entry (verify it in
`landings/src/pages/index.astro`). Integration test: a signed-in host with a
family space lands on the eventus create form at the expected URL.

### Task 6: End-to-end create → host-view redirect check

**Verifies:** personal-celebration#ac:create-redirects-to-host-view
**Depends-On:** 5
**Status:** complete

The redirect on successful create is owned by the eventus `CreateEventPageComponent`
(→ `space/family/:spaceID/events/:eventID`) and tested in the eventus engine; that
page is library-internal (the `@sneat/extension-eventus-shared` public API exports
only `eventusRoutes`, `EventusSpaceMenuComponent`, `RsvpPageComponent`). What this
app must guarantee is that the reused engine provides BOTH ends of the hop, so the
redirect target is never an orphan — add an integration test against the public
`eventusRoutes` asserting both `events/new` (the on-ramp's target) and
`events/:eventID` (the host view) resolve. Combined with the on-ramp test
(forwards to `events/new` with `replaceUrl`), this verifies the reused chain is
wired correctly here.

### Task 7: Stand up app hosting + deploy & verify

**Verifies:** personal-celebration#ac:on-ramp-routes-without-duplicate-form
**Depends-On:** 5
**Status:** complete

Set Angular `baseHref: /app/` on the app build; add
`apps/rsvpexpress-app/wrangler.jsonc` (Cloudflare Workers static assets, SPA
fallback, `dist/apps/rsvpexpress-app/browser`); add
`.github/workflows/deploy-app.yml` (nx build → `wrangler deploy`, manual
`workflow_dispatch`, same `CLOUDFLARE_*` secrets as landings); bind the
`rsvp.express` domain so the landing serves `/*` and the app serves `/app/*`
(with `EVENTUS_API_BASE_URL` pointing at the api host for production). Verify:
the app builds, the full test suite passes, and the `/app/new-occasion?vertical=personal`
deep-link reaches the on-ramp on the deployed (or locally-served) app.

## Open Questions

- **No-family-space onboarding (Task 4).** Whether the create-a-family-space step
  is a dedicated RSVP.express screen or reuses an existing `@sneat/space-*`
  create flow — resolved against what those libs expose at implementation time.
- **`EVENTUS_API_BASE_URL` host (Tasks 2, 7).** Whether production points at the
  shared sneat-go backend or a dedicated `eventusd` — confirmed at deploy time.
- **Domain binding (Task 7).** Re-binding the `rsvp.express` custom domain
  (dropped in a recent commit) and the landing-vs-app route split requires the
  `CLOUDFLARE_*` secrets; until then the app deploys to its `workers.dev` URL.

---
*This document follows the https://specscore.org/plan-specification*
