# Shop Latest ↔ Popular sort-switch layout jump (October 19)
User evidence: switching Shop from Latest to Popular inserts tall design-feed skeleton above independently fetched Shop cards. The cards themselves are loaded and correctly ordered, but pushed far down.

## Root cause
Parent `aifiza.tsx` unconditionally calls `setLoadingCollective(true)` on sort changes. In Shop, `collectiveScopeRef.current` is null, so the parent design-feed effect correctly skips fetching. Its loading flag stays true indefinitely. `Collective.tsx` rendered skeleton whenever that flag was true and design data was empty, even for Shop.

## Fix
- Only turn on the parent design loader when its contentScope is non-null; on Shop/Reviews sort switches it stays false.
- Render design-feed skeleton and design-only retry errors only when the current filter uses the parent design feed.
- Keep separate Shop component remount keyed to sort; server `sortBy` values, pagination, IntersectionObserver and existing Popular flow unchanged.
- Unit regression explicitly asserts Shop and Reviews never display design skeleton, while eligible design filters still do.
- Do not change backend, staging, production, S3, checkout, media, review uploads or customer auth.

## Manual QA
1. From Shop Latest with visible cards switch to Popular and back repeatedly. No tall white skeleton before Shop; cards remain directly below Shop intro and rank changes.
2. Scroll Shop to next pages for both sorts; page 1+ load only as needed, no pagination loop.
3. In All/AI/Brought, ordinary design loader remains visible on initial load and disappears after fetch. Reviews stays independent.
4. Existing comment auth, review actions, timestamps, Latest/Popular design scrolling remain intact.
