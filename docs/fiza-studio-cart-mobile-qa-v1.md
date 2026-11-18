# Fiza AI Studio mobile cart visibility — QA

## Impact analysis

- Keep the shared header shopping bag visible in **Studio** as well as Collective, Explore, Saved and Profile.
- The compact bag now uses a guaranteed 36px mobile width, a 16px SVG icon and its own stacking position. Its item-count badge and existing `FizaCartContext.openCart` behavior are unchanged.
- Do not hide or disable the bag for an empty cart. Do not affect desktop cart, notification bell, tokens, bottom navigation or Studio flow.
- The shared mobile header continues to render the cart unconditionally, regardless of `selectedTab`.
- Existing installed PWA sessions can still hold an older JavaScript bundle until reloaded; this scoped change does not forcibly refresh or discard in-progress Studio work.

## Developer function references and logs

- `FizaHeaderCartButton`: `src/features/commerce/cart/FizaHeaderCartButton.tsx` renders the mobile/desktop cart action and item count.
- `FizaApp` in `src/pages/Fizaai/aifiza.tsx`: the shared mobile header renders the cart, and `inspectCart` checks Studio-button bounds on mount and resize.
- Console warnings `FIZA_STUDIO_CART_BUTTON_MISSING` and `FIZA_STUDIO_CART_BUTTON_CLIPPED` report layout anomalies without customer or cart data.
- Reference document: `docs/fiza-studio-cart-mobile-qa-v1.md`.

## Validation and results

- Added focused Jest component tests for empty cart visibility, compact count and click-to-open behavior, and desktop behavior.
- Source inspection confirmed that the earlier QA JavaScript already contained the cart button for Studio and Collective. The missing bag in the supplied Android screenshot may be a stale client session or a CSS/viewport issue; neither cause has been proven on-device.
- Pending: execute Jest suite, verify Vercel Create React App build, and physically test Chrome mobile and installed QA PWA at `https://qa.fizaai.com` on Studio and Collective.
- QA only. Do not merge or deploy to production until device verification.

## Database/schema impact

**None**. No backend API changes, migrations, tables, columns, permissions or persistent cart-schema changes.
