# Interrupted Razorpay checkout / browser refresh recovery

## Reproduction
Razorpay TEST original ₹12,500 order marked Attempted with individual payment Created. Darzee checkout PAYMENT_PENDING. Customer refreshed browser and original cart might now be empty; permanent cart status check previously only read the local status, not provider payment state.

## New flow
- Cart -> Check previous order sends authenticated POST to Darzee's original session reconciliation endpoint.
- Server looks up only that merchant's original Razorpay order payments. If captured, original Darzee checkout is confirmed idempotently without a new gateway charge.
- If no captured payment and backend explicitly returns RESUME_ORIGINAL, show explicit **Resume original Razorpay payment** button, including when cart is empty.
- On click, **reconcile again**, validate server quote/three line totals/original session currency/test gateway, open the original order ID, and persist callback payment ID before original order confirmation. Never invoke checkout/prepare during recovery.
- Unknown, authorized, provider failure, expired and mismatched/duplicate-capture states do not offer payment. Keep recovery pointer even after Clear cart.
- Completed original order confirmation removes only original line IDs and clears its recovery pointer; other cart lines remain untouched.

## Constraints
No schema/merchant catalog alterations. No auto-payment. No payment ID from browser treated as proof; original backend always validates capture, merchant, payment amount and order. Test-mode Razorpay only in Fiza stage checkout. Do not merge/deploy frontend until backend PR #469 reaches staging and original TEST payment flow is validated.

## Verified cancellation and Stripe recovery
After server preparation, Back/Cancel first verifies the provider. A Stripe payment can only be retired following provider-canceled confirmation. Razorpay payment orders have no equivalent cancellation; never-attempted sessions can be released, while attempted payments remain recoverable. Server results CANCELLED/EXPIRED_VERIFIED_UNPAID clear only the affected merchant checkout pointer. A dismissed payment modal alone cannot prove safe cancellation. Payment resume checks the same TEST-mode original gateway session; never creates a second order automatically.

## Recovery review-first UX (2026-10-20)
After provider recovery returns RESUME_ORIGINAL, the shopper must first choose Review saved order & final amount. The saved server quote lists all original line items, taxes, shipping and provider with a dedicated Continue to TEST payment action. The server status is checked again before gateway open; quote change forces a new review. Stripe must return the same PaymentIntent ID, not a Razorpay payment ID. Original cart may be empty but original server lines are still shown. Do not interpret a browser payment callback as successful until server confirmation.
