# Fiza offline receiving methods

## Impact
Public order and invoice tracking use the optional invoice.manual_payment_methods response. Authenticated My Orders retains its existing ownership endpoint (allowlisted stage and production API hosts). Both reuse ManualPaymentMethods, prioritize the merchant's QR/LINK/IDENTIFIER preference, preserve ordering and known legacy UPI fallback, and reject unsafe URL schemes. No gateway sessions or receipt mutations. Existing boutique_contact display uses the backend's corrected number. Review duplicate detection for opaque QR images and external amount links in QA.

## Schema
None.

## Developer references and logs
ManualPaymentMethods.receivingMethods/safeReceivingLink, MethodCard, FizaOrderTrackingPage, FizaOrderDetailsContent. DARZEE_FIZA_PAYMENT_QR_UNAVAILABLE contains no QR URL, payment identifier or tracking ID.

## Validation
Added helper regression tests. Build, Prettier, test execution and screenshots not run in connector session. Backend PR #1070 prerequisite for new public methods; test stage, production host authorization, legacy fallback, paid/part-paid orders, broken QR, mobile and desktop. Do not merge or deploy before QA.

## CI follow-up
Initial My Orders and service-image checks passed; two validation checks failed on Prettier. Applied the exact formatter corrections reported by CI to modified files. New helper test still requires explicit execution. Follow-up CI and visual QA pending.

## Focused CI follow-up
Added feature-specific, no-deployment PR checks for scoped Prettier, ESLint, TypeScript, regression tests and production bundle. Existing Web staff-work job is branch-specific and skips this feature. Visual QA and live verification still required.
