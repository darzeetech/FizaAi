# Fiza AI QA: cross-device test, Android badge and desktop header

## Impact analysis
- Existing `qa.fizaai.com` QA integration only, retaining feature flags and preserving the live `app.fizaai.com` production build.
- `FizaWebPushOptIn.sendTest` now exposes **Test this device** and **Test all my devices**. The second explicitly requests the staging backend to send a generic test to up to 10 ACTIVE subscriptions owned by the same verified customer; it never broadcasts to other accounts and reports Firebase acceptance counts rather than claiming device delivery. Each device requires explicit browser notification permission and registered FCM subscription.
- Replaces the prior `/fiza_192.png` notification **badge** with `/fiza-notification-badge.png` (96x96 transparent, white Fiza sparkle). Android uses a small monochrome badge for the status bar; the previous full-color opaque app icon could appear as a white square. The full-color large `icon` remains for expanded notification content. Asset is a direct Fiza-style original geometric star.
- `FizaHeaderCartButton` uses a non-positioned desktop button and relative positioning only on mobile (for count badge); `FizaApprovalUpdates` and `FizaAI` desktop right controls receive explicit vertical alignment to address the cart appearing above/clipped by the header. This does not alter cart calculations, checkout or responsive mobile one-row header.
- **Database schema/migrations:** None, frontend or backend. The existing customer web push subscription table is reused.
- **Automatic marketplace event delivery:** stays OFF in staging, no production auto triggers.

## Developer function references and logging
- `src/pages/Fizaai/FizaWebPushOptIn.tsx`: `sendTest(allMyDevices)`, foreground QA `onMessage` `showNotification`; `src/features/commerce/cart/FizaHeaderCartButton.tsx`: desktop `static` positioning vs mobile compact `relative`.
- `src/features/commerce/aiApprovals/FizaApprovalUpdates.tsx`: header bell alignment; `src/pages/Fizaai/aifiza.tsx`: desktop header height and controls alignment.
- `public/firebase-messaging-sw.js`: QA background notification badge. Foreground/background diagnostic markers remain: `FIZA_QA_PUSH_FOREGROUND_RECEIVED`, `FIZA_QA_PUSH_FOREGROUND_DISPLAYED`, `FIZA_QA_PUSH_BACKGROUND_RECEIVED`, `FIZA_QA_PUSH_BACKGROUND_DISPLAYED`. No FCM token, user phone, OTP, JWT, account data, or payload logging.
- Backend `StageCustomerWebPushTestController.test`: see `docs/stage-fiza-cross-device-qa-v1.md` in the backend repository.

## Results and QA checklist
- Source root cause: former backend test selected only the clicking device's installation; cross-device test never existed. Screenshots on 2026-11-13 show Android foreground receipt and an opaque white status-bar square, and desktop cart clipped at top edge.
- Source inspection: existing `badge: '/fiza_192.png'` was the opaque colored PWA icon; replacing it with a transparent monochrome image is expected to improve Android system status-bar rendering. Chrome/Android may apply platform icon masking.
- PENDING: Prettier/TypeScript/CRA build, Vercel deployment, cross-device real send, desktop header screenshot, Android notification drawer/small badge, Chrome installed PWA, background/closed-app test, account-switch/revoke isolation and API 429 rate limit.
- Device steps: log into the **same verified customer account** on Windows Chrome and Android Chrome/PWA, Enable notifications on each, verify subscription registration, then use **Test all my devices** on one. A successful API response means Firebase accepted the messages, not that the OS displayed all banners. Run while app open and then in background; test this device separately. Test revoked device and a different user's device do not receive the push.

## Rollback
- Redeploy the previous Fiza QA SHA or revert scoped UI/header changes. Backend can revert optional all-devices mode without breaking self-device test. Disable `REACT_APP_FIZA_WEB_FCM_TEST_ENABLED` to hide test controls. Do not enable global push worker. No schema rollback.
