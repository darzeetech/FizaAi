# Fiza commerce frontend journey

The UI/state model is intentionally ahead of the backend integration so product
work can continue without exposing merchant credentials.

## Consumer journey

```
Explore / Collective
        ↓
Business
        ↓
Shop item (only when customer-safe commerce is enabled)
        ↓
Item details
        ↓
Options / measurements / notes
        ↓
Shared Fiza cart
        ↓
Merchant-by-merchant checkout
        ↓
Orders
```

## Already implemented frontend primitives

- business commerce resolution
- catalog response normalization
- item/configuration state
- service piece configuration state
- measurements state
- Fiza-only cart draft (`channel: "fiza"`)
- shared app-level cart across business/tab navigation
- multi-business visual cart with quantity/remove/update operations
- merchant grouping for V1 checkout
- order/identity type boundaries
- Portfolio/WhatsApp fallback when native commerce is unavailable

## Deliberately blocked

The following must remain disabled until backend exposes a customer-safe
contract:

- reliable `portfolio username -> boutique_id`
- public/customer-safe catalog reads
- customer mapping for a Fiza consumer per boutique
- customer-safe cart/checkout/shipping/payment/order writes

A legacy `boutique_id` in a browser payload is not sufficient. The current
frontend requires `commerce.customer_safe === true` before it can enter native
commerce.

## V1 checkout rule

A Fiza cart may visually contain items from multiple businesses, but checkout is
one merchant at a time and one payment per merchant. Do not implement a
single-payment multi-vendor settlement flow in V1.

## Development rule

Do not hardcode boutique ids, expose merchant Bearer tokens, or use the
Storefront server cart as Fiza's active cart merely because those routes exist.


## UX preview before backend activation

Use `?commercePreview=1` only on localhost to review Business → Shop → Item →
Configure → Measurements → Shared Cart across multiple businesses. The preview
uses fixture commerce payloads and never unlocks the real customer-safe gate or
checkout writes.


## Multi-business checkout V1 implementation (isolated, not released)

On `experiment/fiza-multimerchant-checkout-v1`:

- One Fiza cart can contain multiple businesses. `Checkout this business` selects one merchant, while `Checkout all` iterates one merchant at a time.
- Each merchant has its own customer-scoped checkout session, shipping address, server-calculated amount, gateway, order ID and failure/recovery state.
- Verified Fiza customer token is used only for `/customer/commerce/{username}/...` endpoints. The browser **never** supplies a merchant Bearer token, `x-boutique-id`, a POS cart, an authoritative price, or a customer ID.
- Normal Darzee orders remain the only authoritative order model. The Fiza cart drops only the confirmed merchant's purchased item line IDs.
- The active cart is now saved to the current browser tab's `sessionStorage` (not permanent local storage). The snapshot is tied to verified Fiza identity where available, and carries selected service configuration. Checkout recovery stores per-merchant idempotency and payment references separately, never tokens or gateway secrets.
- Razorpay and Stripe integrations require test keys and use the payment details returned by the Darzee backend; the customer write API is **hard-limited to** `backend.stage.darzeeapp.com`.

### Before release

1. The backend implementation on `darzeetech/shankh:review/customer-checkout-write-contract` is **NOT** merged to the current staging branch and has diverged from it. Review/port selectively into a fresh branch off `canary_v1`, then compile/test and approve a staging-only deployment.
2. Run Fiza TypeScript/Jest/build checks, and confirm with 2+ real staging merchants: OTP identity, options/measurements, variants, one order/payment per merchant, shipping quote, stock reservations and a partial merchant failure.
3. Test cancellation, page refresh, 30-minute checkout expiry, Stripe/Razorpay redirect recovery and no-double-charge retry. Any captured payment must be reconciled with Darzee before allowing a new charge.
4. Review session-scoped persistence of customer-entered measurements and cross-account/logout behavior.
5. Keep all checkout code in the isolated PR until manual approval. Do not deploy to production.
