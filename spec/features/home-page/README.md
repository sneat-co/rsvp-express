---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: RSVP.express Home Page

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/home-page?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/home-page?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/home-page?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/home-page?op=request-change) |
**Status:** Draft
**Date:** 2026-06-29
**Owner:** alex
**Source Ideas:** rsvp-express-homepage
**Supersedes:** —

> The product **front door** for RSVP.express: the screen a host lands on to
> start a new RSVP occasion, and to return to occasions they already run. For
> MVP it offers **two** create paths — **personal celebration** and **game /
> sport** — and lists the signed-in host's existing occasions. It is a thin
> routing surface over the [`rsvp-express`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express)
> umbrella and its verticals; it owns no response shape or write-back.

## Summary

The home page is where a host **chooses what to create** and **finds what they
already created**. RSVP.express is a family of occasion **verticals**; the home
page is the front door that funnels a host into the right vertical's create
flow and back to each occasion's host view.

For MVP it exposes the two verticals that are spec-ready:

- **Personal celebration** → the [`personal-events`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express/personal-events)
  vertical (birthday, marriage/wedding anniversary, dinner, party, shower,
  reunion). The host creates the occasion **inside RSVP.express**.
- **Game / sport** → the [`sport-events`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express/sport-events)
  vertical. The game **happening** is created by **GameBoard.live**'s
  `new-game` flow (RSVP.express never creates it), so this choice **hands off**
  to GameBoard.live; sport-events RSVP then attaches to the resulting happening.

**Account model.** Everything the home page initiates is **host-side**, so it is
**login-required**: creating an occasion and sending invites requires a
sneat.app account (per the umbrella `create-rsvp-occasion`). This does **not**
change the *responder* experience — a personal-events **responder** still RSVPs
**anonymously** by link/QR with no account. The gate is on the host, not the
guest.

## Flow map

```
                          (signed out, taps a create choice)
                                     │
                                     ▼
                                  sign-in ──(success)──┐
                                                       │ resume intended action
home ("/")                                             ▼
  │  signed-in host sees: [ My occasions ] + the two create choices
  │
  ├─ "Personal celebration" ─▶ new-occasion?vertical=personal
  │                                 │ (create form — account-gated)
  │                                 └─ submit ─▶ occasion/:id  (host view)   [replaceUrl]
  │                                 └─ cancel ─▶ back to home
  │
  ├─ "Game / sport" ─▶ (external) GameBoard.live · new-game
  │                         │ creates the game happening
  │                         └─ sport-events RSVP attaches ─▶ occasion/:id (host view)
  │
  └─ "My occasions" item ─▶ occasion/:id  (host view)
```

Every box above has both an **entry** arrow and a **success exit** — no orphan
screens. The only screen this feature *owns* is **home**; `new-occasion`,
`occasion/:id`, and GameBoard.live `new-game` are owned elsewhere and are wired
as real targets here.

## Behavior

### Entry

#### REQ: home-entry-point

The home page MUST be the product front door at the app root route, loadable
with **no required params**, and MUST render correctly on a cold deep-link /
refresh (it derives all state from auth + the URL, never from router `state`).
The two create choices MUST be visible to everyone (signed-in or not); the
sign-in gate is applied when a create choice is **acted on**, not to view the
page.

### Choose what to create

#### REQ: event-type-chooser

The home page MUST present, for MVP, exactly **two** create choices, each
clearly labeled with example occasions so a host knows which to pick:

- **Personal celebration** — "birthday, anniversary, party, dinner, shower,
  reunion" → routes to the personal-events create flow.
- **Game / sport** — "a match or game with teams and game-day roles" → hands
  off to GameBoard.live's `new-game` flow.

The chooser MUST be built so further verticals (club/community, classes,
practice) can be added without restructuring the page.

#### REQ: create-requires-account

Acting on **either** create choice (and, downstream, sending invites) MUST
require a signed-in sneat.app account, per the umbrella `create-rsvp-occasion`.
A signed-out host who taps a create choice MUST be routed to **sign-in** and,
on success, **returned to the chosen create flow** (the personal create form,
or the GameBoard.live hand-off) — not dropped back on a blank home page. This
gate is **host-side only** and MUST NOT be applied to a personal-events
*responder*, whose RSVP stays anonymous per the personal-events vertical.

### Personal path

#### REQ: personal-create-redirect

The **Personal celebration** choice MUST open the personal-events
**new-occasion** create form (vertical = personal). On a **successful create**,
the host MUST be redirected to the new occasion's **host view**
(`occasion/:id`), using the returned id and `replaceUrl: true` (so Back does not
reopen the filled form), per the Sneat create→detail navigation default. On
**cancel**, the host returns to home. On **error**, the form stays and shows
feedback — it MUST NOT navigate away silently.

### Game path

#### REQ: game-handoff

The **Game / sport** choice MUST **hand off to GameBoard.live's `new-game`
flow** to create the game happening; RSVP.express MUST NOT create the happening
itself (per the `sport-events` vertical, which only *attaches* RSVP to a
GameBoard.live-owned happening). After the happening exists, sport-events RSVP
attaches and the host arrives at that occasion's host view. The hand-off MUST be
presented as leaving for GameBoard.live (clear, not a silent redirect).

### Return to existing occasions

#### REQ: my-occasions-list

A **signed-in** host MUST see, on the home page, a list of the RSVP occasions
they host **across verticals** (personal and sport), each item linking to that
occasion's **host view** (`occasion/:id`). The list MUST render the standard
**loading / empty / error** states: while loading, a spinner/skeleton; when the
host has none, an **empty state** that points at the two create choices; on
error, an inline retry — never a silent blank. For a signed-out visitor the
list is simply absent (only the chooser shows).

## Architecture

- The home page is a **routing surface** in the `rsvpexpress` extension's
  `shared` library (an Ionic page extending the Sneat `SpacePageBaseComponent`
  family); it owns no occasion/response data of its own.
- Navigation uses `SpaceNavService` (`navigateForwardToSpacePage`,
  `spacePageUrl`) and the create→detail `replaceUrl` pattern — no hand-built
  URLs.
- The personal create form (`new-occasion`) and the occasion host view
  (`occasion/:id`) are separate screens owned by the `personal-events` /
  umbrella surfaces; this feature only links to them.
- The game hand-off is an **outbound link/seam** to GameBoard.live's `new-game`;
  the return path (deep-link back to the sport-events occasion host view) is a
  shared seam with GameBoard.live (see Open Questions).
- `My occasions` reads the host's occasions via the eventus-mvp engine / host
  query; it is a read-only list with no write-back.

## Interaction with Other Features

- **[`rsvp-express`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express)**
  — the umbrella whose `create-rsvp-occasion` (account-gated host creation) and
  `host-response-view` this page funnels into.
- **[`personal-events`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express/personal-events)**
  — the target of the Personal choice; owns the create form + anonymous response
  shape.
- **[`sport-events`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express/sport-events)**
  — the target of the Game choice; attaches RSVP to a GameBoard.live happening.
- **GameBoard.live `new-game`** — owns the game happening creation the Game
  choice hands off to.

## Acceptance Criteria

### AC: home-loads-cold (verifies REQ:home-entry-point)

**Given** the RSVP.express root URL,
**When** it is opened as a cold deep-link / refresh with no params,
**Then** the home page renders, showing the two create choices, deriving state
from auth + URL only (no reliance on router `state`).

### AC: two-create-choices (verifies REQ:event-type-chooser)

**Given** the home page,
**When** a host views it,
**Then** exactly two labelled create choices are shown — Personal celebration
(with examples) and Game / sport — each routing to its vertical's create flow.

### AC: signed-out-create-routes-through-sign-in (verifies REQ:create-requires-account)

**Given** a signed-out visitor,
**When** they tap a create choice,
**Then** they are routed to sign-in and, on success, returned to the chosen
create flow — and no host-side gate is applied to a personal-events responder
opening an RSVP link.

### AC: personal-create-redirects-to-host-view (verifies REQ:personal-create-redirect)

**Given** a signed-in host who picked Personal celebration and submitted a valid
new occasion,
**When** the occasion is created,
**Then** they are redirected to `occasion/:id` (the host view) using the
returned id with `replaceUrl: true`; on cancel they return to home; on error the
form stays with feedback.

### AC: game-hands-off-to-gameboard (verifies REQ:game-handoff)

**Given** a signed-in host,
**When** they pick Game / sport,
**Then** they are handed off to GameBoard.live's new-game flow (RSVP.express does
not create the happening), and sport-events RSVP attaches to the resulting
happening.

### AC: host-sees-my-occasions (verifies REQ:my-occasions-list)

**Given** a signed-in host with existing occasions,
**When** they open home,
**Then** their occasions across verticals are listed, each linking to
`occasion/:id`, with loading/empty/error states handled (empty points back at
the two create choices); a signed-out visitor sees no list.

## Not Doing / Out of Scope

- **Other verticals on the chooser** (club/community, classes/workshops,
  practice/training) — deferred until those verticals ship; the chooser is built
  to extend.
- **The create forms, host view, and GameBoard.live new-game** themselves — owned
  by their respective features; home only links to them.
- **Anonymous responder surfaces** (the RSVP link/QR page a guest answers) — a
  separate screen, not the host home page.
- **Marketing / public landing content** (pricing, about) — this is the
  in-product front door, not the marketing site.
- **Reminders, search, filtering, archiving of occasions** — later phases.

## Open Questions

- **Game return path.** The exact deep-link back from GameBoard.live's new-game
  to the sport-events occasion host view inside RSVP.express — owned jointly with
  GameBoard.live; needs a concrete return URL/handshake at plan time.
- **My-occasions data source.** Whether the host's occasion list comes from a
  dedicated eventus-mvp host query or is assembled per-space — plan-time.
- **Single primary CTA vs equal choices.** Whether Personal and Game are visually
  equal, or one is the primary action (e.g. Personal first as the launch
  vertical) — a UX/copy decision.

---
*This document follows the https://specscore.org/feature-specification*
