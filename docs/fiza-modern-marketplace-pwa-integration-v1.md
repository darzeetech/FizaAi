# Fiza AI modern marketplace PWA integration v1

## Impact analysis
- New integration branch originates from frontend `main`, then preserves the complete newest reviewed Fiza AI marketplace snapshot `03965d4410be9bbdd735c7280642f8a4d002f26d` via an explicit two-parent integration commit. GitHub comparison establishes that the local main approval/CDN commit `8a82f82d5418768bfef8162ddd9b9253c78580af` is an ancestor of this notification snapshot; no separate manual merge is necessary.
- Add the feature-flagged Fiza AI PWA installation invitation from draft PR #69 to the newer marketplace, approval, checkout, CDN and global notification inbox snapshot. This change does not alter the source files for Business Studio, notification inbox, order approval, checkout, payment, or merchant selection.
- Manifest has universal Fiza AI name/icons, root `/` start URL, `/` scope, standalone display, and Fiza colors. Installation invitation appears after 2 clicks and a 20-second delay on the home route only. It is optional, suppresses itself in standalone mode, offers native install when supported or OS help otherwise, allows dismissal for 14 days, and limits impressions to 2 in 30 days. Does not interrupt checkout.
- `REACT_APP_PWA_INSTALL_PROMPT_ENABLED=true` opts into this UI at build time, default OFF. Existing marketplace notification/approval feature flags remain separate and are not implicitly turned on or changed.
- No database schema change, backend endpoint change, Firebase Cloud Messaging, push subscription, service worker, offline caching, checkout or production deployment.

## Function, logging, and QA references
- `src/features/pwa/FizaInstallInvitation.tsx`: `installed`, `canShow`, `recordImpression`, `FizaInstallInvitation`, `install`, `dismiss`. Uses local storage keys `fiza:pwa-install-dismissed-until` and `fiza:pwa-install-impressions`. No device/customer secrets or personal data logged.
- `src/App.tsx`: mounts the install invitation above the marketplace router; the component is independently gated and disabled by default.
- `public/manifest.json`: app identity, icon paths, and root app scope; verify real 192/512 icons in browser Application → Manifest.
- CI runs `npm ci`, scoped Prettier, TypeScript, and React build with the PWA feature flag on. Real installation must be tested on an approved stable HTTPS origin (or localhost for desktop browser), with Android Chrome and iOS Safari Home Screen.
- Before release, verify that Marketplace Explore/Collective/Studio, AI approvals and exact quote checkout, order history, and selected-business vs global notifications retain their current behavior. The older PWA-only branch PR #69 must not be merged over this newer marketplace work.
- Unit/integration CI only verifies compile and scoped formatting; it does **not** prove that PWA meets browser installability requirements or that checkout and notifications work end-to-end.

## CI build baseline / known blocker
- The first integration run on commit `3bc9b954a552b4ba4ae5623428a8c7504d6fe9e1` passed scoped Prettier and TypeScript but **failed the full Create React App build at repository-wide ESLint**. Examples include `src/features/commerce/addresses/addressPresentation.ts` and various preexisting marketplace files. The PWA files did not appear among those reported errors. CI evidence: https://github.com/Nitish0604/Darzee-Fizaai/actions/runs/43147074640 .
- Subsequent PWA preview CI uses an **explicit** strict ESLint run for `src/App.tsx` and `src/features/pwa/FizaInstallInvitation.tsx` and separately runs focused notification regression tests, TypeScript and the production bundle with `DISABLE_ESLINT_PLUGIN=true`. This workaround is used ONLY in the QA bundling job, and is **not a lint pass of the full repository**. The existing errors remain a pre-release cleanup item; no production settings or lint config are changed.
- User confirmed the notifications worktree starts and its modern UI functions under `DISABLE_ESLINT_PLUGIN=true` on Windows. This does not independently validate every checkout/approval workflow.
