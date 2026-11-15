# Fiza AI — verified order review media & Coins (launch draft)

## Corrected review UX contract (October 17)

This supersedes the obsolete order-media wording below. Order reviews are rating/text only and are available on verified non-draft orders. Item reviews are independently available on each delivered purchased item, even while the overall order is Accepted. Only item reviews show optional photos (up to five), video (one), media consent, saved media removal and 5/10 Fiza Coin rewards. Reopening either review reloads that exact verified review. The backend is the source of truth for reward eligibility; no browser Coin amount or catalog target is authoritative. The media upload flags remain OFF until staging activation.

Mobile Collective feed images in All/AI/Brought-to-Life are enlarged with `object-contain`; compact Shop grid remains unchanged. The item detail displays saved `item_price` before falling back to `item_price_including_taxes`, aligning the line with the order's pre-discount subtotal; the order total/payment calculation is untouched.


## Product and UX
- One review per delivered **business order**. No item-level/product-level/service-level review CTA.
- Existing My Orders order-level review sheet reused. Rating 1–5 and optional text remain.
- Add up to five JPEG/PNG photos and up to one MP4 video. Local previews and remove controls. Already uploaded media loads with the saved verified order review and can be withdrawn.
- One explicit checkbox covering public review media display and possible future Collective usage. No separate Collective publishing workflow is implemented in this PR.
- Reward copy: verified order review with photo earns 5 Fiza Coins; video 10 **total**; photo then video earns 5 more, no duplicates or extra for multiple files. The backend credits only after media processing, not on preview/selection.
- Backend owns media eligibility, consent, membership, and coin balance. No amount or catalog item ID is sent by frontend.
- Safely show backend's `creditedNow` after submission, reload lifetime `totalRewardCoins`, show partial upload failures without claiming the already-saved text review was lost.

## Flags (all disabled by default)
- `REACT_APP_FIZA_REAL_REVIEWS=true` only after verified-review backend #438 is staged.
- `REACT_APP_FIZA_ORDER_REVIEW_MEDIA=true` for photo and media reads after backend branch is deployed and scanned.
- `REACT_APP_FIZA_ORDER_REVIEW_VIDEO=true` for video after backend transcoder is sandboxed, scanned and enabled.
Backend flags `fiza.reviews.order-media.photo-enabled=false` and `fiza.reviews.order-media.video-enabled=false` are independently off.

## Dependency and impact
- Frontend branch `feature/fiza-order-review-media-coins-v1` derives directly from `feature/fiza-verified-order-review-contract-v1` / PR #36, **not** the parked item-media PR #37.
- Backend branch `feature/order-review-media-coins-v1` derives from PR #438, **not** the parked moderation PR #440.
- No Collective UI, Storefront layout, checkout, payments, merchant order writes or measurement code changes.
- Backend adds manual migration for `order_review_media` and `order_review_coin_reward`, plus existing UserCoin crediting. See backend `docs/order-review-media-coins-v1.md` for deployment and security review.

## Testing status
- GitHub source changes committed; **CRA/TypeScript/ESLint/Prettier and browser integration tests have NOT run**. Previous user review UI smoke test is not proof of actual media upload or wallet credit.
- Test order status Accepted vs Delivered, one review per order and edit, re-opening existing review, image/video selection and local preview, consent blocking upload, photo 5 Coins and video +5, video-only 10, repeated upload no extra, delete-media public suppression without wallet clawback, cross-account/boutique access denied, disabled flags and HTTP 503, partial upload recoverability, phone responsive sheet.
- Previous pasted ESLint/Prettier log includes unrelated Studio and legacy order files. Those lint failures are **not fixed by this PR**. Use separate scoped lint remediation; do not disable lint permanently.
