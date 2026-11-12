# Fiza AI modern marketplace customer web FCM

## Branch and impact
- This feature branch was created **from PR #70 head** `feature/fiza-modern-marketplace-pwa-integration-v1` (itself derived from frontend `main`), not outdated `main`.
- Adds opt-in UI to the **current** `src/pages/Fizaai/aifiza.tsx`, background Firebase messaging worker in `public/firebase-messaging-sw.js` and `FizaWebPushOptIn`. No changes to the existing marketplace notification inbox, AI design approval, checkout or installed PWA invitation.
- Both `REACT_APP_FIZA_WEB_FCM_ENABLED=true` and a public `REACT_APP_FIREBASE_WEB_PUSH_VAPID_KEY` are required for UI display. Permission is requested only on explicit Enable click, and registration only after verified customer sign-in.
- Backend `feature/customer-web-fcm-v1` is required, with its registration flag and schema migration enabled on staging before testing.

## Functions and logging
- `FizaWebPushOptIn.enable`: user gesture -> Notification permission -> scoped service worker -> Firebase token -> authenticated backend registration.
- `FizaWebPushOptIn.disable`: authenticated device unsubscribe followed by local Firebase token deletion.
- `FizaWebPushOptIn` foreground listener displays the title via toast; existing marketplace inbox stays source of truth for full content.
- `firebase-messaging-sw.js` initializes public Firebase web config, avoids duplicate manual background notifications. Never log JWT, FCM token, message body or phone.
- FCM registration and native iOS Home Screen permission support are platform dependent; do not force permission prompt during installation.

## Database schema
- **Frontend: none.** Backend companion migration creates `customer_web_push_subscriptions` and `marketplace_web_push_deliveries` (see `docs/customer-web-fcm-v1.md` in Shankh).

## QA / reports
- Static branch integration created; TypeScript/Prettier, FCM SDK runtime, staging backend authentication, permission denial, opt-out, session switching, Android Chrome, installed iOS PWA and foreground/background delivery **pending**.
- No VAPID key was invented, no Firebase secret exposed, no branch merged or production deployment.
- The older `feature/fiza-web-fcm-optin-v1` was based on outdated `main` and must not be merged. Continue only on this PR #70-based branch.


## Validation results and user sign-out safeguard (2026-11-12)
- **PASS:** GitHub Actions `Fiza Web FCM integration validation (no deploy)` at `395c3d1`, run 43167039184: TypeScript no-emit, scoped Prettier, and CRA production build succeeded with push disabled.
- Existing marketplace-wide ESLint errors were observed when CRA ran its global lint plugin. The FCM workflow disables the project-wide CRA lint plugin for the **build only**, retaining TypeScript and scoped formatting checks. Unrelated files were not reformatted.
- `revokeFizaWebPushOnSignOut` is called from the actual `src/pages/Fizaai/userProfile.tsx` Sign Out action **before** auth is cleared. Both server-side registration and local Firebase token are revoked on a best-effort basis; failures are logged without secret/token/PII content. Interrupted sign-out and account switching still require device QA.
- The linked Vercel project still reports a failed deploy status on PR #70 and PR #71; this is not proof of working preview FCM. No VAPID key or staging push was verified. User/browser consent required.


## Public Web Push key and preview configuration (2026-11-12)
- User supplied the Firebase Web Push VAPID **public** key with expected 87-character URL-safe encoding. It was not committed to source.
- Required Vercel preview settings, **only** for `feature/fiza-modern-web-fcm-v1`: `REACT_APP_FIREBASE_WEB_PUSH_VAPID_KEY` = public key from Firebase Console; `REACT_APP_FIZA_WEB_FCM_ENABLED=false` initially. Switch to true only after reviewed staging backend registration is deployed.
- Fiza AI Vercel project belongs to a different team/account than the available connector; no changes to its environment were possible or claimed. The preview URL and real-device push remain unverified.
- After staging backend register/DELETE endpoint succeeds, enable frontend preview flag and validate explicit Android/iOS notification permission, FCM registration, local/remote opt-out, sign-out, and foreground/background push with cross-account isolation. Never put a Firebase service-account private key in `REACT_APP_*`.
