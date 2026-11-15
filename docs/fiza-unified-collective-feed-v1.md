# Unified Collective feed pass — October 2026

Scope: Align AI, Brought to Life and merchant catalog posts into a single media-first social-feed rhythm. `Collective → Shop` remains a compact marketplace grid.

## Changed
- `CollectiveCard` uses a centered, single-column media-first design on desktop instead of the AI/Darzee-specific right information panel. Desktop post media opens the same shared detail content as mobile.
- Mobile media is constrained relative to viewport, with creator/title/social actions presented below, minimizing forced scrolling. Original aspect ratio and `object-contain` handling preserve full garments/images.
- Business WhatsApp and View Business actions stay in the details sheet rather than the primary post face.
- The detail sheet appears as a mobile bottom sheet or desktop right drawer, reusing the existing business/design routing instead of introducing another path.
- Shop retains compact product/service grid; All uses large merchant social-feed posts (from parent PR #29).
- `Check for new posts` now lives in normal document flow instead of a zero-height sticky overlay that overlaps card imagery.
- Comments use real available `item.commentsCount`, otherwise display an action label; do not invent zero or sample counts from page length. Backend comment count aggregation is still pending.

## Known limits
- Front-end branch not yet locally compiled or browser-tested. Do not merge or deploy.
- The shared card uses existing images and metadata; no production review media posting, business profile filters or payment writes added.
- Some older desktop information markup is temporarily hidden, retained to preserve existing behavior and reduce risky deletion in this launch-focused pass; after visual QA it can be safely removed with a smaller cleanup.
- All/Shop switching still follows the current rendering order, not a fully interleaved algorithm. Verify grouping and scroll when the published feed has many posts.
- Actual comment counts for all post types require backend indexed aggregates. Absence is shown as `Comments`, not fake 0.
- Existing repo-wide ESLint/Prettier backlog still fails default lint CI. Temporary local lint-plugin disable does not certify production lint.

## Visual QA
1. Mobile viewport 390×844 and 360×740: creator, full image, item name, social actions visible with minimal scrolling; device safe areas and bottom nav unobstructed.
2. Desktop: centered media-first cards for AI/Brought to Life/merchant product posts; no giant secondary sidebar, click image opens right details drawer.
3. Brought to Life: View Business/WhatsApp work from details; business-specific design actions remain correctly scoped.
4. All vs Shop: social cards in All, compact grid in Shop, no duplicate merchant previews or incorrect catalog payment writes.
5. Post refresh pill does not cover images or filters.
6. Comments open on AI, Brought to Life and published catalog posts; no fake count claims.
7. Windows: `npx.cmd tsc --noEmit --pretty false`, then `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`. Restore environment after test.
