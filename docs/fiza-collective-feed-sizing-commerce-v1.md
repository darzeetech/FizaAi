# Collective feed sizing and business-design commerce cleanup

## Changes
- Balance feed proportions: AI / Brought to Life desktop image area grows slightly (up to 680px), while merchant catalog posts in All shrink (up to 510px). Keep Shop marketplace grid unchanged. Full outfit media remains contained without cropping.
- Remove the duplicated expanded design recipe and merchant action buttons from beneath business-created AI posts. The feed shows a compact merchant/service association link into the existing details drawer, which retains saved choices, View Business, business configuration actions and WhatsApp where available.
- Preserve current protected business design routing, item details, cart, and payment flows.

## Backend-safe information rules
- Never infer a public merchant price from a private saved design recipe, outfit name, or unrelated catalog service.
- Only add a public price and item rating after verifying stable merchant + service/product catalog identity and fetching that exact offering from the public customer-safe catalog and item review API.
- Business-wide order review scores must not be passed off as ratings for unique AI creations. If the catalog link or price is unverified, the feed says View options instead.
- This branch does not implement an additional catalog identity resolver or media review publication pipeline.

## QA before merge
- Build on Windows: `npx.cmd tsc --noEmit --pretty false`, then `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`.
- Visually check All: AI and Brought to Life images slightly larger; catalog posts smaller; creator, title and social actions remain visible at common desktop/mobile sizes.
- Check merchant-linked AI post opens details drawer and the existing review/customize flow. Ensure no duplicate bottom actions on feed.
- Confirm both Shop card grid and item details/cart still work, and no made-up prices/ratings appear.
- Regular repo ESLint problems remain a separate CI gate.

**Draft work only; not yet locally built or browser-tested.**
