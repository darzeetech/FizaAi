# Fiza AI Studio shared header cart position — QA

## Impact analysis

- **Root cause verified in source:** `BusinessAIStudio.tsx` injected a global `body:has([data-fiza-business-studio]) button[aria-label^="Open Fiza cart"]` style. It applied `bottom: calc(13.5rem + env(safe-area-inset-bottom)) !important` on mobile and `bottom: 1.5rem !important` on desktop.
- The shared `FizaHeaderCartButton` is relatively positioned inside the global flex header in `aifiza.tsx`. CSS `bottom` shifts a relatively positioned element **up**, explaining the displaced desktop cart and offscreen mobile cart visible in the QA screenshots.
- Removed only the Studio-injected global override. Positioning is again owned by the existing flex header, consistently on Studio, Explore, Collective, Saved and Profile. No cart, badge, checkout, payment, notification, or Fiza token behavior was changed.
- No need for new CSS workarounds, duplicate bag buttons, or artificial fixed-position overlays.

## Developer references and diagnostic logs

- `BusinessAIStudio` in `src/features/studio/business/BusinessAIStudio.tsx`: must not reposition a global/header control using `:has()` or a global `aria-label` selector.
- `FizaHeaderCartButton` in `src/features/commerce/cart/FizaHeaderCartButton.tsx`: shared cart button, item count and `openCart` action.
- `FizaApp` in `src/pages/Fizaai/aifiza.tsx`: mobile and desktop header alignment. Its existing safe diagnostic warnings `FIZA_STUDIO_CART_BUTTON_MISSING` and `FIZA_STUDIO_CART_BUTTON_CLIPPED` continue to report mobile rendering issues without identifiers or cart contents.
- Added source-level regression test `StudioHeaderCartIsolation.test.ts` to prevent reintroduction of the exact global CSS positioning selector.

## Validation and results

- Source inspection: found the exact CSS rule that produces the desktop and mobile offsets.
- Static regression test added; execution must be independently verified.
- Required: Vercel build, compare Studio/Collective header at desktop width and mobile widths, check cart badge/button click while Studio step 1 and step 5, check mobile scrolling and installed PWA.
- The QA screenshots establish symptoms only; no physical-device pass should be claimed without user testing.

## Database and schema changes

**None.** No backend API, database schema, migration, session, checkout or order changes.

## Release

QA staging only; no production release or merge to main until tests and visual checks pass.
