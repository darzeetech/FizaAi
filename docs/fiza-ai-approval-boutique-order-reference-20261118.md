# Fiza AI approved order — boutique-facing number (2026-11-18)

## Problem and impact
The design-approval success banner currently renders internal `orderId` (e.g. 4127) as “Order #4127”. The boutique's own order number is a different business-scoped value. The new banner reads “Darzee order confirmed · Boutique order #…” using only the verified boutique number. We do **not** know the actual boutique number of internal order 4127 from the screenshot.

## Changes and affected functions
- `FizaAiApprovalPanel` now keeps distinct state for internal `orderId` (navigation/recovery) and `boutiqueOrderId` (customer display). Both reset when switching an approval or resubmitting a cancelled request.
- All successful order paths set the boutique display number: `submitZero`, existing checkout recovery, original-payment recovery, original checkout confirmation, recovered cancellation, and new paid advance confirmation.
- `customerAiApprovalApi.OrderPlacement` declares the existing backend `boutiqueOrderId` field, while the common `CompletedCustomerCheckout` already provides `boutique_order_id`.
- `customerOrderReference.boutiqueOrderNumber` accepts only a positive safe integer from the exact field. It **never** falls back to database `orderId`/`order_id`; if missing, confirmation displays no fabricated number.

## Backend/database impact
**No backend changes, schema migrations, queries, or payment/checkout modifications.** Both backend `canary_v1` and `canary_v2` already send `PlacementResult.boutiqueOrderId` and `CustomerCheckoutResultResponse.boutiqueOrderId` (snake-case JSON for paid/recovery). Existing JWT/owner checks, My Orders navigation, payment verification and idempotency are untouched.

## Logs and developer references
Relevant functions: `FizaAiApprovalPanel.submitZero`, its checkout recovery effect, payment recovery, cancel original, original checkout and pay advance; `customerOrderReference.boutiqueOrderNumber`. No new PII or payment logs. Existing server `AI_APPROVAL_NORMAL_ORDER_CONFIRMED` can help developers correlate orders; its internal ID must not be reused for display.

## Reports, tests and QA
Static source/API contract inspection completed. New pure test covers zero-advance camelCase response, paid/recovered snake-case response, missing boutique ID and invalid IDs. **Jest execution and real browser confirmation are not yet verified.** Verify positive-advance and zero-advance orders on QA, compare displayed number with the boutique order number shown in Darzee for the same internal order, test reopening/recovery, and ensure no stale number when switching requests. Preserve the existing invoice, cart, push and WhatsApp flows.

## Release
Frontend feature branch created from `main` and fast-forwarded to current QA before editing. Deploy only to `qa.fizaai.com` after a successful build, without merging into `main` or production.
