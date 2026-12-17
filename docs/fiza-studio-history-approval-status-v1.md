# Design history approval status

## Impact analysis
Display authenticated approval lifecycle on saved business design roots, matching exact merchant-scoped service and image IDs. Existing status API is read-only, feature-gated, grouped by merchant, at most two merchant scans concurrently and twenty pages per merchant. No per-card reads. Incomplete or failed lookups must not imply absence of a request. Actions reopen the saved design, not a direct approval or order route. Checkout status means order placed, not delivered. No database schema, backend API, payment, price, or coin changes.

## Developer references and validation
`useStudioHistoryApprovals`, `studioHistoryApprovalStatus`, `matchingStudioApproval`, `StudioSidebar.openMainVersion`. Static diagnostic `FIZA_STUDIO_HISTORY_APPROVAL_LOOKUP_FAILED` contains no identity or private data. Owner changes invalidate results; no persistent cache. Tests cover current revision and checked-out status; CI and device validation pending. Verify paging, sign-out, merchant isolation and saved design action. Direct approval/order deep links, actual order number and delivery tracking, status filters and draft protection remain future work. No deployment.
