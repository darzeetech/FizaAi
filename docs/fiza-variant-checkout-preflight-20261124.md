# Fiza selected-variant checkout preflight — 2026-11-24

## Finding and impact
Storefront PR darzeetech/chakra#8 documented a parent price INR 2000 / selected variant price INR 0 discrepancy. Fiza QA commit da6dc05 already prevents new unpriced product additions in FizaCommerceItemSheet. A stale cart can still display a positive saved price. Fresh merchant checkout now checks the selected real variant through the existing public COLLECTIVE product-detail endpoint, before preparing a new payment quote. Zero/missing/inactive/unavailable variants and changed prices require the buyer to reopen the product and replace the cart line. No parent price fallback. One public request per distinct product in the attempt; services skip the check.

## Impact and developer references
- checkout/productPricePreflight.ts: validateCurrentProductPrices; diagnostics FIZA_VARIANT_PRICE_UNAVAILABLE and FIZA_VARIANT_PRICE_CHANGED contain numeric product/variant IDs only.
- checkout/FizaMerchantCheckout.tsx: fresh quote preflight after previous-session recovery checks, before creating a recovery pointer; rechecks authenticated owner after await.
- Existing payment recovery and already-reviewed server quotes remain unchanged. No client amounts are sent; backend still prices, reserves, and validates checkout. Fiza AI approval advance paths, Stripe/Razorpay, notifications and services are unchanged.
- **Database/schema/backend:** no changes, migrations, catalog edits or data repair.

## Reports and validation
Static inspection confirmed product-page price guard and server zero-total guard. New Jest tests cover zero, stale, missing, negative, invalid and inactive prices, valid price, duplicate product reads, network failures and service bypass. Test execution and browser QA are pending at commit creation.
QA: verify Diamond Boutique Fabric Trouser with zero then correctly configured positive price; compare selected variant, cart and server quote; test stale cart, mixed items, provider cancel/recovery and AI approval checkout without changing merchant records as part of this patch.

## Release
Branch created from main then fast-forwarded to exact active QA commit da6dc05 (192 commits ahead) to preserve all QA functionality. Do not merge main or deploy production. QA alias only after tests and build pass. Rollback: previous QA deployment dpl_6hgeSvCqy9rQFNV1djYZkHGKKeMU.
