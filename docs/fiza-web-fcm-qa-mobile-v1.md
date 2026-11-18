# Fiza AI QA mobile FCM controls, notification panel and test trigger

## Impact analysis
- **Mobile push opt-in:** `FizaWebPushOptIn` is portaled to `document.body` and positioned above the fixed mobile navigation using the safe-area inset. The control remains in its original bottom-right position on desktop. This fixes the mobile control being covered by the bottom navigation/scrolling container. Permission still requires a direct user click.
- **Scoped QA test:** When `REACT_APP_FIZA_WEB_FCM_TEST_ENABLED=true`, a signed-in user who has opted in can click **Send test notification** from `qa.fizaai.com`. It posts only their locally generated `installationId` to `POST /customer/web-push/test` and displays the API acceptance result, never a fabricated browser notification. Requires the staging-only companion backend `StageCustomerWebPushTestController`; no automatic push/event delivery is enabled.
- **Notification bell:** `FizaApprovalUpdates` uses a viewport-fixed mobile panel with consistent left/right gutters and scroll containment so its two tabs and notification cards remain readable, instead of clipping offscreen relative to the bell. Desktop positioning is preserved.
- **Cart layout:** `FizaHeaderCartButton` gains an optional `compact` presentation, used in the mobile header. The mobile wallet is moved to a second flex row to prevent Studio's extra history icon from pushing the cart outside the screen. Desktop cart and wallet remain unchanged.
- **Production:** No modifications to production deployment, main branch, payment state, cart calculations, API permissions, or global automatic notification delivery. These changes are scoped to the ongoing isolated QA integration branch.
- **Database schema/migration:** None in frontend. Companion backend uses existing `customer_web_push_subscriptions`; no additional schema.

## Developer functions and logs
- `src/pages/Fizaai/FizaWebPushOptIn.tsx`: `enable`, `disable`, `sendTest`, `revokeFizaWebPushOnSignOut`. Keep existing permission, token generation and subscription lifecycle. No logging of FCM tokens, installation IDs, OTP, phone, JWT or bodies.
- `src/features/commerce/aiApprovals/FizaApprovalUpdates.tsx`: viewport-fixed panel; `MarketplaceInboxProvider` polling and audio are unchanged.
- `src/features/commerce/cart/FizaHeaderCartButton.tsx`: `compact` responsive presentation; `src/pages/Fizaai/aifiza.tsx`: mobile responsive header.
- Backend test endpoint returns 200 after Firebase acceptance only; the UI must not claim actual on-device delivery from that response.

## QA and test status
- User screenshots (2026-11-13) demonstrated subscribed desktop control, absent mobile push button, clipped notification panel and offscreen Studio cart.
- Source inspection: UI changes fix button overlay on mobile, prevent panel overflow and keep the cart accessible; QA trigger is explicitly gated by env + exact hostname and own registered installation ID.
- **PENDING:** GitHub CI TypeScript/Prettier/CRA build, QA Vercel deployment, Android Chrome and iOS installed-PWA screenshots, browser permission and service-worker registration, foreground and background delivery.
- **PENDING:** backend endpoint stage deployment and one-minute throttle/error-case validation; backend global delivery flag remains false.
- Test flow: sign in -> enable notifications -> see Disable -> Send test -> verify native banner/foreground toast and navigation; disable -> sending fails; sign out -> no secret info in notification; switch account -> no previous-owner push.
- iPhone requires the site installed on the Home Screen. Android Chrome can request notifications in browser; system-level permission and browser site permission must both allow them.
- No schema or migrations for this frontend change.

## Rollback
- Disable `REACT_APP_FIZA_WEB_FCM_TEST_ENABLED` to hide the test button. Disable `REACT_APP_FIZA_WEB_FCM_ENABLED` to hide the opt-in UI without changing in-app notification history.
- Revert compact header and viewport panel styling if mobile regressions occur. Production domain unaffected.
