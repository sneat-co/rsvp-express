---
format: https://specscore.org/features-index-specification
---

# Features

Feature specifications for this project.

## Index

| Feature | Status | Description |
|---------|--------|-------------|
| [RSVP.express Marketing Landing](marketing-landing/README.md) | Draft | The public marketing landing page at `https://rsvp.express` — the first page a cold visitor sees. A static, SEO-optimized site with its **own self-contained build** in a `landings/` folder in this repo (mirroring `sneat-co/gameboard`, whose monorepo holds both `frontend/` and a standalone `landings/` Astro site). Its job: pitch the product to a prospective **host** and drop them into the create flow in one tap. It is distinct from the in-product [`home-page`](../home-page/README.md) (the signed-in host's chooser + occasions list); the landing's CTAs hand off to that app. Design provenance: [`docs/superpowers/specs/2026-06-29-rsvp-express-landing-design.md`](../../../docs/superpowers/specs/2026-06-29-rsvp-express-landing-design.md). |
| [RSVP.express Home Page](home-page/README.md) | Draft | The home page is where a host **chooses what to create** and **finds what they already created**. RSVP.express is a family of occasion **verticals**; the home page is the front door that funnels a host into the right vertical's create flow and back to each occasion's host view. |
| [Create Personal Celebration](personal-celebration/README.md) | Draft | This feature implements the personal branch of the home page's `personal-create-redirect` requirement by **reusing the eventus extension** rather than building a bespoke form. A personal celebration (birthday, anniversary, party, dinner) **is an eventus event** — a happening persisted in the host's **family** space at `/spaces/{spaceID}/ext/eventus/events/{eventID}` via `POST /v0/api4eventus/spaces/{spaceID}/events`. |

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/features-index-specification*
