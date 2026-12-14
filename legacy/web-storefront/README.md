# Web storefront reference — not deployed from this repo

This folder is a read-only copy of the hardened Base44 backend from the private repository `onlythefinestjamil/only-the-finest-app`, branch `fix/launch-2027`, commit `621a6e2e87c074a8abc6ea91651e03a7c0523e11`.

It is **not deployed** from `shop-only-the-finest-app`. Nothing in this repository syncs to Base44. The live website at shoponlythefinest.com still runs from `only-the-finest-app`. Do not run these functions, apply these entity rules, or change Stripe, Shopify, or Base44 from here.

## What is here

- `base44/functions`, `base44/entities`, `base44/workflows`, `base44/shared`, and the unapplied RLS proposals
- The security tests that belong with those functions (`tests/`)
- `docs/ios-launch-plan.md`, `docs/GO_LIVE.md`, and `HANDOFF.md`
- `ENV-NAMES.example`, names only, values empty

`EXCLUDED.md` lists what was left out, including the Vite UI (ported into the Expo app instead of vendored) and business-private status notes.

Stripe secret keys are not in this folder. Functions read `STRIPE_SECRET_KEY` and `STRIPE_PRICE_*` from the Base44 secret store at runtime. Those values were not copied.
