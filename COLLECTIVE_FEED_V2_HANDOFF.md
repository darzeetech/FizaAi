# Collective feed refresh, search and publication handoff

Scope: isolated frontend branch `experiment/fiza-business-ai-studio-v1`, Draft PR #7; no backend write, payment, POS, prod API testing or prod deployment.

## Implemented frontend changes
- **Latest by Fiza feed ID**, descending, is the default. **Popular** retains existing `likeCount DESC` sorting. Sorting is requested from the API **before pagination** rather than sorting the first loaded page on the phone. `id DESC` is an approximation of creation freshness only; it is **not** a verified publication timestamp. A previously generated design published later may have an old ID, so true newest-*published* ranking is a backend requirement.
- Changing sort resets the list. Pull-to-refresh or a refresh button re-reads page zero, and navigating back to Collective revalidates when data is stale. The feed has 10 items per API page, merges by stable numeric ID to avoid duplicates, guards overlapping page requests and ignores responses superseded by a newer refresh or sort.
- A near-bottom IntersectionObserver triggers pagination once for each acknowledged page instead of repeated scroll-event fan-out. Searching within loaded posts may explicitly load more pages. **The search results cover only downloaded public posts** and say so; there is NO claim to search the global archive.
- Expanded search, Latest/Popular and category tabs scroll away. A compact search/filter strip shows on upward scroll and hides when scrolling downward. Opening search uses a dedicated full-screen search view, preserving the feed rather than rerouting to a separate page.
- Collective images appear independently when ready, rather than waiting for the first three images as a batch. Only the first card requests eager loading, later images use lazy loading and near-viewport mounting with a shorter observer margin. An image error shows a fallback instead of an eternal spinner.
- At most once a minute while the feed is active, refresh at the top. When scrolled deep in the feed, **never silently reorder posts**: show a 'Check for new posts' action when the user scrolls upward. This is not a claim that new posts were confirmed to exist.
- Studio's successful `mark_as_collective` / `remove_from_collective` calls trigger a feed refresh, and the UI avoids claiming immediate public discoverability. A visible Fiza creation version ID helps correlate backend and frontend records.
- The optional AI, Brought to Life, Shop tabs remain distinct: AI design publication does **not** automatically create an approved merchant Shop listing. For You personalization / nearby ranking are NOT faked.

## Blocking publication visibility diagnosis
User has a Business AI Studio-generated Fiza image whose Studio displays 'Remove from Collective', but the image is missing in Collective for both creator and another account after manually inspecting the feed. This is **unresolved**; an accepted PUT only verifies the mutation response, not that the public feed returns the record.

Subha/backend owner: on staging, with the **specific numeric imageVersionId** from the Studio creation reference, check:
1. The `PUT fiza/collective/mark_as_collective?imageVersionId=<ID>` success payload and persisted publication flag/time. Are AI Business Studio version records allowed to be globally visible under the same predicate as ordinary Fiza creations?
2. From the same staging environment, verify the version belongs to the correct Fiza user; whether the publication record, image record, associated parent/origin, and media asset are eligible for `GET fiza/collective/feed`.
3. Test the public feed with the creator and a different Fiza user. Does the numeric version ID appear in responses? If not, diagnose database-level filters, account privacy/moderation, `platForm`, `data.businessStudio`, visibility flags, cached aggregate sources, or incorrect publication predicate. **Do not assume the frontend is responsible**.
4. If the ID is returned, inspect image URL and public metadata serialization, offset pagination, active filters and API sort semantics. Confirm which feed `id` maps to the imageVersionId.
5. If posting is asynchronous, return an explicit `PENDING` state and eventual completion; don't use a success banner until feed discoverability is established. Feed search by ID or a publication-status read API would aid support.
6. No production auth tests and no merchant Bearer tokens in browser. Stage-only read-only investigation unless backend change explicitly approved.

## Backend contracts needed for future full experience
- **Publication order:** public post `publishedAt` timestamp and stable keyset cursor (`publishedAt`, post ID), including delayed publication of previously generated images. Distinguish `createdAt` from `publishedAt`. `sortBy=id` cannot promise that.
- **Search:** indexed public posts/services/merchant identifiers over the entire dataset, not just downloaded pages; debounced query, category/type, relevance, location and pagination. Never search private prompts, buyer measurements, private uploaded references or merchant secrets.
- **For You:** server-side ranking over indexed candidates with freshness, age-/exposure-adjusted likes, favorites and genuine recorded engagement. Do not manufacture metrics. Optional nearby boosts require accurate merchant coordinates and an explicit location choice; exclude fake radius/distance estimates. Mix category and source diversity where data supports it.
- **Thumbnails:** correctly resized CDN image variants (`thumb`, `display`, `full`) and immutable cache keys, so Collective does not fetch full-resolution generation images for offscreen cards.
- **Cursor pagination:** stable pagination under newly created/published posts and sort changes, dedup keys, explicit `hasNext` and cursor. Until then, frontend retains page-index pagination with local deduplication.

## Local QA (not yet independently run for these changes)
```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand collectiveFeedUtils collectiveDesignSafety businessStudioCreation studioDiscovery
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Phone:
- Collective opens with Latest; Popular makes a fresh API request and resets pagination.
- With All and AI, scroll through 2+ pages; no duplicate IDs or repeated large image batches; cards reveal as each image loads and show a missing-image fallback.
- Expanded search scrolls away; compact Search/Filters return on upward scroll; full-screen search preserves feed position and searches **loaded posts only**; use Load more posts to search.
- Pull refresh after posting; ensure there is no feed jump while browsing older content. Check the 'Check for new posts' reminder only after waiting; it must not claim an actual count.
- With creation reference #ID, verify direct backend feed inclusion separately and cross-account. If the post still never arrives from backend, this phase remains blocked pending backend diagnosis.
- No production API, authentication, backend, payment or POS changes. Keep PR #7 draft and unmerged pending QA and publication parity.


## Verified code findings from shankh/canary_v1
Read-only GitHub review (2026-10-12), **not a staging runtime/DB verification**:
- `CollectiveController` maps `PUT /fiza/collective/mark_as_collective` to `CollectiveToFeedServiceImpl.addCollectiveToFeed`. This service saves a `CollectiveAndPortfolioFeed` row with `originId=imageVersion.id`, `platForm=FIZA`, image URL and image data, then marks `ImageVersion.isAddedToCollective=true`. These handlers are already present in the `canary_v1` branch. Fiza PR #7 unmerged does not prevent these existing staging calls; backend draft PR #423 only addresses **automated merchant catalog product/service posts**, not Business Studio AI images. Actual staging deployment/records still need checking.
- **Feed sorting bug:** `CollectiveToFeedServiceImpl.getFeed` currently hardcodes `likeCount DESC`, `favCount`, then `createdAt DESC`, ignoring client `primarySortBy`. There is also a second in-memory favorites-first sort within each page. The frontend Latest `sortBy=id&sortDir=DESC` **cannot be called globally latest yet**. Backend needs an allowlisted newest-published sort, ideally keyed by `publishedAt` and stable feed ID, with server-side pagination.
- **Missing Collective design recipe:** `CollectiveAndPortfolioFeed` stores `data`, but `FeedElements` DTO **does not have a `data` field**, and `parseDto` does not map it. Fiza `CollectiveCard.parseBusinessStudioCreation(item)` needs `item.data.businessStudio` to show **Review design with this business** and **Customize this design** across accounts. A feed image can appear without its public-safe recipe; never simply expose raw generation `data` without privacy review because it may include prompts/special instructions. Return a narrowly allowed public businessStudio recipe or separately validated safe fields.
- **Legacy metadata parsing:** `addCollectiveToFeed` expects `aboutYou.gender`, `selectedOutfit`, `topColor` and `bottomColor` in the image-generation `data`. Missing fields are swallowed by an empty catch; resulting feed rows may have blank `dressName` and `gender`. Business AI Studio data may use a different structure. Backend should derive safe display names from public `businessStudio.serviceName` when present, and handle blank gender safely.
- For a specific missing image reference `imageVersionId`, **check the feed table by `origin_id = imageVersionId`, not by feed row `id`**. A saved ImageVersion flag and a valid feed element are different records. Verify stage DB, current deployment, public feed and actual stored image URL before claiming a specific cause.
- Historical PRs #285 and #290 for old Collective were already merged into `dev`; their APIs also appear in `canary_v1`. No production or staging merge/deploy is implied or authorized by this note.

Backend review priorities: (1) verify current stage `origin_id` and deployed handler; (2) fix global publication-time sorting; (3) expose validated public-safe design recipe in feed DTO without private text; (4) add staging tests for publication, cross-account visibility, pagination and existing legacy designs. Work in an isolated review branch only with explicit approval.
