# Fiza AI QA: one-row mobile navigation and deterministic Web Push test (v2)

## Impact analysis

- **Frontend branch:** `feature/fiza-qa-one-row-header-push-delivery-v2` continues the main-derived Fiza FCM QA integration branch `feature/fiza-modern-web-fcm-v1`; it is not a production `main` merge. QA Vercel project `fizaai-fcm-qa` serves `https://qa.fizaai.com`.
- **Mobile shell:** `FizaAI` uses a single row for the page title / Studio history shortcut, notification bell, compact cart and Fiza coin balance/top-up button. The header collapses when an independently scrolling feed moves past its threshold and reappears at its top; the fixed bottom navigation remains visible. Collective no longer inserts its own second mobile header; desktop navigation is not modified.
- **Mobile notifications:** `FizaApprovalUpdates` renders a full-height right-side drawer via `createPortal(document.body)` on mobile, so it cannot be clipped by the header or Studio overflow containers. The existing anchored desktop panel is retained. The drawer supports backdrop dismissal and Escape, scrolls its body, and retains All notifications and global Design history across businesses.
- **Push lifecycle:** `FizaWebPushOptIn.registerPushWorker` uses dedicated `/fiza-push/` scope for `/firebase-messaging-sw.js`, leaving the root-scope PWA worker undisturbed. Previously opted-in, authenticated devices are migrated to the new scope without re-prompting for permission, and the token is re-registered with the existing authenticated API. Sign-out and disable clear the scope-migration marker and revoke the registered token.
- **Test delivery:** The staging backend QA test endpoint now sends **data-only** FCM test pushes. Foreground `onMessage` requests one native notification via the push service worker; background `onBackgroundMessage` in `public/firebase-messaging-sw.js` shows one native notification, and the notificationclick handler navigates only to `https://qa.fizaai.com/`. Ordinary non-QA notification messages retain Firebase SDK behavior. Unlike the former notification payload, the SDK cannot double-display the QA test.
- **Events/scope:** Normal marketplace web push delivery remains disabled in staging (`marketplace.notifications.web-push.delivery-enabled=false`). No changes to checkout/payment, Darzee staff notifications, WhatsApp, or production Fiza AI.
- **Database schema/migrations:** **None** in frontend or this backend companion PR. The pre-existing `customer_web_push_subscriptions` table is reused.

## Developer function and logging references

- `src/pages/Fizaai/aifiza.tsx`: `trackFeedScroll`, `FizaAI` mobile header JSX.
- `src/features/commerce/orders/FizaCoinHeaderPromo.tsx`: `minimal` compact mobile coin-top-up variant.
- `src/features/commerce/aiApprovals/FizaApprovalUpdates.tsx`: drawer/modal render and Escape/scroll locking. `MarketplaceInboxProvider` still owns inbox polling and user-scoped events.
- `src/pages/Fizaai/FizaWebPushOptIn.tsx`: `registerPushWorker`, consented token migration effect, `enable`, `disable`, `sendTest`, and `revokeFizaWebPushOnSignOut`.
- `public/firebase-messaging-sw.js`: `messaging.onBackgroundMessage` and `notificationclick`.
- Safe browser markers: `FIZA_QA_PUSH_FOREGROUND_RECEIVED`, `FIZA_QA_PUSH_FOREGROUND_DISPLAYED`, `FIZA_QA_PUSH_FOREGROUND_DISPLAY_FAILED`, `FIZA_QA_PUSH_BACKGROUND_RECEIVED`, `FIZA_QA_PUSH_BACKGROUND_DISPLAYED`, `FIZA_QA_PUSH_BACKGROUND_DISPLAY_FAILED`. Logs contain no token, user phone, JWT, payload or customer data.
- Backend staging: `StageCustomerWebPushTestController.test` logs `CUSTOMER_WEB_PUSH_QA_TEST_ACCEPTED` / `CUSTOMER_WEB_PUSH_QA_TEST_FAILED` with numeric user ID / sanitized error code only. An API 200 is **provider acceptance**, not proof of device display.

## Validation and QA results

- **Pre-change evidence:** 2026-11-13 Android + Windows screenshots show the header/cart wrapping, mobile viewport taken by a second header row, desktop/Android test sends accepted by Firebase but no observed notification. Earlier mobile notification panel clipped outside viewport.
- **Source review:** public worker Firebase config matches `src/firbase/index.tsx` (same app and sender ID). Existing `src/ui-component/Toaster/index.tsx` has a React Toastify `ToastContainer`; foreground display previously used only `toast.info` rather than a native browser notification. Root-scoped Web Push registration could interfere with PWA service worker ownership; dedicated scope prevents new conflicts.
- **Pending automated verification:** scoped Prettier, TypeScript no-emit, CRA production build, targeted backend Maven/FCM tests, and Vercel deployment.
- **Pending manual QA:** desktop Chrome browser and installed PWA, Android Chrome browser and installed PWA, installed iOS Home Screen Safari PWA. At `qa.fizaai.com`, sign in, Enable notifications, Send test while tab visible, then send with tab backgrounded/closed. Test exact one native banner, notification click routing, browser permission and OS/DND settings; confirm local foreground diagnostic and Android background display. Repeat after sign-out, account switch, revoke, and re-enable. Expect 429 for repeat backend sends under 60 seconds.
- If browser shows "Firebase accepted" but no native notice, inspect the sanitized worker logs on desktop Chrome DevTools (Application → Service Workers → `/fiza-push/`) and verify site+OS notification permissions, service worker activation, and token refresh. Never paste or log token values.

## Rollback

- Revert the QA frontend integration commit, or redeploy the prior validated Fiza QA SHA. Disable QA test button using `REACT_APP_FIZA_WEB_FCM_TEST_ENABLED=false`; disable all Web Push opt-in with `REACT_APP_FIZA_WEB_FCM_ENABLED=false` without disabling in-app notification history.
- Revert staging companion data-only test sender to previous notification payload only if required, leaving the backend **automatic delivery** flag disabled.
