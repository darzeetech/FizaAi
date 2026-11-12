# Fiza AI unified customer inbox — isolated v32 browser preview

## Impact analysis
The latest unmerged v32 marketplace design already renders `FizaApprovalUpdates` in mobile and desktop headers. This integration adds an **All notifications** tab to that same bell; it preserves the existing merchant-scoped design approvals tab and avoids adding a second bell or changing checkout, payments, cart or AI approval state management.

The preview branch combines the latest draft marketplace snapshot (PR #66) with this additive UI change. It is **not** merged into `main` or production. A real customer opens the existing bell and switches to All notifications, which calls the backend verified-account API deployed on Darzee staging in PR #529.

### Production and privacy safeguards
- `REACT_APP_FIZA_MARKETPLACE_INBOX_ENABLED` defaults off. The new tab makes no API calls in the default/production configuration.
- The preview's build may set this flag to true **only in its isolated preview project**.
- Never write JWTs or customer notification content into logs. The API client uses existing token refresh and HTTPS base URL configuration.
- The existing approval shortcut is unchanged when the flag is off.
- No production branch, production domain, database schema, backend API or billing changes.
- The header is intentionally not reworked.

### Database schema
None in this frontend PR. The backend uses `marketplace_notification_inbox` deployed on staging.

### Developer references and logs
`FizaApprovalUpdates`, `MarketplaceNotificationPanel` and `isMarketplaceNotificationsPreviewEnabled` reference this document. No additional content logging introduced.

### Tests
`MarketplaceNotificationPanel.test.tsx` validates listing, read acknowledgement, mismatched identity refusal and stale response protection. The existing frontend CI checks for PR #66 must also be considered before any merge. Browser authenticated end-to-end approval submission remains pending. Screenshots not yet captured.

## Local-preview notification UX v2

**Impact:** One shared inbox provider across responsive headers. An unread badge loads after authentication and refreshes at 30-second intervals when the tab is visible, plus focus/visibility updates. Backend inbox worker processes events independently; polling is near-real-time, not websocket/FCM instant. A short Web Audio chime only plays for newly seen unread IDs after the user has clicked the bell and browser audio is unlocked. The initial load and existing notifications are silent; mute preference is saved locally. No WhatsApp, FCM or production deployment.

**Navigation:** customer inbox rows include `boutiqueId` and `approvalId`, but not merchant username. Click-through discovers public portfolios and compares the resolved business `boutiqueId` before opening the existing `FizaAiApprovalPanel(initialRequestId)`. It fails closed for unpublished/unresolvable businesses rather than opening a different tenant's design. A future authenticated backend-provided destination would make this faster and complete. Non-proposal notification types remain read-only.

**Schema changes:** none. **Dev functions:** `MarketplaceInboxProvider.refresh`, `hasNewUnreadNotification`, `resolveNotificationTarget`, `FizaApprovalUpdates.openNotification`. No PII logs. **QA:** focused tests and local signed-in browser verification required before rollout. The count is for the latest 50 returned records, not a guaranteed global unread total; a dedicated count API is a follow-up for high-volume inboxes.

## Phase 9 — Global notification bell and scoped historical activity

**Impact:** The bell defaults to All notifications regardless of Studio business. Historical approval requests are labeled Design history, scoped to the currently selected business. The previous business's list is hidden until the new business history loads. The existing global inbox, unread badge, account isolation, sound and polling are preserved. New customer order confirmations require the companion unmerged backend branch `feature/marketplace-customer-order-inbox-v1` and will not appear for historical orders.

**Schema:** none in frontend. **Functions:** `FizaApprovalUpdates`, `MarketplaceInboxProvider.refresh`. **Validation:** focused CI and authenticated staging E2E pending; no production deployment.

## Phase 10 — Global historical approvals and viewport modal

**Impact:** The old selected-business approval tab is replaced with a verified customer-wide paginated history. The new `FizaGlobalDesignHistory` reads `GET /customer/marketplace-design-history` from companion backend PR (not yet merged); older approvals are always visible regardless of current Studio merchant, and Load older requests supports long histories. The `FizaAiApprovalPanel` is rendered using React `createPortal(..., document.body)` so its fixed full-viewport overlay is not clipped or positioned by transformed/overflow ancestor containers. The dialog's existing approval, pricing and payment content is left unchanged; only positioning/viewport-safe height changes.

**Schema:** none. **Functions:** `FizaGlobalDesignHistory.load`, `FizaApprovalUpdates.openHistory`, `FizaAiApprovalPanel`. No additional PII or tokens logged. **Validation:** focused CI and mobile/desktop browser screenshot QA pending. Until backend PR deploys on staging, Design history will display a load error. No production deployment.

## Phase 11 — Customer order click-through and shared Darzee event boundary

**Impact:** The Fiza customer inbox renders `Order reference #<orderId>` when an order ID exists. This is the internal order ID provided by the server, not necessarily the boutique-facing display order number. Clicking uses the existing authenticated Fiza route `fiza_panel=orders&focus_order_id=<orderId>` to show My Orders and focus that order. When the order cannot be found among initially loaded results, My Orders remains a safe fallback; a later authenticated dedicated order lookup can improve focus for older orders.

**Integration:** Suraj owns Darzee business/staff notification event work. Do not implement parallel backend triggers for item statuses, item details, completed/delivered, delivery dates, payments or balances here. Once his source events are reviewed, map customer-visible changes for verified Fiza-linked orders to the existing inbox with authorization and durable dedupe. Never send staff-only edits. PR #530 remains draft, unmerged and requires staged end-to-end testing. No FCM/WhatsApp rollout.

**Schema:** None in this frontend change. **Functions:** `FizaApprovalUpdates.openNotification`, `MarketplaceNotificationPanel.open` and existing `FizaOrdersPanel` focus flow. **Logs:** No new customer data logging. **Validation:** Review-level source inspection only; authenticated test of order navigation, recipient isolation, mark-read on reload and older orders pending. No successful CI/E2E claim for this edit.
