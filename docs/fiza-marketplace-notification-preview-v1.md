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
