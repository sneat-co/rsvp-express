---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: Create Personal Celebration

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/personal-celebration?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/personal-celebration?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/personal-celebration?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/personal-celebration?op=request-change) |
**Status:** Draft
**Date:** 2026-06-29
**Owner:** alex
**Source Ideas:** —
**Supersedes:** —

> The **Personal celebration** create path for RSVP.express. A host taps
> "Create" on the [marketing landing](../marketing-landing/README.md) (or the
> in-product [home page](../home-page/README.md)), signs in, and lands on the
> **eventus** create-event form **in their family space**; on a successful
> create they arrive at that event's **host view**. RSVP.express owns the
> **on-ramp and space resolution**; the create form, the event record, and the
> host view are owned by the **eventus** engine and **reused**, not rebuilt.

## Summary

This feature implements the personal branch of the home page's
`personal-create-redirect` requirement by **reusing the eventus extension**
rather than building a bespoke form. A personal celebration (birthday,
anniversary, party, dinner) **is an eventus event** — a happening persisted in
the host's **family** space at
`/spaces/{spaceID}/ext/eventus/events/{eventID}` via
`POST /v0/api4eventus/spaces/{spaceID}/events`.

The work is therefore **integration + a thin on-ramp**, not a new form:

1. **Consume the eventus extension.** Add `@sneat/extension-eventus-contract`,
   `-internal`, and `-shared` as dependencies and mount the engine's
   `eventusRoutes` under the app's `space/:spaceType/:spaceID` shell — exactly
   as `eventus-app` does (`provideEventusInternal()`,
   `withComponentInputBinding()`,
   `withRouterConfig({ paramsInheritanceStrategy: 'always' })`).
2. **A `new-occasion` on-ramp** that resolves the host's **family** space and
   forwards into the eventus create-event flow inside it.
3. **Wire the landing** "Personal celebration → Create" link to that on-ramp.

The eventus **create-event page** and **event host view** are reused **as-is**;
RSVP.express adds no event fields or write-back of its own.

## Account & space model

- **Host-side, login-required.** Creating an occasion calls the authenticated
  `api4eventus` (Bearer token); per the [home page](../home-page/README.md)'s
  `create-requires-account`, the host must be signed in. The form may be
  **filled anonymously**, but **committing** the create requires sign-in, after
  which the host is returned to the create flow (mirrors GameBoard.live's
  `new-game`). This does **not** change the anonymous **responder** experience.
- **Family space.** A personal celebration is created as a happening in the
  host's **`family`** space (`spaceType = family`). The on-ramp **resolves**
  that space (see `family-space-resolution`); RSVP.express never creates the
  event outside a space.

## Flow map

```
landing "Personal celebration → Create"
  │  /app/new-occasion?vertical=personal
  ▼
new-occasion (on-ramp)
  ├─ not signed in ─▶ /login ──(success)──┐ (returns to new-occasion)
  │                                        │
  ▼ signed in                             │
resolve host's family space ◀─────────────┘
  ├─ has family space ─▶ /space/family/:spaceID/events/new   (eventus create-event)
  │                          │ submit ─▶ /space/family/:spaceID/events/:eventID  (host view) [reuse]
  │                          └─ cancel ─▶ back
  └─ no family space ─▶ create-family-space prompt ─▶ (then events/new)
```

Every screen has an **entry** and a **success exit**; the only screens this
feature **owns** are `new-occasion` (on-ramp) and the family-space prompt.
`events/new` and `events/:eventID` are **owned by eventus** and reused.

## Behavior

### Entry

#### REQ: personal-create-on-ramp

The landing's **Personal celebration → Create** action MUST route to an
RSVP.express `new-occasion` on-ramp (carrying `vertical=personal`), loadable as a
cold deep-link with no router `state`. The on-ramp MUST NOT render a duplicate
event form — its job is to **resolve auth + the host's family space** and then
hand off to the **eventus** create-event flow.

### Auth gate

#### REQ: create-requires-signin

Reaching the eventus create-event flow MUST require a signed-in account
(host-side gate, per the home page's `create-requires-account`). A signed-out
host who acts on the on-ramp MUST be routed to **`/login`** and, on success,
**returned to the on-ramp** (not dropped on a blank page) so the hand-off
continues. The gate MUST NOT be applied to an anonymous **responder** opening an
RSVP link/QR.

### Space resolution

#### REQ: family-space-resolution

The on-ramp MUST create the celebration in the host's **`family`** space:

- If the host has **exactly one** `family` space, use it.
- If the host has **multiple** `family` spaces, use a deterministic default
  (the user's default/preferred space when it is a family space, else the first
  by id) — a fuller picker is deferred (see Open Questions).
- If the host has **no** `family` space, the on-ramp MUST surface a clear
  **create-a-family-space** step before the event form — never a silent failure
  or a dead end.

Resolution MUST use the Sneat space services (the user's space briefs), not a
hand-built id.

### Hand-off & create

#### REQ: eventus-create-handoff

Once auth and the family space are resolved, the on-ramp MUST navigate to the
**eventus** create-event page at `space/family/:spaceID/events/new` (the reused
`CreateEventPageComponent`), themed for a personal celebration. RSVP.express
MUST NOT reimplement the event form or call `api4eventus` directly from its own
page — it delegates to the eventus engine's page + `EVENTUS_EVENT_SERVICE`.

#### REQ: redirect-to-host-view

On a **successful create**, the host MUST land on the new event's **host view**
at `space/family/:spaceID/events/:eventID` (the reused eventus event page),
using the server-returned `id`. The forward navigation from the on-ramp into the
form MUST use `replaceUrl: true` so **Back** does not reopen the on-ramp/redirect
chain. On **cancel** the host returns to the prior screen; on **error** the
eventus form stays and shows feedback (no silent navigation) — behavior owned by
the eventus page.

### Engine mount

#### REQ: mount-eventus-engine

The app MUST mount the eventus engine so the reused pages resolve: the
`space/:spaceType/:spaceID` shell MUST provide `SpaceComponentBaseParams` and
load `eventusRoutes` + `EventusSpaceMenuComponent` from
`@sneat/extension-eventus-shared` (lazy, per nx module-boundary rules), and the
app bootstrap MUST register `provideEventusInternal()`,
`withComponentInputBinding()`, and
`withRouterConfig({ paramsInheritanceStrategy: 'always' })` and bind
`EVENTUS_API_BASE_URL` to the api host.

## Architecture

- **Reuse, don't rebuild.** The create-event form
  (`CreateEventPageComponent`), the event host view (`EventPageComponent`), the
  events list, and the authenticated `EventusEventService`
  (`POST /v0/api4eventus/...`) all come from the published
  `@sneat/extension-eventus-*` libs. This feature adds **only** the on-ramp +
  space resolution + engine mounting + landing wiring.
- **On-ramp component** (`new-occasion`) lives in the `rsvpexpress-app` (or the
  `rsvpexpress` shared lib). It injects the Sneat auth + space services,
  resolves the family space, and navigates into the eventus flow. It holds no
  event state.
- **Space shell.** The app's `space/:spaceType/:spaceID` route mirrors
  `eventus-app`'s `eventusSpaceRoutes`: a `providers: [SpaceComponentBaseParams]`
  wrapper with a `menu` outlet (eventus space menu) and the lazy `eventusRoutes`.
- **Dependency reconciliation.** The eventus libs peer-depend on `@sneat/*
  ^0.11.0`; rsvp-express currently pins several `@sneat/*` at `0.9.0`. The app's
  `@sneat/*` deps MUST be raised to a line compatible with the eventus libs
  (current latest is `0.15.x`) as part of this feature, verified by a clean
  install + build.

## Interaction with Other Features

- **[`home-page`](../home-page/README.md)** — its `personal-create-redirect`
  REQ is realized by this feature; the home page links here.
- **[`marketing-landing`](../marketing-landing/README.md)** — its "Personal
  celebration → Create" CTA links to this on-ramp.
- **eventus engine (`@sneat/extension-eventus-*`)** — owns the event aggregate,
  the create form, the host view, and `api4eventus`; reused here.

## Acceptance Criteria

### AC: on-ramp-routes-without-duplicate-form (verifies REQ:personal-create-on-ramp)

**Given** the landing's Personal celebration "Create" link,
**When** it is followed (`/app/new-occasion?vertical=personal`),
**Then** the RSVP.express `new-occasion` on-ramp loads as a cold deep-link and
proceeds to resolve auth + family space — it renders **no** second event form of
its own.

### AC: signed-out-routes-through-signin (verifies REQ:create-requires-signin)

**Given** a signed-out host on the `new-occasion` on-ramp,
**When** the on-ramp runs,
**Then** they are routed to `/login` and, on success, returned to the on-ramp so
the hand-off continues; an anonymous responder opening an RSVP link is **not**
gated.

### AC: creates-in-family-space (verifies REQ:family-space-resolution)

**Given** a signed-in host with a `family` space,
**When** the on-ramp resolves their space,
**Then** the eventus create-event flow opens in that **family** space
(`space/family/:spaceID/events/new`); a host with **no** family space is shown a
create-a-family-space step first, never a dead end.

### AC: lands-on-eventus-create-form (verifies REQ:eventus-create-handoff)

**Given** auth + a resolved family space,
**When** the hand-off completes,
**Then** the reused **eventus** `CreateEventPageComponent` is shown (not an
RSVP.express copy), bound to `spaceType=family` and the resolved `spaceID`.

### AC: create-redirects-to-host-view (verifies REQ:redirect-to-host-view)

**Given** a signed-in host on the eventus create-event form for their family
space,
**When** they submit a valid celebration,
**Then** the event is persisted via `api4eventus` and they land on
`space/family/:spaceID/events/:eventID` (the reused host view) using the
returned id, with the on-ramp removed from history (`replaceUrl`).

### AC: engine-mounted (verifies REQ:mount-eventus-engine)

**Given** the rsvp-express app,
**When** a `space/family/:spaceID/events/...` route is activated,
**Then** the eventus pages resolve — `eventusRoutes` + the eventus space menu
load from `@sneat/extension-eventus-shared`, `provideEventusInternal()` binds
`EVENTUS_EVENT_SERVICE`, and `EVENTUS_API_BASE_URL` points at the api host.

## Not Doing / Out of Scope

- **Rebuilding the event form, host view, or `api4eventus`** — reused from the
  eventus engine.
- **Celebration sub-type taxonomy** (birthday vs anniversary vs party as
  distinct schemas) — the eventus event `title`/`description` carry the
  occasion; no new field is added in this slice.
- **Anonymous responder surfaces** (the RSVP link/QR a guest answers) — owned by
  the eventus rsvp/links features.
- **The game/sport path** — handed off to GameBoard.live (see home page).
- **A multi-space picker UX** — beyond the deterministic family-space default;
  deferred.

## Open Questions

- **Multiple family spaces.** The exact disambiguation when a host belongs to
  more than one `family` space (deterministic default now; a picker later) — a
  UX decision deferred past this slice.
- **No-family-space onboarding.** Whether the create-a-family-space step is a
  dedicated RSVP.express screen or reuses an existing Sneat space-create flow —
  resolved at plan time against what `@sneat/space-*` offers.
- **API host for `api4eventus`.** Whether production rsvp-express points
  `EVENTUS_API_BASE_URL` at the shared sneat-go backend or a dedicated
  `eventusd` host — a deploy-time configuration captured in the plan.

---
*This document follows the https://specscore.org/feature-specification*
