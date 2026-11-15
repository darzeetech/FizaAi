# Fiza AI — Explore scroll ownership & public discovery (Phase 1)

## Impact analysis
- Fixes the Explore page repeatedly jumping on desktop by preserving document scroll instead of forcing `window.scrollTo(0, 0)` when business pages/pagination change.
- Explicit scroll ownership: desktop (width >=768px) uses document/window scroll, mobile uses the nested `Explore` feed scroller. Preserve scroll position when opening a merchant, returning to Explore and switching tabs. Restore only on initial mount or return, never as new cards append.
- The frontend directory API contract remains `GET /portfolio/fetch-all`; backend's separate feature PR changes subscription eligibility without changing the response shape. No card or customer data visibility logic is weakened in the client.
- **Database schema/migrations:** NONE. No backend migrations required for this UI change.

## Developer function references
- `MarketplaceExplore.openBusiness`: saves the actual desktop `window.scrollY` or mobile `element.scrollTop` and business card anchor.
- `MarketplaceExplore.useLayoutEffect`: one-time scroll restoration, adjusts for the selected card's changing vertical position and never unconditionally zeros document scroll.
- `MarketplaceExplore.useEffect(onDesktopScroll)`: passive listener tracks desktop scroll while Explore is active; scroll event handler on the nested feed only handles mobile.
- Browser logging should report scroll owner and entry/exit transitions only when debugging, not coordinates/address, tokens or customer-specific content. No new runtime logs are necessary beyond existing developer tracing.

## Validation
- Source audit showed `window.scrollTo(0, 0)` in a layout effect depending on business visibility, saved scroll and visible result count, with desktop content using `md:overflow-visible`. Scroll listener previously only captured nested `div.scrollTop`, which stays at 0 on desktop.
- **Pending CI:** TypeScript/Prettier/build. **Pending browser QA:** desktop mouse wheel/trackpad, mobile swipes, return from merchant details, tabs, header collapsing, filter overlay, several pages of data, pull to refresh, and slow images. No automatic live browser test has been run.
- Rollback: revert one file `src/pages/Fizaai/MarketplaceExplore.tsx`; no other app requires redeploy.
