# rsvp-express

**RSVP.express** — the sharp, standalone front door for "confirm who's coming",
built on the Sneat **eventus-mvp** RSVP engine. A host creates an RSVP *occasion*
in one of several *verticals* (personal events, sport events, club/community
events, classes/workshops, practice/training), shares a link + QR, and watches
responses roll in.

This repo is the **frontend extension** (`rsvpexpress`) — an Nx workspace with an
Angular + Ionic app that mounts the extension (the `contract` / `internal` /
`shared` library triad) on the standard Sneat app shell (auth, spaces, UI). It was
scaffolded from [`sneat-ext-template`](https://github.com/sneat-co/sneat-ext-template).

**Spec:** [`eventus/mini-products/rsvp-express`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express)
in `sneat-co/backstage`.

> **Status:** scaffold only. The placeholder pages under
> `libs/extensions/rsvpexpress/ui` contains inherited template demo content
> (lists), not yet the RSVP occasion/response surfaces. The contract surface
> (`*-ext` TypeSpec) and the `sneat-go` backend are not wired yet — both are
> gated on the contract/response-schema design the spec defers to plan-time.

## Stack

- **Nx** workspace (`@nx/angular` 22)
- **Angular 21** + **Ionic 8**
- **Firebase** auth via the shared Sneat platform packages (`@sneat/app`,
  `@sneat/auth-ui`, …)
- **Vitest** unit tests, **Playwright** e2e

## Layout

```
apps/
  rsvpexpress-app/        # the Ionic app (composition root + e2e harness)
  rsvpexpress-app-e2e/    # Playwright e2e
libs/extensions/rsvpexpress/
  runtime/             # @sneat/extension-rsvpexpress            — private service implementations
  ui/                  # @sneat/extension-rsvpexpress-ui         — private pages/components
```

## Develop

```sh
pnpm install
pnpm exec nx serve rsvpexpress-app          # dev server
pnpm exec nx build rsvpexpress-app          # production build -> dist/apps/rsvpexpress-app/browser
pnpm exec nx run-many -t lint test build
pnpm exec nx e2e rsvpexpress-app-e2e        # end-to-end smoke tests
```

## Notes

- The app's `appId` is cast `as SneatApp` because the `rsvpexpress` id isn't in
  `@sneat/core`'s `SneatApp` union yet. Once the id is registered (or `SneatApp`
  accepts any string), the cast can be dropped.
- Dependency updates are managed by Renovate via `.github/renovate.json`
  (`extends: github>sneat-co/sneat-renovate-nx`).
</content>
</invoke>

## Standards

This is a **Sneat extension** — build it against the shared platform standards:

- **[Sneat extension standards](https://github.com/sneat-co/sneat-libs/blob/main/docs/extension-standards/README.md)** — backend wiring, frontend apps, and UX conventions.
- **[Frontend UX standards](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/README.md)** — cards, buttons, lists, page layout, forms, modals, and loading/empty/error states.
- **[Screen flows & the UI component checklist](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/flows.md)** — read **before** building any form, page, or wizard: it covers how screens connect (entry → action → exit) so they don't end up orphaned.

## Funnel channels

Runtime user-flow hand-offs this product takes part in — how it feeds, and is
fed by, the rest of the Sneat ecosystem. Canonical map (all products, chains
and statuses): [backstage `docs/architecture/funnel-map.md`](https://github.com/sneat-co/backstage/blob/main/docs/architecture/funnel-map.md); [the record format](https://github.com/sneat-co/backstage/blob/main/docs/standards/funnel-channels-format.md).

These are **not** spec dependencies — see this product's backstage Idea doc
(`Related Ideas`) for those. Rows are verbatim excerpts of the canonical map;
edit them there, not here.

### Inbound

| ID | Source | Target | Channel | Trigger | Payload | Acquisition role | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| FC-eventius-rsvp-express-01 | eventius | rsvp-express | rsvp-request-delivery | Host adds guests to a happening | RSVP request + share link | acquires:rsvp-express — invitee | live | Deployed origin + post-deploy smoke vs `https://rsvp.express`; `/v0/api4eventius/*` mounted in `sneat-go` with rsvp.express CORS-allowlisted; manual backend create-event smoke (local emulators, not CI-gated) |
