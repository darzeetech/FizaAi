# Consolidated Fiza UX review: feedback 1–6

Read all numbered requests with accompanying screenshots as one specification.

## Implemented in this branch (unverified)
- Collective All: full-width social/feed styling for merchant catalog posts, with at most two preview catalog items. Do not insert Shop's entire four-column grid above AI/Brought to Life posts.
- Shop: retain compact four-column desktop marketplace grid.
- Merchant business profile: dedicated Reviews tab, with separate order-only business reviews and a persistent review/rating entry in the left business pane.

## Pending — NOT completed by this branch
- Proper social-feed interleaving and automatic consented shoppable customer-photo/video review posts need actual review media and publication backend.
- Replace Lookbook business navigation arrows with compact searchable merchant switcher; rework controls and sticky Check for new posts overlap.
- Comment count must come from persisted post-level aggregate including replies, not loaded page size. Update after confirmed post.
- Business catalog filters: product/service → category → dependent tags (from merchant metadata), moved into left sidebar on desktop and sheet on mobile. Remove legacy outfit filters from merchant Shop only, preserve portfolio/work behavior if still needed.
- Explore customer-safe review avatars/names and time, merchant badge server-derived, optional quick buy only when variants and measurements permit.
- Item reviews on product details; merchant rating always visible irrespective of selected Reviews tab.
- My Orders review history/write/edit, consent handling, and storefront/tracking reuse need backend/API verification.

## Verification
New branch not compiled/browser-tested. On Windows run TypeScript noEmit and local CRA build with temporary lint-plugin disable; regular CI lint failures remain unresolved. Backend PRs #438 and #439 undeployed. No merge.
