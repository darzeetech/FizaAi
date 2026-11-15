# Collective shoppable-post social row polish

## Scope
- Align shoppable merchant catalog posts with AI/Brought to Life footer ordering:
  **Comments → Share → Like → Favorite**, reusing the same icons, sizes and compact spacing.
- **Collective All:** show the social actions adjacent to the title/details area on desktop, wrapping below gracefully on mobile rather than using a full-width distant footer.
- **Collective Shop:** retain a compact icon row beneath marketplace cards, in the same order; keep the existing grid and purchase navigation unchanged.
- Replace the platform-dependent emoji speech bubble on AI posts with the same outline comment icon as catalog posts.
- Pass through the *optional* backend `commentsCount` value from both Collective feed mapping and catalog-feed reader. Display the real value including zero when supplied; do not substitute fetched-page counts or invent totals. When missing, show 'Comments' (or an icon-only action in compact Shop cards).
- Keep preview catalog engagement read-only until an actual published Collective post ID exists. Existing likes, favorites, share link, and comments sheet handlers remain unchanged.
- Remove the exact text **“Creation source is not yet verified; business search is unavailable.”** from AI card footer; this is a UI-only deletion. Source-verification rules and unauthorized business-search prevention remain in place.

## QA
1. On desktop at ~1440px: Collective All AI and catalog cards share the same Comments / Share / Heart / Star order and similar icon styling; catalog controls fit beside item title.
2. On mobile: actions wrap safely and stay readable; AI post image and full outfit remain uncropped.
3. Collective Shop compact grid: each card has small social icons, no stretched action row or horizontal overflow.
4. Unpublished catalog preview: comments can open a read-only localhost sample, but Like/Favorite/Share remain disabled; no fake counts.
5. Published catalog posts: Like/Favorite still toggle, Share still uses existing link flow, Comments opens on the stable post ID. Optional real `commentsCount` is shown; missing backend field is not misrepresented as 0.
6. AI post with unknown provenance no longer displays the noisy source-warning text; guarded business routing stays unavailable.
7. On clean Windows working directory, run `npx.cmd tsc --noEmit --pretty false` and `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`. Browser QA and normal lint checks are separate gates.

**Not compiled/browser-tested as part of connector edits. Draft, stacked on PR #32; do not merge/deploy without review.**
