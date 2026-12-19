---
format: https://specscore.org/feature-specification
status: Draft
---

# Feature: RSVP.express Marketing Landing

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/marketing-landing?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/marketing-landing?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/marketing-landing?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/rsvp-express/spec/features/marketing-landing?op=request-change) |
**Status:** Draft
**Source Ideas:** rsvp-express-homepage

## Summary

The public marketing landing page at `https://rsvp.express` — the first page a
cold visitor sees. A static, SEO-optimized site with its **own self-contained
build** in a `landings/` folder in this repo (mirroring `sneat-co/gameboard`,
whose monorepo holds both `frontend/` and a standalone `landings/` Astro site).
Its job: pitch the product to a prospective **host** and drop them into the
create flow in one tap. It is distinct from the in-product [`home-page`](../home-page/README.md)
(the signed-in host's chooser + occasions list); the landing's CTAs hand off to
that app. Design provenance: [`docs/superpowers/specs/2026-06-29-rsvp-express-landing-design.md`](../../../docs/superpowers/specs/2026-06-29-rsvp-express-landing-design.md).

## Problem

`rsvp.express` needs a front door for **prospective hosts** (responders arrive on
a specific RSVP link/QR, never the homepage). A cold visitor must, in one screen,
understand what the product does, trust it, and start creating — without an
account up front and without a heavy app bundle hurting first-paint or SEO. The
authenticated Ionic app is the wrong surface for that first impression; a
separate static marketing site is the right one.

## Behavior

### Front door

#### REQ: public-static-landing

The landing MUST be a **public, static, SEO-optimized** page served at the
`rsvp.express` root, requiring **no account** to view, built with **Astro 5**
(`output: "static"`) + `@astrojs/sitemap` and deployed to **Cloudflare Pages**
(`wrangler.jsonc`). It MUST live as a **self-contained `landings/` build** in
this repo (own `package.json` / `astro.config.mjs` / `wrangler.jsonc`), decoupled
from the Angular/Nx app build, mirroring `sneat-co/gameboard`'s `landings/`.

#### REQ: distinct-warm-brand

The landing MUST carry RSVP.express's **own visual identity** — "festive & warm"
(coral→amber palette, friendly geometric sans, rounded cards/pill buttons) —
**distinct** from GameBoard's dark scoreboard theme, in its own `global.css`.

### Hero & create entry

#### REQ: hero-two-event-choices

The hero MUST present the two launch verticals as **two event-type cards** —
**Personal celebration** and **Game / sport** — as the primary call-to-action:
choosing a card **is** "start creating". The cards MUST be visually equal (equal
height, **matched** CTA buttons pinned to the bottom so they align regardless of
text wrap). Sign-in MUST be deferred to **commit** inside the app, not required
to view or choose on the landing. The hero MUST carry the speed headline + the
"stop chasing replies in the group chat" subhead.

#### REQ: personal-vs-game-routing

The **Personal celebration** card MUST deep-link into the app create flow via a
**path** (`/app/new-occasion?vertical=personal`), mirroring GameBoard's `/app`
hand-off. The **Game / sport** card MUST hand off **externally** to
**GameBoard.live**'s new-game flow (`https://gameboard.live/...`), since
GameBoard owns the game happening (per the backstage `sport-events` vertical).

#### REQ: gameboard-cobranding

Wherever the Game vertical is shown (hero card, explainer, footer), GameBoard.live
MUST be credited using its brand identity via the **colored-wordmark treatment**
(G green, B blue, red rec-dot + "live"; **no** dark backboard), with colors
deepened for contrast on the light warm background (`#16a36e` / `#5b7fd6` /
`#d64545`), linking to `https://gameboard.live`.

### Supporting content

#### REQ: supporting-sections

The page MUST include a **Header** (logo + a **Sign in** link to `/app`) and,
below the hero, in order: **How it works** (Create → Invite or share → Watch
replies → Plans change), **Two ways to start** (the two verticals explained),
**Why RSVP.express** (benefit tiles incl. **personal & group invites** and
**cancellations/changes handled**), and a **Footer** (incl. a **Sign in** link
and a **GameBoard.live** link). It MUST NOT include a social-proof section or a
separate FAQ for v1.

#### REQ: host-gated-guest-anonymous-messaging

The landing's copy MUST reflect the account model: host actions (creating an
occasion, **sending invites**) are login-gated, while a personal-events **guest**
replies **anonymously** (microcopy: "guests reply without an account"). It MUST
NOT imply guests need an account.

## Architecture

- **Build/host:** Astro 5 static → Cloudflare Pages, in a `landings/` folder with
  its own toolchain; a `Caddyfile` + `dev.sh` provide a local "landing + app on
  one host" (`rsvp.express.localhost`) preview, as in `gameboard/dev.sh`.
- **Components** (mirroring GameBoard's `landings/`): `BaseLayout`, `Header`,
  `Footer`, `Hero`, `EventTypeCard`, `GameBoardMark` (the treatment-C lockup),
  `StepList`/`Step`, `FeatureCard`, `CTASection`.
- **No backend:** every CTA is a link (into `/app/...` or out to `gameboard.live`);
  no forms submit.
- **Seam to the app:** the in-product [`home-page`](../home-page/README.md) and its
  create flows own everything after the hand-off; this feature only links to them.

## Interaction with Other Features

- **[`home-page`](../home-page/README.md)** — the in-product host home the landing
  hands off to (`/app`).
- **GameBoard.live** — owns the game happening; the Game card hands off to it.
- **[`rsvp-express` umbrella](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express)** —
  the account model (`create-rsvp-occasion`) the messaging reflects.

## Acceptance Criteria

### AC: landing-is-static-public (verifies REQ:public-static-landing)

**Given** the `rsvp.express` root,
**When** a visitor with no account opens it,
**Then** a static Astro-built page renders (deployed on Cloudflare Pages from the
`landings/` build) with no auth required, and the build emits a sitemap (via
`@astrojs/sitemap`) and OpenGraph/Twitter meta tags in the page `<head>`.

### AC: landing-has-own-brand (verifies REQ:distinct-warm-brand)

**Given** the landing,
**When** it renders,
**Then** it uses the festive-warm RSVP.express identity (coral→amber, rounded,
geometric sans), visibly distinct from GameBoard's dark theme.

### AC: hero-cards-are-cta (verifies REQ:hero-two-event-choices)

**Given** the landing hero,
**When** a visitor views it,
**Then** two equal-height event-type cards (Personal / Game) with matched,
bottom-aligned CTAs are the primary action, and choosing one starts creating
without requiring sign-in on the landing. The hero displays the headline
"Know who's coming. In seconds." and a subhead naming the group-chat chase.

### AC: personal-and-game-route-correctly (verifies REQ:personal-vs-game-routing)

**Given** the two hero cards,
**When** a visitor picks Personal vs Game,
**Then** Personal opens `/app/new-occasion?vertical=personal` and Game hands off
to `gameboard.live`'s new-game flow (the exact GameBoard new-game URL is to be
confirmed with GameBoard.live — see Open Questions).

### AC: gameboard-shown-as-colored-wordmark (verifies REQ:gameboard-cobranding)

**Given** any GameBoard.live mention (hero card, explainer, footer),
**When** it renders,
**Then** it uses the colored-wordmark treatment (no dark board; deepened
`#16a36e`/`#5b7fd6`/`#d64545`) linking to `https://gameboard.live`.

### AC: supporting-sections-present (verifies REQ:supporting-sections)

**Given** the landing below the hero,
**When** it is scrolled,
**Then** a Header (with a Sign in link to `/app`), How it works, Two ways to
start, Why (incl. personal/group invites + cancellations handled), and a Footer
(incl. a Sign in link and a GameBoard.live link) appear — and no social-proof or
FAQ section.

### AC: messaging-matches-account-model (verifies REQ:host-gated-guest-anonymous-messaging)

**Given** the landing copy,
**When** it is read,
**Then** it states guests reply without an account while host create/invite is
login-gated, and never implies guests must sign up.

## Not Doing / Out of Scope

- **Auth, RSVP logic, backend** — marketing only; CTAs link to the app.
- **Social-proof section** — no users yet; empty testimonials hurt more than help.
- **Separate FAQ** — the two real questions are folded into "Why".
- **Pricing / about / contact subpages** — deferred until there is content.
- **Blog.**
- **The in-product chooser, create forms, and GameBoard new-game** — owned by
  [`home-page`](../home-page/README.md) / GameBoard.live, not here.

## Open Questions

- **Exact GameBoard new-game URL.** The Game card hands off to GameBoard.live's
  new-game flow; the precise target URL/handshake is owned jointly with
  GameBoard.live and to be confirmed (the `home-page` feature flags the same
  return-path question). Until confirmed, the Game CTA links to the
  `gameboard.live` root.
- **Early-access fallback (deferred, not open).** v1 routes the Personal CTA to
  `/app/new-occasion?vertical=personal` per REQ:personal-vs-game-routing. *If* the
  app create flow is not live at launch, swapping to an interim early-access
  capture (as GameBoard's `landings/` does) is a deploy-time fallback — it does
  not change the spec'd behavior.

---
*This document follows the https://specscore.org/feature-specification*
