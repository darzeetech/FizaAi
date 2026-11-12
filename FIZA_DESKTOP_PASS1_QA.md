# Fiza desktop UX — Pass 1

## Impact analysis
Desktop navigation at 768px and above now mirrors the **same five destinations** as the mobile bottom navigation: Explore, Collective, Studio, Favorites, Profile. Both surfaces consume the same `FIZA_NAV_ITEMS` configuration and existing `navigateMobile` callback, preserving state, lazy loading, and auth. Desktop keeps Fiza Coin/Top Up and adds non-routing shortcuts to history and New Design. Profile now opens in a desktop dialog instead of being invisible (previously `md:hidden`), preserving the original UserProfile component and mobile presentation.

## Database/schema and API impact
None. No database schema changes, migrations, new endpoints, payment or Fiza Coin logic, data shape or API calls.

## Developer references and logging
- `MobileBottomNav.FIZA_NAV_ITEMS` is the common navigation source.
- `DesktopNavigation` reuses the existing navigation callback. No analytics or extra auth calls.
- `aifiza.tsx` desktop header and profile presentation only. No new developer logs or sensitive data exposure.
- Business Studio result pass follows in a separate commit on this **main-based isolated review branch**.

## Validation
Code-level checks: same five destinations, no new routing/auth, mobile bottom nav classes unchanged, profile dialog usable by keyboard focus. Full TypeScript, Prettier, Playwright, and Windows browser screenshots **not yet independently tested**. Test at 1280 and 1440 widths, keyboard tab navigation, five destinations, profile close, coins, New Design, history; verify mobile at 390px.

## Desktop Business Studio result — history / preview / actions
**Impact analysis:** When Business Studio reaches step 5, desktop at 1024px and above becomes three columns: (1) independent saved view version selector and prior main versions, (2) the existing reusable StudioDesignGallery with selected large image and independent versions, and (3) Generate Views, Share/WhatsApp, Collective, Edit, and Buy actions in a scrollable right panel. All original controls and existing callbacks were moved, not reimplemented. Mobile remains vertically stacked; the old extra main-version list is only hidden on desktop because history is available at left. Width from 768–1023px stays stacked to avoid squeezed columns. The image gallery is limited to 62dvh only when rendered inside the desktop Business Studio result.

**Database/schema, APIs and coins:** None. The same saved version IDs, owner guards, share/public-gallery endpoints, coin checks, and cart handlers are used. No new SQL/table/migration and no backend requests.

**Developer references:** `BusinessAIStudio.tsx` step-5 grid and existing version-selection callback, `StudioDesignGallery.tsx` optional `desktopCompact` prop. No log/PII changes.

**Validation report:** Source-level control inventories and responsive-class checks only. Full TypeScript/Jest/Prettier and real browser interactions remain pending. Test at 1440×900, 1280×800, 900×700, and 390×844; compare V1/V2 and ensure selected state persists, generate a view, toggle Collective only on review-approved staging backend, verify Share/WhatsApp, edit, buy/cart, browser refresh and sidebar. Ensure no horizontal overflow or nested-scroll traps.

## Desktop review regression checks
- `DesktopNavigation.test.tsx` checks five mobile-parity destinations and reused navigation callback, plus shortcuts.
- Desktop action panel preserves the original guard requiring a saved/reference image before exposing Share, Download, and Generate actions.
- Test 1024px with sidebar open, 1280px, 1440px and 390px.
- Source check only: tests have not yet been run on Windows.

## Pass 1 desktop polish — screenshot validation and mobile reference

**Impact analysis:** Desktop Profile is now a compact 620px dialog with one integrated close control; the original mobile fullscreen layout, back arrow and account actions remain. Desktop Collective cards are capped at 960px and show the whole portrait/landscape image using `object-contain` in a bounded media region; mobile media is unchanged. The desktop Collective details panel now includes the **same already-existing business-design actions** as mobile (review with original business, customize design, saved option/material details), and the free-design find-business route. The existing provenance rules and callbacks are reused; no new commerce logic or alternate-merchant purchase path. The Business Studio desktop action rail no longer creates a second vertical scrollbar; the page scrolls through the tools.

**API, schema, DB and coin impact:** None. No migrations, DB metadata changes, new endpoints, new payment functionality, image generation, authentication or coin logic.

**Developer function references:** `aifiza.tsx` profile overlay; `userProfile.tsx` responsive dismiss button; `CollectiveCard.tsx` desktop media and existing `onOpenBusinessCreation` / `onFindBusinesses` routing; `BusinessAIStudio.tsx` step-5 action panel. No new logs, and do not log saved prompts or user details.

**Validation report:** User's DesktopNavigation Jest test passed 1/1 on the previous commit. This follow-on patch passed source-level invariant checks only. A full TypeScript build, Prettier and desktop/mobile browser regression remain to be run. Check portrait/landscape content (no crop), desktop business-created post CTAs, free-design search, right panel scroll to Buy, compact Profile, and mobile card/actions unchanged at 390px.
