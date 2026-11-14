# Fiza Phase 3 — Studio Version History paging and grouped children

## Impact analysis
Previously opening Version History fetched up to 100 parent versions and sent one HTTP request per parent with children. It now loads **24 parent designs initially**, renders them immediately, and reads children in one owner-scoped batch per up to 25 parents. The existing authenticated `fetch_by_parent` API remains the fallback if the new backend `fetch_by_parents` from PR #571 is unavailable. A visible **Load older designs** control loads successive parent pages of 24 and their children. This avoids a hidden 100-parent load and preserves user navigation to older versions.

## Function comments, logs and developer review
- `studioVersionChildrenBatch.loadStudioChildHistory`: chunking, dedupe, parent/user ID checks, and bounded fallback.
- `aifiza.loadVersionChildren`: existing user-scoped cache keys and backend URL builder; `loadOlderHistoryVersions`: explicit pagination, parent cards first then children, non-sensitive `FIZA_STUDIO_HISTORY_MORE_FAILED` diagnostics.
- `StudioSidebar`: explicit paging button with disabled loading state.
- `studioVersionChildrenBatch.test.ts`: 100 parents/4 batches, fallback, cross-owner child suppression and no-child zero requests.

## Schema impact
**No schema changes/migrations.** Backend owner-scoped window query uses existing image_version IDs and parent relations.

## Validation
Backend Java tests, frontend Prettier for new helper/test, TypeScript, Jest, isolated build, then staging user-owned parent/child parity. Manually test older pages, design counts, subversion selection, account switch and history refresh after generation. Keep production unchanged.
