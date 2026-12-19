---
format: https://specscore.org/idea-specification
status: Specifying
---

# Idea: RSVP.express Homepage / Front Door

**Status:** Specifying
**Date:** 2026-06-29
**Owner:** alex
**Promotes To:** home-page, marketing-landing
**Supersedes:** —
**Related Ideas:** —

## Problem Statement

How might we give RSVP.express a front door that turns a cold visitor into a host and lets a returning host jump back into their occasions?

## Context

RSVP.express is the standalone front door for the backstage [`rsvp-express`](https://github.com/sneat-co/backstage/tree/main/spec/features/eventus/mini-products/rsvp-express)
mini-product on the eventus-mvp engine. The engine and occasion **verticals**
exist; what was missing is the **homepage** — both the marketing first-impression
for cold visitors and the in-product launchpad for signed-in hosts. This Idea was
shaped in a design session (provenance: [`docs/superpowers/specs/2026-06-29-rsvp-express-landing-design.md`](../../docs/superpowers/specs/2026-06-29-rsvp-express-landing-design.md))
and the launch decision to surface **two** verticals: personal celebrations and
game/sport (the latter handing off to GameBoard.live).

## Recommended Direction

Treat "the homepage" as **two surfaces** that share one job — getting a host to
the right create flow — and split them by audience. A **public marketing landing**
(`marketing-landing`) at `rsvp.express` greets cold visitors: its hero **is** the
two event-type cards, so choosing a card is "start creating", with sign-in
deferred to commit. An **in-product home** (`home-page`) greets signed-in hosts
with the same chooser plus their existing occasions.

Build the marketing landing as a static Astro site (Cloudflare Pages) with its
own festive-warm identity, mirroring `sneat-co/gameboard`'s `landings/` setup; the
in-product home lives in the Ionic app. The Game vertical hands off to
GameBoard.live (which owns the game happening), credited as a partner brand.

## Alternatives Considered

- **Straight-to-product (no marketing page).** Lost: a cold visitor gets no pitch
  and no trust-building; SEO/first-impression suffer.
- **One adaptive page** (marketing for signed-out, chooser for signed-in at one
  URL). Lost: couples a heavy app bundle to the marketing first-paint; harder to
  optimize the landing for SEO/speed.
- **Sign-up-first funnel.** Lost: front-loads friction; the product's edge is
  one-tap, login-optional starts.

## MVP Scope

A host can land on `rsvp.express`, understand the product in one screen, and
**start creating** one of two occasion types (personal celebration → in-app
create; game → GameBoard.live) in a single tap, with sign-in only on commit — and
a returning signed-in host lands on a chooser plus their occasions.

## Not Doing (and Why)

- Responder-facing surfaces — guests answer on a specific RSVP link/QR, not the homepage
- More than two verticals at launch — personal + game only; club/classes/practice deferred
- A new RSVP engine — reuses the backstage eventus-mvp engine and rsvp-express verticals

## Key Assumptions to Validate

| Tier | Assumption | How to validate |
|------|------------|-----------------|
| Must-be-true | A hero-as-chooser converts better than a sign-up-first funnel | A/B the hero-chooser vs a sign-up CTA; measure create-flow starts |
| Must-be-true | Cold visitors trust a standalone marketing page enough to start | Track landing → create-start rate from organic/referral traffic |
| Should-be-true | Two verticals is the right launch surface (more would dilute) | Watch the split of personal vs game starts; demand for others |
| Might-be-true | Deferring sign-in to commit (not gating up front) lifts completion | Compare completion with sign-in-on-commit vs sign-in-first |

## SpecScore Integration

- **New Features this would create:** [`marketing-landing`](../features/marketing-landing/README.md) (public Astro landing), [`home-page`](../features/home-page/README.md) (in-product host home)
- **Existing Features affected:** none in this repo; reuses the backstage `rsvp-express` umbrella + verticals and hands off to GameBoard.live
- **Dependencies:** the backstage eventus-mvp engine + rsvp-express verticals; GameBoard.live (game happening)

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/idea-specification*
