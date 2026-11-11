# Business AI Studio v1 — isolated frontend prototype

Branch: `experiment/fiza-business-ai-studio-v1`
Base: `experiment/fiza-collective-catalog-posts-v1`
**No backend changes. No production or staging deployment.**

## UX
Business-first Studio by default; `Create Freely` enters the existing Fiza Studio and `Design with a business` returns.

1. Choose any merchant via existing public `portfolio/fetch-all` search or direct public Storefront username. Optionally deep-link with `?studioBusiness=backend12345`.
2. Browse actual public `/public/commerce/{username}/catalog` services and products, with pagination.
3. Choose an actual Service. Fetch existing public service details + options/measurements per atomic service piece. Pick optional service options. No client-side invented options.
4. Choose actual products as candidate materials. Tap a product for **Design reference (default, free)**. Switch to **Add product to order**, optionally assign to a service piece. The merchant has NOT approved product/service material compatibility.
5. Generate using existing `fiza/image/generate` request shape, existing coin balance and existing account. The request includes service name, chosen option descriptions, selected catalog product names and up to two HTTPS public product image references. **Existing image endpoint may reject arbitrary merchant services or catalog image URLs; show that error, never fake a generated image.**
6. Review the service in **the existing configurable FizaCommerceItemSheet** with option selections seeded from Studio. Its optional measurements and all pricing, cart and Quick Checkout logic remain canonical. Product purchases open their *own* real Darzee product PDP and require a valid variant/stock/positive price before Cart.
7. For service + selected material products, add all desired lines to the merchant's Cart before Cart checkout. **Service Quick Checkout is service-only.** The material association is advisory text/selection, not a stock-consumption relationship.

## Existing APIs only
- `portfolio/fetch-all?pageNo=0&pageSize=12&query=`
- `portfolio/fetch-by-username?username=`
- `public/commerce/{username}/catalog`
- `public/commerce/{username}/services/{id}`
- `public/commerce/{username}/service-pieces/{pieceId}/measurements`
- `public/commerce/{username}/service-pieces/{pieceId}/options`
- `public/commerce/{username}/products/{id}`
- `fiza/image/generate`
- Existing Fiza cart and customer-checkout integration.

No merchant token, direct boutique choice, invented payment amount, hardcoded product catalog or backend token/proxy workaround.

## Limitations
- The generated design image is previewed in Fiza; the current checkout backend does not guarantee the image is attached to the final Darzee order.
- A product selected as material is not automatically associated with consuming the product in manufacturing the service; when purchased, it is an independent Darzee item.
- The current Fiza generator is not guaranteed to handle every product category/service; failures should be reported.
- Optional piece-wise image upload now reuses existing authenticated Fiza `storage/upload_multiple_files` (max two visual inputs in the current generator). References are not Darzee order attachments. Product checkout does not show the generic upload UI.
- No new order creation endpoints or changes to checkout state. Stripe/Razorpay depend on the separately reviewed staging backend Phase 3.
- Branch has **NOT** passed local `tsc`, Jest, or browser E2E in the connector-only environment; test before merging.

## Termux test
```bash
cd ~/fiza-ai
git status --short
git fetch origin
git switch experiment/fiza-business-ai-studio-v1 || git switch --track origin/experiment/fiza-business-ai-studio-v1
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Open `http://localhost:3000/?v32=2&commercePreview=0&studioBusiness=backend12345`, go to Studio.
Test business search; real service/piece options; default design reference and add-to-order choice; multiple pieces; Generate only with existing test coins; same item options seeded into service PDP; product variant validation; cart with both lines; legacy Create Freely; switching tabs/back. No live payments.

Security/regression review before any merge: token-scoped Fiza identity, no merchant Bearer token, no cross-boutique context leakage, do not invent material-to-service associations, never auto-charge selected references.

## Oct 12 follow-up — Collective shopping, piece references, history

### Impact analysis
- **Product shopping**: `FizaCommerceItemSheet.tsx` hides image upload for actual catalog **products**. Product hero and cart images remain tied to merchant photos/variants. Service reference upload remains preview-only; checkout write payload and prices are unchanged.
- **Business Studio**: `BusinessAIStudio.tsx` adds one optional uploaded visual per service piece, with a current limit of **two total reference images** per generation (the generator's `topFebric`/`bottomFebric` slots). Fiza's existing authenticated uploader handles image storage. The two image slots prioritize customer piece references over catalog product photos. Other piece references may be configured after one is removed. No claim is made that a merchant has accepted the references.
- **Generation records**: `buildBusinessStudioImageRequest.ts` adds a small `businessStudio` property to the existing Fiza image record's JSON `data`: public merchant username, canonical service ID/name, piece names, and only fixed-choice option IDs/labels. **No measurements, customer free-text prompts, customer IDs, or payment information** are added to that public pointer. Its supporting Fiza version ID is captured from the existing generation response when available.
- **Collective**: `businessStudioCreation.ts`, `CollectiveCard.tsx`, `Collective.tsx`, and `aifiza.tsx` recognize newly generated business-linked posts, show optional expanded public-safe design details, and offer **Buy with this business** / **Find another business**. Buying reopens and validates a current public Darzee service/configuration. It does not infer price or merchant approval from the post. A visitor sees the creation as a *Collective reference*, not a design they created. Old posts without verified metadata retain generic business discovery.
- **History**: `studioDesignSession.ts` retains up to 24 tab-scoped, signed-in-user-scoped image versions across services, with publication state and piece references. Cart removal does not remove designs. On refresh, latest relevant saved creation can be restored; old saved fingerprints are handled. Historical Fiza versions not stored in this tab are still separate from this lightweight session view.

### Backend / database impact
**No backend repository edits, new API endpoints, schema changes, migrations, order model, merchant authentication, checkout writes, payment flow, or deployments.** This is frontend-only. Existing Fiza storage, version, and Collective APIs must expose the data needed in staging; whether the Collective feed preserves the new `businessStudio` JSON needs real staging verification. The final Darzee order **does not** receive generated images or customer-uploaded references through the existing checkout API.

### Function mapping / developer diagnostics
- `BusinessAIStudio.chooseService`: read/revalidate real service and restore matching creation. Logs `[BusinessAIStudio] service load failed` with public merchant/service IDs (never merchant tokens).
- `BusinessAIStudio.generate` and `buildBusinessStudioImageRequest`: generate against the existing Fiza endpoint. Failures log `[BusinessAIStudio] image generation failed`, without prompt/image contents.
- `BusinessAIStudio.toggleCollective`: use the existing Fiza publication endpoint; failures log `[BusinessAIStudio] Collective update failed`.
- `parseBusinessStudioCreation`: reject untrusted/legacy post metadata before offering merchant-specific purchase. For every path, validate current public catalog and customer-safe checkout rather than trusting the post.

### Verification report
- **Implementation review**: focused GitHub changes only on the isolated `experiment/fiza-business-ai-studio-v1` branch / draft PR #7. The protected frontend `main`, parent Collective branch, backend `shankh`, and deployments were not intentionally changed.
- **Added tests**: `businessStudioCreation.test.ts` (safe parsing, no invented purchase links), `buildBusinessStudioImageRequest.test.ts` (prioritized two visual inputs and public payload metadata), `studioDesignSession.test.ts` (multiple versions, ownership/publication, fingerprint invalidation).
- **Not yet executed**: TypeScript, Prettier, Jest, or Android browser E2E. **Do not merge until verified in Termux and on the actual staging APIs.**
- **Staging acceptance**: product PDP no upload; 3-piece service can upload up to two references among its pieces; successful generated image remains primary in cart/checkout, survives removal and re-selection; regeneration retains earlier successful versions; published Business Studio image appears in Collective, expands fixed-option detail, routes to the correct merchant/service via Buy, and Find another business returns to Explore; changing options invalidates a stale image; a second Fiza user does not see another user's tab history. Verify all catalog validity and checkout prices without running live payment.
- **Known limitations**: only two uploaded images are visual generator inputs, session history is not an account-wide version-history API, uploads/AI creations are not permanent Darzee order attachments, and publishing depends on the Fiza generation endpoint returning a real image version ID. Existing older posts lack merchant-specific creation pointers.

### Android Termux check
```bash
cd ~/fiza-ai
git status --short
git fetch origin
git switch experiment/fiza-business-ai-studio-v1
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
npx --no-install prettier --check src/features/studio/business/BusinessAIStudio.tsx src/features/studio/business/businessStudioCreation.ts src/features/studio/business/buildBusinessStudioImageRequest.ts src/pages/Fizaai/Collective.tsx src/pages/Fizaai/CollectiveCard.tsx src/pages/Fizaai/aifiza.tsx src/features/commerce/item/FizaCommerceItemSheet.tsx
CI=true npm test -- --watch=false --runInBand businessStudioCreation buildBusinessStudioImageRequest studioDesignSession
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

## Phase 1 follow-up — frontend Studio material configuration (Oct 12)

This phase changes **Fiza frontend only**. The underlying merchant service, pricing,
order identities, tax calculations, stock reservations, and Darzee POS are unchanged.

### UX and behavior
1. Selecting a real service provides an opening indicator and scrolls the internal
   Studio panel to that service's configurator (fix for service cards seeming inert
   on mobile).
2. Choosing a Business Studio image in the global Fiza Version History detects
   the `businessStudio` pointer and reopens that merchant's real service rather than
   the older Create Freely result editor. If an exact signed-in browser-tab
   design is available, its options, materials and prompt are restored. Otherwise,
   only public-safe selections from the saved Fiza image recipe are revalidated;
   the old image is **reference-only** and not a merchant-approved purchase.
3. `studioMaterials.ts` models **many pieces per material** and **many materials
   per piece**. Its earlier garment-role selector was removed in the newer
   cross-category wizard; per-piece text now describes material/product use.
   The catalog product uses its original Darzee product ID; a single product
   selection does not imply multiple purchases when applied to several pieces.
4. Both Design reference and Include in order use the existing public
   product-details GET endpoint. Inline order variants must have an active
   real backend ID, positive price, and **explicit positive stock**; unknown or
   unavailable inventory cannot be selected for Studio product purchasing.
   Purchase quantity is limited to the displayed stock, subject to revalidation.
5. Selecting Include in order does **not** add anything immediately.
   The final products list re-fetches current product details, verifies the
   chosen real variant and quantity, then opens the existing Darzee product
   shopping sheet with those choices preselected and locked. The user must
   explicitly add it to Cart. This sheet change is opt-in from Studio and
   does not change the normal merchant catalog shopping behavior.
6. The Fiza image-generation prompt now includes category-neutral customer
   instructions for each service piece (e.g. blazer lapel or dining table legs). Existing
   Fiza generation still accepts at most two visual image references.
7. The existing `ImageVersion.data.businessStudio` payload stores a
   **public-safe, unapproved design recipe** of merchant product/variant IDs,
   selected piece IDs/names/roles, and desired quantities. It contains no
   new checkout prices, buyer measurement values or private text fields in
   that new sub-object. Collective displays these choices **read-only**.
8. Changed options, variants, quantities, piece roles and reference images
   invalidate the corresponding generated design fingerprint. Earlier
   successful images remain in tab session history independently of cart.

### Not implemented (out of backend scope)
- Real merchant approval, approval rules, auto-generated merchant listings,
  or POS Services/Customer Designs records.
- A new multi-line one-tap checkout. The existing service-only Quick Checkout
  and separately priced product Cart review remain unchanged.
- Stock reservation from Studio alone; only the existing validated checkout
  can eventually reserve/decrement merchant inventory.
- A guaranteed permanent attachment of AI image to the final Darzee order.
- Multiple simultaneously selected variants of **the same product** within
  one design. Different products can already cover the same piece; assigning
  one product across multiple pieces uses one selected variant.

### QA / validation
Tests added or updated: `studioMaterials.test.ts`,
`studioDesignSession.test.ts`, `buildBusinessStudioImageRequest.test.ts`,
`businessStudioCreation.test.ts`.

GitHub has **no CI checks/workflow runs** for the latest branch commit.
TypeScript, Jest, Prettier and Android browser testing are **not yet verified**.
Do not merge or deploy until these pass in a local developer checkout.

Recommended local checks:
```bash
cd ~/fiza-ai
git status --short
git fetch origin
git switch experiment/fiza-business-ai-studio-v1
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioMaterials studioDesignSession buildBusinessStudioImageRequest businessStudioCreation
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Mobile testing on `http://localhost:3000/?v32=2&commercePreview=0&studioBusiness=backend12345`:
- Tap 3 Piece Men's Suit; the real piece configuration should come into view.
- Choose **two different catalog fabric products**; assign one to blazer main
  and the second to blazer contrast + waistcoat main. Choose an in-stock
  variant and quantity inline. Selecting product reference does not charge.
- Try an out-of-stock variant, missing-stock product and an order quantity
  greater than the current stock. These must not unlock order inclusion.
- Generate with intended Fiza test coins; return to service, remove/re-add
  a cart line and reopen the exact version from main Fiza Version History.
- Publish to Collective using the existing Fiza version action and expand
  its read-only material summary. Confirm no private measurement/prompt data
  in the newly added `businessStudio` public sub-object.
- For a purchased product, final shopping sheet must preserve and lock the
  chosen variant/quantity; adding to Cart still requires an explicit click.
- Recheck price, stock and cross-boutique isolation. No live payment test.

Diagnostic logs: `[BusinessAIStudio] variant load failed`,
`[BusinessAIStudio] service load failed`, `[BusinessAIStudio] image generation failed`.
The logs include only merchant/service/product IDs and exception messages,
not merchant tokens or customer measurements.

## Wizard / cross-category instructions follow-up (Oct 12)

### New frontend behavior
- Business Studio uses a five-step wizard in the existing Fiza frontend:
  1. Business & service (public Darzee catalog)
  2. Customize service pieces (real merchant options + optional instructions
     and existing optional reference image per piece)
  3. Catalog products (multi-piece assignments, real variants/stock/quantities)
  4. Review & generate (Fiza Coin price shown before existing generation action)
  5. Your creation (image, Edit, Regenerate, sharing, and existing order review)
- Mobile has a Back/Continue footer and step progress, preserving form state
  across steps; a completed generation moves into Your creation.
- One-select/multi-select option groups scroll **horizontally**, including
  merchant images. Text and counter options remain normal inputs.
- **Removed all hardcoded garment-specific main / contrast / lapel / lining
  selectors.** A business service piece may be clothing, furniture, furniture
  parts, or any other category; each piece gets optional open-ended instructions.
  A catalog product still can be assigned to multiple pieces and several
  products to one piece.
- Version History reopens business-linked creations in Business Studio.
  Saved images have Edit (steps, no coin deduction) and Regenerate (returns to
  review; only the existing Generate action can charge generation coins).
  Earlier versions remain independently available. On a different browser
  tab or device, older raw instructions may not be available if they were
  not kept in that signed-in browser-tab session.
- Private per-piece text is retained **only in the signed-in tab session
  configuration** and included in the existing Fiza AI generator's
  `specialInstructions`; it is **not** copied into the newly added public
  `businessStudio` recipe. However the existing Fiza image-version API may
  expose the broader generated version `data` to Collective consumers. This
  frontend cannot guarantee server-side privacy separation. On sharing a
  creation that contains free text, Fiza warns the user before publication.
  Never enter sensitive personal data into generative instructions.

### Payment and backend impact
**No changes** to Fiza Coins, checkout charges, online order billing, Darzee
Credits, cart line writes, merchant inventory reservation, backend, POS,
database migrations, or any production deployment. This update changes
wizard navigation, category-neutral inputs, saved version state and existing
generator input formatting only.

### Developer QA handoff
Run locally on the isolated branch; TypeScript, Babel, Jest, Prettier and
Android E2E are **not independently verified** by this connector.

```bash
cd ~/fiza-ai
git status --short
git fetch origin
git switch experiment/fiza-business-ai-studio-v1
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioMaterials studioDesignSession buildBusinessStudioImageRequest businessStudioCreation
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

QA cases: select `backend12345` and 3 Piece Men's Suit; move Back/Continue
through all five steps; confirm horizontal scrolling and selection persistence.
Use two materials for one service piece and one material for two pieces; in the
piece instruction textarea explain contrasting use, or choose a furniture
service and explain wood/metal placement without any apparel-only dropdown.
Generate using only intended test coins; confirm a new version opens under
Your creation. Edit must not charge; Regenerate must first return to Review
and must not charge until Generate is clicked. Open a previous version in global
Version History and check real business/service restoration. From the owner
session verify instructions; from Collective check that the newly added
`businessStudio` public sub-object does not contain instruction fields.
Publishing free-text designs prompts disclosure warning. Confirm existing
service/product checkout and merchant pricing are unchanged.

Known limitation: no approved shoppable design record and no automatic POS
service listing without backend support; Fiza multi-image generation is still
limited to its two existing visual slots. The frontend session cache is not an
account-wide private design-history API.

## UX refinement — product configurator, prices, units, animation (Oct 12)

### Frontend implementation
- **Studio Step 3:** Two-column mobile cards with fixed-height 4:3 image frame,
  compact missing-image placeholder, merchant-product search, category filter,
  selected-product horizontal tray, and Load more merchant products.
- **Product configuration:** Tapping a product opens a mobile bottom sheet
  (desktop centered dialog) with reference/order mode, real assigned service
  piece IDs, available variant, merchant currency/price, variant unit,
  stock and integer quantity. Changes remain in Studio until the customer
  explicitly confirms the existing product cart sheet. Multiple pieces may
  reference one product and vice versa.
- **Mobile cart position:** While Business Studio is visible, a scoped CSS
  selector moves the existing floating Cart control above the wizard footer.
  No cart state changes.
- **Merchant option pricing:** Studio displays each configured priced option
  directly on horizontal selection buttons or group labels and summarizes
  surcharges in Review & Generate. Reuses the same option price / unitPrice
  fields and selection semantics as FizaCommerceItemSheet. Base + extras
  is a nonauthoritative *estimate*. Service price is shown as needing
  confirmation if no valid base price is provided.
- **Cart transparency:** FizaCommerceItemSheet snapshots read-only per-unit
  priced option labels/amounts alongside the existing optionExtras estimate.
  FizaCartSurface presents them in an expandable breakdown. No client
  estimate is forwarded as server pricing authority; the actual Darzee
  checkout still determines taxes, shipping and final payable amounts.
- **Merchant units:** The existing public product-variant detail response
  exposes `unit`. Business Studio shows variant price / unit, available stock
  in that unit and purchase quantity. The display-only cart snapshot includes
  the unit for its quantity label. This release conservatively uses **integer**
  quantities pending backend verification of fractional measurements.
- **Instructions:** Both per-piece instructions and final overall instructions
  use auto-growing textareas, with minimum visible height and upper height
  bound for very long entries; they remain category-independent.
- **Generation:** Shared animated Fiza loading visual extracted into
  `StudioGenerationLoading.tsx` and used in both Create Freely and
  Business Studio while the existing Fiza generation call is pending.
  Results open the current Business Studio Your Creation step, with Edit,
  review-before-Regenerate, native/browser Share, image Open and a WhatsApp
  image-link option. Existing direct URL sharing is distinct from the Fiza
  Collective publication action; a cross-origin image link may open in-browser
  rather than download to disk.

### Boundaries / backend / security
- No payment deductions were added or changed. Existing Fiza Coin
  generation cost only, shown before Generate. No Darzee Credits changes.
- No backend, database, migrations, protected branches, POS listing creation,
  production deployment, order data-model changes, or service/product
  checkout API behavior changed.
- Inventory is observed from public merchant variants; Studio does not reserve
  or guarantee stock. Backend fulfillment/merchant approval remains out of scope.
- Public Collective recipes remain read-only and unapproved. Do not claim
  exact-design merchant fulfillment or repeat another buyer's private text.
- Option breakdown values are display-only snapshots; backend checkout is
  authoritative. Current cart/unit price display does not include final taxes
  or shipping.

### QA cases / pending
- Check compact product cards, product search/category, and missing images.
  Open the mobile sheet, assign one product to two pieces, pick a confirmed
  stock variant, check price per unit, quantity, removal, and Done. Verify that
  selecting the reference mode never adds an item to Cart.
- Validate product variants with stock=0, null or malformed price do not
  become purchasable through Studio. Existing product checkout must still
  revalidate current stock and price.
- For merchant-configured options with real option prices, verify selected
  button surcharge and Step 4 subtotal match FizaCommerceItemSheet's estimate
  and the FizaCartSurface expanded option breakdown for the same service.
  Recheck when options are removed or changed.
- Check auto-growing textboxes after typing multiple lines and re-opening
  saved versions, as well as the shared loading visual in Create Freely and
  Business Studio, errors, and the mobile floating Cart vs wizard footer.
- Check generated-result actions on Android Chrome. Native share availability
  and cross-origin image download behavior vary by browser.
- Automated helper tests added in `studioOptionPricing.test.ts` and
  extended in `studioMaterials.test.ts`. **Full TypeScript, Babel, Jest,
  Prettier and mobile end-to-end validation have not run in this connected
  GitHub environment.** Keep PR #7 draft and unmerged until these pass.

```bash
cd ~/fiza-ai
git status --short
git fetch origin
git switch experiment/fiza-business-ai-studio-v1
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioOptionPricing studioMaterials studioDesignSession buildBusinessStudioImageRequest businessStudioCreation
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

## October 12 local TypeScript diagnostics (Termux)

User-provided `npx --no-install tsc --noEmit` output reported 13 TypeScript
errors in eight frontend files after updating the isolated Studio branch.
These were **TypeScript errors, not a successful validation run**.

- ES5 iterator compatibility: `FizaAddressesPanel` and
  `customerCheckoutApi` use `Array.from(...entries())`, avoiding a
  new `downlevelIteration` or project target change.
- Weak optional catalog-price interface: `FizaBusinessShop`,
  `CollectiveCatalogPosts` and the three `BusinessAIStudio` calls
  explicitly preserve the catalog item's `price` field in the price-label
  adapter. The existing display logic remains unchanged.
- Product-variant index narrowing in `FizaCommerceItemSheet`.
- Remove a Generate-label comparison unreachable after the loading-screen
  branch narrows its state in `BusinessAIStudio`.
- Keep the existing `getPublicCommerce` throw-on-failure contract rather
  than comparing its always-true status to false in `Lookbook`.
- Correct `setPopup` to the declared `setpopup` login-state setter
  in the business generator entrypoint.

GitHub source was re-read to confirm the eight patches are present on the
draft branch. **The user still needs to rerun TypeScript and Jest in Termux**
to establish passing results. Do not reset/clean/stash local-only proxy,
API request or build files, and do not merge/deploy.

```bash
cd ~/fiza-ai
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioOptionPricing studioMaterials studioDesignSession buildBusinessStudioImageRequest businessStudioCreation
```

## Stage A — Item-first business discovery (Oct 12)

### UX
- The first Business Studio step now begins with **What would you like to create?**
  rather than requiring a merchant username.
- Customers can enter an item or idea, select a category shortcut
  (Clothing, Furniture, Jewelry, Home decor, Accessories, Other),
  and optionally set a city, starting-price budget and **explicit
  currency**. A local, free keyword/budget parser can suggest filters
  (for example, `walnut dining table under ₹25,000` → Furniture and INR
  25000), but never applies those suggestions without the user's click.
  This parser is heuristic, not a paid model or guaranteed understanding.
  The results list supports price sorting only for comparable
  currencies. Location assistance is opt-in through a browser location
  permission request; it is not used or stored automatically.
- Business cards show **actual directory-supplied** merchant name/username,
  city/country, profile/cover image and description where available;
  verified catalog service name, service photo and merchant-denominated
  starting price when available.
- Three result tiers avoid misleading shoppers:
  1. **Matching services:** an actual matching service name/category
     from the checked public merchant catalog and compatible hard budget/
     city filters.
  2. **Other relevant businesses:** an actual related service exists,
     but the precise item, location, starting price or budget may need
     verification.
  3. **More businesses to explore:** no verified match in the sampled
     public catalog (including merchants whose public catalogs could not
     be read). No manufactured services or inferred checkout eligibility.
- Selecting a matching merchant service first opens its real public
  service-details endpoint and starts a **new** Business Studio design
  with the customer's item idea in the existing overall instruction input.
  Version History remains independently accessible.
- Selecting View all services opens the actual merchant's catalog; the
  discovery form stays mounted (hidden while a merchant is selected) and
  remembers search selections, so Change business returns to the previous
  discovery results.
- Customers who already know their Darzee Store username retain a
  secondary, collapsible direct-lookup form. Deep links and Collective
  reopen flows retain their existing entrypoints.

### Existing API boundary and accuracy
- Directory: `portfolio/fetch-all?pageNo=…&pageSize=8`, without passing
  a requested *item* as the directory's merchant-name `query`.
- Verification: the existing anonymous
  `public/commerce/{username}/catalog?count_per_page=24&page_count=1`
  **GET** for each of up to 8 directory businesses per explicitly
  requested discovery page; at most 3 public catalog GETs run concurrently.
  Results are a bounded, **incomplete** sample, not a global service index.
  The UI displays how many businesses it checked and offers explicit
  Check more businesses pagination. A first-page miss is never presented
  as proof the business cannot make an item.
- Category suggestions use keyword heuristics on existing public service
  fields and are not certified merchant categories. Matching is based
  on service records only, never on product-material matches.
- Budget matching uses a positive merchant-listed starting price and a
  valid **same currency**. Unknown price/currency or amounts above budget
  cannot become a budget-confirmed match. No exchange-rate guesses.
  Materials, selected service options, taxes, delivery and merchant quotes
  can still change the final amount.
- Location assistance sends latitude/longitude only if the customer
  explicitly grants browser geolocation permission. An older Fiza directory
  call already supports optional `lat` and `lon` query parameters,
  but backend distance scoring and true nearest-first sorting remain
  **unverified**. We do not invent distances or show radius estimates;
  the client falls back to the normal directory if a coordinate call fails.
  A typed city is a **client-side filter only within sampled businesses**;
  missing city is not treated as a match.
- Customer-safe checkout is still resolved and fail-closed through the
  existing `resolveCommerceBusiness` logic when a customer chooses
  a merchant. We do not promise checkout readiness in discovery or
  add a misleading verified/rating/reviews badge.

### Deferred to Stage B
- Global cross-merchant service/category/price/location index with
  exhaustive filtering, distance/radius/availability ranking.
- Reliable Ready-to-order filter across all merchants when merchant
  commerce-enabled/customer-safe signals are indexed.
- AI-based search parsing, automatically inferred maker capability,
  estimated delivery, ratings or merchant approval.
- Any new backend endpoints, production deployments, POS changes,
  new checkout payloads or payment/credit deductions.

### Local validation (required, not yet independently run)
```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioDiscovery studioOptionPricing studioMaterials studioDesignSession buildBusinessStudioImageRequest businessStudioCreation
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Android smoke test: enter `6 seater dining table`, choose Furniture
and INR 25000, inspect partial results and service labels. Select an
actual service and confirm Step 2 opens real pieces and carries the
customer idea; use Back/Change business and verify prior filters remain.
Test category-only searches, missing-price merchants, business with no
public catalog, mismatched currency, city filter, manual pagination,
explicit denied location permission, and direct @username lookup.
Confirm no geolocation request until clicking Use my location. Confirm
no merchant bearer tokens, invented distances or prices.
Keep PR #7 draft/unmerged until TypeScript, Jest and Android QA pass.

## Stage A discovery refinement — service-level results (Oct 12)

**Reason:** Android screenshots revealed the previous discovery algorithm
selected only *one* matched service per merchant, mislabelled category
matches as item matches, showed oversized merchant cover images, left an
empty wizard footer on Step 1, and sometimes caused mobile horizontal
overflow.

### What changed (frontend-only)
- `classifyDiscoveryServices()` yields **every matching/related real service**
  from a checked public merchant catalog, keyed by real merchant username
  and service ID. Distinct services from one business are distinct cards.
- An item query checks service-title relevance. Specific garment piece
  counts (3-piece vs 5-piece), men's vs women's services, and
  alteration/repair vs new-design intent are distinguished so a related
  service is not advertised as an exact match. Actual Darzee category
  fields are preferred when present; title keywords are a fallback.
- **Category-only browsing** (e.g. Clothing with no item text) now
  surfaces *all* eligible actual listed category services in checked
  catalogs, not just one per merchant; an empty All category displays
  every checked service. Category inference is heuristic for legacy
  services missing a formal category.
- Bounded discovery scans directory businesses in pages of **8**, with
  at most **3 concurrent catalog scans** and **3 public catalog pages
  of up to 24 entries per merchant**. If the returned pagination data
  identifies the last page or yields a short page, scanning stops early.
  This remains partial discovery, not an exhaustive marketplace index.
  Customers can manually Check more businesses; no hidden huge fan-out
  or privileged API tokens are introduced.
- Results display a compact **two-column service-first mobile grid**,
  with the actual service image when provided, merchant name, location
  and merchant-listed starting price. The UI shows the first 12 results
  per section with a Show more action, but counts all matches. Related
  services are separated from matching/category-browse services.
- Merchants without matching public services remain in a collapsed
  **Other businesses to explore** section using compact business cards,
  rather than crowding out services with repeated hero images.
- Tapping a service opens a read-only **Service Preview** sheet, fetched
  from the existing `public/commerce/{username}/services/{id}` endpoint,
  with maker information, service visual, priced starting information
  and public service pieces when present. Only after successful public
  detail fetch is Create my design enabled; selecting it reopens the
  real merchant service in the existing Business Studio flow.
- Search/filters are compact, with city and budget on one responsive
  row; optional location assistance remains opt-in. Category chips have
  *internal* horizontal scrolling, the Studio root clips page overflow,
  and the empty wizard footer is hidden while finding a service.
  More Filters contains permission-based geolocation guidance.
- Exact prices, backend approval, true distance, verified reviews,
  checkout readiness and global coverage are **not** inferred.

### Regression tests and developer QA
The updated `studioDiscovery.test.ts` covers multiple results per
merchant, category-only All browsing, 3-piece vs 5-piece exactness,
plural service names, gender/alteration distinction, authoritative
category precedence, currency-aware budgets and city filtering.

```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioDiscovery studioOptionPricing studioMaterials studioDesignSession buildBusinessStudioImageRequest businessStudioCreation
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Test Clothing with no item query: verify multiple actual services for
the same business appear, grouped under available Clothing services.
Search `3 piece men's suit`: verify a `5 Piece Men's Suit` is related,
not exact, and a dress alteration does not claim to be a new custom
suit. Open one service preview and continue to the real service
configuration. On mobile check category chips scroll only inside their
row; no sideways page pan; no empty Continue footer.
Check errors/failed public catalogs gracefully and no invented listings.

**New TypeScript, Jest and Android E2E checks are still pending following
this refinement.** The user's previous successful Stage A local checks
predated this change. PR #7 stays draft and unmerged.

## Phase 2 frontend — Collective design review and customization

### Customer flows
- Existing Fiza Collective posts with `data.businessStudio.schema === 1`
  present an original real Darzee business/service, public fixed-option
  labels/IDs and saved catalog material references. They now offer **two
  distinct actions**:
  - **Review design with this business:** Reopen original merchant/service,
    verify public fixed choices and saved products against current public
    Darzee details, display the original AI image, and show the saved
    read-only design recipe. Buyers retain the ability to supply **their
    own measurements and service quantity**. For a valid configuration,
    the existing Darzee service sheet receives the fixed selections with
    `lockServiceOptions`, preventing changes to original fixed options.
    Selected separately priced products still require explicit item-cart
    confirmation. This is a review of a design reference, **not merchant
    approval or guaranteed exact-design fulfillment**.
  - **Customize this design:** Reopen the real merchant/service in the
    Business Studio *Customize* step, reusing currently valid public fixed
    selections and catalog material references as inspiration. Customers
    can edit inputs, generate a new Fiza image using the existing coin
    charge, and save their own version; no coins are charged by opening
    or editing. Other creators' private measurements, text notes, uploads
    or generated-version session histories are never imported.
- Current merchant product variants, quantities and stock are fetched
  from existing public product-details reads. Original unavailable service
  choices, missing public catalog materials, and unavailable purchase
  variants produce a visible blocking explanation instead of silently
  substituting merchant choices for a supposedly identical design.
- Existing author-owned per-tab version restoration remains supported.
  Collective review also revalidates older author-owned versions and
  checks original ingredients. Image-version data includes only the
  already existing public-safe `businessStudio` recipe.
- The result screen displays the original image, merchant/service,
  saved piece and option labels, material variants and intended purchase
  quantities. Pricing/availability are **current Darzee data**, not
  historic/posted metadata. Collectively-sourced images are clearly
  labelled unapproved visual references.

### Boundaries
- **No backend/model/schema/POS modification.** No merchant approval
  system, automatic offer/listing, exact-design checkout guarantee,
  product/service bundle checkout, or AI image attachment to final
  Darzee orders has been introduced.
- **No payment changes.** Existing generation coin charge only; opening
  designs/editing remains free. Existing merchant checkout and customer
  authentication contracts are unchanged.
- Other users only recover public fixed-option IDs, material records and
  original image URL; sensitive buyer measurements/instructions are not
  copied from the original creator's local session.
- Missing catalog data must never create a false merchant-approved
  state. Fiza's image can remain visible as inspiration when current
  configuration is unavailable.
- The service review sheet lets the buyer update their own measurements
  and quantity; `lockServiceOptions` applies **only** when reviewing
  the original Collective design, never to normal catalog shopping.

### Targeted validation before merging (still required)
```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand collectiveDesignSafety businessStudioCreation studioDesignSession buildBusinessStudioImageRequest studioMaterials studioOptionPricing studioDiscovery
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Publish a Fiza Business Studio image using the existing test merchant
and the public Fiza Collective action. With a **different Fiza account**,
open the Collective post's details and test both **Review design with
this business** and **Customize this design**. Confirm exact original
public fixed choices are shown in the review, that they cannot be
changed in the service sheet, and that the buyer can still provide
their own measurements. Verify the current service/variant prices
and availability, and that no line is added until explicitly added.
Confirm invalid/removed options and stock block original-design
shopping, while Customize opens editable Studio choices instead.
Check old normal product/service shopping unchanged. Do not execute
real payments or production API tests.

TypeScript, Jest and Android/manual tests for **Phase 2** have
not been independently verified yet. Keep the PR draft and unmerged.
