# RSVP.express — Public Marketing Landing Page

**Date:** 2026-06-29
**Owner:** alex
**Status:** Design (brainstormed, pending review)

## Overview

The public marketing landing page for **RSVP.express** — the first page a cold
visitor sees at `https://rsvp.express`. It is a static, SEO-optimized marketing
site with its **own self-contained build**, co-located in **this** repo as a
`landings/` folder (mirroring `sneat-co/gameboard`, whose monorepo holds both
`frontend/` and a standalone `landings/` Astro site) — a separate build from the
authenticated Ionic app, in the same repo. Its job: pitch the product to a
prospective **host** and drop them into the create flow in one tap.

This is distinct from the **in-product home page** (the signed-in host's
event-type chooser + "my occasions" list), which is specced separately at
`spec/features/home-page/README.md` and lives inside the app. The landing's CTAs
hand off to that app.

### Audience & primary action

- **Audience:** prospective **hosts**. (Responders arrive on a specific RSVP
  link/QR, never the homepage — so the landing is not for them.)
- **Primary action (A+C):** the hero **is** the two event-type cards — choosing
  one *is* "start creating". Cards deep-link into the app's create flow for that
  vertical; **sign-in happens on commit**, not before.

## Tech stack

Mirror the **GameBoard** `landings/` tooling (`sneat-co/gameboard/landings`),
with RSVP.express's own visual identity:

- **Location:** `landings/` folder in this repo, a self-contained build with its
  own `package.json`, `astro.config.mjs`, `wrangler.jsonc`, and
  `pnpm-workspace.yaml` — decoupled from the Angular/Nx app build.
- **Astro 5**, `output: "static"`, `site: "https://rsvp.express"`
- **`@astrojs/sitemap`** for `sitemap-index.xml`
- **TypeScript** (strict), **pnpm**
- **Cloudflare Pages** deploy via `wrangler.jsonc` (`assets.directory: ./dist`)
- No backend — CTAs are links into the app; no forms submit anywhere.

## Account model (carried from the product spec)

Host-side actions are **login-required**: creating an occasion and **sending
invites** require a sneat.app account (per the `rsvp-express` umbrella
`create-rsvp-occasion`). This does **not** gate responders — a personal-events
**guest** still RSVPs **anonymously** by link/QR. The landing reflects this with
microcopy ("guests reply without an account") and defers the actual sign-in to
the app on commit.

## Brand / visual identity — "Festive & warm" (Direction A)

RSVP.express has its **own** identity, deliberately distinct from GameBoard's
dark scoreboard theme:

- **Palette:** warm coral→amber. Primary `#FF7A59` (CTAs), accent `#FFB347`,
  hero gradient `#FFF3E6 → #FFE7D1`, page `#FFFDFA`, soft section `#FFF7F0`,
  dark ink / footer `#3A1D12`, muted text `#9A6A48`.
- **Type:** friendly geometric sans (**Poppins** or similar), heavy weights for
  headings.
- **Shape:** rounded cards (14–18px radius), pill buttons, soft warm shadows.
- **Tone:** joyful, human, celebration-forward.

Its own `global.css` with CSS custom properties — structure mirrors GameBoard,
values do not.

## Page structure (`index.astro`)

Single landing page, top to bottom:

### 1. Header
Logo `rsvp.express` (coral `.express`), minimal nav (How it works · Event types),
dark pill **Sign in** (links to app).

### 2. Hero
- **Headline (speed):** "Know who's coming. In seconds."
- **Subhead (the pain):** "Stop chasing replies in the group chat — share one
  link, watch the headcount roll in."
- **Two event-type cards as the CTA**, equal height, **CTA buttons pinned to the
  bottom so they align** regardless of text wrap, both the **same** coral style:
  - 🎉 **Personal celebration** — "birthday · anniversary · party · dinner" → app
    create flow (personal vertical).
  - 🏀 **Game / sport** — "match · team · game-day roles", with the **GameBoard.live**
    mention (see below) → hands off to GameBoard.live's `new-game`.
- **Microcopy:** "No app to install · guests reply without an account".

### 3. How it works (4 steps)
1. 📝 **Create** — pick an occasion, name it.
2. 📣 **Invite or share** — open link & QR, **or invite people personally / a
   group**.
3. 📊 **Watch replies** — live headcount, no chasing.
4. 🔄 **Plans change?** — guests cancel or update; the count stays right.

### 4. Two ways to start (event types)
- 🎉 **Personal celebration** — birthdays, anniversaries, dinners, parties,
  showers, reunions. Guests reply in one tap, **no account needed**.
- 🏀 **Game / sport** — confirm attendance + game-day roles for a match.
  **Powered by GameBoard.live** — feeds the lineup & roles.

### 5. Why RSVP.express (6 benefit tiles)
⚡ No app to install · 👆 One-tap replies · ✉️ Personal & group invites ·
🔄 Cancellations handled · 📱 QR for posters & chats · 🆓 Free to start.

(The two real "FAQ" facts — guests need no account; free to start — are folded in
here rather than a separate FAQ section.)

### 6. Footer
Links: About · Sneat platform · **GameBoard.live** · Privacy · Sign in.

## GameBoard.live co-branding (treatment C)

The Game vertical hands off to **GameBoard.live**, so it's credited as a partner
product using its **brand colors but no dark backboard** ("colored wordmark"):

- **G** in green, **B** in blue, a **red rec-dot**, "**live**" in red — rendered
  on the warm background.
- Colors **deepened for contrast on light**: G `#16a36e`, B `#5b7fd6`, dot/"live"
  `#d64545` (GameBoard's native mint `#5fd39a` / blue `#8fb4ff` are tuned for its
  dark canvas and wash out on white).
- Appears: on the **hero Game card** ("with <GameBoard.live>"), **inline in the
  explainer** ("Powered by <GameBoard.live>"), and as a **footer link**. All link
  to `https://gameboard.live`.

## Components (mirroring GameBoard's structure)

- `BaseLayout.astro` — SEO / OpenGraph / Twitter meta + Header/Footer slot.
- `Header.astro`, `Footer.astro`
- `Hero.astro` — headline/subhead + the two `EventTypeCard`s.
- `EventTypeCard.astro` — icon, title, examples, optional partner mention,
  matched CTA; equal-height with bottom-pinned CTA.
- `GameBoardMark.astro` — the reusable treatment-C GameBoard.live lockup.
- `StepList.astro` / `Step.astro` — How it works.
- `FeatureCard.astro` — Why tiles.
- `CTASection.astro` — repeat CTA band before the footer (optional).

## App hand-off seam

CTAs and "Sign in" deep-link into the app under a **path** (`/app/...`),
mirroring GameBoard (its landing links to `/app/new-game`; Caddy reverse-proxies
the Astro landing and the Angular app onto one host). Concretely:

- **Personal celebration** card → `/app/new-occasion?vertical=personal` (the
  rsvp-express app's create flow).
- **Game / sport** card → **external** hand-off to GameBoard.live's new-game flow
  (`https://gameboard.live/...`), since GameBoard owns the game happening.
- **Sign in** → `/app`.

A `dev.sh` + `Caddyfile` provide the local "landing + app on one host"
(`rsvp.express.localhost`) full-site preview, as in `gameboard/dev.sh`.

## Out of scope (v1)

- **No auth, no RSVP logic, no backend** — marketing only; CTAs link to the app.
- **No social-proof section** — no users yet; empty testimonials hurt more than
  help.
- **No separate FAQ** — the two real questions are folded into "Why".
- **No pricing / about / contact subpages** for v1 (GameBoard has them; defer
  until there's content).
- **No blog.**

## Resolved decisions

1. **Repo location** → **`landings/` folder in this repo** (self-contained Astro
   build), mirroring `sneat-co/gameboard` (which holds both `frontend/` and a
   standalone `landings/`). Not a separate repo. Keeps the marketing site in one
   place while its build stays decoupled from the Angular/Nx app.
2. **App hand-off URL** → **path-based `/app`** (e.g.
   `/app/new-occasion?vertical=personal`), as GameBoard does (`/app/new-game`),
   with a Caddy "landing + app on one host" local preview. The Game vertical is
   the one exception: it hands off **externally** to `gameboard.live`.
3. **GameBoard.live colors** → **deepened-for-contrast** variant (`#16a36e` /
   `#5b7fd6` / `#d64545`), not the native dark-canvas mint/blue.

## Approved decisions (from brainstorming)

- Public marketing landing (not straight-to-product, not adaptive). ✅
- Hero = the two event-type cards; choosing one starts creating; sign-in on
  commit (A+C). ✅
- Headline = speed; subhead = the group-chat pain. ✅
- Sections: How it works + Event types + Why + Footer; **skip** social proof;
  **defer** FAQ. ✅
- Stack = Astro 5 / Cloudflare Pages, mirroring GameBoard tooling; **own** visual
  identity. ✅
- Brand = Festive & warm (Direction A). ✅
- Matched coral CTAs; equal-height cards with bottom-pinned buttons. ✅
- Personal & group invites called out. ✅
- Cancellations/changes called out. ✅
- GameBoard.live credited with treatment C (colored wordmark, no board). ✅
