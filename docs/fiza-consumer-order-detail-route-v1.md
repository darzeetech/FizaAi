# Fiza AI order-detail route regression — frontend impact and QA

## Why this broke

Backend PR #606 (merged November 15, 2026) correctly made `/customer/commerce/{username}/orders/{orderId}` a Storefront/POS-only customer detail API. Fiza AI already used this route for all order sources (code present since October 30), while its global `/consumer/orders` list still shows authorized Fiza, Storefront and Darzee POS orders. Consequently, Fiza orders appeared in My Orders but opened as HTTP 404. The regression was an integration mismatch, not order deletion.

## Implementation and impact

- `FizaOrdersPanel.openOrder` forwards the **server-returned** `order_source` to `loadCustomerOrderDetail`.
- `loadCustomerOrderDetail` directs only explicit `FIZA_AI` orders to authenticated `GET /consumer/orders/{orderId}/details`.
- `STOREFRONT`, `DARZEE_POS` and unknown/null source orders continue using the existing merchant-specific detail path, unchanged.
- Fiza-only order details **do not require a public Storefront username**; the secure endpoint needs only the global order ID. Storefront and POS orders retain the merchant-username requirement.
- Both routes use the existing OTP bearer token. Backend validates order ownership and source; the frontend source determines routing **not access rights**. No fallback on 404.
- The existing My Orders view and order detail projection stay unchanged; navigation, item measurements, payments, review access and styles are not touched.

## Database/schema and logging

**No frontend or backend schema changes in this feature.** No customer IDs/phone/boutique IDs are sent as identity selectors to the new Fiza detail route. Existing client error display is preserved. No new personal-data logs; inspect the backend `FIZA_CONSUMER_ORDER_DETAIL_AUTHORIZED` numeric-ID log when reviewing QA.

## Tests and results

Added `customerOrderDetail.test.ts` for the Fiza route, Storefront/POS route, denied-response without fallback, and missing token. Build/automated test outcome pending until CI and preview verification.

### QA matrix

1. Fiza order **#1608 / internal 4112** at Diamond Jewellery opens from My Orders and renders items/payments under the verified Fiza account.
2. Existing Darzee POS and Storefront orders still open on the same Fiza My Orders screen.
3. Opening a Fiza order from actual Storefront remains forbidden.
4. Wrong-account direct Fiza order ID never reveals order details.
5. Mobile and desktop order details remain usable after authenticated refresh.
6. Reviewer confirms deployment source and avoids overriding recent profile/OTP QA fixes.

Backend route must be available in staging before this frontend build is assigned to `qa.fizaai.com`.
