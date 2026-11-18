# Fiza AI modern marketplace PWA integration v1

## Impact analysis
- New integration branch originates from frontend `main`, then preserves the complete newest reviewed Fiza AI marketplace snapshot `03965d4410be9bbdd735c7280642f8a4d002f26d` via an explicit two-parent integration commit. GitHub comparison establishes that the local main approval/CDN commit `8a82f82d5418768bfef8162ddd9b9253c78580af` is an ancestor of this notification snapshot; no separate manual merge is necessary.
- Add the feature-flagged Fiza AI PWA installation invitation from draft PR #69 to the newer marketplace, approval, checkout, CDN and global notification inbox snapshot. This change does not alter the source files for Business Studio, notification inbox, order approval, checkout, payment, or merchant selection.
- Manifest has universal Fiza AI name/icons, root `/` start URL, `/` scope, standalone display, and Fiza colors. Installation invitation appears immediately on the homepage without clicks, timers or impression caps. It is optional, hides in standalone mode and when navigating away from the homepage (including checkout/payment/cart routes), supports native install if offered by Chrome or platform installation instructions otherwise, and allows dismissal for 7 days.
- `REACT_APP_PWA_INSTALL_PROMPT_ENABLED=true` opts into this UI at build time, default OFF. Existing marketplace notification/approval feature flags remain separate and are not implicitly turned on or changed.
- No database schema change, backend endpoint change, Firebase Cloud Messaging, push subscription, service worker, offline caching, checkout or production deployment.

## Function, logging, and QA references
- `src/features/pwa/FizaInstallInvitation.tsx`: `installed`, `canShow`, `FizaInstallInvitation`, `install`, `dismiss`. Only persists `fiza:pwa-install-dismissed-until` (7-day timestamp). No 2-click/20-second logic, impression record, customer data or secrets logged.
- `src/App.tsx`: remains the marketplace router host. `src/router/RootLayout.tsx`: mounts the invitation inside React Router, receives the live `pathname` to hide promptly on any non-home route, and aligns the document title and favicon with the approved Fiza AI branding. The component stays independently gated and disabled by default.
- `public/manifest.json`: app identity, icon paths, and root app scope; verify real 192/512 icons in browser Application → Manifest.
- CI runs `npm ci`, scoped Prettier/ESLint for the touched PWA/router files, focused immediate-visibility/dismissal/component tests, TypeScript, existing inbox regressions, and the QA React build with the PWA feature flag on. Real installation must be tested on an approved stable HTTPS origin (or localhost for desktop browser), with Android Chrome and iOS Safari Home Screen.
- Before release, verify that Marketplace Explore/Collective/Studio, AI approvals and exact quote checkout, order history, and selected-business vs global notifications retain their current behavior. The older PWA-only branch PR #69 must not be merged over this newer marketplace work.
- Unit/integration CI only verifies compile and scoped formatting; it does **not** prove that PWA meets browser installability requirements or that checkout and notifications work end-to-end.

## CI build baseline / known blocker
- The first integration run on commit `3bc9b954a552b4ba4ae5623428a8c7504d6fe9e1` passed scoped Prettier and TypeScript but **failed the full Create React App build at repository-wide ESLint**. Examples include `src/features/commerce/addresses/addressPresentation.ts` and various preexisting marketplace files. The PWA files did not appear among those reported errors. CI evidence: https://github.com/Nitish0604/Darzee-Fizaai/actions/runs/43147074640 .
- Subsequent PWA preview CI uses an **explicit** strict ESLint run for `src/App.tsx` and `src/features/pwa/FizaInstallInvitation.tsx` and separately runs focused notification regression tests, TypeScript and the production bundle with `DISABLE_ESLINT_PLUGIN=true`. This workaround is used ONLY in the QA bundling job, and is **not a lint pass of the full repository**. The existing errors remain a pre-release cleanup item; no production settings or lint config are changed.
- User confirmed the notifications worktree starts and its modern UI functions under `DISABLE_ESLINT_PLUGIN=true` on Windows. This does not independently validate every checkout/approval workflow.

## Approved Fiza AI installation branding (11 Nov 2026)
- User approved the refined plum-square / white four-point sparkle identity shown in the supplied Fiza UI screenshot and the resulting high-resolution image preview. Installation assets use this same geometric mark, rendered cleanly at 192×192 and 512×512. Icons have full plum bleed with a central white star, making them suitable for Android adaptive-icon masking and iOS rounded Home Screen presentation. The icon master is represented as `public/fiza-sparkle.svg`; the PNGs are optimized raster derivatives.
- Install name and short name are exactly **Fiza AI**, not `Fiza AI — Fashion Design Studio`. The manifest declares `id: "/"`, `start_url: "/"`, `scope: "/"`, explicit correct 192/512 PNG sizes and `purpose: any maskable`. The old 32×32 `faviconone.png` entry falsely advertising 64/24/16 sizes was removed from the manifest; the browser favicon and Apple touch icon use the new mark.
- `public/index.html`: theme color, favicon, Apple touch icon, and document title updated to match installed app branding. No in-app navigation logo was edited, since this change targets browser/PWA metadata only; a future logo unification can reuse the same asset.
- QA: Inspect Chrome Application → Manifest after hard reload; confirm name/short name, zero incorrect icon-size warnings, both PNGs return 200, standalone, scoped root ID. Chrome's optional rich-install screenshot warnings may still appear: these are not basic install blockers. Check Android Chrome and iOS Safari installed name, icon, and launch behavior on an HTTPS QA origin. Users may need to remove a previously installed icon to see newly cached branding.
- No schema migrations, backend changes, checkout changes, notification behavior changes, or new developer logs.

## Immediate invitation policy revision (12 Nov 2026)
- The user explicitly approved immediate first-visit/homepage invitation instead of the inconsistent 2-click + 20-second engagement timer. This replaces the old 14-day dismissal and 2-impressions/30-day cap with one **7-day** dismissal timestamp. The existing storage key is intentionally reused; previous dismissals may still retain their old expiration until cleared or elapsed. This is a local browser state condition, not a deployment defect.
- `FizaInstallInvitation({ pathname })` receives the active route from `RootLayout`; it initializes visible on an eligible homepage visit and re-checks after navigation, suppresses in standalone mode, and responds to the browser `appinstalled` event. Checkout/payment/cart routes are non-home routes. Browser-native installation still depends on an actual `beforeinstallprompt` event; if absent, the button displays manual installation instructions. No artificial permission prompts or FCM calls.
- `RootLayout` also updates the browser tab title and favicon to Fiza AI/sparkle, removing its older override of the approved PWA branding.
- Validation: on a fresh local origin, the banner appears upon `/` mounting; X/Not now sets `fiza:pwa-install-dismissed-until` to seven days from dismissal; reload within the week hides it; navigate to checkout/other routes hides it; appinstalled/standalone suppress it; no native install event displays instructions. Automated focused tests verify immediate display, dismissal and route hiding.
- Browser QA after pulling newest draft PR #70: local `npm start` on port 3000 with `REACT_APP_PWA_INSTALL_PROMPT_ENABLED=true`; no wait/click condition. Existing Chrome storage may contain an old 14-day cooldown. To test fresh-visit only, clear `fiza:pwa-install-dismissed-until` for localhost:3000 (not all site data) and reload. Confirm no changes in checkout, approvals or notifications. No DB change or backend changes.

## Development-only mobile OTP same-origin proxy (12 Nov 2026)

### Impact analysis / security boundaries
- User reproduced `OPTIONS https://backend.stage.darzeeapp.com/api/v1/auth/user/generate_otp` returning **403** from a Cloudflare Quick Tunnel. The browser prevented the following POST, surfacing `Failed to fetch`. The cause is a rejected CORS preflight from the temporary origin, not the PWA installation invitation.
- `src/setupProxy.js` adds an opt-in **Create React App development server** reverse proxy at `/__fiza_dev_api/api/v1/auth/user/{generate_otp,verify_otp,refresh_token}`. Only `POST` and exactly these three routes are forwarded to the fixed HTTPS `backend.stage.darzeeapp.com`. All other prefixed paths receive 404, non-POST requests 405. No arbitrary target URL and no production server proxy. The reverse proxy strips transient browser Origin and Referer before forwarding the server-side request. Actual staging auth/OTP validation, rate limits, and user permissions are unchanged.
- `src/utils/apiUrl.ts` adds `resolveDevelopmentAuthApiUrl(baseUrl, endpoint, enabled)` for *only* those auth routes, *only* when the base host is the expected staging HTTPS host. `src/utils/apiRequest.tsx` calls this resolver when both `NODE_ENV=development` and `REACT_APP_FIZA_LOCAL_API_PROXY_ENABLED=true`; it also routes refresh-token calls through the proxy. Flag defaults OFF, and bundling for production never enables this behavior.
- Existing direct commerce and AI approval clients require absolute `REACT_APP_BASE_API_URL=https://backend.stage.darzeeapp.com` to enforce staging-only writes. **Do not set `REACT_APP_BASE_API_URL` to a relative URL**: those checks are intentionally preserved. Checkout, design approvals, other APIs, authentication validation and notification requests are NOT proxied; they still need normal CORS authorization for a public tunnel origin. This is an OTP login test workaround, not a general staging CORS fix.
- No DB schema migration, API contract change, Spring Security modification, Firebase change, FCM change or production deployment. Do not expose the development tunnel beyond a temporary QA window; keep staging OTP rate limiting enforced. Avoid logging phone numbers, OTPs or auth tokens.

### Port 3000 QA runbook (Windows PowerShell)
```powershell
cd C:\Users\Tushar\Darzee-Fizaai-PWA-Integrated
git status --short
git fetch origin feature/fiza-modern-marketplace-pwa-integration-v1
git switch --detach origin/feature/fiza-modern-marketplace-pwa-integration-v1
$env:HOST = "0.0.0.0"
$env:PORT = "3000"
$env:DISABLE_ESLINT_PLUGIN = "true"
$env:REACT_APP_FIZA_LOCAL_API_PROXY_ENABLED = "true"
$env:REACT_APP_PWA_INSTALL_PROMPT_ENABLED = "true"
$env:REACT_APP_FIZA_MARKETPLACE_INBOX_ENABLED = "true"
$env:REACT_APP_FIZA_AI_APPROVAL_ENABLED = "true"
# Leave REACT_APP_BASE_API_URL at the configured absolute HTTPS staging backend.
npm start
```
- Run `cloudflared tunnel --url http://localhost:3000` in another terminal for mobile HTTPS testing. Navigate to its temporary HTTPS URL and try the normal test-account OTP flow. In DevTools Network, **Send OTP** should now request `https://<tunnel-host>/__fiza_dev_api/api/v1/auth/user/generate_otp`, *not* `https://backend.stage.darzeeapp.com/api/v1/auth/user/generate_otp`; the local CRA dev server forwards it to staging. The browser should not issue a cross-origin preflight for this request. Do not submit real customer phone numbers or actual OTP secrets in screenshots.
- Expected behavior: test OTP send + verify work if backend auth permits the supplied phone/test account. An application-level 4xx from staging can still occur, and further non-OTP API calls may still encounter staging CORS restrictions, which require separate investigation.
- Stop CRA/tunnel after testing. To disable proxy without code changes, stop/restart npm with `$env:REACT_APP_FIZA_LOCAL_API_PROXY_ENABLED = "false"`. Do not commit or deploy local tunnel URLs.

### Tests / diagnostic logging
- `src/utils/apiUrl.test.ts`: scoped tests for three allowed auth routes, flag disabled, wrong host, malicious lookalikes, non-auth checkout/approval routes, and absolute links. Proxy middleware itself must be manually verified from Chrome Network under localhost and HTTPS tunnel; routing unit tests alone do not verify upstream behavior.
- `src/setupProxy.js`: developer logs only HTTP method/path via `[fiza-dev-auth-proxy]`; no request body, phone, OTP, cookie or Authorization logging. On connectivity failures it logs only an error code and returns generic 502.
- CI includes scoped TypeScript, formatting, lint of touched TS files, auth resolver tests and PWA regression tests. A green CI doesn't prove mobile OTP delivery or upstream rate-limit handling.
