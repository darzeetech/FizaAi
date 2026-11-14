# Merchant and item reviews drawer — front-end scope

A focused follow-up stacked on PR #26 (which stacks on #25 and #23).

- PublicCommerceReviews now renders full customer review lists in a shared **right-side drawer on desktop / bottom sheet on mobile**, rather than expanding individual Shop cards vertically. Review lists preserve text, merchant replies and localhost-only sample photo/video layouts.
- Explore business cards permit their internal rating action to open the review drawer without navigating into the merchant. The card remains keyboard-operable.
- Existing merchant business detail (Lookbook) now includes an **order-only business reviews** section. Do not combine catalog item review ratings into that score.
- Existing Collective catalog posts already render item-only ratings through the same component; clicking opens the item reviews drawer.
- Real Collective comments display available `createdAt` timestamps; localhost preview comments are illustrative.
- All real review APIs come from backend draft PR #438 and are **not yet deployed**. Comments backend PR #439 is separate and undeployed. Example reviews/media remain **local-only**, never part of real aggregates.

## QA and release gates
- [ ] Windows `npx.cmd tsc --noEmit --pretty false`
- [ ] Compile: `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`
- [ ] Verify Shop product cards retain equal heights when reviews open, and drawers do not swallow cart/details clicks
- [ ] Verify Explore rating click opens reviews, while clicking card opens merchant
- [ ] Verify merchant profile review section and sample toggle on localhost
- [ ] Verify mobile bottom sheet and scroll; keyboard and close behavior
- [ ] Validate backend order-only vs catalog item-only queries in staging and customer-safe GET security
- [ ] Full repository ESLint/Prettier cleanup is still an independent merge gate

**Not included:** automatic shoppable review feed, customer review media upload/consent, merchant profile comments section, authenticated My Orders review history/write UI, notifications, or payment changes. Those require separate backend contracts. Current PR is a draft, not merged or deployed.
