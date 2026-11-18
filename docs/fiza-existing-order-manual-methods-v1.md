# Fiza My Orders: approved direct methods for balance-due orders

## Impact analysis

- When an authenticated order has a positive balance, Fiza makes one **read-only** request to `GET /customer/commerce/{username}/orders/{orderId}/balance-payment/methods`.
- Only merchant-reviewed **ENABLED**, not record-only receiving accounts returned by the backend are displayed. Country, UPI/Venmo/bank receiving ID, merchant HTTPS payment link and owned QR preview appear when available. A method requiring review in the merchant Darzee Payments screen is **never offered**.
- If the optional backend endpoint is not deployed, customer identity is unavailable, or the merchant has no approved method, existing order details remain usable and no merchant receiving account is fabricated.
- If server-reported balance or currency changes while the page is open, suppress instructions until the customer refreshes My Orders.
- No frontend `Pay` gateway action or `I have paid` confirmation. Direct-method transfers are **external** and count as paid only when staff confirms receipt in the canonical Darzee ledger. Connected Stripe/Razorpay for *existing-order balances* remains disabled until the backend has a secure locked-balance settlement contract.

## Dependencies and schema

- Companion read-only backend branch: `darzeetech/shankh:feature/customer-balance-manual-instructions-v1` (new endpoint with OTP merchant/order authorization and customer-safe method projection).
- Merchant method configuration, country code, QR and review controls are pre-existing. **No database/schema changes** for this frontend feature.
- This feature branch was created from `main` and fast-forwarded to the active feature stack to keep the diff focused; PR targets the presentation branch rather than copying unrelated active Fiza work to old main.

## Function references / developer logs

- `balancePaymentMethods.loadExistingOrderManualMethods`: verified Fiza customer JWT request; stage-only backend hostname guard; no browser-supplied amount, merchant ID or customer ID.
- `FizaOrderDetailsContent`: one effect per selected order and current balance, aborts stale UI updates on switch/unmount, hides options for wrong currency/amount and prevents recording phantom receipts.
- Existing authentication and network errors remain in standard browser developer Network panel. Do not log payer identifiers, account numbers, QR token URLs or JWTs.

## Validation report

- **Not executed** by this connector: Prettier check, TypeScript compile, Jest and staging browser E2E.
- QA with positive balance & reviewed enabled method: verify receiving ID/QR/link, merchant-specific restriction, currency and amount. Verify methods marked `Needs review`, `Record-only` or archived are not visible. Test paid orders, customer conflict (409), missing backend endpoint, stale amount, refreshing and switching accounts.
- Confirm no new payment activity appears until merchant records receipt in Darzee. Verify online Pay remains disabled and no POS secret key/token can be accessed from the customer browser.
