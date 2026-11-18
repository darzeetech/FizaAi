# Combined Fiza AI QA Shop and notification validation

## Impact analysis
This integration combines two limited QA frontend fixes on top of the **latest QA baseline** (including the existing delivered-item reward prompts). Shop's sentinel observes its actual scrollable ancestor, and scroll metrics are read at intersection time. A capture-phase document listener recognizes nested scroll, while the existing Shop manual Load more button and 24-item backend paging remain. Notification test-send controls and the floating opt-in popup are removed; push consent is displayed inside the existing notification bell, and the foreground FCM listener remains mounted headlessly. No synthetic push tests are sent.

## Function references and developer logs
- `CollectiveCatalogPosts`: scroll activity effect and bottom-of-feed observer, with live metrics and existing paging guards.
- `FizaWebPushOptIn`: persistent headless message listener, opt-in/out functions, and cross-component subscription-change event.
- `FizaApprovalUpdates`: controls-only push preferences in the existing notification drawer.
- `FizaAI`: permanently mounts the headless listener.
- Keep existing error/retry messages and warning markers. Do not log FCM tokens, phone numbers, customer details or payloads.

## Database / scope
**No database schema changes, migrations, backend endpoint changes, Darzee Credits changes, Fiza AI Token ledger changes, or production deployment.** This branch was created from frontend `main`, integrated the latest QA FCM branch as its baseline and contains only QA-scoped frontend changes.

## Validation report
Source-level integration checked for latest QA baseline retention. Automated tests, formatting, TypeScript build, and live mobile/desktop browser validation still required. The PR #79 FCM workflow previously failed its scoped Prettier check; no claim of passing tests is made. Run tests before changing the `qa.fizaai.com` alias. Manual checks: Shop page 0 → page 1, no duplicate items or load loop, manual Load more; bell history intact, no test-send buttons; foreground subscription behavior preserved; delivered-item review token messaging retained.
