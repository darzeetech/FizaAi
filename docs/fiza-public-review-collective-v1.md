# Public ratings in current Fiza Collective

## Scope and impact

Adds a reusable anonymous public commerce review reader and wires it into the existing Collective Shop cards and the existing commerce item detail sheet. The current Studio, Explore navigation, merchant discovery, cart and checkout remain unchanged. No hardcoded merchant reviews and no mock stars are shown.

Source of truth: draft Darzee backend PR #438, which exposes `GET /customer/commerce/{username}/reviews/catalog/{type}/{itemId}/rating` and `GET /customer/commerce/{username}/reviews/catalog/{type}/{itemId}`. The frontend uses the merchant username, catalog type and **catalog item ID**, not the Collective post/feed ID. Anonymous public GET should work on staging after backend deployment. A failed/unavailable endpoint does not fabricate ratings.

## Important status

- Backend PR #438 is **not deployed**; the view may display no ratings until staging rollout.
- The frontend has **not** been compiled or browser-tested.
- This PR is a narrow Collective slice; Explore merchant cards/profiles, Storefront, Fiza My Orders review submission, order tracking and Darzee merchant dashboard are **separate integration passes**, not claimed as done here.
- The new review reader loads up to 10 reviews when expanded and shows merchant replies; full pagination and media are deferred.
- No database migration or payments change in this frontend PR.

## QA checklist

1. `npm.cmd run build-dev` on Windows.
2. Collective Shop shows real published catalog items, with rating only if backend provides it; review-free items show “No reviews yet”.
3. Verify product and service item IDs are passed correctly, merchant isolation and review count/average agree with backend.
4. Verify no login required for read after backend deploy, and no customer/order identifiers leak.
5. Review expansion on detail sheet; check mobile scroll, close, social actions and cart behavior unchanged.
6. Review request/error state during predeployment; do not interpret empty staging catalog as missing reviews.
