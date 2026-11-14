# Fiza AI Spotlight — sound-first playback with browser fallback (Phase 3)

## Impact analysis
- In Fiza AI Collective Spotlight only, videos now attempt **unmuted** playback on entering the visible slide after the customer opens Spotlight. The volume button still allows manual muting/unmuting.
- When browser autoplay policy rejects unmuted play with `NotAllowedError`, switch that slide to muted and retry playback, preserving the previous safe fallback instead of freezing the video. The customer can explicitly tap Unmute when allowed. iOS/Android/desktop browser behavior cannot be forced by the web app.
- Other review cards and demo media outside Spotlight remain unchanged; no checkout, notifications, paid subscription or upload behavior is touched.
- **Database schema/migration: NONE.** No account audio preference is stored or transmitted.

## Function references and safe logging
- `SpotlightSlide` in `src/features/commerce/collective/CollectiveVerifiedReviewViews.tsx`: `muted` defaults false and the IntersectionObserver playback handler recognizes `NotAllowedError` and retries muted.
- Browser video permission/autoplay decisions happen locally. No new logs, user IDs, media URLs or device fingerprints are collected.

## Tests and results
- Source audit: previously `useState(true)` muted Spotlight by default regardless of user action; old catch silently did nothing when a browser blocked play.
- **Pending:** scoped TypeScript/CI, QA deploy and manual desktop Chrome, Android Chrome/PWA and iOS Safari checks. Verify audible playback after a click on Spotlight, next slide, manual mute/unmute, video pause, background/foreground and blocked autoplay fallback.
- Rollback: revert one component. No schema or server rollback.
