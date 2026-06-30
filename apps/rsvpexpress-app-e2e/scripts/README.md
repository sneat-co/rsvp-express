# rsvp.express create-event e2e harness

Real-stack harness for the "create personal celebration" flow: the rsvpexpress
SPA served **same-origin** with a locally-run **`sneat-go`** backend, both wired
to the **Firebase Auth + Firestore emulators**. Exercises the real
`api4eventus → calendarius/spaceus adapters → Firestore` path — the layer the
mocked unit tests structurally cannot cover.

## Layers

1. **Backend smoke (`backend-create-event-smoke.sh`) — VERIFIED, runnable today.**
   Drives the exact chain the SPA's create form hits, via the backend API +
   an emulator-minted token: mint token → `init_user_record` → `create_space`
   (family) → `POST api4eventus/.../events` → assert **201**, then assert the
   **embed model** in Firestore (happening `kind == "event"`, and **zero**
   `ext/eventus/events` overlay docs). If this fails, the browser e2e cannot
   pass. Run it (with the emulators + sneat-go up, see below):

   ```sh
   apps/rsvpexpress-app-e2e/scripts/backend-create-event-smoke.sh
   ```

2. **Browser e2e (Playwright) — activates once the embed frontend packages
   release.** Same recipe, but Playwright builds + serves the SPA same-origin,
   injects the emulator token (`signInWithCustomToken`), drives the real
   create-event form, and asserts the redirect to the event host view and the
   persisted event. Blocked only by the package-release train below — the SPA
   in this repo consumes the **published** `@sneat/extension-eventus-*` +
   `@sneat/extension-calendarius-contract`, which must carry the embed model
   (`HappeningKind 'event'`, list-by-kind) for the host view to render an event
   created without an overlay.

## The validated minimal boot recipe

`sneat-go` honours `FIREBASE_AUTH_EMULATOR_HOST` + `FIRESTORE_EMULATOR_HOST`, so
it accepts emulator-minted ID tokens and persists to the Firestore emulator.

- **Entrypoint: the ROOT `main.go` (`sneatmain.Main`)** — NOT `cmd/sneatserver`,
  which registers only the standard extensions and **omits eventus** (so it 404s
  `/v0/api4eventus/*`). `eventus.Extension()` is added as an extra module only in
  `sneatmain.Main`.
- **Emulators** (Auth :9099, Firestore :8080) for a `demo-` project — from
  `eventus/` (its `firebase.json` already defines both):

  ```sh
  firebase emulators:start --only auth,firestore --project demo-eventus
  ```
- **Minimal env (no secrets):**

  ```sh
  GOOGLE_CLOUD_PROJECT=demo-eventus \
  FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
  FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
  PORT=4300 \
  go -C ../sneat-go run .
  ```
- Health is `/health-check`. `rsvp.express` is already an allowlisted known host,
  so the CORS path is exercised too.

In CI, wrap the whole thing in `firebase emulators:exec --only auth,firestore
--project demo-eventus '<build+boot+run-tests>'` (guarding on the emulator hosts),
mirroring `gameboard/.github/workflows/ci.yml`.

## Release train this e2e rides on

The embed model ("an event IS a happening of kind `event`") spans repos; the
browser e2e needs them released so the rsvpexpress SPA reads events the same way
the backend now writes them:

1. `calendarius` backend — `HappeningKind "event"` + `Ext` (sneat-co/calendarius#4)
2. `sneat-libs` — frontend `HappeningKind 'event'` + `IHappeningBase.ext` (sneat-co/sneat-libs#23)
3. `eventus` — backend drops the overlay; frontend lists by `kind == 'event'` (sneat-co/eventus#27)
4. `sneat-go` — adapter sets `Kind="event"` (sneat-co/sneat-go#705)

Plus the infra fixes that unblock the create write at all:
`dalgo2firestore#249`, `sneat-core-modules#116`, `sneat-go#704` (CORS).
