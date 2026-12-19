---
format: https://specscore.org/plan-specification
status: Draft
---
# Plan: RSVP.express Marketing Landing — Build Plan

**Status:** Draft
**Source Feature:** marketing-landing
**Date:** 2026-06-29
**Owner:** alex
**Supersedes:** —

## Summary

Build the static **Astro** marketing landing in a self-contained `landings/`
folder in this repo (mirroring `sneat-co/gameboard/landings`), implementing the
[`marketing-landing`](../features/marketing-landing/README.md) feature: a
festive-warm front door whose hero is the two event-type cards, supporting
sections, GameBoard.live co-branding, and account-model messaging.

## Approach

Bottom-up: stand up the buildable Astro project first, then the brand
foundation (tokens + base layout + SEO), then shared components (GameBoard mark),
then the hero and its routing, then the content sections and copy. Each task maps
to exactly one feature AC so coverage is traceable; later tasks depend on the
foundation tasks.

## Tasks

### Task 1: Scaffold the `landings/` Astro project

**Verifies:** marketing-landing#ac:landing-is-static-public
**Depends-On:** —
**Status:** planning

Create `landings/` with `package.json`, `astro.config.mjs` (static output,
`site: https://rsvp.express`, `@astrojs/sitemap`), `wrangler.jsonc`,
`tsconfig.json`, `pnpm-workspace.yaml`, and `public/` assets (favicon,
`robots.txt`). The project must `pnpm install` and `astro build` to static HTML.

### Task 2: Brand foundation — tokens, global.css, BaseLayout + SEO

**Verifies:** marketing-landing#ac:landing-has-own-brand
**Depends-On:** 1
**Status:** planning

Add `src/styles/tokens.css` (festive-warm coral→amber palette) and `global.css`
(mapped color/spacing vars, base type, buttons, container, grid), plus
`BaseLayout.astro` with Poppins, OpenGraph/Twitter meta, canonical, and skip-link
— establishing the identity distinct from GameBoard's dark theme.

### Task 3: GameBoardMark component (colored-wordmark treatment)

**Verifies:** marketing-landing#ac:gameboard-shown-as-colored-wordmark
**Depends-On:** 2
**Status:** planning

Build `GameBoardMark.astro`: the colored wordmark (G `#16a36e`, B `#5b7fd6`, red
rec-dot + "live" `#d64545`, no dark board), rendered as a link to
`https://gameboard.live`, reusable on the hero card, explainer, and footer.

### Task 4: Hero with the two event-type cards

**Verifies:** marketing-landing#ac:hero-cards-are-cta
**Depends-On:** 2, 3
**Status:** planning

Build `EventTypeCard.astro` and the hero in `index.astro`: headline "Know who's
coming. In seconds." + group-chat subhead, two equal-height cards (Personal /
Game) with matched, bottom-pinned coral CTAs as the primary action, and the
no-account microcopy.

### Task 5: CTA routing targets

**Verifies:** marketing-landing#ac:personal-and-game-route-correctly
**Depends-On:** 4
**Status:** planning

Wire the card CTAs: Personal → `/app/new-occasion?vertical=personal`; Game →
external hand-off to `gameboard.live` (root until the exact new-game URL is
confirmed). No sign-in gate on the landing.

### Task 6: Header, Footer, and supporting sections

**Verifies:** marketing-landing#ac:supporting-sections-present
**Depends-On:** 2, 3
**Status:** planning

Build `Header.astro` (logo + Sign in → `/app`), `Footer.astro` (Sign in +
GameBoard.live links), and the sections: How it works (4 steps), Two ways to
start (the two verticals, GameBoard mark on the game one), Why (6 benefit tiles
incl. personal/group invites + cancellations). No social-proof or FAQ.

### Task 7: Account-model messaging

**Verifies:** marketing-landing#ac:messaging-matches-account-model
**Depends-On:** 4, 6
**Status:** planning

Ensure copy states guests reply without an account while host create/invite is
login-gated (hero microcopy + Two-ways-to-start text), and never implies guests
must sign up.

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/plan-specification*
