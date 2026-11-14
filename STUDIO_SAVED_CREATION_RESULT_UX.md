# Fiza Studio saved-creation result UX: review handoff

**Isolated frontend branch:** `experiment/fiza-business-ai-studio-v1`
(Draft PR #7). No merge/deploy, no backend, generation billing, POS,
checkout, account authentication or public metadata schema changes.

## Result UX

- Business Studio Step 5 uses a vertically scrolling result. The outer
  app's fixed **mobile** header is hidden on this screen and equivalent
  Fiza / history / coin indicators are placed *inside* the natural
  result scroll. They scroll away with the image; no duplicate sticky
  headers. Desktop header remains unchanged.
- The original fixed **Back / Edit** result footer is removed. **Back
  to design review**, **Edit design** and **Regenerate · review first**
  are regular in-flow actions instead. Other workflow steps retain their
  existing footer.
- `StudioDesignGallery` is shared by Create Freely and Business Studio
  results. It displays the existing main image, supports full-screen
  inspection and is prepared for swipe/thumbnails when multiple **real
  image URLs** are supplied. It never invents or automatically generates
  Back, Side, detail or per-piece images.
- Sharing, opening/downloading and WhatsApp are smaller controls
  below the main image. The design's public recipe, shop flow and
  customer_safe checks are otherwise unchanged.
- The detailed AI reference disclaimer is shortened on the main card,
  but the screen still states that the image is **not a merchant-approved
  final specification** and never claims image attachment to Darzee order.

## Persistent Publish / Unpublish

- The owner's **Business Studio** `fiza/image/versions` entry is
  reopened through Version History, which already knows the real
  image-version ID and `collective` status for that signed-in user.
  These two fields are explicitly carried to the Studio reopening
  action, so the result shows Publish/Unpublish even when the creation
  was generated earlier and is no longer in browser sessionStorage.
  No new version API is called or created.
- A public `data.businessStudio` recipe **cannot grant owner authority**:
  `parseBusinessStudioCreation` never accepts any public
  `ownerVersionId` or `ownerCollective` fields. Other accounts'
  Collective images are read-only reference/inspiration. The
  owner identity comes only from clicking that account's authenticated
  Version History entry or its own locally saved version.
- A previously saved owner version can publish its **original backend
  image version** without needing the current Studio options to
  reconstruct an identical local fingerprint. Before publishing it,
  Fiza asks for privacy confirmation because legacy generation metadata
  may include personal instructions. Brand-new changed/unsaved Studio
  configs cannot be published until regenerated/restored.
- Publish/Unpublish uses the existing authorized
  `fiza/collective/mark_as_collective` /
  `fiza/collective/remove_from_collective` calls. The status changes
  only after successful API response and is reflected in both the
  result view and cached Version History. Unpublishing preserves the
  saved design while removing the public feed post. It doesn't
  automatically confirm feed visibility, which depends on backend.
- Create Freely's existing saved version `currentVersionEntry`
  publishing toggle remains intact, including on reopened versions.
  Its displayed image now shares the gallery component.

## Future scope (not implemented)

- Camera-angle / per-piece generation and consistency references,
  coin pricing for additional images, persistent grouping of named
  views under a design version, grouped public swipe galleries in
  Collective, and attaching approved images to Darzee orders.
- The generator currently returns one image per version; displaying
  multiple named angles without persisted view metadata would be
  misleading. These require a separate reviewed schema/API contract,
  with Business Studio original-merchant exclusivity preserved.

## Required QA before merge

```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand businessStudioCreation studioDesignSession collectiveDesignRouting buildBusinessStudioImageRequest collectiveDesignSafety studioDiscovery
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

On Android:
1. Generate a Business Studio image. Confirm image and action row,
   no sticky Back/Edit result bar, scrolling header/coin balance,
   full-screen image lightbox and existing Shop/cart path.
2. Tap Publish → confirm status, Unpublish → verify status. Close
   result, open Version History, reopen the same saved creation,
   and confirm the owner controls remain present and reflect state.
3. Select a previously saved Business Studio version from another
   browser session if available, with no local saved session record,
   and confirm the same backend version ID is used. Never publish a
   different version or unintentionally charge Fiza Coins.
4. Open the published design with Account B through Collective.
   It must NOT offer publish/unpublish. It must remain original
   business only, and price/options/customer_safe revalidation apply.
5. Create Freely → generate and reopen old saved version. Verify
   main image, existing publishing toggle and no surprise coin charge.
   Do not expect Back/Side/Piece images before their own later phase.
6. Verify navigation from result to editing or Version History,
   bottom nav/cart overlays, screen rotation and mobile scroll; test
   Chrome/Termux and a second viewport.

New TypeScript/Jest/mobile QA has **NOT** been independently run
after these commits. Keep PR #7 draft, unmerged and undeployed.
