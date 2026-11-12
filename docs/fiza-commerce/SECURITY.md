# Security Boundaries

## Must not ship

1. Merchant bearer tokens in browser JavaScript, localStorage, query strings, or Fiza API requests.
2. Hardcoded boutique 121 (or any other merchant) inside production Fiza source.
3. Arbitrary customer-list access from a Fiza browser.
4. Trusting browser-supplied customer_id or phone number as proof of ownership.
5. Reusing a persisted merchant/customer cart across Fiza, storefront, and POS without an explicit channel/scope contract.
6. Creating an order merely because payment UI returned success; checkout needs server-side verification and idempotency.
7. An LLM deciding transaction correctness, prices, payment status, ownership, or which merchant receives an order.

## Production gateway responsibilities

The server-side commerce gateway should:

- authenticate the signed-in Fiza user;
- resolve portfolio/business -> boutique on the server;
- resolve or create only that user's merchant-scoped Darzee customer relationship;
- authorize catalog/config access for that boutique;
- own cart namespace/scope;
- calculate authoritative totals server-side;
- create Razorpay/payment intent against the correct merchant;
- make checkout idempotent;
- verify payment before creating/confirming an order;
- never return merchant credentials;
- log a safe correlation id for checkout recovery.

## Current localhost storefront adapter

The existing storefront proxy is useful for staging integration because it:

- binds only to 127.0.0.1;
- permits localhost origins;
- restricts upstream to backend.stage.darzeeapp.com;
- keeps the merchant bearer token server-side.

It is not production infrastructure.

Known prototype concern: ensure-merchant-customer currently accepts browser-supplied verified-mobile fields without independently binding the request to a server-side verified customer session. Production must fix that boundary.

## AI

AI can assist discovery, configuration explanations, styling, and support. Payment/order execution should be deterministic application code with explicit validation and retry/idempotency behavior.
