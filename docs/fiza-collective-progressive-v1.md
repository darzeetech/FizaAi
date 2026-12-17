# Fiza Collective progressive loading — PERF-07D

## Impact analysis
- Based on Fiza main. Collective All previously waited for both design and verified-review requests to settle before rendering either. Latest can now render the first settled source; Popular waits for the ranked design source before showing reviews. Design data can render without waiting for reviews. Later arrivals follow the existing session timeline rules: older rows append, newer rows wait behind the existing Show action. No global chronology/ranking claim for independent feeds.
- Guard review readiness by requested sort, retain existing timeline scope/reset and duplicate controls. Avoid full design skeleton above already visible reviews and avoid premature empty message while either source is pending. Review failure has independent retry; design and catalogue remain usable. AI Creations/Brought to Life pagination no longer waits for reviews or requests review pages. All automatic paging retains existing readiness and stationary-sentinel safeguards.
- Existing global catalog_feed SQL paging, currency rules, separate Shop/Reviews surfaces, review ranking, user actions, account-specific data and media behavior remain unchanged. No request caching or backend work in this PR.
- No checkout, order, cart, FCM, AI Studio, schema, migration, dependencies, environment or deployment changes. No actual latency measured. First-ready Latest ordering intentionally differs from initial two-source seed; explicit Show restores chronological order for available rows. Slow source entries may be deferred until Show, so QA reading stability and discoverability.

## Developer references and diagnostics
- Collective.tsx: loadVerifiedReviews, sourceReadiness, combinedAllPosts, timeline reconciliation, auto-page observer, empty/loading/error rendering.
- collectiveFeedUtils.ts: collectiveSourceReadiness; existing collectiveTimeline.ts stable session functions.
- Existing diagnostics unchanged. No new raw review, user, URL or token logging.

## Validation
- Added source readiness and stable late-arrival timeline unit tests; no-deploy CI checks formatting, TypeScript, existing feed/paging tests and build.
- Backend price PR #1132 correction: 40/40 tests and package passed (49915334462). Fiza #122 server-filter jobs failed before any steps, logs unavailable; retry requested for dedicated job. This independent branch does not depend on #122.
- Required QA: Latest with slow reviews/designs in both orders; Popular design ranking; error/retry; filter/sort switching; design-only paging; All pending Show; public and mobile/desktop scroll. No device/browser test or performance result claimed at creation.
- Rollback by reverting this feature commit. No migration rollback. Draft; no merge or explicit deployment.

## Darzee-owned repository port
- Ported from Nitish0604/Darzee-Fizaai #123 onto darzeetech/FizaAi main c741b95. Touched base files match exactly; target CI and actual device QA pending. Existing checkout/environment changes preserved.
