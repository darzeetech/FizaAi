# Notification test contract alignment

## Impact analysis
Test-only correction for the documented acknowledgement-before-navigation behavior in `docs/fiza-notification-direct-approval-destination-qa-v1.md`. No runtime, API, payment, or database schema changes.

## Validation
PR #6 workflow 49927359470 passed formatting, lint, TypeScript, PWA (5/5) and API URL (9/9), but two notification assertions expected the older ordering. Tests now await the destination callback and assert acknowledgement precedes it, including failed destinations. CI pending; no deployment.
