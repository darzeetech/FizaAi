# Studio service media and price display

## Impact analysis
Discovery cards recognize merchant service and associated public piece image fields. Preview prefers fetched service detail images over sparse search records. Missing or failed images retain a placeholder. Unverified prices display Price on request; no monetary calculations or currency conversions change. No backend API, database schema, payment or stock changes.

## Developer references and validation
`BusinessDiscovery.serviceImage`, `ServicePreviewPhoto`, `startingPrice`. Inspect public service search/detail response image fields and merchant currency in browser Network; no new sensitive logs. Source review only, CI and browser verification pending. Verify search card, detail-only image, missing image, failed image and currency unavailable. Backend sparse search projections remain to be verified. No deployment.
