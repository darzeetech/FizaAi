# Fiza AI public scrolling and modern shared pages — 2026-11-18

## Scope and user report
Regressions after the previous public-share QA release: desktop Explore wheel and business Shop/Portfolio scrolling stopped; review "View item" sometimes fails to reach a live item; public Explore, Designer and Collective links still show legacy layouts despite the new header. This change is confined to the Fiza AI frontend. **Darzee Web and Storefront are untouched.**

## Impact analysis
1. `src/router/style.tsx` — `PublicWrapperContent` again has a **real fixed-height viewport with `overflow-y:auto`**, instead of `min-height:100dvh` with no scroll owner. This is necessary because `src/GlobalStyle/Reset.tsx` globally applies `overflow:hidden` to `html`, `body` and `#root`. Do not alter the global reset: Fiza mobile/Studio and checkout depend on it.
2. `src/pages/Fizaai/publicShare/maine.tsx` — a distinct fixed-height **public** route scroll root; public `/explore` and `/collective` do not render `PublicWrapperContent` and need their own explicit scroll area.
3. `src/pages/Fizaai/MarketplaceExplore.tsx` — opt-in `publicScrollRoot` reconciles desktop scroll reading/restore/events with the public route container. The authenticated Fiza dashboard defaults to existing behavior.
4. `src/pages/Fizaai/publicShare/design.tsx` — replaces old public Lookbook with the **same live `MarketplaceExplore`** used in Fiza. Search, filtering, business profile and current UI styling are shared. Preserves selected business during pagination and debounces search.
5. `src/pages/Fizaai/PublicBusinessProfilePage.tsx` and `src/router/index.tsx` — `/designer/:username` now renders modern `Lookbook`, which owns real business Shop/Info/Reviews, customer-safe products/services and the same item configurator as Fiza; public Explore and Designer use the existing **owner-scoped FizaCartProvider/FizaCartSurface**, no new cart persistence.
6. `src/pages/Fizaai/publicShare/CollectivePublic.tsx` and `src/pages/Fizaai/singlepublicCollective/collective.tsx` — replace old public Collective card and 500+ line old share page with the same `CollectiveCard` component from Fiza. Existing `fiza/collective/public_feed` and `collective_link_share/decode` APIs and permanent hashed IDs retained.
7. `src/features/commerce/collective/CollectiveReviewShopSheet.tsx` — when a review's linked catalog item cannot be loaded, show an actionable link to the business's **live modern public shop** rather than a dead-end error. Do not bypass existing `customerSafe` checks.
8. `src/features/commerce/collective/CollectiveVerifiedReviewViews.tsx` — if an **authorized** public review image fails to load, display a clear unavailable-media placeholder; log only the event, not the media URL. This does not silently substitute an unapproved image.

## Database and backend
**No database schema change, migrations, API contract changes or backend code changes.** No new access to order/customer data. Public reviews remain subject to existing authorized `/customer/commerce/reviews/media/:id` and merchant catalog customer-safe APIs.

## Developer-function references and logs
- `PublicWrapperContent` and `PublicShareLayout` own scroll bounds; modern `MarketplaceExplore.findDesktopScrollRoot/readDesktopScrollTop` and its scroll listener use the public container only for public pages.
- `ExplorePage.fetchPortfolios`, `MarketplaceExplore.openBusiness/closeBusiness` preserve public discovery/selection.
- `PublicBusinessProfilePage` delegates public `/designer` to `Lookbook.fetchByUsername/openCommerceItem`.
- `CollectivePublic.loadPage` deduplicates public feed pagination; `SinglePublicCollectivePost` validates old permanent share IDs.
- `CollectiveReviewShopSheet` reuses customer-safe merchant / product / service lookups.
- `CollectiveVerifiedReviewCard` logs **`FIZA_PUBLIC_REVIEW_MEDIA_UNAVAILABLE`**, and `SinglePublicCollectivePost` logs **`FIZA_PUBLIC_COLLECTIVE_POST_READY`**. No raw media URLs, phone numbers, JWTs, prompts, checkout data, S3 paths or PII in new logs.

## Build and validation
- New frontend feature branch created from `main`, safely fast-forwarded to the last approved QA source commit `89999af5` before changes; preserves WhatsApp-only signup, existing social feeds, notifications and coin wallet.
- Static source inspection identified the two independent scroll owners and shared modern business/Collective components. Confirmed that the old `/designer` implementation only changed its header, not its underlying layout, causing visible legacy design.
- Vercel build/preview validation is tracked separately. **No real browser scroll, checkout, OTP send or approved-review-media HTTP test has been performed yet.** Build READY does not equal browser QA PASS.
- The review media image and merchant item availability remain subject to the live backend response; errors are not assumed fixed by presentation changes.

## Browser QA acceptance tests
1. On desktop incognito, wheel/trackpad scroll `/` Explore, `/explore` public discovery, then open a business and scroll Shop, Products, Services, Portfolio, Info and Reviews; also test scrolling after changing filters, searching and returning to the business list.
2. On mobile, swipe public Explore, public Collective and business details without drawer surprises; check fixed header and no double wheel locks.
3. Open `/designer/diamondjewellery` directly; the business card, Shop and item options use the current Fiza design; clicking View item opens in-place item configuration, not an image or error page. Verify real product+service with actual public commerce data.
4. Open `/reviews/9`; View options loads the catalog or shows a safe fallback to the business; public media either loads or reports unavailable, never exposes private assets.
5. Open an existing `/collective/:hashedId` permalink; verify original media and current arrows, click into details; test permanent link share and public feed pagination.
6. Verify WhatsApp-only sign-in returns to the same share URL; user cart remains owner-scoped. Check existing Studio, notifications, Favorites, coins, checkout, FCM push regressions.
7. Confirm Darzee Web SMS/WhatsApp behavior and Storefront routes are unchanged.

## Release control
QA-only Vercel preview, then assign `qa.fizaai.com` after READY and alias verification. Keep previous verified deployment `dpl_DPzLbeWa566Bhh6uWfbStnrR7QFa` available for rollback. Draft PR; do not merge to `main` or promote production until user browser acceptance.
