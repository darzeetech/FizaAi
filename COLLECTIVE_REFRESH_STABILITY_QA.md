# Collective refresh-hint flicker regression

## Impact analysis
The October 14 Chrome mobile screen recording shows "Check for new posts" flashing while scrolling through cards. The prior hint was conditionally rendered based on **scroll direction**, and its sticky wrapper added height to the scrolling feed. Showing/hiding the wrapper shifted cards, affecting scroll detection and creating a layout-feedback loop.

The fix is local to \`src/pages/Fizaai/Collective.tsx\`. A suggested refresh stays visible until refreshed or automatically revalidated near the top, independent of tiny scroll-direction changes. Its sticky overlay has **zero layout height** so it cannot push cards down. Tapping it dismisses the hint, jumps to the top immediately, then calls the existing refresh callback; no smooth-scroll animation competes with feed page replacement.

Other header collapse rules, sorting, filters, pagination, cards and media URLs are unchanged. Automatic periodic revalidation still happens at the top (every 60 seconds) and doesn't interrupt people reading older posts.

## Database/schema and API impact
**None**. No database changes, migrations, backend work, new API requests, new cache layer, or image-generation/payment behavior.

## Developer references and logs
- \`Collective.refreshFeed\`: existing refresh callback; unchanged API.
- \`Collective\` periodic revalidation effect: clears the hint when revalidating at top.
- \`Collective\` "Check for new posts" handler: stable sticky zero-height overlay, instant scroll then refresh.
- No new logs. Inspect browser devtools/network for request counts if flickering persists. Do not log tokens or user details.

## Validation report
**Static source checks:** verified the hint no longer depends on \`compactControlsVisible\`, wrapper has \`h-0\`, scroll uses \`auto\`, and the existing periodic callback still runs.

**Pending:** run \`npx --no-install tsc --noEmit\`, Prettier check for the changed TSX and mobile Chrome regression on the existing local frontend branch. Reproduce: scroll down through 20+ posts for 60+ seconds, observe the hint stays visually stable and the surrounding cards don't jump; tap once to jump up and refresh, verify no duplicate loads; switch Latest/Popular and return, verify pagination, swipe galleries, and other sections are unaffected.

**Deployment:** review-only branch. Never merge/deploy without validation.
