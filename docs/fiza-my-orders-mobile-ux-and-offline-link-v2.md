# Fiza My Orders / Storefront-inspired item details / manual offline linking

**Frontend PR #18. Draft only.** Base is current Fiza app experiment; do not touch main/staging/prod/checkout secrets.

## UI changes
- Storefront-style grouped piece cards, **each containing its own saved measurements and selected options**, using template atomic ID/name mapping and saved media. Optional images, audio, item price breakup, readymade selected variants. On narrow screens use compact two-column option/measurement grids and one item at a time.
- Merchant pictures are the **same public Darzee portfolio profile image**, from `GET /portfolio/?username=...`, resolved at most once per unique business in the My Orders list; no logged-in merchant header/token. A missing public image safely falls back to the business initial. Image URL may expire; don't persist public signed URLs long-term.
- The My Orders summary, filters, sorting and payment history in earlier pass remain.
- OTP same-tab `fiza:auth-changed` triggers My Orders refetch; removing stale cached Fiza profile prevents reusing another signed-in user's phone after new-account OTP. `fiza:customer-order-linked` refreshes after a successful owner recheck.
- Phone-less offline order after OTP: no claim code, no pending database claim, no automatic linking. Display **WhatsApp / SMS / Copy request** with the actual OTP-verified Fiza phone, tracked business contact and merchant-facing `boutique_order_id`. Customer manually asks business to associate just the one order with their verified phone; business must confirm ownership on its side.
- `I've linked my number — Check again` calls authenticated **read-only** `GET /customer/tracking/{id}/review-context`. It does not POST a claim. Backend existing code for private claims remains unused; no backend changes in this UI pass.

## Backend balance-payment separation
- New backend draft PR **#431** supplies **read-only** verified existing-order balance quote `GET /customer/commerce/{username}/orders/{id}/balance-payment/quote`; no payment session, charge, or Darzee ledger write yet.
- **Do not enable Pay** on Fiza balances until backend implements atomic idempotent prepare/capture/confirm, verification on correct merchant/provider/order/amount/currency, updates Darzee ledger exactly once, and safe refunds/duplicates/concurrent offline payments.
- New checkout PR #430 does not by itself authorize collecting balance on an existing order. Existing Storefront legacy merchant payment endpoints must not be used with Fiza consumer token.

## Local QA (not executed by this GitHub-only pass)
1. `npm.cmd run build-dev` + focused unit tests (`customerPieceDetails.test.ts`, `trackingBusinessContact.test.ts`, `orderPresentation.test.ts`).
2. Test Diamond Boutique order #1624's trouser + blazer measurement values. Compare each piece's measurements, options and images to Storefront with the exact same order (not the jobsheet).
3. Test ready-made product with size/color variants, audio/photo attachments, item options.
4. My Orders business avatar equals public Fiza business profile picture; failures fall back to initials.
5. Offline #1721 no-phone: OTP → contact screen → WhatsApp/SMS open only draft → Copy → merchant manually links correct order → read-only Check again → review prepared; no claim POST in devtools. Never reassign all other orders on Customer 109.
6. Sign in with another phone/new Fiza user; ensure previous account info not used in request. My Orders refetches without browser refresh.
7. Ensure review is still a preview: no stored review, no coins, no uploaded media, and no new customer payment.

## Explicitly not ready
- Business merchant-side UI to attach phone to only one order (merchant can perform authorized order-level reassignment where backend supports it).
- Online payments for **existing** balances (PR #431 is read-only contract).
- Merchant logo through `/consumer/orders` response (public per-business portfolio fetched as compatible interim approach).
- Automated E2E/build validation.
