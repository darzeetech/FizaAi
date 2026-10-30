# Fiza service visual attachments

## Impact analysis

Only selected Business Studio AI version IDs and approved public SERVICE
review PHOTO IDs can enter Fiza service checkout. New optional cart field
`serviceImageSources` carries durable provenance separately from UI image URLs.
Product checkout excludes review photos and continues using real product/variant IDs;
videos, demo reviews, Collective inspiration and stale AI options cannot attach.

`FizaCommerceItemSheet.buildDraft` maps real image source IDs to service draft;
`customerCheckoutApi.buildCustomerCheckoutItems` emits
`service_image_sources` without image URLs or merchant price authority. The
existing cart and checkout recovery keep source IDs on the stored line item.
Merchant order images use backend `image_reference` / `object_files` tables.

**Database/schema changes:** none; frontend contract only. Paired backend
documentation: `docs/customer-checkout-service-visual-references.md`.
No unrelated payment, customer-account or timezone changes.

## Validation and results

Jest checkout payload regression tests cover multiple selected AI versions,
approved service PHOTO IDs and unchanged product checkout. Existing preview
URL exclusion tests remain. Backend emits developer logs
`CHECKOUT_IMAGE_REFERENCES_READY`, `CHECKOUT_IMAGE_SOURCE_UNAVAILABLE`,
`CHECKOUT_IMAGE_COPY_FAILED`.

**Staging E2E pending:** verify actual merchant order-item images and Fiza My
Orders with localhost:3000 and merchant localhost:3001; verify Razorpay/Stripe
payment recovery/refresh and cross-merchant rejection. This stacked frontend PR
must not merge to production before backend deployment and staging QA.

## Restored-design checkout and published selected views
- Reuse `eligibleMainViewSource` restored-baseline logic for the displayed Studio image. A saved authenticated main version no longer loses its preview merely because the legacy generation fingerprint differs after restoring public catalog data. Modified configurations remain invalid.
- The actual cart carries the saved main `imageVersionId` plus `selectedPublicViewIds` (one chosen V1/V2 per view/piece), capped to five images by the current backend contract. Discarded view versions are not attached.
- Service item review refuses cart/Quick checkout with a visible message if a selected saved AI design has no verified version ID or options were changed after generation. No silent order without its intended AI reference.
- Collective already persists these finalized selected IDs on explicit Publish or Update Public Gallery; backend `FizaFinalizedGalleryService.save` refreshes existing feed images without losing likes/favorites. Reuse it, not another gallery model. Previously published posts require selecting **Update Collective gallery** to refresh old image lists.
- No DB changes, backend changes, price/payment changes or product review attachments. Older paid orders remain unchanged. Staging regression: reopen a saved design, click Review service, verify payload includes 1 main + selected views, and confirm attachments on merchant order item.
