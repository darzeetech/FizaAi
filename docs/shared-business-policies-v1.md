# Shared business policies — Fiza AI

## Impact
Single merchant Info profile now includes expandable customer-safe published shipping, returns, cancellation and existing invoice terms from GET public/commerce/{username}/policies (backend shankh #813). No local policy editing, no new data model or checkout changes. Empty/unpublished policies hidden, merchant switch remounts component, stale responses ignored, text rendered without HTML injection. Feature flag REACT_APP_SHARED_BUSINESS_POLICIES_ENABLED is off unless explicitly enabled. Enable only after staging backend and CORS verification. No changes to payments, social links or existing marketplace routes.

## Database
No frontend schema change. Depends on backend #813 additive settings and publication migrations.

## Validation and developer references
BusinessPolicies / publishedPolicySections and singlePortfolio Info section. Development failure log contains no merchant data. Targeted Jest tests added; build, formatting, browser QA and actual endpoint validation not executed. Verify merchant switch, unpublished/empty policies, long policy text, public no-login access, actual Fiza QA profile and checkout placement. Current main profile UI only; newer QA branches may require integration. No deployment.
