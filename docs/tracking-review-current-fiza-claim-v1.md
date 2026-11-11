# Tracking reviews on current Fiza AI, not legacy Studio

## Branch ownership / no staging change
Base: `experiment/fiza-pdp-context-ai-final-pass-v1`, which contains `FizaApp`, consumer My Orders and updated country picker. Adds the review UI from frontend PR #17 onto this branch, without merging stale `main` routing into the modern app. Worker jobsheet and merchant auth are not touched.

## What changes
- Tracking link (full and `?is_invoice=true`): order rating always available; delivered item review on card and inside item modal. Item media: 0/5/10 preview Coins per **item**, never per file; order rating never shows Coins. Reviews do not publish, media does not upload, coin ledger remains untouched.
- Lightweight `GET /tracking/track/{id}/review-eligibility` controls delivered-item CTA for invoice-only **without displaying status** or fetching full job-sheet data for review gating.
- Reuses latest `signup-flow.tsx` OTP API calls, has tracking-review presentation, and pre-populates the phone from `invoice.customer_phone_number` when parsable. IP geolocation fallback is skipped when a number is supplied. Customer can correct it.
- After OTP, `POST /customer/tracking/{id}/link` auto-links when verified phone and merchant customer match. A phone-less order enters claim-code or merchant-approval mode. Wrong phone is never treated as an authorized claimant just because they opened a public tracking URL.
- New Fiza profile asks real first name, optional gender/age/height/body type. Never copies default gender from a placeholder.
- `/` uses the modern `FizaApp`; review confirmation redirects into current Fiza profile → My Orders and highlights the order when consumer order aggregation contains it. It does **not** redirect to old Studio/Lookbook.
- `?review_demo=1` (development only) keeps review and coin writes OFF, and also never calls order-claim POST. It may use **real OTP** on staging; the result is explicitly marked unverified.

## Dependency / staging 404
- Backend stacked claim branch `review/tracking-customer-claims-v1` depends on draft backend PR #428. Until deployed on a sanctioned staging backend, `/customer/tracking/{id}/review-context`, `/customer/tracking/{id}/link`, and `/tracking/track/{id}/review-eligibility` return 404. That means **endpoint unavailable**, not proof of wrong phone.
- Private QR/code receipt and merchant inbox/approval UI are separate follow-ups; their backend APIs are in the stacked branch.
- My Orders `/consumer/orders` availability depends on the corresponding backend consumer-order contract. We only connect the modern client navigation and focus cue.

## Required local review
Compile `npm run start-dev` / `npm run build`, run unit tests, and verify the logged-in current-Fiza UI before merges. Test real-phone prefilling, no-phone flow, wrong phone not linked, new Fiza account registration, invoice-only vs full detail eligibility, local `review_demo=1` no order writes, and order/item reward separation. No browser / TypeScript build was executed in this connector-only pass.

Review these changes in isolation. Never merge or deploy to prod/staging automatically.
