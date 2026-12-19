---
format: https://specscore.org/plan-specification
status: Draft
---
# Plan: Create Personal Celebration — Real-Stack E2E

**Status:** Draft
**Source Feature:** personal-celebration
**Date:** 2026-06-30
**Owner:** alex

## Status update (2026-06-30)

The Task-1 spike grew into the real thing. Current state:

- **Backend create path: VERIFIED end-to-end** against locally-run `sneat-go` +
  Firebase emulators (`POST api4eventus/.../events` → 201, persisted). Captured
  as a runnable smoke: `apps/rsvpexpress-app-e2e/scripts/backend-create-event-smoke.sh`
  (passing). See `apps/rsvpexpress-app-e2e/scripts/README.md`.
- **Three infra bugs that blocked create were found + fixed (PRs):** CORS
  (`sneat-go#704`), `GenerateNewSpaceModuleItemKey` (`sneat-core-modules#116`),
  `dalgo2firestore` `Set` panic (`dalgo2firestore#249`).
- **Storage model decision: events are EMBEDDED in the happening** (chosen over
  the overlay). An eventus event IS a Calendarius happening of
  `kind == "event"`; the separate `ext/eventus/events` overlay document is gone.
  Coordinated PRs: `calendarius#4` (backend `HappeningKind`/`Ext`),
  `sneat-libs#23` (frontend contract), `eventus#27` (backend drops overlay +
  frontend lists by kind), `sneat-go#705` (adapter sets `Kind="event"`). The
  smoke asserts the embed model (happening `kind=event`, 0 overlay docs).
- **Browser e2e (Tasks 2–5 below): release-gated.** The rsvpexpress SPA consumes
  the *published* `@sneat/extension-eventus-*` + calendarius contract; the
  browser e2e goes green once the embed-model packages above release into this
  repo. The deterministic boot recipe + seeding are verified and captured in the
  smoke + README; the Playwright layer activates on top of them.
**Supersedes:** —

## Summary

Build a **real-stack** Playwright e2e for the personal-celebration create flow,
mirroring `gameboard-app-e2e`: serve the rsvpexpress SPA **same-origin** with a
locally-run **`sneat-go`** backend, both wired to **Firebase emulators** (Auth +
Firestore). A seeded test user with a **family** space drives
`/app/new-occasion` → family-space resolution → the reused eventus create-event
form → submit → event host view — exercising the real
`api4eventus → calendarius/spaceus adapters → Firestore` path. This is the layer
the mocked unit tests structurally cannot cover, and exactly where the missing
`Access-Control-Allow-Origin` (and any future backend-contract drift) hid.

## Approach

Bottom-up infra, mirroring gameboard's harness, then the spec on top. Feasibility
is established: `sneat-go` honours `FIREBASE_AUTH_EMULATOR_HOST` +
`FIRESTORE_EMULATOR_HOST` (so it accepts emulator-minted ID tokens and persists
to the Firestore emulator) and `go build ./pkg/modules/eventus/...` already
compiles here. Each task is a thin, independently-checkpointed slice; the harness
tasks gate the spec task. Same-origin serving (Caddy) means the e2e also can't
regress on CORS.

## Tasks

### Task 1: Local emulator + sneat-go boot harness

**Verifies:** personal-celebration#ac:engine-mounted
**Depends-On:** —
**Status:** **spike DONE 2026-06-30** (boot + full create path proven manually)

Add a runnable harness that starts the Firebase **Auth + Firestore** emulators
and runs `sneat-go` against them (`FIREBASE_AUTH_EMULATOR_HOST`,
`FIRESTORE_EMULATOR_HOST`, `GOPRIVATE` for private modules), exposing `/health`
and `/v0/*`. Done when `sneat-go` boots clean against the emulators and answers
`/v0/api4eventus/...` (401 without a token, not a connection error).

**Spike results — the validated minimal recipe:**

- **Entrypoint is the root `main.go` (`sneatmain.Main`), NOT `cmd/sneatserver`.**
  `cmd/sneatserver` registers only `extensions.Extensions()` (standard +
  core), which does **not** include eventus — so it 404s `/v0/api4eventus/*`.
  Eventus is added as an extra module only in `sneatmain.Main`
  (`sneat_main.go` → `startServer(… eventus.Extension() …)`). Build/run
  `go run .` (or `go build -o sneatd .`).
- **Minimal env** (no secrets needed; a `demo-` project routes `Main` down the
  dev path — goroutine delayer, std logger; `rsvp.express` is already a known
  host):

  ```
  GOOGLE_CLOUD_PROJECT=demo-eventus
  FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
  FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
  PORT=4300
  ```
- Emulators: `firebase emulators:start --only auth,firestore --project
  demo-eventus` from `eventus/` (its `firebase.json` already defines auth:9099,
  firestore:8080).
- **Health path is `/health-check`** (not `/health`).
- Probes confirmed: `OPTIONS …/events` → 200 with `Access-Control-Allow-Origin:
  https://rsvp.express`; `POST …/events` with a valid body and **no** token →
  **401** (`Access-Control-Allow-Origin` present on the real response — the CORS
  fix verified end-to-end against the real stack).

**Backend seeding chain (Task 4), proven end-to-end via curl + an emulator token:**
1. Mint a token: `POST 127.0.0.1:9099/identitytoolkit.googleapis.com/v1/
   accounts:signUp?key=anything` `{email,password,returnSecureToken:true}` →
   `idToken` (sign in again to refresh; emulator tokens are short-lived).
2. `POST /v0/users/init_user_record` `{authProvider:"password", email,
   emailIsVerified:true, ianaTimezone:"UTC", names:{firstName,lastName}}` →
   200 (creates `users/{uid}`; without it create_space 500s).
3. `POST /v0/spaces/create_space` `{type:"family", title}` → `{space:{id…}}`
   (the caller becomes a member → eventus membership check passes).
4. `POST /v0/api4eventus/spaces/{spaceID}/events`
   `{title, location, start, durationMinutes}` + `Authorization: Bearer <token>`
   → **201 `{"id":…}`**, persisted at
   `spaces/{spaceID}/ext/eventus/events/{id}`.

> Both `location` AND `title` are required by `createEvent` (400 otherwise);
> validation runs before the auth/membership checks.

**THREE backend bugs were blocking create-event — all now fixed (the real-stack
value the mocked tests structurally could not give):**

1. **CORS** (already fixed in this branch): `serveEventus` now sets
   `Access-Control-Allow-Origin` on the actual response — the original
   rsvp.express failure.
2. **`sneat-core-modules` `GenerateNewSpaceModuleItemKey`** (FIXED + unit
   tests): it relied on `tx.Exists` *returning a not-found error* for a free
   key, but `dalgo2firestore` reports a missing doc as `(false, nil)`. The
   `if err != nil { if dal.IsNotFound(err) … }` branch never fired, so it always
   exhausted `maxAttempts` → "too many attempts to generate a random happening
   ContactID". Now branches on the returned `exists` bool. Broke ALL space-module
   item creates (eventus event → calendarius happening).
3. **`dalgo2firestore` `Set` / `database.Set` / `SetMulti`** (FIXED + regression
   test): they call `record.Data()` without first `record.SetError(nil)`, so a
   freshly built `NewRecordWithData` record (error still nil) panics ("an attempt
   to access record data before it was retrieved …"). The `insert()` path and
   `transaction.SetMulti` already did this; `Set` did not. Broke every eventus
   store write (overlay, event, invitation, link, slot, rsvp all use `tx.Set`
   with fresh records).

**Open follow-up (NOT fixed — eventus app-layer, needs an owner decision):**
`CreateEvent` persists only an **overlay** DBO (`spaceIDs` array + createdAt +
createdBy) at `events/{id}`, but `dalgoStore.ListBySpace` queries
`WhereField("spaceID", dal.Equal, …)` — a scalar field the overlay doc does not
have. So a created event is **not returned by the list/read path** (`GET
…/events` → `[]`). The create→host-view assertion in Task 5 will fail until the
read path and the create path agree on the stored shape. Likely the event store's
full `eventDBO` (with the scalar `spaceID`) must also be written on create, or
`ListBySpace` must query `spaceIDs array-contains` and join the calendarius
happening for title/location/start.

**Fix locations (currently in working trees, uncommitted):**
- `sneat-go`: `pkg/modules/eventus/module.go` (+ `module_cors_test.go`) — CORS.
- `sneat-core-modules`: `spaceus/dal4spaceus/space_module_item_key_generator.go`
  (+ `_test.go`).
- `dalgo2firestore`: `transaction.go`, `setter.go` (+ `setter_test.go`).
- To run sneat-go against the local fixes, temporarily add to `sneat-go/go.mod`:
  `replace github.com/sneat-co/sneat-core-modules => ../sneat-core-modules` and
  `replace github.com/dal-go/dalgo2firestore => ../../dal-go/dalgo2firestore`
  (the spike used patched copies; real harness needs these once the deps are
  released or replaced).

### Task 2: Same-origin serving (Caddy)

**Verifies:** personal-celebration#ac:on-ramp-routes-without-duplicate-form
**Depends-On:** 1
**Status:** planning

Add an `apps/rsvpexpress-app-e2e/Caddyfile` (mirroring gameboard) that serves the
SPA built with `baseHref=/app/` under `/app/*`, reverse-proxies `/v0/*` to the
local `sneat-go`, and `/__/*` to Firebase auth if needed — all on one origin, so
the browser sees same-origin (no CORS) and `/app/new-occasion` resolves.

### Task 3: App localhost API + Firebase wiring

**Verifies:** personal-celebration#ac:lands-on-eventus-create-form
**Depends-On:** 2
**Status:** planning

On localhost, point `SneatApiBaseUrl` at the same-origin `/v0/` (so writes hit
the local `sneat-go`, not `api.sneat.ws`) and confirm the app uses the Firebase
**emulator** config on localhost (already the default per `environment.ts`).
Keep production untouched (the override is localhost-only).

### Task 4: Seed a test user + family space

**Verifies:** personal-celebration#ac:creates-in-family-space
**Depends-On:** 1
**Status:** planning

A setup step that creates a test user in the **Auth emulator** and a **family**
space they own (via `api4spaceus` create-space against the local backend, or a
direct Firestore seed) — so the on-ramp's family-space resolution finds exactly
one space. Mint an emulator ID token for the Playwright session.

### Task 5: Create-event e2e spec

**Verifies:** personal-celebration#ac:create-redirects-to-host-view
**Depends-On:** 3, 4
**Status:** planning

`apps/rsvpexpress-app-e2e/src/create-personal-celebration.spec.ts`: authenticate
the seeded user (inject the emulator token / `signInWithCustomToken`), open
`/app/new-occasion?vertical=personal`, let it resolve the family space and land
on the eventus create form, fill title + date + location, submit, and assert the
URL becomes `space/family/:spaceID/events/:eventID` and the event is persisted
(read it back / assert host-view content). This is the end-to-end proof the
mocked tests can't give.

### Task 6: CI wiring

**Verifies:** personal-celebration#ac:create-redirects-to-host-view
**Depends-On:** 5
**Status:** planning

An nx e2e target + GitHub workflow that runs the harness under
`firebase emulators:exec` (guarding on the emulator hosts like gameboard does),
so the create flow is verified on every change. Document the `GOPRIVATE` / module
access CI needs.

## Deferred AC Coverage

- personal-celebration#ac:signed-out-routes-through-signin — already covered by
  the integration tests in the `personal-celebration` plan
  (`new-occasion-page.component.spec.ts`). This real-stack e2e deliberately
  exercises the authenticated create path (the layer mocks can't reach), so the
  signed-out redirect is out of its scope.

## Open Questions

- **`sneat-go` local boot footprint (Task 1).** Whether the full server runs on
  just the two emulators or needs more env/secrets — the spike resolves this and
  may justify a slimmer eventus-focused test server if the full boot is too heavy.
- **Family-space seeding (Task 4).** `api4spaceus` create-space vs a direct
  Firestore document seed — pick whichever is least brittle against the emulator.
- **Auth in Playwright (Task 5).** Inject an emulator-minted token via
  `signInWithCustomToken` vs driving an emulator UI sign-in — token injection is
  more deterministic.
- **`GOPRIVATE` in CI (Task 6).** How CI gets read access to the private
  `@sneat` Go modules the backend imports.

---
*This document follows the https://specscore.org/plan-specification*
