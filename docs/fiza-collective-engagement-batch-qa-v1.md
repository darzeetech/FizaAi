# Phase 2A Fiza QA — Collective engagement batches

## Impact analysis
- The existing shared `VerifiedReviewEngagementActions` component previously ran one GET per mounted review in Collective cards and Spotlight, including duplicate instances of the same review.
- `reviewEngagementBatch.readReviewEngagement` coalesces review components mounting together into **one GET for up to 20 distinct review IDs**. It reuses a 45-second, viewer-scoped status cache and an in-flight deduplication map. Reviews remain visible before counts arrive. Existing per-review GET is fallback only when batch is unavailable or omits that review; missing counts are not silently represented as zeros.
- Liking/saving and commenting retain authenticated, per-review server actions. Successful mutation responses update the shared status cache; closing comments forces a refresh. Auth changes invalidate viewer-specific values.
- Backend dependency: `GET /public/collective/reviews/engagement?ids=1,2` in backend PR #563; no private/unapproved review leakage.

## Developer function comments and logs
- `reviewEngagementBatch.readReviewEngagement`, `flush`, `rememberReviewEngagement`, `invalidateReviewEngagement`: bounded queue, fallback, invalidation, viewer-state scope. No JWT, profile, review contents or media in logs.
- `VerifiedReviewEngagementActions.updateFromServer`: uses shared loader; existing `fiza:review-engagement` event synchronizes Spotlight and feed cards, preserving count updates after like/favorite/comment.
- `reviewEngagementBatch.test.ts`: coalescing, cache reuse, missing/hidden fallback, mutation update.

## Database/schema impact
**No schema changes in frontend or backend.** No migrations.

## Validation
Run scoped Prettier, TypeScript, Jest (existing engagement + new batching) and QA build. Compare browser Network requests for 8 verified reviews: one batch request rather than eight separate reads. Test signed-in and anonymous likes/favorites, comments open/close, Spotlight reuse, and deep-link fallback. No production release.
