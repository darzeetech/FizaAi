# Fiza AI Earn / Buy Coins wallet — verified delivered-item rewards

## Impact analysis

The existing header wallet entry and Coin purchase popup now become **one popup with Earn Coins and Buy Coins tabs**. When the server confirms remaining delivered-item rewards, Earn is the default; otherwise Buy is the default and the existing Razorpay coin packages and payment callback remain unchanged. There is no fixed promotional target (including 200); the **server-provided** `max_earnable_coins` changes with delivered items and previously awarded item-review media.

The Earn tab shows current wallet balance separately from `earned_review_coins / rewardable_coins_total`. The progress bar is a history of already-awarded review Coins against the *currently eligible delivered-item reward pool*, **not** a chart of purchased wallet balance. The item list shows server-verified items and remaining amounts with a Review action opening Fiza My Orders for the exact order. When more items exist than the 100-row response cap, a message sends the user to My Orders.

The header shows an Earn signal only when verified remaining rewards exist. It no longer opens a separate, duplicate reward dialog. An unobtrusive +N animation is emitted only after an item review media upload returns backend-confirmed `creditedNow > 0`, including successful credits before a later media failure. The animation does not award Coins.

**Notifications:** the existing deduplicated Delivered notification is enriched at render time only if an authenticated, separate reward-opportunities read confirms available items for its order. No new notification, WhatsApp, FCM, timers or outbox insertions; the existing notification routes to the order, not a guessed item ID. When rewards API fails, no earning claim is shown. Previous delivered-item events gain this hint when opened and still eligible.

**Order details:** generic 5/10 promises become conditional; the verified wallet is the source of remaining rewards. This feature depends on the independently scoped order-image fallback feature.

## Backend contract and account isolation

`GET /consumer/review-opportunities` is a required backend dependency. It reuses OTP verified User, merchant customer ownership, verified delivered items, reward feature flags and the existing `fiza_item_review_reward` lifetime credit ledger. Frontend validates the received summary, never calculates eligibility from the mutable wallet or unverified local data, and does not mint Coins.

The original backend media upload still credits 0 for text-only, 5 total for an approved photo, and 10 total for video when enabled. Editing/removing/re-uploading cannot double credit.

## Database/schema and migration

**No database schema or data changes in this frontend change.** The backend opportunities endpoint is read-only over existing tables and depends on the pre-existing staging reward ledger. No subscription, Stripe/Razorpay, coin pricing, order status, inbox schema or wallet credit changes.

## Function references and developer diagnostics

- `TokenPopup`: Earn/Buy tab selection; progress and item navigation; unmodified purchase initiation.
- `FizaCoinHeaderPromo`: one wallet entry; listens to `fiza:review-coins-credited` for a short, confirmed award animation.
- `FizaOrderReviewSheet`: emits `fiza:review-coins-credited` only using backend `creditedNow`; still refreshes `fiza:review-rewards-updated` and wallet balance.
- `reviewOpportunities.normalizeReviewRewardOpportunities`: validates nonnegative server totals, allows zero-remaining completion, blocks impossible inputs and lists.
- `MarketplaceNotificationPanel`: decorates only matching `*_ITEM_DELIVERED` events with dynamic, authorized remaining coin amounts; no event insertion.
- `FizaOrdersPanel` / `FizaOrderDetailsContent`: avoid static reward promises.
- No new sensitive logs. Backend marker `FIZA_REVIEW_OPPORTUNITIES_READY` logs only numeric internal actor ID and aggregate reward count. Review credit marker `FIZA_ITEM_REVIEW_REWARD_CREDITED` already exists and never includes PII.

## Test / validation report

Added `reviewOpportunities.test.ts` for dynamic totals, 200 only when truly earned, completed progress, invalid/disabled states; `FizaCoinWallet.test.tsx` for tab selection, wallet-vs-review progress, item navigation and buy flow. **CI, Prettier, Vercel build and authenticated browser QA pending** at initial commit.

Staging acceptance:
1. Delivered-item 0/5/10 credits; header, wallet and notifications match backend, never double award.
2. Several delivered items across merchant orders, including Storefront/POS where verified item review API allows it, show accurate aggregate and item links.
3. New delivery adds opportunity without changing purchased balance; completed media award moves progress and animates once.
4. Notification exists only once; if the event is not present, do not synthesize a new one. No false claims when eligibility is false or read fails.
5. Buy Coins packages, currency, Razorpay successful purchase and failure/cancel paths remain unchanged.
6. New user and account-switch isolation, mobile PWA layout, desktop, saved review reopen.
7. Backend must deploy first on `canary_v2`, then validated frontend assigned to **existing** `qa.fizaai.com`. Production unchanged.

Rollback: revert the frontend branch (including header and popup), leave the already-credited reward ledger/history and coin purchase API intact.

## Current validation update — November 18, 2026

Backend stage integration PR #680 passed JUnit reward/ownership tests and Maven package (GitHub Actions run `44409037977`), then merged to `canary_v2`. EC2 runtime rollout requires its independent deployment readiness check. The combined frontend preview built successfully at `10eba5e4c3b7c364aa848b6db66c8a23a35d86ce` (Vercel deployment `dpl_5EYUjzqfqWx2sqJcQCpUsoWv8RRY`). The source subsequently gained a scoped foreground refresh, CI workflow, and removal of a phone-number debug log; **a final build and browser QA are still required**. Frontend GitHub Actions focused test runs failed before executing any steps due to runner/workflow initialization, so Jest tests are **not verified**. Existing purchases, coin transfers and review payouts have not been tested from a signed-in browser yet.
