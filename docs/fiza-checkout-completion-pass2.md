# Fiza checkout completion pass 2 — draft review only
- One permanent shared cart action in desktop and mobile shell, including Collective. Cart shell remains mounted even when empty and opens with an empty-state message. Floating FAB is removed; checkout header has its own Cart return.
- Previous session IDs are checked against backend before comparing current cart items. A confirmed old COMPLETED order retires stale recovery without removing newly added lines or starting a second charge. Unresolved or unknown payment stays blocked from another charge and visible through Cart → Check previous order; no automatic clearing on error, EXPIRED or FAILED.
- Fiza success page uses boutique_order_id and backend-confirmed total, amount_received, balance_due, currency, and provider instead of cart estimated subtotal.
- Checkout prefill fetches authenticated linked customer account from staging read-only, and does not override manually edited identity fields.
- No auth changes, no payment gateway modifications, no automatic payment retries or new order creation. Do not deploy to production.
- Test: latest/popular Shop unchanged, mobile/desktop header cart empty/populated, multiple merchants retained, old COMPLETED checkout versus different new cart, old paid unresolved checkout, blank profile prefill, completed result full payment figures.

- Prepare sends declared checkout_source=FIZA_AI for display provenance; backend PR #456 records it on confirmed ledger. This is NOT a security claim or permission.
