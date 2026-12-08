# Cart Isolation

## Desired contract

```text
Fiza active cart       != Storefront active cart != POS create-order draft
                              |
                              v
                    completed Darzee orders
```

Identity and order history may be shared. Active cart state must not be shared implicitly.

## What is verified today

### Darzee web POS

The current merchant web Create Order flow uses the createOrder Redux slice.

When SelectCustomer mounts it clears selected outfits and sets order_items to an empty array. Selecting a customer updates boutique_id + customer_id, then the merchant proceeds to SelectOutfit and constructs fresh order_items from the merchant's selection.

The reviewed web POS code does not call the order-cart endpoints when the customer is selected.

Result: the reviewed web POS create-order draft is independent from the storefront persisted order-cart.

### Darzee storefront

The isolated storefront staging proxy persists the online cart through:

`GET /order-cart/get/{boutiqueId}/{customerId}`

plus add/update/remove/checkout routes.

This cart key visibly contains boutique + customer. No channel value is visible in the route contract.

Result: storefront is separate from the reviewed web POS today, but any second customer channel that reuses order-cart for the same boutique/customer could collide.

### Flutter/mobile POS

Not verified yet because the Flutter repository is not available through the current GitHub connection.

Do not claim mobile POS isolation until its create-order/cart code is inspected or behavior is tested.

## Fiza rule

Fiza must have its own cart namespace/state from day one.

Do not make Fiza GET or mutate storefront order-cart merely because the same Darzee customer exists.

For V1:

- Fiza cart may contain several merchant groups.
- Each merchant group is checked out independently.
- After successful checkout, create normal Darzee orders.
- Customer/order history may then aggregate those completed orders.
