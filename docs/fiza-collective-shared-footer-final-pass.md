# Collective social feed: final shared-footer alignment

## Problem fixed

The user screenshots showed `View details` squeezed onto the same line as `Preview comments`, Share, Heart, and the blue Favorite star on merchant catalog posts, while AI/Brought to Life posts used a different bottom bar. Previous CSS sizing work fixed card width but could not fix the duplicated footer layouts.

## Implementation

- Added **CollectivePostFooter** and **CollectivePostSocialActions** as reusable UI for the **Collective All** feed. AI, Brought to Life and merchant catalog posts now use the same title/author row and social controls.
- Social controls use one size, alignment, order and keyboard-focus style: **Comments, WhatsApp Share, Like (heart), Favorite (blue star)**. The blue star is a Favorite, **not a review rating**.
- The merchant catalog post no longer has its separate merchant header above the image in **All**. Merchant name/identity now appears below the media as with AI posts.
- Merchant catalog **price + View item** sit in their own full-width commerce strip below the social row. Business-created AI designs show **Created with @business · service → View options** there. Designs without verified shop association have no fake price/rating.
- Catalog media, AI media, outer card sizing and the compact **Collective Shop** product grid remain as previously approved.
- The catalog Shop grid retains its compact layout and social actions. Neither Shop nor All shows a repeated `Preview sample rating` development toggle inside the feed; sample photo/video reviews can still be previewed from the item details sheet on localhost.
- Local merchant preview posts without permanent Collective IDs remain unable to write Like, Favorite or Share. Comments open read-only samples on localhost. Real post comment counts are shown only when the API returns them, including an actual zero.
- All existing post-specific share, comments, favorite, like, design details, item configuration, cart and checkout handlers are reused without introducing a second commerce path.

## Visual and functional QA before merge

1. Collective → All (desktop): compare an AI creation, Brought to Life design and merchant catalog post. The image, title, author and four social controls should align consistently; View item/View options must sit **below** the social row.
2. Collective → All (mobile 360×740 and 390×844): no horizontal overflow; social actions can use their own compact row; full outfit media is uncropped; business price/action strip remains usable.
3. Collective → Shop: retains marketplace grid; social actions show icon order/size consistency, and item click opens original merchant details.
4. Published posts: comment count from backend when available; Like/Favorite/Share are still backed by the existing post ID. Unpublished preview posts cannot write social engagement.
5. Localhost mock reviews are not shown as if they were actual item ratings in feed cards; open Item details → Sample reviews instead.
6. Unknown AI design origin: warning no longer clutters feed, but gated business shopping is still restricted in the details sheet.
7. React/TypeScript compile: `npx.cmd tsc --noEmit --pretty false`; local CRA compile `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`. Run mobile/desktop browser QA after compilation.
8. Standard lint/Prettier cleanup is a **separate merge gate**, not waived by temporary local build settings.

**Verification to date:** source-file fetch and structural assertions passed. No actual Windows TypeScript build, ESLint run, screenshot/browser test, production deployment, or backend staging test was performed in this connector-only change.
