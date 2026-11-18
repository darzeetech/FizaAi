# Fiza AI order-image fallback and signed URL recovery

## Impact analysis

`FizaOrderDetailsContent` previously used only `outfit_type_image_link || cloth[0]` and did not handle image-load errors. An expired or broken signed S3 URL left a visibly broken thumbnail even though the order was accessible.

`FizaOrderItemPhoto.orderItemPhotoSources` now prefers an actual product/service cover, then the legacy outfit image and saved cloth/order images. It excludes duplicate and unsafe schemes. Failed URLs advance to the next image and then to a neutral placeholder. `FizaOrdersPanel.refreshOrderImages` attempts **at most one** authenticated detail refresh per order, permitting new signed URLs when the previous URL expired. Only the existing verified customer-safe order endpoint is used.

## Database/schema

**No database schema, data migration, storage write, payment change, or coin award.** No order ownership or CORS rules are modified.

## Developer references and logs

- `FizaOrderItemPhoto.orderItemPhotoSources` and `FizaOrderItemPhoto`: safe source selection and failure handling.
- `FizaOrderDetailsContent`: thumbnail integration.
- `FizaOrdersPanel.refreshOrderImages`: one-time re-read for fresh signed URLs.
- `FIZA_ORDER_IMAGE_REFRESH_UNAVAILABLE`: numeric order ID only, never JWT, customer PII, media keys or signed URLs.

## Tests and QA

Added `FizaOrderItemPhoto.test.tsx`: cover precedence, unsafe URL rejection, next-source fallback, final placeholder and once-only refresh trigger. Automated Jest, Prettier, Vercel build and authenticated browser verification are **pending** as of initial commit. QA: Fiza item with a broken cover, multiple attachments, no image, expired signature; Storefront/POS order thumbs; cross-account details fail closed. Production and `qa.fizaai.com` are unchanged until build/QA passes.

## Current validation update — November 18, 2026

The combined image + Earn wallet source passed a full Darzee Vercel Create React App production build at commit `10eba5e4c3b7c364aa848b6db66c8a23a35d86ce` (deployment `dpl_5EYUjzqfqWx2sqJcQCpUsoWv8RRY`). The first preview caught a TypeScript ES target issue with spreading `Set`; fixed by `Array.from(new Set(...))` before the successful build. Authenticated browser checks of image URLs remain pending; compilation does not establish that historical media objects exist.
