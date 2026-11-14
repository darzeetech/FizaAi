# Fiza Commerce / Favorites / New Design — QA

## Scope and impact analysis

- **New Design (+)**: The desktop shortcut resets an existing Business Studio creation into a fresh, blank Business Studio session, including when the previous creation was loaded from history. It preserves existing saved designs and account data. Earlier behavior only called the Create Freely outfit reset, which could leave the merchant design unchanged.
- **Order through Darzee**: The existing ordering section appears **first in the right-hand Studio results rail**, ahead of version/creation tools. Its existing merchant-bound service/cart handlers and safety checks are unchanged.
- **Public price display**: Public catalogue `price: 0` no longer hides a positive `base_price` or `basePrice`. Business Studio discovery previews can show the verified detail price when the listing row is missing a price, while incomplete rows ask users to check the item details instead of claiming an amount.
- **Merchant PDP descriptions**: Product and service descriptions display when supplied by the public catalogue. The existing Fiza commerce sheet is reused in the business shop and Collective. Business Studio service details show the merchant description where available. Descriptions are rendered as plain text, not injected as HTML.
- **Favorites**: Desktop cards are constrained to a 2–5 column responsive grid rather than massive half-screen images. Business cards have 1–4 columns. Visible tab labels become **Designs** and **Businesses** (internal `outfits`/`designers` values remain for compatibility); saved navigation and search remain unchanged.
- **Business shop**: Displayed cards adapt to 3 desktop columns; the catalogue cover uses a compact, contained aspect ratio without changing image URL sourcing, pagination or filtering. The product/service PDP gallery is capped to ~320px on desktop while preserving uncropped photos, so options, descriptions and prices appear sooner.

## Schema and API impact

**No database schema migrations, new tables, or new endpoints.** No payment gateway, product stock, customer authentication, API request or Fiza Coins logic changes. Public catalogue prices are **display estimates only** and must never override server checkout totals, variant validation or merchant currency. If the list endpoint omits a price, description or currency supplied in the detail endpoint, a future backend enhancement should expose those fields in the list response; avoid expensive N+1 requests solely for card pricing.

Optional **Measurements & Dimensions** remains a separate planned feature for wearable and non-wearable item categories (furniture, jewellery, footwear, pottery, décor, custom items). It may require an API/schema review and explicit opt-in for person/reference photo usage, and must never publish private measurements or person attributes in Collective links.

## Developer references and code logging

- `aifiza.tsx` → `handleStartNewDesign` session reset; `BusinessAIStudio.tsx` results panel ordering.
- `catalogPrice.ts` → `catalogPriceLabel` display fallback; `BusinessDiscovery.tsx` → listing and detail display.
- `itemDescription.ts` and `FizaCommerceItemSheet.tsx` → optional merchant description.
- `FizaBusinessShop.tsx`, `FizaCatalogCover.tsx` → catalogue density.
- `faviourites.tsx` → saved designs/businesses desktop cards.

No new runtime logs needed for this presentation-only change. If error logging is subsequently added, log only safe status and item IDs; do **not** log user body details, personal pictures, prompts, auth tokens or full checkout payloads.

## Report and test plan

Source-level verification performed for changed UI handler wiring, unchanged cart CTA/gating, price fallback and responsive class changes. Added unit tests:
- `catalogPrice.test.ts` — valid base price when public list price is zero.
- `itemDescription.test.ts` — plain-text product and service description fallback.

**Pending, not claimed passed**: full TypeScript, Prettier, Jest and interactive browser/mobile checks.

1. Desktop Studio: open an existing business creation and click **+**. Verify a clean search/design with no stale views, and that saved history remains.
2. Desktop Studio result: **Order through Darzee** appears at the very top of the right rail. Button still respects merchant/customer-safe and Collective configuration gates.
3. Shop and discovery: compare product/service list prices against detail prices; no invented currency; invalid/absent prices still block checkout.
4. Product and made-to-order service PDPs: description appears when present; no fake placeholder text. Test Collective, shop and discovery modal.
5. Favorites at 390px, 1280px and 1600px: cards fit, tabs, saved/unsave, image details, business search and pagination remain functional.
6. Business shop at 390px/1280px: more compact images, scrolling and catalogue filters remain functional.
7. Windows: `npx.cmd tsc --noEmit`; `npx.cmd prettier --check src/features/commerce/pricing/catalogPrice.ts src/features/commerce/item/FizaCommerceItemSheet.tsx src/features/studio/business/BusinessDiscovery.tsx src/pages/Fizaai/Favourites/faviourites.tsx`; `npm.cmd test -- --watch=false --runInBand catalogPrice.test.ts itemDescription.test.ts DesktopNavigation.test.tsx`.

No deploy or production API testing authorized by this PR.
