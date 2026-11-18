# Fiza Same-tab Account Isolation (staging checkout)

## Problem
User verified Customer A and B in the same Chrome tab, both shopping at
`backend12345`. Old recovery keys only contained business username, causing
a yellow checkout notice from an earlier Fiza account in a later customer's cart.
Back-end checkout already validates verified User, customer and merchant ownership.

## Scope
- `checkoutOwner.readFizaCheckoutOwner`: derive client-side namespace from
  the current JSON-stored verified JWT subject, never stale `userDetails`.
  This is NOT an authorization boundary; server still verifies the JWT.
- `checkoutRecovery`: v2 scoped keys by JWT subject and business username.
  `owner` in saved value must match. Old v1 merchant-only keys are quarantined,
  never read, migrated or deleted without server-proven ownership.
- `FizaCartProvider`: separate v2 cart per owner, switch/reset mounted items,
  modal and quick checkout; do not re-save A's in-memory cart into B's key.
  Anonymous cart does not silently transfer to an unrelated logged-in account.
- `FizaApp`: subscribe to `fiza:auth-changed` (OTP login), `storage`,
  `focus`, and `pageshow`; remount cart UI (NOT Fiza onboarding shell)
  when user subject changes.
- No backend payment, identity-link, Razorpay/Stripe gateway, POS, invoice,
  inventory, data migrations or real-money changes.

## Tests and limitations
- Account A -> B -> A, in-memory cart, saved original gateway refs and
  hidden reminders, malformed/missing token, legacy keys, anonymous cart.
- Account scoping is for browser UI only. Existing backend rejects cross-user
  access to a session. Cross-device and closed-tab recovery require an
  authenticated server-side pending-session discovery endpoint.
- Previously in-flight checkout promises need a follow-up explicit
  identity-bound abort/guard review before launch. Do not use test payments
  across logged-in identities in the same tab until that check passes.
- The separate `This merchant customer record is linked to a different
  verified account` error must be investigated without bypassing security
  checks or modifying existing merchant/customer ownership.
- Manual stage: TEST checkout under A, logout and login B in the SAME tab,
  ensure A's pointer is invisible and A's cart items are absent; B has its
  own checkout; login A again, A's pending pointer remains.

## Legacy safeguard
On opening the cart, old v1 records are migrated only after an authenticated `getCheckoutStatus` confirms the exact session ID belongs to the currently verified customer. Failed or cross-account lookups retain unmodified legacy records, show nothing, and never allow client-side ownership inference. The backend remains authoritative.
