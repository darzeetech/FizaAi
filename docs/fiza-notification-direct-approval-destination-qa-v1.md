# Phase 2B Fiza QA — historical notification destination

## Impact analysis
- Previous notification clicks called `resolveNotificationTarget`, which could fetch five public merchant pages and individually read up to 150 business profiles. Completed proposals and unpublished merchants frequently failed this lookup.
- `notificationTarget.resolveNotificationDestination` now makes **one authenticated verified-owner request** to `GET /customer/marketplace-design-history/{approvalId}`. The response must have the expected approval and boutique IDs and belong to the same signed-in Fiza owner at request completion.
- If the approval is CHECKED_OUT and has a verified completedOrderId, navigation opens existing authenticated **My Orders** focused on that order, even if the merchant profile is unpublished. For other states, the existing `FizaAiApprovalPanel` shows the original approval when its saved business username exists.
- Notifications with existing explicit order IDs continue opening My Orders. No new checkout/payment is created and no order creation or payment recovery behavior changes.
- Notification acknowledgment happens before navigation to avoid losing mark-read when a completed approval redirects the browser. A failed destination shows a clear Design history/My Orders fallback instead of opening a wrong business.

## Developer function comments and logging
- `resolveNotificationDestination`: bounded, owner-scoped, exact approval GET; rejects stale owner, mismatched business, malformed IDs or unavailable profile without directory sweeps.
- `FizaApprovalUpdates.openNotification`: selects historical order vs active approval; reuses current order and approval panels.
- `MarketplaceNotificationPanel.open`: marks clicked notifications as read before navigation, without changing automatic inbox polling or push behavior.
- `notificationTarget.test.ts`: checked-out unpublished merchant, active approval, boutique mismatch and account switch. Debug by HTTP status and notification ID in QA Network; do not log tokens, order contents or customer identity.

## Database/schema impact
**No database schema changes or migrations.** Backend PR #564 reads existing verified approval, boutique and persisted completed order fields only.

## Validation
Run Prettier, TypeScript, Jest, and Fiza QA bundle. Test old notification approvals 20/21, CHECKED_OUT with completed order, active APPROVED/REVISED, missing merchant username, account switch, and read acknowledgment. Preserve `qa.fizaai.com` as the single permanent QA domain. No production deployment.
