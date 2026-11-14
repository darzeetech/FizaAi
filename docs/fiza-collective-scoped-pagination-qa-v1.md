# Scoped Collective / Shop sorting — staging development follow-up

## User-reported regression (2026-10-19)
Popular scrolling works smoothly. Latest AI filter sometimes shows `No matching posts` even as HTTP 200 `/fiza/collective/feed` pages accumulate. The sample successful page contained `postKind: CATALOG_SERVICE`, excluded by AI's client-side filter. Shop Latest vs Popular returned identical ordering; Shop's separate catalog endpoint only sorted by publication time and used manual "More posts".

## Changes, contracts and impact analysis
- Follow-up to frontend PR #50. Depends on backend draft PR #451; do **not** deploy either without integration testing.
- `collectiveContentScope` maps All -> DESIGNS, AI -> AI, Brought to Life -> BROUGHT_TO_LIFE. Shop and Reviews use their own existing endpoints. Existing Popular/Latest scroll lifecycle stays intact; filter/sort changes invalidate outdated requests.
- Parent `fetchCollective` adds `contentScope`; backend #451 restricts matching rows before SQL pagination. Existing client-side gender/category/location filters remain a **secondary** filter; their full server-side search/pagination is not covered here.
- The Shop component fetches `catalog_feed?sortBy=latest|popular` with independent server pagination and an IntersectionObserver rooted in Collective's actual scroll container. Popular ranks via likes/favorites/ID; Latest via publishedAt/ID; the Shop's list uses only this backend result rather than interleaving unsorted parent-feed rows.
- All still shows up to two genuine published merchant catalog posts in a separate delayed section, so removing catalog rows from its main design pagination doesn't remove Shop visibility.
- Existing uploaded photo/video reviews, media persistency, S3 storage, backend access, payments, orders, Fiza Coins, customer-safe auth and UI layout are untouched.
- No new database tables or migrations, production env changes or deployment. Backend read-only enhancement requires manual tests and approval before merge.

## Source pointers
- `src/features/fiza-data/collectiveFeedUtils.ts` — scope mapper
- `src/pages/Fizaai/aifiza.tsx` — sort + content-scope paging and request invalidation
- `src/pages/Fizaai/Collective.tsx` — filters wired into parent, Shop sort passing
- `src/features/commerce/collective/CollectiveCatalogPosts.tsx` — server-sorted catalog pagination and observer
- Backend PR #451 — optional contentScope and catalog sortBy extensions

## Tests and results
GitHub Actions push validation checks TypeScript, focused Jest and a non-deploy CRA compilation smoke test. Frontend TypeScript and focused Jest tests passed in the first integration workflow; the full CRA build still failed on widespread pre-existing ESLint/Prettier violations, as in PR #50. The separate **compile-only** smoke job disables the ESLint plugin in GitHub Actions only, to check bundle compilation independently. **This is NOT a lint pass, production build signoff, or permission to deploy.** The existing Vercel lint failure remains a blocker for normal deployment.

Manual QA on localhost:3000 after backend #451 is available on approved staging:
1. Confirm Popular All infinite scroll is unchanged: no manual load button, no page loops or lost cards.
2. Latest All and AI/Brought filters: inspect page 0 and 1; every returned row matches scope; no catalog items in design-page API. Scroll loads more automatically when near bottom.
3. Rapid Latest/Popular and AI/Brought switching does not render stale pages, duplicates or reorder already-loaded older cards.
4. Shop Latest and Popular have different request URLs/ranking with stable paging; scrolling requests page 1, 2 etc only once when needed; switching sort resets to page 0.
5. All retains a small authentic Shop preview and review posts. Never inject demo posts.
6. Previous photo/video item-review upload/persist/reload/Spotlight remain working.
7. Frontend build SHA must match branch under test. Backend stage deploy and production must remain unchanged until approved.
