# Collective feed — consistent sizing correction

## Root cause
The AI / Brought to Life post was capped at 760px, while `CollectiveCatalogPosts` in **All** allowed 1060px. Both supplied unrelated media height rules; a missing catalog photo still consumed the full media height. Changes to the previous height values alone could not produce visually consistent cards.

## Implementation
A single `collectiveFeedSizing.ts` source defines reusable literal Tailwind classes:
- **Shared outer width**: 760px maximum on desktop for AI, Brought to Life and merchant catalog posts inside All.
- **AI / Brought to Life media**: capped at `min(52dvh, 440px)` on mobile, `min(62dvh, 540px)` on desktop. Keeps the original content fully visible using `object-contain`.
- **Catalog posts inside All**: capped at `min(46dvh, 380px)` on mobile, `min(54dvh, 460px)` on desktop.
- **Missing photos**: reserve only `min(25dvh, 200px)` on mobile or 240px on desktop, avoiding a large empty grey card.
- Image elements fill their bounded media containers, rather than using auto height or aspect-ratio placeholders which compete with the container height.
- **Collective Shop** keeps its existing compact marketplace grid and 4:5 product images. This change does not modify item details, cart, prices, ratings or checkout.

## Visual QA before merge
1. Desktop 1440×900: compare the *outer edges* of an AI/Brought to Life card and a merchant catalog post in All. Width should be identical, with the design image intentionally a little taller.
2. Laptop 1366×768: title, social footer, and merchant options remain below media; no overflow or stretched images.
3. Mobile 390×844 and 360×740: creator/name/social footer comfortably visible; full clothing image remains contained, not cut off.
4. Preview a catalog item without a photo (e.g., Kurta Pajama): placeholder is noticeably shorter than a normal image card.
5. Collective Shop: still a compact responsive grid; no change to product media aspect ratio.
6. Tapping media opens the existing details drawer/bottom sheet; likes, comment sheet and merchant actions still operate.
7. Windows: `npx.cmd tsc --noEmit --pretty false`, then `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`. Browser QA must follow; no local build result is claimed here.

Do not merge/deploy until QA passes. Repository-wide Prettier/ESLint backlog remains a separate release gate.
