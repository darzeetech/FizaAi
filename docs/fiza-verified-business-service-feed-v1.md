# Business-created Collective designs: exact service catalog association

## Purpose

After the user approved Collective's unified UI, keep its layout stable while wiring merchant-linked Business Studio designs to **real public Darzee service prices and item reviews**, without inventing a connection based on title or outfit text.

## Existing trusted identity

`parseBusinessStudioCreation` already extracts `businessStudio.username` and `businessStudio.serviceId` from the saved design's schema 1 metadata. This pointer is public-readable metadata, **not proof of current publication, price, availability, customer ownership or merchant authorization**.

## Implementation

- `usePublicBusinessStudioService` reads only `public/commerce/{username}/services/{serviceId}` via the existing anonymous customer-safe `getPublicCommerce`. It does **not** use merchant POS APIs, bearer tokens, or arbitrary boutique ID mapping.
- It requires a valid merchant username and positive integer service ID. Rejects explicit mismatching item IDs, disabled/unpublished/deleted flags, empty results and HTTP failures. Unknown/undeployed services silently fall back to existing **Created with @business · View options** UX.
- Price is resolved **only from this live public service detail** using the shared currency-aware `catalogPriceLabel`; no default INR, saved recipe materials or hard-coded figures. If currency or catalog price is absent, no amount appears.
- Once the exact public service resolves, the Collective feed can display its **item-only** rating from `/customer/commerce/{username}/reviews/catalog/service/{serviceId}/rating` using the existing `PublicCommerceReviews` component. That backend review endpoint is part of a separate, not-yet-deployed review draft; no invented ratings or mock values enter live feed.
- The business-design detail drawer shows the same verified price/rating when available, accompanied by the caveat that option/material choices affect final price. If no public listing resolves, the original review-with-business and customize actions remain unchanged.
- Fetch only for posts near the viewport; deduplicate requests to the same service within a 60-second cache and a capped 80-entry map. No changes to purchase totals, cart, Studio recipe ownership, customer auth or checkout.

## Validation

New pure tests in `usePublicBusinessStudioService.test.ts` cover matching ID/pricing, explicit mismatches, hidden/deleted services, unavailable currency, unpriced offerings, empty payloads and private AI recipe non-attribution. These tests have **not** been executed yet.

For the user's Windows checkout:
```powershell
cd C:\Users\singl\fiza-review-current
git fetch origin feature/fiza-verified-service-price-reviews-v1
git switch --detach FETCH_HEAD
npx.cmd tsc --noEmit --pretty false
$env:CI='true'
try { npm.cmd test -- --watchAll=false --runTestsByPath src/features/studio/business/usePublicBusinessStudioService.test.ts } finally { Remove-Item Env:CI -ErrorAction SilentlyContinue }
$env:DISABLE_ESLINT_PLUGIN='true'
try { npm.cmd run build-dev } finally { Remove-Item Env:DISABLE_ESLINT_PLUGIN -ErrorAction SilentlyContinue }
```

Staging/manual QA:
1. An actual published merchant Studio design with correct public service ID resolves its merchant's current price, never another merchant's.
2. Product/service ratings do not mix: a linked Studio service uses **service-specific item reviews only**, not business overall order ratings. If the review backend hasn't deployed, no rating is displayed.
3. A deleted, hidden, mismatched, unpriced or disabled service does not expose made-up prices/ratings; its design remains merchant-locked.
4. Changing merchant options/materials still runs the original Studio flow; final payable amount remains checkout-authoritative.
5. Free AI designs and unrelated merchant catalog posts are unaffected; no merchant mutation or nonpublic endpoints are called.
6. Verify the actual public service detail response shape and customer-safe access policy with Subho on stage before approval.
7. Prior draft PRs are stacked; do not merge this until prerequisite frontend changes are reviewed and merged in order.

**Backend status:** the review schema needs controlled PostgreSQL migration and runtime deployment; a Java unit-test pass alone does not establish working public rating endpoints. This PR is frontend-only, draft and unmerged.

## Currency fallback follow-up — Oct 16/17, 2026

Actual stage service #190 `GET /public/commerce/backend12345/services/190` responds with `min_value: 8100.0`, `max_value: 9250.0`, and **no currency field**. This proves that range numbers exist but not what currency they represent.

PR #35 was updated in place to:
- Use the same public `portfolio/fetch-by-username?username=backend12345` profile GET already used in the customer-facing app.
- Read only an explicitly returned merchant currency (prefer `commerce.currency`; support explicit public `base_info.currency` or root `currency`). If the profile explicitly identifies a different username, reject it.
- Prefer service currency when provided; use public profile currency only as a fallback, never the visitor locale or a hard-coded default.
- Keep currency caching capped and short-lived (60s) and only request profile currency for verified service reads that cannot already produce a price.
- Preserve `From` pricing in the feed; show the exact **public catalog min–max range** in the existing details drawer. The configured materials/options and final checkout amount can differ.
- Continue to hide currency-dependent amounts if neither public response provides a valid currency. If stage's public profile omits currency, Subho must expose merchant-configured currency through the customer-safe profile or service API; the frontend must not infer INR.

**Expected only if public merchant currency is INR:** Feed `From ₹8,100`; details `Catalog range: ₹8,100 – ₹9,250`. No real review rating is expected until the verified review API is deployed and has service #190 reviews.

The Jest test fixture now reproduces service #190's actual `min_value`/`max_value` response and covers valid/missing/mismatched profile currencies plus service-currency precedence. This is **source committed, not locally test-executed**; rerun `tsc`, focused Jest and the CRA build on the new branch tip before review. Clear browser cache / hard reload after switching branches if the old text persists.

### Public profile retrieval security

The currency fallback reads `GET /portfolio/fetch-by-username?username={merchant}` through an anonymous `fetch` request (`Accept: application/json`, no Authorization or `x-boutique-id`). This is intentionally separate from the legacy `api.getRequest`, whose authenticated defaults can cause side effects on public pages. The service itself remains a public customer-safe read.

**Runtime verification still needed:** Inspect the profile response for `commerce.currency` (or explicit `base_info.currency`/`currency`). If no merchant currency is exposed on stage, no price will display; backend must provide a customer-safe merchant currency rather than guessing INR. Neither the user-confirmed successful earlier build nor these source edits validate this new branch tip.
