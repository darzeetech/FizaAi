# Fiza Commerce Architecture

## Goal

Fiza is the consumer discovery and shopping experience. Darzee remains the source of truth for merchant catalog, configuration, customer relationships, payments, orders, and fulfillment.

The code in this branch should be reusable by the Darzee/Fiza engineering team rather than treated as a throwaway prototype.

## System boundaries

```text
Fiza
  discovery / Collective / business / item / Fiza cart
          |
          v
Fiza commerce interface
          |
          v
authorized server-side commerce gateway
          |
          v
Darzee commerce APIs
          |
          v
Darzee orders + merchant fulfillment
```

Fiza must not expose a merchant bearer token to the browser.

## Business identity

Verified staging examples:

- Diamond Boutique: boutique 121 <-> portfolio 25 <-> username backend12345
- Ehtnic Mexican: boutique 549 <-> portfolio 228 <-> username testing

The public portfolio API currently exposes portfolio id and username, but not boutique id. Fiza therefore needs a safe reverse commerce resolution contract.

Preferred production response:

```json
{
  "port_folio_id": 25,
  "base_info": { "user_name": "backend12345" },
  "commerce": {
    "enabled": true,
    "boutique_id": 121
  }
}
```

A dedicated server-side lookup is also acceptable. Do not hardcode portfolio-to-boutique mappings in React.

## V1 multi-vendor behavior

Fiza may visually hold items from multiple businesses. Internally, items must be grouped by merchant. V1 checks out each merchant group independently because each Darzee business controls its own payment/shipping/order context.

One Fiza cart UI can therefore contain several merchant groups, but one Darzee order must never span multiple boutiques.

## Cart boundaries

Active carts are separate:

- Fiza cart: Fiza-only consumer state, multi-vendor capable.
- Storefront cart: one merchant storefront.
- POS draft: merchant create-order workflow.

Completed orders converge into Darzee order/customer history.

See CART-ISOLATION.md for verified implementation details.
