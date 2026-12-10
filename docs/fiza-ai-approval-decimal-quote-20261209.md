# Exact quantities in FizaAI approved quotations — 2026-12-09

## Impact analysis

Scope: the existing customer AI Approval quotation parser and existing approved-material display, not the general Fiza cart, Studio submission, payment start, or backend tax engine. The backend (darzeetech/shankh PR #1015) signs measured quantity, unit precision, currency, net subtotal, tax and gross total. When at least one exact row is present, validate all purchased rows, including signed whole rows, match the summed net and configured product-tax total and preserve the aggregate service/tax/discount/delivery/advance checks. Reject ambiguous quantity representations, invalid units, unsupported explicit tax modes and inconsistent amounts. Display the server-frozen measured subtotal and unit, leaving the existing aggregate tax line unchanged. Earlier whole-unit-only proposals retain the previous parser and display. No additional screens, feature flags, environment variables, database schema changes or checkout endpoint changes.

## Validation

Focused regression tests added to the existing customerAiApprovalApi.test.ts suite: mixed 2.500 m and 6 buttons; authoritative rounded line amounts; malformed quantity, unit, currency, money, duplicate SKU and tax mode. CI workflow already includes this suite and TypeScript/build. Results pending. Source-only review, no deployed smoke test; initial Studio decimal material submission and customer payment readiness depend on coordinated backend and separate Fiza decimal cart changes (#111). No new browser log was added because this read-only validation already fails closed via the existing invalid quote state, and logging customer quote data would be unnecessary. Backend developer diagnostics: docs/ai-approval-decimal-material-contract-20261209.md.

## CI follow-up
Approval workflow 48444821748 passed. Collective integration workflow 48444821859 passed TypeScript and feed/media regression tests, but strict CRA build failed on three Prettier formatting violations in the changed files. Corrected the reported formatting only, retaining all validation and checkout behavior. New CI pending. No schema/config changes or deployment.
