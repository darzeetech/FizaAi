# FizaAI production-data QA — December 7, 2026

## Impact
Created from main, fast-forwarded to PR #104 (includes QA #103), and reconciled #105 published business policies into the current Info view. No tester or merchant allowlist. Nitish: set REACT_APP_BASE_API_URL=https://backend.darzeeapp.com/ for the QA build. Preserve existing QA feature flags; enable supported AI approvals, real reviews and review media after verifying production endpoints. The December 10 policy integration removes the policy flag; verify the published read endpoint before release. Genuine staging API uses test keys; production API accepts live merchant keys independent of frontend hostname. Invalid origins fail closed. Do not point a stage-profile backend at the live DB.

## Developer references
commerceEnvironment and commercePaymentKeyAllowed select configured HTTPS API and mode; customerCheckoutRequest, assertPaymentInitializationMatchesQuote and payMerchantCheckout preserve quote, provider reference, ownership and recovery. customerAiApprovalApi and customerReviewsApi allow production and retain verified purchaser and media validation. BusinessPolicies reads only published text. Existing sanitized diagnostics retained. Tracking-link FizaTrackingReviewDemo remains preview-only; actual review publishing and coin credit from tracking links are not implemented here.

## Database and validation
No DB schema changes, backend modifications, secrets or deployments. Regression tests added/updated; full Jest, Prettier, TypeScript, build and browser tests pending. Verify production CORS, OTP, catalog prices, checkout, cancellations, recovery, AI approvals, reviews, coins, policies, and tracking links before QA handoff. Live transactions affect real orders, stock and payments.
