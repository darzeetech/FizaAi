# Fiza Studio mobile result, saved history, paid extra views, and fabric cart UX

**Scope:** frontend-only, `experiment/fiza-business-ai-studio-v1`, Draft PR #7.
No merge/deploy, no production/auth/backend/POS/payment/coin-balance writes,
no merchant bearer tokens. Backend Draft PR #424 remains unmerged separately.

## Changes in this iteration

1. **Free designs reopen from Version History.** Sidebar selection now
   explicitly switches back to `studioMode='free'`, clears stale Business
   Studio selection, restores the selected image immediately, and does not
   block result navigation on network image decode. Legacy versions with
   invalid JSON still display the image.
2. **No merchant-catalog flash for a saved Business Studio creation.**
   Instead of fetching all catalog services and briefly showing Step 1,
   opening a saved creation resolves its original merchant, fetches the
   one public service and piece configurations, then opens its creation.
   A loader and retry handle slow/error responses. The rest of the product
   catalog is fetched only if the buyer opens the materials-selection step.
3. **Image-first result.** Saved public business recipe is collapsed into
   `View service options, materials and design recipe` and displayed
   below the main gallery. Shortened disclaimers. Header scrolls naturally
   inside the business result; the long sticky step Back/Continue footer
   now lives within the scrollable content with bottom-nav clearance.
4. **Paid additional views for both Studio modes.** Buttons for Back,
   Side and merchant service pieces in Business Studio, plus a custom
   piece request in Free Studio. Each button explicitly asks for the
   current Fiza Coin cost. Only the existing
   `POST fiza/image/edit?id=<sourceImageVersionId>` performs the image
   generation and charges as defined by backend. Fiza's existing balance
   fetch refreshes after success; client never decrements coins manually.
   The main generated image is sent as `topFebric` reference. The source
   business recipe or explicit FREE provenance is retained.
   Generated views are displayed in the existing swipeable gallery.
5. **Grouped view limitation:** Created view versions are generated via
   Fiza's existing child edit API; a browser-tab, account-scoped session
   index groups the results underneath the original image. This alone is
   **not** a durable cross-device/Collective gallery: public read
   contracts for parent/child view labels, visibility and multi-image
   Collective posts require a separate approved backend implementation.
   Do NOT advertise that a new angle is a finalized manufacturing spec.
6. **Selected material variants in Cart.** At the explicit **Buy with this
   business · Review Service** action, add product variants marked
   `Include in order` to Fiza Cart. Never add reference-only items.
   Validate customer-safe merchant, boutique ID, selling currency,
   current variant active/stock/price, quantity and full variant group
   attributes. If **any** purchased variant is unavailable, add **none**
   and explain the error. Cart additions are deduplicated against
   existing identical merchant/item/variant/quantity lines. Current
   Darzee checkout still authoritatively recalculates all pricing,
   taxes and availability. The service itself is separately reviewed
   in the existing FizaCommerceItemSheet and still needs explicit
   Add to Cart; no automatic purchase or external checkout.
7. **Small UX:** After a purchased fabric is in the Fiza cart its card
   says `In cart ✓`; original image and the public-safe recipe are
   still separated from personal buyer measurements. Existing artist
   publication state controls remain unchanged.

## Important known issues / limitations

- Incorrect AI output for a selected item (e.g. a dining table design
  rendered as a fashion model) is a generation/category problem of the
  reused legacy outfit/image API. This patch does NOT solve semantic
  mismatch or guarantee that Back/Side edits reproduce accurate details.
  Reject incorrect results rather than treating them as a manufacture-ready
  specification.
- Strange merchant product thumbnails (e.g. a `Shoes` card with a mobile
  screenshot) originate from real merchant catalog images. Fiza cannot
  guarantee image-content accuracy from the public URLs alone. Merchant
  catalog image curation and optional visual QA are separate work.
- Extra views are not yet included in public Collective posts or persisted
  as a unified multi-view gallery across devices; on another browser only
  backend child version history may exist without view labels.
- Automatic materials are only added at explicit review/purchase intent,
  not during creation or generation. No reference-only material is
  converted into a product sale.
- This change hasn't been independently compiled, Jest-tested or manually
  validated against the Fiza staging paid edit endpoint. Do not infer coin
  deduction/parent version persistence from source alone.

## QA in Android Termux (don't stash/clean local-only files)

```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand studioGeneratedViews studioCartMaterials collectiveDesignRouting buildBusinessStudioImageRequest collectiveDesignSafety businessStudioCreation studioDiscovery studioDesignSession
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Manual staging-only checks **after** TypeScript/Jest pass:

- Open Version History while currently in Business Studio; choose an
  old Create Freely design. Confirm it switches to Free Studio and opens
  the image, even on a slow/invalid image URL (with fallback).
- Reopen saved Business Studio Ladies Suit and 6 Seater Dining Table.
  Confirm no full catalog flashes, only a loading screen then the saved
  design; first viewport is dominated by image and the recipe is folded.
- On Step 4, scroll to Back and View Saved Creation. Buttons must no
  longer be cropped beneath the mobile bottom navigation.
- For a **test Fiza account** with known credits, tap Back View on a
  saved design and confirm coin-cost prompt. Cancel -> no API/coins.
  Confirm -> ONE backend edit and a real generated image, new child
  image-version ID, balance decrement confirmed from backend, visible
  gallery thumb/swipe. Repeat Side and a real service-piece; no automatic
  costly batch calls. Test insufficient coins and API failure.
  **Never run paid generation on production user accounts during QA.**
- For Business Studio choose *Include in order* for real Fabric Brown
  variant and *Visual reference* for a second product. At Review
  Service, verify only Fabric Brown becomes a real Fiza cart product
  with exact variant ID and quantity. Reopen Review Service; don't
  duplicate. Check service still requires separate cart action.
  Test unavailable variant, no price, zero stock, missing merchant
  customer_safe: no partial additions.
- Check cart grouping by merchant; never attach merchant 2's product
  to business 1's service. Verify no leakage of raw generation prompts.
- Test scrolling and UX on small Android viewport with 3-button nav;
  image remains first, headers naturally leave view, action controls
  remain reachable, no horizontal overflow.
- Re-run existing Create Freely, Business Studio, Collective and
  legacy product/service add-to-cart smoke tests.

**Keep Draft PR #7 and backend #424 unmerged pending tests and explicit
stage approval.**

## Independent version selection and authenticated recovery (Oct 12 follow-up)

**Impact:** Business AI Studio now passes grouped Back / Left / Right / Front / piece
version histories and a per-group selector to the shared gallery. Choosing Back V1
does not change Left V2, the original main design, cart, published Collective
state or coin balance. Create Freely also uses the original root image ID when
a child version is opened from global history.

**Data / API / schema:** frontend changes only. No database schema changes,
migrations, new backend APIs, auth tokens in browser requests, coin debit logic,
payment, order write or production configuration changes. Existing authenticated
Fiza `fiza/image/fetch_by_parent` is used for best-effort recovery of saved
child versions and their `studioView` labels; if the response is unavailable,
previously cached tab views remain usable. Backend hydration does not overwrite
a user's explicit selection. A durable multi-device or Collective multi-image
gallery is **not guaranteed** until staging confirms this read contract and
backend retention/ownership rules. Fiza image edits may produce inconsistent
angles; merchant verification remains necessary.

**Developer references:** `studioGeneratedViews.ts` is the view-history read
/ selection / recovery owner; `StudioDesignGallery.tsx` renders each group's
selector; `BusinessAIStudio.tsx` wires UI and calls the existing paid edit
callback; `aifiza.tsx` owns the existing authenticated edit call and coin-balance
refresh. Errors from network hydration leave the current gallery intact; inspect
Fiza request failures and the visible status message in staging.

**Validation pending** after these edits: rerun `npx --no-install tsc --noEmit`
and `CI=true npm test -- --watch=false --runInBand studioGeneratedViews` in
Termux. Verify Back V1 → Back V2 → Back V1 while Left remains unchanged,
reload/reopen, restore on second signed-in browser if API supports it, and
confirm a single staging edit debits the backend-authoritative coin balance once.
Canceling the charge prompt, failures and view switching must debit zero coins.
No end-to-end paid edit or Vercel build was executed by this patch.

**CI note:** at the inspected commit the GitHub Vercel context fails with a
`vercel.com/teams/invite` target rather than a build log. Access/integration
permissions need a team owner to diagnose; do not treat this as a confirmed
source compilation failure or change the linked production project.


## Category-neutral prompts and multi-image generation dialog (October 2026)

**Impact analysis:** Instead of a fashion-style angle sentence, the frontend
now builds image instructions from the real merchant item/service, optional
public category and named components. Main prompts preserve configured
options/material references. For Back, Left, Right, Front and service components,
editing prompts distinguish camera rotation from isolation, demand complete
framing and lock the original design. Unclassified services remain generic.

**UX:** Business AI Studio main-generation review keeps its main prompt
textbox and adds a 1–4 count picker; each successful main image is stored as
its own version in existing version history. Create Freely and Business AI
Studio additional-view buttons open a dialog to enter optional instructions
and select 1–4 images. Images are generated
with existing individual, sequential Fiza edit calls, never retried automatically.
A partial failure stops the batch while previously saved images stay available.
The dialog displays maximum Fiza Coin cost, available balance and privacy notice.
Instructions may persist in Fiza image-version metadata; customers should
avoid entering sensitive personal information.

**Backend/database impact:** No API contract, database schema, migrations,
checkout model, Fiza Coin debit logic, merchant catalog writes, production
configuration or POS changes. The existing legacy fields \`selectedOutfit\`,
\`topFebric\`, \`bottomFebric\` and JSON \`data\` remain. The optional merchant
category is stored only within the existing Fiza image JSON design data;
there is no new Darzee database column or migration.

**Developer references / debugging:** \`studioVisualPrompt.ts\` owns
subject-identity, viewpoint, framing and component guidance.
\`buildBusinessStudioImageRequest.ts\` assembles main prompts;
\`studioGeneratedViews.ts\` builds view edits and embeds optional refinements.
\`StudioViewGenerationDialog.tsx\` owns user consent and count.
\`BusinessAIStudio.tsx\` and \`aifiza.tsx\` keep coin charging and saved
versions on the existing backend responses. Inspect API statuses, saved image
IDs and backend coin balance in staging; do not log full user prompt text.

**Validation pending:** After pulling, run \`npx --no-install tsc --noEmit\`
and \`CI=true npm test -- --watch=false --runInBand studioVisualPrompt
buildBusinessStudioImageRequest studioGeneratedViews\`. Manually check a true
90-degree side profile, 180-degree rear, isolated named component, furniture,
jewelry, unclassified service, optional prompts, image counts 1–4, insufficient
balance, partial failures, main-version quantity and reopening saved views. This feature has not
been independently built or paid-API tested in this connector environment.

**Backend follow-up after controlled staging QA:** Verify the legacy Fiza image
generator truly uses reference images as edit anchors, whether it forces human
fashion subjects from older \`aboutYou\`/\`selectedOutfit\` fields, and whether
its model supports reliable camera rotations and explicit component isolation.
Dedicated image-edit/reference, multi-image persistence, authoritative batch
billing and final selected-view manifests may require separately reviewed
backend changes. Do not claim production-grade visual fidelity from prompts.


## Global sidebar subversions: original design vs generated angles

**Impact:** The global Fiza Version History drawer now nests tagged Fiza
child views (Back, Left, Right and named pieces) under their original
main image, with individually numbered per-view subversions. A click
hydrates the signed-in browser-tab view cache, opens the original root
creation rather than misidentifying the child as a new main Business
creation, and focuses that requested gallery view. Legacy untagged
children remain accessible as `Earlier edits`; malformed legacy JSON
does not break the main history. The drawer no longer labels the number
of saved image rows as Fiza Coins spent — billing amounts cannot be
inferred from a count of versions.

**Backend, database and deployment:** No API endpoints, database schema
changes, migrations, image-edit API, coin debits, production deployment
or Darzee checkout changes. The existing authenticated
`fiza/image/versions` and `fiza/image/fetch_by_parent` results are used
for the sidebar hierarchy, and parent-child relationships are not
invented for similarly named independent main designs.

**Developer references:** `studioHistoryGroups.ts` parses the existing
child `studioView` metadata and retains unknown legacy records.
`StudioSidebar.tsx` renders nested navigation;
`aifiza.tsx` and `BusinessAIStudio.tsx` resolve the original design,
while `StudioDesignGallery.tsx` focuses the selected subview. Use
`studioHistoryGroups.test.ts` for regression checks. Do not log personal
generation prompts or presume that child image count equals coins billed.

**Validation pending:** Run `npx --no-install tsc --noEmit` and
`CI=true npm test -- --watch=false --runInBand studioHistoryGroups
studioGeneratedViews` in Termux. Check Business/Free root selections,
direct Back B2 and Pants P2 clicks, independent angle version choices,
mobile drawer scrolling, older child records, invalid data and
cross-account isolation. Real image consistency is still dependent on
the actual Fiza image model and backend editing semantics, not this UI.


## Oct 14 — In-gallery extra-view generation feedback (local review)

**Impact analysis:** Business and Free Studio close the view-generation settings dialog after confirmation, then display the existing animated main-design loader inside the swipeable gallery for Back/Left/Right/individual-piece generation. A pending thumbnail and image N of total progress are visible. Successful child versions remain in Fiza history; last selected versions regain focus. At 45 seconds without response, show a wait advisory but **do not cancel/retry chargeable requests**. Failures show below the gallery; no additional coins are charged by UI.

**Database/schema impact:** None. No migration, no new backend endpoint, no changes to Fiza Coin charges, and no Collective published multi-view gallery changes. Publishing a finalized public gallery requires a separate backend contract.

**Developer references:** `StudioDesignGallery.tsx` presents pending views and its loader; `BusinessAIStudio.tsx` and `aifiza.tsx` propagate sequential generation state and errors. `StudioViewGenerationDialog.tsx` still collects instructions/count before confirmation. Do not log private instructions, tokens or URLs.

**Validation report:** Source-level edit checks only. Live TypeScript/Jest and staging generation tests remain to be run. Local commands: `npx --no-install tsc --noEmit`, `CI=true npm test -- --watch=false --runInBand studioGeneratedViews studioHistoryGroups`. In approved staging, test one Back request and two Pants variations, modal dismissal, gallery animation, pending tab, progress and stored real version IDs, partial failure, slow-provider advisory, and zero automatic retries.

## Oct 14 — Business Studio public share-link parity

**Impact analysis:** Business Studio Share and WhatsApp now open the same Fiza public link modal used by Create Freely. The saved owner version ID goes to the existing `POST link_share/generate` endpoint and the returned public Fiza route (`/:idd/:id`) is shared—not the S3 image. The direct image Download/Open action is unchanged. Create Freely WhatsApp now uses the returned link string correctly.

**Environment:** The backend builds share links using the request Origin. Localhost URLs work only on that device/network, not for public sharing. Never silently rewrite staging image links to `app.fizaai.com` because production may be unable to decode staging UUIDs. Validate public links on a public frontend backed by the *same* environment.

**Security review needed (Subha):** Existing `FizaLinkShareServiceImpl.generateLink` only checks image existence, not clearly requester ownership; public `decode` returns ImageVersionDTO, including raw generation data. This frontend change does **not** fix backend authorization or data projection. The modal disclosure no longer claims custom instructions are necessarily private. Do not widely roll out public business-share links until authorization and data exposure have been reviewed.

**Database/schema:** No schema changes, migrations, new API endpoints, Fiza Coin deduction, link expiration, or production configuration changes.

**Developer diagnostics:** `BusinessAIStudio.shareCreation` and `aifiza.handleGenerateShareLink` reference this report. Safe logs include error messages only; never log full share links, prompts, or tokens.

**Validation report:** GitHub source-level validation only, not independently built or live tested. Test Business Studio saved creation → Share → Create Link → Share modal → copy/open in isolated same-backend staging browser, WhatsApp, legacy Create Freely sharing, expired/invalid links, and unsaved/inspiration no-share guards. Verify localhost cannot be shared externally.


## Oct 14 — Share link origin mismatch fix

**Impact analysis:** Existing Business Studio and Create Freely links keep using backend-issued saved UUIDs and the public \`/:idd/:id\` viewer. The backend builds links from an Origin header which may differ from the active frontend origin. The client validates the backend URL's Fiza route and UUID then constructs the link against its **current frontend origin**. It does not leak image storage URLs, redirect to a third-party host or silently treat localhost as public.

**Backend/database/schema:** No changes. No migration, backend permissions or Fiza Coin changes. The pre-existing public decode/raw-metadata exposure still needs Subha's security review.

**Developer code/docs:** \`studioShareLink.ts\` and \`studioShareLink.test.ts\` are the validation/normalization unit; \`aifiza.handleGenerateShareLink\` uses it. Do not log UUIDs, image URLs or customer instructions.

**Validation report:** Unit-test cases authored for localhost, cross-origin response, staging, malformed URLs; Node smoke test confirmed the format. Full TypeScript/Jest and browser integration still need verification using \`npx --no-install tsc --noEmit\` and \`CI=true npm test -- --watch=false --runInBand studioShareLink.test.ts\`. A localhost URL cannot be shared outside the device; test a public staging URL connected to the same staging backend separately.
