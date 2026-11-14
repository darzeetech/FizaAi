# Fiza PDP and Context-Specific AI — corrective review

## Impact analysis

This review branch is based on frontend `main` with a snapshot of the previous premium-PDP review branch. This change is **not merged or deployed**.

### PDP and navigation
- `normalizeCustomerCommerceDetail.ts` preserves a non-empty merchant product/service description from detail or list, rather than allowing an empty detail description to overwrite the listing. `itemDescription.ts` accepts additional common merchant description fields. The customer-facing PDP already renders the description when present.
- Service PDP removes the redundant global `Enter now / Add later` measurements card. The existing **per-piece** measurements editor remains and calls the same customer-safe Darzee public measurements endpoint for that piece. A merchant, not Fiza, configures the actual measurements/units/reference art.
- Service options editor uses compact cards (two columns on mobile, three/four on larger screens), with contained images limited to about 94–112px instead of huge graphics.
- The global design-history drawer renders from Explore, Collective, Studio and other sections; selecting a design already routes into Studio. The drawer overlays the page rather than occupying a permanent 320px left column.

### Context-specific AI — both Studio journeys
- `studioGenerationContext.ts` provides a shared classification and presentation policy. **Furniture and non-wearables** use product-only framing and ignore a customer profile image. **Wearables** use an anonymous model by default; the user can explicitly select a saved profile photo or object-only presentation. No personal photo is attached automatically.
- `buildBusinessStudioImageRequest.ts` consumes the explicit Business Studio visual mode and, only if checked, dimensions from that merchant's configured service-piece measurement definitions. Values stay out of the public `businessStudio` recipe object, but **the image generation API may retain the full generation JSON**. Its persisted version records and public sharing require further server-side privacy review.
- Business Studio review step offers the above presentation choices and optional merchant-configured measurement values. Existing merchant pricing, catalog products, piece options, variants and checkout remain unchanged. Reset/new designs clear the context selections.
- Create Freely offers the same presentation choices and optional category-aware dimension presets (wearables, furniture, jewellery, pottery, other). It includes dimensions in the prompt only after the user explicitly checks the opt-in. Dimensions guide proportions, **never show as labels, arrows, rulers or a technical diagram**.

## Backend, database and security

**No database schema migrations**, tables, backend code or new public APIs in this frontend PR. The current Fiza generation endpoint receives JSON `data` and stores image version history; sending a profile URL or numerical measurement context there is an intentional user-controlled action, **not a guarantee of privacy or that the AI model accurately reproduces that person**. Avoid sharing or publishing versions containing personal imagery, body measurements, sensitive location/layout measurements, or confidential instructions until a backend private-context contract is verified.

Existing checkout remains server-authoritative; the visual measurements are **not Darzee order/customer measurements** and are not copied into cart or POS. The checkout PDP continues to use the merchant-configured per-piece measurement fields independently.

No personal photos, prompts, body sizes, access tokens or full generated request payloads should appear in application logs or public design recipe metadata. Existing structured generation-error logs are unchanged; they should contain safe version/service IDs and status only.

## Developer references / function comments

- `normalizeCustomerCommerceDetail` and `catalogItemDescription`: merchant description fallback
- `FizaCommerceItemSheet` / `FizaOptionImage`: options, measurements and compact photos
- `aifiza.tsx` / `handleShowStudio` / `handleVersionSelect`: globally accessible design history
- `studioSubjectIsWearable`, `studioDimensionPresets`, `studioVisualContext`, `safeVisualDimensions`: no automatic user-photo context and bounded dimensions
- `buildBusinessStudioImageRequest` and `BusinessAIStudio`: category-aware merchant visual guidance and explicit private-context choices
- `handleGeneratePreview` in `aifiza.tsx`: matching Create Freely controls and request

## Tests added

- `normalizeCustomerCommerceDetail.test.ts`: description preservation from product detail, empty detail to list fallback and service description
- `studioGenerationContext.test.ts`: wearable vs nonwearable, category presets, explicit HTTPS photo consent, nonnumeric dimension rejection
- `buildBusinessStudioImageRequest.test.ts`: furniture ignores photo, default image has no photo, opt-in wearer/dimensions omit measurement fields from public recipe

## QA status and local validation

Code committed for review; **automated tests and device/browser checks have not yet been executed or claimed passed**. Run:

```powershell
npx.cmd tsc --noEmit
npm.cmd test -- --watch=false --runInBand studioGenerationContext.test.ts buildBusinessStudioImageRequest.test.ts normalizeCustomerCommerceDetail.test.ts
npx.cmd prettier --check src/features/studio/business/studioGenerationContext.ts src/features/studio/business/BusinessAIStudio.tsx src/pages/Fizaai/aifiza.tsx src/features/commerce/item/FizaCommerceItemSheet.tsx
```

Manual regression:
1. Explore → History opens over the page; select a free and a business version, each opens appropriate Studio mode. Check desktop and mobile.
2. Product with empty detail description but nonempty public list description must display the original copy; products with no description must not invent content.
3. Three-piece service PDP: no duplicate global measurements card, correct merchant-configured fields for each piece, options/images compact. Verify Add to Cart and Quick Checkout as before.
4. Business Studio: furniture design never references wearer/profile even after choosing profile; blazer defaults to anonymous model; explicit wearer selection uses valid existing profile URL.
5. Business Studio: merchant-configured dimensions appear per piece; unchecked dimensions are absent from generation request and saved public recipe. Test values/units without exposing actual personal measurements.
6. Create Freely: category-specific dimension fields, mode preference, reset when beginning a new design and preserve original images where expected.
7. Photo and dimensions may persist within image history: inspect staging preview/access controls before allowing public deployment. The backend must split **private generation context** from **public Collective recipe** if private details are to be safely used and shared.

### Remaining dependency
Actual photographic resemblance, persistence/security of `aboutYou`, and guaranteed use of measurements by the image model require backend/image-generation validation. This PR does not claim image accuracy or confidentiality from the current endpoint.

## Material estimator rollback / sidebar-only integration

**Change requested:** Material estimation is deferred. The unmerged frontend PR #15 is closed without merging its estimator, material review UI, or tests. No new material-estimation code is introduced into this branch.

**Impact analysis:** The approved sidebar presentation from PR #15 is ported directly onto the existing `experiment/fiza-pdp-context-ai-final-pass-v1` history implementation. The raster pencil/search/sidebar buttons become consistent Feather icons; the search field expands, receives focus and closes using Escape or X, while saved version history, nested groups and selection handlers stay unchanged. The drawer's Plus reuses `handleStartNewDesign`, matching the desktop navigation shortcut and starting a fresh Business Studio session from any page.

**Database/schema/API impact:** None. No migrations, endpoint changes, material calculation, inventory changes, checkout or payment logic changes.

**Developer references/logging:** `StudioSidebar.tsx` history header uses existing `searchQuery`, `filteredGroupedItems`, `onNewOutfit`, `setShowStudio`; `aifiza.tsx` provides `handleStartNewDesign` as the shared new-design callback. No new logs, no private data or token logging.

**Validation report:** Static source invariants checked: history-group implementation preserved; all new icons are exported by react-icons/fi; old raster control imports and old onNewOutfit binding removed; navigation and PDP modules otherwise unchanged. **Build, Prettier, Jest and local browser interactions have not yet been independently executed.** Windows review should run TypeScript, check desktop header at 1280/1440px and mobile 390px, test search autofocus/Escape, version opening and new design while browsing Collective.
