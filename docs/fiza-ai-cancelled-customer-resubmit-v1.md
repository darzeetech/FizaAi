# Fiza AI customer re-request after cancelled proposal

## Impact analysis
When a business cancels an AI design quotation, the customer now sees **Request again with this design** inside the cancelled request in the Fiza AI Studio approval modal. Business AI Studio also labels the shortcut **Request again**. The customer confirms once; the frontend invokes the new authenticated `POST /customer/commerce/{username}/design-approvals/{id}/request-again` endpoint. That endpoint is the source of truth for status, ownership, safe payment closure, original snapshot integrity and replacement idempotency.

The new response is a PENDING approval with a new ID. Fiza AI opens and reloads its newest request; the cancelled request and its payment history are retained. No payment session, original merchant-approved prices, customer acceptance, or order is copied. Customers need not regenerate images or reselect materials just because the business cancelled the quotation. Only CANCELLED gets this re-request action; REJECTED, APPROVED, CHECKED_OUT and PENDING follow existing behavior.

The client does not invent a new idempotency key or accept a different price; the original SHA-verified saved design is copied only by Shankh. A pending/uncertain old gateway attempt must be reconciled, and the server rejects resubmission if not safely closed.

## Functions and developer diagnostics
- `requestAgainCancelledAiApproval`: stage-only URL allowlist and owner-authenticated customer POST, with no price or payment body
- `FizaAiApprovalPanel.requestAgain`: explicit user confirmation, per-request busy guard, new PENDING ID verification, clears old client checkout state and loads replacement
- `matchingStudioApproval`: existing latest-request matcher automatically finds the new approval for the same design
- `BusinessAIStudio.studioApprovalAction`: displays **Request again** when the latest request is CANCELLED
- Backend `AI_APPROVAL_CUSTOMER_RESUBMITTED` log contains only numeric approval and boutique IDs. Frontend does not log phone, address, provider tokens, gateway order IDs or other personal data.

## Validation report
Added matcher regression for cancelled latest request and newly created pending replacement. Backend tests validate only-cancelled ownership, original SHA match, unique replacement, no stale payment, and idempotency. Focused Fiza approval CI (TS, Jest, Prettier/ESLint, stage build) plus Shankh CI required. Browser test: cancelled Request #17 -> Request again -> new request displayed under Needs review in Darzee; no original payment reused. No live or test payments performed by this feature.

## Database schema impact
**None.** No new tables, indexes, columns, migrations or direct customer/payment changes. Reuses the existing unique owner/idempotency constraint.

## Deferred
Custom delivery charges, global delivery addresses, and postal code validation changes are outside this checkout-only change.

## Focused CI update
The dedicated Fiza AI customer design approvals stage workflow for feature commit `c1c7049` passed the request contract regression suite, TypeScript, scoped lint and staging-configured build. The existing repository formatter subsequently committed Prettier-only changes to `FizaAiApprovalPanel.tsx` and `BusinessAIStudio.tsx`; this documentation-only follow-up requests a clean run on those formatted sources. The broader Collective integration workflow still requires independent review. No production deploy or payments.

## Idempotent retry after merchant action
The returned replacement may already have advanced from PENDING to APPROVED (or another valid state) if the business processed it before the customer's retry. Fiza now opens that server-returned replacement ID and displays its latest state instead of falsely reporting that resubmission failed. The server still uses the shared deterministic key to prevent duplicate pending requests. No checkout session is started by a retry.

## Latest focused validation
GitHub workflow **Fiza AI customer design approvals — isolated stage checks**, run 42741189428, completed successfully on feature head `8ddb3da`, including TypeScript, contract tests and stage-preview build. Its existing autoformatter subsequently committed a formatting-only change to `FizaAiApprovalPanel.tsx` as `3b338ad`. This documentation-only commit requests fresh CI on the formatted source; no runtime logic changed in the formatter commit. The broader Fiza Collective workflow has an existing repository-wide unrelated lint backlog and is reported separately.
