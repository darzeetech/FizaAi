# API Map

Status labels:

- VERIFIED: observed in current code or staging behavior.
- PROTECTED: merchant-authorized; do not call directly from the Fiza customer browser.
- PUBLIC: currently used by customer-facing portfolio/Fiza code.
- TEMPORARY: acceptable only through isolated localhost staging adapter.
- UNVERIFIED: contract still needs engineering confirmation.

## Portfolio / discovery

| Route | Status | Purpose |
| --- | --- | --- |
| GET portfolio/fetch-all | PUBLIC / VERIFIED | Business discovery list |
| GET portfolio/fetch-by-username?username=... | PUBLIC / VERIFIED | Business profile; returns port_folio_id and tailor_id |
| GET portfolio/{portfolioId}/portfolio_outfit | PUBLIC / VERIFIED | Portfolio/gallery content |
| GET portfolio/filters?... | PUBLIC / VERIFIED | Portfolio filters |

Important: portfolio/fetch-by-username does not currently expose boutique_id in the responses verified during this work.

## Merchant identity

| Route | Status | Purpose |
| --- | --- | --- |
| GET boutique/{boutiqueId} | PROTECTED / VERIFIED | Merchant business details, including portfolio_id and username |

Do not expose this full response to Fiza clients. It contains merchant-only data. Production Fiza only needs a safe commerce identity.

## Catalog and configuration

| Route | Status | Purpose |
| --- | --- | --- |
| GET api/boutiques/{boutiqueId}/order-types/products-services | PROTECTED / VERIFIED through storefront staging adapter | Products + services |
| GET readymade/{productId}/full-details | PROTECTED / VERIFIED route | Product details / variants |
| GET custom_outfit/{serviceId} | PROTECTED / VERIFIED route | Service details |
| GET new_measurement/v2/{boutiqueId}/boutique_measurements?atomic_outfit_id=... | PROTECTED / VERIFIED route | Measurement fields |
| GET new-stitch-option/{boutiqueId}/boutique_stitch_options?atomic_outfit_id=... | PROTECTED / VERIFIED route | Stitch/customization options |

## Storefront server cart

| Route | Status | Purpose |
| --- | --- | --- |
| GET order-cart/get/{boutiqueId}/{customerId} | PROTECTED / VERIFIED through storefront adapter | Retrieve persisted storefront cart |
| POST order-cart/add | PROTECTED / VERIFIED through storefront adapter | Add item |
| PUT order-cart/update/{cartId} | PROTECTED / VERIFIED through storefront adapter | Update cart |
| POST order-cart/remove/{cartId} | PROTECTED / VERIFIED through storefront adapter | Remove cart row |
| POST order-cart/checkout?customer_id=... | PROTECTED / VERIFIED through storefront adapter | Checkout |
| POST order-cart/razorpay/order | PROTECTED / VERIFIED through storefront adapter | Razorpay order |

These routes do not show an explicit channel namespace. Fiza must not reuse them as its active cart until backend cart isolation is explicitly defined.

## Customer auth

| Route | Status | Purpose |
| --- | --- | --- |
| POST api/v1/auth/user/generate_otp | VERIFIED | Generate Fiza/customer OTP |
| POST api/v1/auth/user/verify_otp | VERIFIED | Verify OTP and obtain customer auth token |
| POST auth/user/register | VERIFIED via storefront staging adapter | Register Fiza user |
| POST auth/user/login | VERIFIED via storefront staging adapter | Login existing Fiza user |

A Fiza bearer token being attached to a request does not prove it is authorized for merchant catalog/customer/cart APIs.
