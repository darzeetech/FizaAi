# Fiza AI QA notification popup cleanup

## Impact analysis
Remove the obstructing floating Web Push test/preferences card from the Fiza AI home screen on the QA integration build, preserving the existing notification bell, notification history, saved subscriptions, FCM listeners, and explicit browser consent workflow. The original `FizaWebPushOptIn` component was mounted at the root of `FizaAI` and used `createPortal(document.body)` to render a fixed panel over all tabs.

- `FizaAI` no longer mounts the notification control at the page root.
- `FizaApprovalUpdates.panelContent` contains the opt-in / disable control inside the *existing* notification drawer. Users access it by clicking the Fiza AI bell. On mobile it remains inside the bell's scrollable drawer; on desktop it appears inside the bell menu.
- `FizaWebPushOptIn` no longer renders a fixed portal and no longer exposes `Test this device` or `Test all my devices` buttons. Existing FCM onMessage, token registration/migration, disable and sign-out revocation remain.
- No separate new bell or UI overlay. No checkout, order status, design approval, WhatsApp, Darzee Web or production notification changes.

## Functions and logs
- `FizaWebPushOptIn.enable/disable/registerPushWorker/revokeFizaWebPushOnSignOut` unchanged, but render is now in the notification drawer.
- `FizaApprovalUpdates.panelContent` is the sole UI owner. `FizaAI` removes only the root mount.
- Existing QA FCM foreground warning markers remain. Do not log tokens, phone numbers, customer data or notification payloads.

## Database and deployment
**No schema changes, migrations, database writes, backend endpoint changes or feature-flag changes.** The QA build has a known Vercel project `fizaai-fcm-qa` serving `https://qa.fizaai.com`, currently deployed from `feature/fiza-modern-web-fcm-v1`. This branch is an isolated change based on frontend `main` with the existing QA integration baseline merged, and should be reviewed against the QA integration branch. Updating the QA domain requires a separate authorized Vercel deployment or PR merge to the QA branch. No production release.

## Verification report and QA
- Source inspected: fixed card was in `src/pages/Fizaai/FizaWebPushOptIn.tsx` and mounted near the top of `aifiza.tsx`.
- Tests not executed in this connector workflow. Run scoped Prettier, `npx tsc --noEmit`, and the Fiza AI notification unit suite, then a QA build.
- Manual QA: home unobstructed, bell opens All notifications and Design history, opt-in control appears within the bell, native FCM for already registered devices still works, notification navigation intact, no QA test-send buttons remain.
- There is no test button to send a synthetic push after this change; testing should use actual supported app events only.

## Persistent FCM listener correction

The push component must **not** be mounted solely inside a closed-on-idle dropdown: that would remove its foreground `onMessage` listener. `FizaAI` therefore keeps one invisible `FizaWebPushOptIn headless` instance mounted across the app, and `FizaApprovalUpdates.panelContent` shows a `controlsOnly` instance within the bell. `controlsOnly` does not duplicate the FCM listener or token migration. Consent changes emit a local `fiza:push-subscription-changed` event so the persistent listener reflects enable/disable. No new push registrations or automatic sends are introduced.
