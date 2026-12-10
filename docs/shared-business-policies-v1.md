# Shared business policies — Fiza AI

## Impact
Single merchant Info profile now includes expandable customer-safe published shipping, returns, cancellation and existing invoice terms from GET public/commerce/{username}/policies (backend shankh #813). No local policy editing, no new data model or checkout changes. Empty/unpublished policies hidden, merchant switch remounts component, stale responses ignored, text rendered without HTML injection. Feature flag REACT_APP_SHARED_BUSINESS_POLICIES_ENABLED is off unless explicitly enabled. Enable only after staging backend and CORS verification. No changes to payments, social links or existing marketplace routes.

## Database
No frontend schema change. Depends on backend #813 additive settings and publication migrations.

## Validation and developer references
BusinessPolicies / publishedPolicySections and singlePortfolio Info section. Development failure log contains no merchant data. Targeted Jest tests added; build, formatting, browser QA and actual endpoint validation not executed. Verify merchant switch, unpublished/empty policies, long policy text, public no-login access, actual Fiza QA profile and checkout placement. Current main profile UI only; newer QA branches may require integration. No deployment.

## December 10 — published policies without feature flags

Reuse BusinessPolicies on the existing merchant Info view, customer-safe product/service sheet, active merchant checkout and approved AI quotation. The existing public API determines visibility; no separate environment flag or private draft fetch. Use the actual merchant username, key mounted views and guard snapshot by username to prevent cross-merchant display. Empty/unpublished fields remain hidden and text is rendered as plain React text. Do not display today's policies as a historical snapshot of a checked-out quotation. No order tracking, acceptance checkbox, payment, quote, routing or API transport changes. No database changes or new configuration.

Developer references: BusinessPolicies, publishedPolicySections, FizaCommerceItemSheet, FizaMerchantCheckout and FizaAiApprovalPanel. Existing development-only sanitized failure log retained; never log policy text or credentials. Added mocked component tests for flag-independent reading, merchant switching, unpublished and private text filtering. Source review only; Jest, Prettier, TypeScript, build and browser QA pending. Verify published/empty/unpublished policies, long text, active merchant switching, product/service, approved quotation, payment recovery and existing profile. Actual API/CORS and schema verification required before release; QA uses real production data, so no live mutations or payment tests without authorization. No deployment performed.
