# Fiza AI → Darzee merchant approval journey (stage-only)

Branch: feature/fiza-ai-design-approval-customer-v1, based on feature/fiza-existing-order-manual-methods-v1; preserving prior Fiza cart, quote-first checkout, reviews and manual methods.

## How to test
Build with REACT_APP_FIZA_AI_APPROVAL_ENABLED=true and REACT_APP_BASE_API_URL=https://backend.stage.darzeeapp.com/.
In Business AI Studio choose real merchant/service, customize, generate a real saved Fiza image (or reopen one from verified history), then choose **Request approval for saved AI design**. A separate **My design approval requests** button shows merchant-scoped customer requests even after leaving the design.

Request submission uses the verified Fiza JWT, original owner imageVersionId, explicitly chosen child IDs, merchant source service ID, selected fabrics, Options and instructions. It sends no checkout price. A stable per-original-image+service idempotency key avoids duplicate design requests on retries. Customer requests and decisions are read only through owner-scoped /customer/commerce/{username}/design-approvals routes.

The business responds in Darzee Orders AI Approvals. Fiza shows the original images and the full merchant quote including tax, shipping, discount, advance and instructions. Only **exact** approved revision + SHA-256 from the backend can be accepted. Accepting is not a payment or order.

After acceptance, choose Pickup or saved Delivery address. Zero advance calls place-zero-advance-order and confirms normal order with balance due. A positive advance calls prepare-advance to obtain a **single server-owned** checkout session and displays advance/full price/balance **before** the explicit Pay click. Only then does the shared staging Stripe/Razorpay payment widget launch. That shared widget blocks live payment keys. Payment errors and unknown outcomes require original-session recovery and cannot initiate another provider session from the same UI.

## Release safeguards and remaining gaps
- Frontend flag OFF by default. Backend flag already enabled on **internal staging only**. Never use a production backend for this branch.
- The backend merchant UI currently blocks label-only Options until structured Darzee Option mapping is implemented. Requests with such Options may be reviewed but cannot be approved yet; **never silently discard them**.
- 1–5 total selected original + views, and saved original Studio images only. Collective-inspired or unsaved free designs cannot be directly submitted as owned AI images.
- Customer must have verified Fiza identity and existing merchant-linked Darzee customer account; API 404/403 may require account link using the existing secure customer process.
- No new address creation in this pilot panel; saved addresses can be created using existing Fiza checkout.
- Price/image/identity authorization is enforced by backend. Frontend only validates and displays; customer cannot modify merchant price or proposal hash.
- Payment tests require actual Stripe/Razorpay **test-mode** staging accounts and explicit human test action. No live payment in CI.
- Authenticated HTTP smoke and complete order/invoice QA are still release gates.
- No merge, production deploy or live payment attempted in this branch.


## Approved Options review parity (2026-10-23)

**Impact analysis:** The customer-facing locked quotation now prominently displays the actual merchant-selected `checkoutOptions` with labels, values, configured prices, and HTTPS images when present. Original customer-requested `options` remain visible separately in a collapsed disclosure; they are never mislabeled as the accepted merchant changes. Accepted SHA and proposal revision safeguards remain unchanged, as do payment, checkout, and inventory paths.

**Schema:** no changes/migrations. **Developer references:** `approvedOptionRows` is a pure read helper; `FizaAiApprovalPanel` is display only. No new PII logs. **Validation:** focused contract tests and frontend build in review CI; cannot guarantee Option images until backend Merchant Decision DTO explicitly carries sanitized `image_urls`. No deployment to production or staging.

## Submission-time automatic quote and pickup-only acceptance

**Impact analysis:** `submittedCustomerQuote` reads the server-calculated price from the immutable original design snapshot after Fiza submission. The customer sees a quote or explicit merchant-review blockers rather than a client-generated amount. Fiza still never sends a price in its submit payload. For a merchant-approved automatic quote tagged `PICKUP_ONLY`, Fiza offers pickup only and its fulfillment request rejects delivery to prevent an unquoted shipping obligation. Manual legacy approval quotations retain their existing fulfillment choices. Approved Option values continue to display the merchant's locked revision, not editable client selections.

**Database/schema:** none; no migration. **Developer references:** `submittedCustomerQuote`, `FizaAiApprovalPanel.fulfilmentRequest`. No new logs or personally identifying data exposed. Test the pending summary and pickup-only checkout constraints against the staging backend after a separately approved backend release. No deploy from this branch.


## Sent proposal revisions and cancellations (October 2026)
**Impact:** Merchant-approved revisions retain the `APPROVED` status but increment `proposalRevision` and change the locked SHA. Fiza displays the new revision, requires new consent, and compares previous/current total when the backend's bounded revision history is present. `CANCELLED` is shown distinctly from REJECTED with the reason and **no checkout actions**. Checkout still requires the latest revision/hash from server. Reload is available to fetch newer decisions. No external payment or Order endpoints changed.

**Schema impact:** none; the backend already stores CANCELLED, revision, SHA and JSON history. **Developer references/logs:** `previousProposalTotal`, `FizaAiApprovalPanel`, Shankh `AiDesignApprovalMerchantService.revise/cancelSent`. No new customer data logged. Run focused tests and staging new/resent/cancelled proposal flows before merge.

## Named tax / extra-price breakdown (October 24, 2026)
Manual merchant proposals may contain optional backend-verified `taxes` (name, percentage, amount) and `extraPrices` (name, amount). The customer quotation displays those read-only rows, clearly indicating they are already included in the aggregate tax/subtotal and are **not charged twice**. Older proposals without lines render unchanged. Schema: no migration; backend `docs/ai-approval-itemized-quote-v1.md`. No user information is logged. Validate staging Fiza review against Shankh PR #493 after coordinated deploy.
