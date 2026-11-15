# Unified Fiza AI Saved Hub — QA v1

## Scope and earlier approved design direction
- Replace the broken two-tab Favorites view with one cohesive **Saved** hub: **All | Designs | Shop Items | Reviews | Businesses**.
- Small saved-image cards (2 columns on mobile, 3–5 on desktop), a true desktop/mobile swipe gallery, responsive business cards and clear empty/loading/error states.
- Preserve existing published-image/CDN fallbacks, first-six image batch reveal, prewarming, navigation and saved scroll-position behavior.
- Design cards open the image gallery; catalog Shop Items open their real, username-scoped public product/service details and existing Darzee commerce sheet; businesses open their normal Explore profile; verified reviews open their existing review page.

## Impact analysis / behavior
- New `SavedHub.tsx` is the only active Favorites screen; legacy `faviourites.tsx` is left intact during QA for simple rollback.
- Five distinct saved content types are presented without pretending their backend IDs are interchangeable.
- Collective and catalog save/un-save requests dispatch `fiza:favorites-changed` only when the server confirms the change; Explore business favorites do the same. `aifiza` refreshes user-specific saved feed data on these events.
- Saved Collective feed reads use account-scoped zero-TTL in-flight deduplication, response revision checks and explicit refresh. The API uses `isLastPage`; the old `lastPage`-only check could incorrectly request nonexistent pages.
- Business favorites use authenticated `portfolio/fav-list` pages of 24, without the former first-50 cutoff. Saved categories preserve their scroll positions. Designs and catalog posts have bounded progressive page checks to prevent false empty states.
- Removal has optimistic feedback with rollback on API failure. No new snackbars.
- Reviews are displayed separately, with a small preview in All. No fake review-as-post IDs.
- **Important:** Shop Items means catalog products/services that were actually published as Collective posts and saved via the existing post favorite endpoint. Standalone store catalog listings do **not** yet have a dedicated backend save endpoint; that is a separately scoped follow-up, not faked local storage.

## API, privacy and developer function notes
- `SavedHub.loadBusinesses`: GET `portfolio/fav-list`, logs `FIZA_SAVED_BUSINESSES_PAGE` / `FIZA_SAVED_BUSINESSES_ERROR` with page/count only.
- `aifiza.fetchFavourites`: GET `fiza/collective/fav_list`, logs `FIZA_SAVED_FEED_PAGE` / `FIZA_SAVED_FEED_UNAVAILABLE` / `FIZA_SAVED_FEED_ERROR` without user details.
- `SavedCatalogItemSheet`: uses username-scoped public commerce API and the existing customer-safe PDP, never private merchant endpoints. Logs `FIZA_SAVED_CATALOG_OPEN` / `FIZA_SAVED_CATALOG_UNAVAILABLE` with item type only.
- `savedContent.partitionSavedPosts` and `savedContent.shouldAutoPageSaved`: pure typed classification/pagination guards. No private design payload parsed.
- `CollectiveCatalogPosts.toggle`, `CollectiveCard.syncFavoriteState`, `Lookbook.toggleBusinessFavorite`: confirmed favorite event sync.
- Do not log phone numbers, access tokens, customer images or design prompts.

## Validation and reporting
- New Jest tests: five-category order, catalog-versus-design classification, duplicate item suppression, partial saved search, bounded pagination, `isLastPage` compatibility.
- Pending: isolated Darzee Vercel TypeScript/Jest/CRA build and mobile/desktop browser QA for all five tabs, gallery, save/unsave, state synchronization, business pagination, review routing, item options and multiple accounts.
- The upstream GitHub Actions runner blocker #89 is separate. This feature stays in draft QA, not production.

## Database/schema impact
**No schema changes.** No migration, new tables/columns or new backend API in this phase. Dedicated per-user favorites for standalone catalog products/services would require its own reviewed backend contract and schema impact analysis.

## Release
Frontend feature branch created from `main` and stacked against currently unmerged PR #90 for QA. No production merge or configuration changes.

## Follow-up QA hardening (November 15, 2026)
- Unified nav labels now say Saved while internal `Favorites` route keys stay compatible with existing navigation and return state.
- All incrementally searches further saved-feed pages (bounded at eight total pages) until its Designs and Shop Items groups each have up to four loaded entries; without this the All tab could incorrectly show an empty Shop section despite saved posts on later pages.
- The Reviews group retains its empty state even when there are no saved verified reviews.
- Failed CDN and fallback images now show a No image placeholder rather than an infinite loader; developer log: `FIZA_SAVED_IMAGE_UNAVAILABLE` (no customer metadata).
- On authenticated account changes, cached Saved feed data, pagination, tab and scroll state are cleared before the next user-specific read. Developer log: `FIZA_SAVED_ACCOUNT_RESET` (no identifiers); SavedHub remounts per verified account to clear business/review data.
- Tests updated for the All-tab pagination threshold and bounded page limit. **Execution remains pending** because GitHub Actions did not start a runner and the Vercel check reported team-access failure; do not treat infrastructure checks as test outcomes.
- **Schema impact:** none; no new API endpoints, tables, columns, migrations or backend changes.
