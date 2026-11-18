# Shoppable reviews — consent decision and Collective All preview

## Confirmed product behavior

Public-photo/video sharing preferences are collected **during the customer review submission flow**. Do **not** ask customers for consent a second time when their eligible review becomes a shoppable Collective post. This is an existing intended platform behavior; the consent and media persistence endpoints must be verified against the actual customer-review implementation before any production auto-publication is enabled.

Review publication should use the persisted choice and its latest revocation state:
- An eligible item review associated with a durable merchant catalog product/service can become a shoppable review post automatically **only when its stored public-sharing consent authorizes publication**.
- If consent is absent, false, revoked, or unverified, do not surface customer media as a Collective post. The verified rating can remain in the business/item reviews surfaces subject to existing review visibility rules.
- Never copy merchant catalog imagery into the customer media gallery as though the buyer uploaded it. The review post opens with consented customer media, then clearly attributed merchant catalog images.
- The **Shop item** action must resolve current merchant-specific catalog identity and reuse the existing item detail, configuration, cart and per-business checkout. If the catalog item is no longer publicly purchasable, hide Buy and show an unavailable state.
- Overall business score remains based on **order reviews**; catalog scores on **item reviews**. A Collective review post does not count as a second rating.
- Do not infer consent from an uploaded media file alone. No additional consent prompt in the feed.

## Local preview

For localhost with an explicit `collectiveShopPreview` username in the URL, `Collective → All` now includes eligible preview merchant catalog items (using real catalog data), even if the published Collective catalog feed is still empty. They are **previews**, not backend-published social posts: likes/comments/shares that require a real post ID remain protected; no fake engagement, order writes or social feed persistence.

Actual customer review media-to-feed auto-publication is **not implemented in this branch**, pending verification of the review-flow consent flag, media storage and customer-safe shoppable-post API.

## Test and integration gates
- [ ] Compile and test latest Fiza branch.
- [ ] Check localhost All with `?collectiveShopPreview=backend12345`, inspect item detail and existing cart.
- [ ] Confirm no preview catalog insertion on deployed domains without a published post.
- [ ] Inspect the existing customer review submission flow and database/API contract for consent and revocation before implementing feed automation.
- [ ] Add tests for no consent, revoked consent, media attribution, inactive catalog item, and merchant isolation.
- [ ] Validate backend staging catalog publication and real review-media rendering separately.
