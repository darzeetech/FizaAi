# Fiza Premium PDP & Media Pass — Impact and QA

## Scope and impact analysis

The existing customer-safe Darzee commerce contract, variants, service pieces, cart lines, stock rules, checkout validation, currency and payment behavior remain unchanged.

### Desktop PDP
- `FizaCommerceItemSheet.tsx`: enlarge the non-compact desktop sheet to at most 1080px and use a two-column layout above the mobile breakpoint: sticky/contained photo gallery at left; product/service identity, **description**, existing variant selectors, measurements/options, quantity and instructions at right. Keep the existing sticky checkout/total footer. Mobile uses the original stacked full-screen sheet.
- Preserve the existing item description helper (product/service descriptions are shown **only when present** in the public response). Never fabricate a description or inject HTML. When the listing has a description but the details omit it, the existing normalization already merges the public summary first.
- Product variant-value images, if provided by the merchant's existing customer-safe response, appear as lazy-loaded contained 40px thumbnails beside choices. The same selection IDs, disabled flags and checkout safety predicates are preserved.
- `FizaPdpGallery.tsx`: the selected gallery photo is **eager**, because the user has explicitly opened the PDP; remaining thumbnails are lazy and decoded asynchronously. The gallery uses `object-contain`, without destructive cropping.

### Old navigation panel
- `aifiza.tsx`: the legacy `StudioSidebar` history panel is rendered **only inside Studio**, not as a redundant Explore/Collective/Favorites/marketplace desktop sidebar. The five-section navigation stays primary. Navigating away from Studio closes the old panel. In Studio, the history panel remains available as before.

### Network and image loading
- `Lookbook.tsx`: defer offscreen business card cover/profile photos and portfolio gallery thumbnails.
- `BusinessAIStudio.tsx` and `StudioSidebar.tsx`: lazy-load saved child views, design-history images, product/material chips, and catalogue/piece thumbnails. Keep the actively focused material preview promptly available; add async image decoding to reduce UI blockage.
- `StudioDesignGallery.tsx`: keep the **active** design eager and other view/version thumbnails lazy with async decoding; fullscreen image appears when requested.
- `FizaCatalogCover.tsx` and `FizaOptionImage.tsx`: existing viewport and lazy logic retained, plus async decoding. The cover's `IntersectionObserver` prevents unnecessary catalog-detail fallback requests until cards enter view.
- **No change to image URLs or bytes.** Lazy loading does not downsize 5–10 MB uploads. Future backend/CDN: create separate cover/thumb/detail/original variants (AVIF/WebP as supported), use responsive `srcset`/`sizes`, serve via cacheable CDN URLs, track cache hits and bytes. Avoid extra per-card original-image fetches and keep private original files protected.

## Cross-category measurements — not in this PR

A subsequent review should implement one optional **Measurements & Dimensions** component in **both** Create Freely and Business AI Studio. Offer category-relevant presets (clothing/body, furniture, jewellery, footwear, pottery, décor, other products) plus manual fields, with length units and sensible validation. Measurements can be global to the item or piece-specific. The user must explicitly choose to apply private body/profile data; furniture and most physical objects must not inherit unrelated person attributes. Measurements influence spatial proportions but never render as numbers, arrows or measuring tape in creative image results unless the user explicitly asks for a technical annotated drawing.

**Privacy/data boundaries:** do not put customer height, weight, chest/waist, private room dimensions, personal images or full instructions in public design recipes, Collective posts, share URLs, analytics or log output. Keep the measurements separate from business catalogue specifications and from order/customer measurements until the user actively transfers them. The existing `buildBusinessStudioImageRequest.ts` accepts `aboutYou`, but Business Studio currently passes an empty object; the backend's image-generation/history storage contract must be reviewed for privacy, persistence and actual generation efficacy before connecting this feature.

## Database / API / developer references

- **Database schema:** no migrations, table changes or new persisted fields in this PR.
- **API/logic:** no new endpoints; no generation-prompt, purchase, currency, security gate or coin changes.
- **Developer code references:** `FizaCommerceItemSheet.tsx` (desktop split / merchant description / variant media), `FizaPdpGallery.tsx` (focused photo), `aifiza.tsx` (legacy panel visibility), `Lookbook.tsx` (business photos), `BusinessAIStudio.tsx` and `StudioSidebar.tsx` (history/media), `StudioDesignGallery.tsx` (active versus inactive versions), `FizaCatalogCover.tsx` (viewport fallback), `FizaOptionImage.tsx` (service options).
- No new runtime logs needed for CSS/loading changes. If diagnostics are later necessary, record only timing, status, image category or safe IDs; never log customer photos, body measurements, private prompts or tokens.

## Validation results and pending tests

**Source-level checks performed:** existing description, cart gating, gallery component, service-editor overlay, mobile layout, merchant-bound purchase callback and session controls were retained. New responsive grid, offscreen image properties and obsolete sidebar gating were inspected.

**Not yet performed:** full Prettier, TypeScript/Jest, browser screenshots, image transfer-size measurements or real-device regression. No performance percentage, build pass or runtime success is claimed.

1. Chrome at 1440×900 and 1280×800: open product with variants; ensure photo/price/description/actions are accessible side by side and remain uncropped.
2. Open a made-to-order service with multiple pieces and image references; right panel has service options and measurements and footer remains accessible. Test nested piece editors and back/next navigation.
3. Open a Collective quick sheet; keep its compact layout and Expand/Collapse controls. Test signed-out view separately.
4. Mobile at ~390×844: PDP stays stacked; service images, product selections and Add to Cart/Quick Checkout remain usable.
5. Browse Explore businesses → Favorites → Collective: no obsolete navigation drawer or 320px left margin. In Studio, history panel still opens and functions.
6. DevTools Network (disable cache, Slow 4G): verify offscreen catalogue covers and Studio history do not eagerly download until visible; gallery active image loads first; clicking a thumbnail loads the chosen image. Measure bytes before/after and record actual results rather than claiming universal speedups.
7. Local commands: `npx.cmd tsc --noEmit`; `npx.cmd prettier --check src/features/commerce/item/FizaCommerceItemSheet.tsx src/features/commerce/item/FizaPdpGallery.tsx src/pages/Fizaai/aifiza.tsx src/features/studio/business/BusinessAIStudio.tsx src/pages/Fizaai/Lookbook.tsx`; run existing commerce and Studio component tests, then manual browser regression.

Do not deploy or call production APIs as part of this review.
