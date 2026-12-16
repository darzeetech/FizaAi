# Fiza Explore business return and system Back — PERF-07A/B

## Impact analysis
- Repository Darzee-Fizaai, base main. Separate the opened merchant identity (existing username storage) from explicit Explore search. Directory requests and pagination use the user's actual search; opening/closing a profile does not replace the directory with a username query. Existing persisted merchant is resolved separately by exact username match without replacing directory data. Late initial/page responses cannot overwrite a newer search; keep the selected detail during directory refresh.
- Reuse existing MarketplaceExplore scroll anchor. Both Back actions use the existing close-state path, including return to Favorites/Collective. Restore mobile scroll container or desktop/public scroll root once; highlight the previously tapped business with a purple outline for two seconds, only if still present. Do not reinsert removed/filtered cards or create a new directory request just to restore position. Existing pagination may continue normally on return. If a card is absent, retain best available saved scroll position.
- Add one same-document browser history marker when business detail opens; repeated selection/swipe does not push duplicate entries. Preserve existing Profile marker and router state; closing Profile should not also close the business. Explicit tab/search exit clears the current marker without initiating unrelated navigation. Public Explore shares the same detail-close behavior. Root browser Back remains native. No global history trap or general overlay/checkout/AI back-handler rewrite.
- Existing same-URL history approach is consistent with Profile. Browser Forward restoration, direct shared /designer/:username navigation, nested cart/item/payment overlays and multi-step navigation across tabs are not redesigned here; test their interaction before release. A direct saved merchant is resolved only from an exact matching directory response, bounded to one 24-row search; if unavailable it returns to Explore, not a different business.
- No backend/API contract changes, database schema/migrations, data writes, dependencies, checkout or payment changes. No changes to directory eligibility, business review ratings, Fiza AI generation, push notification or image delivery. UI cleanup (technical text/chat overlap) deferred.

## Developer references and diagnostics
- aifiza.tsx: setBusinessOpenState, fetchPortfolios, handleLoadMorePortfolios, saved merchant restoration effect, openBusinessFromSection.
- exploreDirectoryRequest.ts: exploreDirectoryUrl; businessBackNavigation.ts: markBusinessHistory, clearBusinessHistory, businessBackTarget, useBusinessBackNavigation.
- MarketplaceExplore.tsx: openBusiness, closeBusinessState, scroll restoration layout effect and two-second highlight; publicShare/design.tsx: preserve explicit directory query and clear marker on close.
- Existing FIZA_EXPLORE_FILTER_PAGE diagnostics remain. No raw search strings, usernames or session information added to logs. For browser debugging inspect history marker and scroll owner using DevTools.

## Validation
- Added unit tests for directory request separation, page query consistency, duplicate history prevention, retained Profile state, single Back event and local fallback. Existing directory paging/filter tests included in dedicated no-deploy CI, with scoped Prettier, TypeScript and build.
- CI pending at commit creation. No device screenshot or live performance result claimed. Required Android Chrome and installed PWA QA: open card on a later page; system and visible Back; highlight expires; search/gender/location/rating filters and scroll preserved; rapid Back; repeated merchant open; swipe; Profile overlay then Back; Favorites/Collective origins; public Explore; direct/reload behavior; desktop and iOS browser; checkout and AI smoke checks.
- Rollback: revert this feature commit; no migration or configuration rollback.

## Darzee-owned repository port
- Ported from Nitish0604/Darzee-Fizaai #121 onto darzeetech/FizaAi main c741b95; all touched base files match exactly. Original CI passed 12/12 tests and all ten workflows; target repository CI and device QA pending. Existing Darzee checkout/environment changes preserved.
