# Verified My Orders review contract — first integration pass

## Scope and impact analysis
- Adds an order-level review CTA to authenticated Fiza My Orders detail after the customer-safe order details load.
- Adds a small reusable review sheet and customer OTP Bearer submission client.
- Uses Darzee backend PR #438's actual `POST /customer/commerce/{username}/orders/{orderId}/review` with `{rating,reviewText}`, not the older PR #20 `/reviews` endpoint.
- Response reads camel-case fields and reports `APPROVED` accurately. The backend authorizes customer ownership; the browser never submits a customer ID.
- Public Collective, Shop, catalog item reviews, tracking, Storefront, checkout and merchant orders are unchanged.
- Real submissions require `REACT_APP_FIZA_REAL_REVIEWS=true` and HTTPS staging backend. Flag OFF remains preview-only. Never enable the flag before backend #438 is reviewed, migrated and deployed.

## Schema and API impact
This frontend PR has **no database schema changes** and **no migrations**.
It depends on backend PR #438 and its migration `V202610161930__create_verified_commerce_reviews.sql`. Backend migrations need Subho review and manual controlled execution. Backend #438 uses immediate `APPROVED` text reviews; unlike old backend #435 there is no pending text-review moderation flow.

## Media, consent and Collective follow-up — NOT IMPLEMENTED
The existing backend provides no authenticated review-media upload or consent ledger, no safe moderation/storage pipeline, no public media DTO, no unpublish-on-revocation endpoint and no auto-generated shoppable review Collective posts. Therefore this PR **does not send or publish media or award Coins**. Do not attach browser-supplied image URLs to the review POST.

Next backend work should be scoped to #438's verified order-item association:
1. Upload endpoint accepts customer-owned verified review and controlled image/video content; enforce MIME verification, size/count limits, malware/media checks, EXIF removal, private storage and safe serving.
2. Persist consent version, explicit affirmative review-time consent, timestamp and withdrawal. No separate Collective consent.
3. Moderate uploaded media independently of the immediate publication of verified text and ratings.
4. Publish approved, consented item media to permanent Collective posts with the merchant and catalog IDs derived from ordered items server-side; unpublish on consent withdrawal, deletion or rejection.
5. Add a public safe media DTO and customer-owned media history/edit/delete controls. Keep order-review business ratings separate from item catalog ratings.
6. Only after idempotent, fraud-resistant media reward ledger is deployed: 5 Coins for eligible photos or 10 Coins total if video is included, per eligible purchased item, not additive.

Frontend follow-up should add item review buttons only when the exact item status is Delivered; add selection, previews, uploading and review-time consent only once the backend contracts exist.

## Verification / results
- GitHub source writes completed on the named feature branch.
- Local TypeScript compilation, Prettier, Jest and browser tests **not run** in this environment.
- Backend PR #438 reports 15 focused service tests passed, but migration and deployed HTTP contracts remain unverified.
- Before merge: `npx.cmd tsc --noEmit --pretty false`, `npm.cmd run build-dev`, responsive QA, actual verified-buyer POST success, unrelated-buyer POST denial, tracking-token-only denial, disabled flag, edit existing order review, and merchant separation.
- The order-level CTA intentionally does not claim delivery; the backend excludes draft orders. Confirm final product eligibility rules before launch.
