# Fiza AI — add a saved delivery address during design approval

Date: 2026-11-04

## Impact analysis
Fiza AI Business Studio approval submission now offers **Add a new delivery address** alongside existing saved addresses for DELIVERY requests. Reuses existing authenticated stage-only `ensureMerchantCustomer` and `createDeliveryAddress` endpoints from the standard Fiza checkout, after an OTP-verified owner guard. Saving returns a merchant-scoped address ID, which is automatically selected for the requested AI design. Submission remains disabled while the new address is being entered or saved. New addresses are not embedded as arbitrary strings in the approval snapshot or allowed to override the server's courier quotation.

Only 6-digit Indian PINs are accepted for this Shiprocket/INR pilot. Fiza's profile My Addresses remains read-only; the new address will appear once loaded through its existing consumer address listing. A saved address belonging to another merchant is not reused automatically.

## Function references and developer diagnostics
- `approvalAddressPayload`: validates trimmed address fields and builds the same merchant-scoped source/metadata payload as normal checkout.
- `FizaAiApprovalPanel.saveRequestDeliveryAddress`: calls customer ensure, address creation, owner checks, and selects the saved numeric ID; displays ordinary action errors (no address or phone logging).
- `FizaAiApprovalPanel.send`: continues to use `approvalSubmission`, which only permits a positive saved deliveryAddress ID on DELIVERY.
- No new API endpoint, no direct database access, no new logs containing personally identifying information.

## Validation report
Added pure unit tests in `approvalRequestAddress.test.ts` for valid input, validation failures and trimming. Existing Fiza AI focused checkout and approval tests must be rerun, along with TypeScript and the stage-flagged build. Authenticated staging acceptance should check create -> select -> submit -> merchant verified rate -> quote acceptance; tests not yet verified green.

## Schema impact
No database tables, fields, migrations or indexes changed.

## Scoped test workflow update
The dedicated `fiza-customer-ai-approval-ci.yml` workflow now includes the new `approvalRequestAddress.test.ts` unit tests and lints the pure helper + test alongside the current approval files. Existing stage-only gates and builds remain unchanged. Fresh workflow result pending; no deploy or schema change.
