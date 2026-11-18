# Verified Reviews Latest / Popular filter (frontend review)
- Existing Reviews filter hid both buttons while the server reviews API only supported newest-first.
- Expose existing shared sort toggle on Reviews and send `sortBy=latest|popular` to verified review discovery API, not a client-side resort of page 0.
- Review page 0 refresh invalidates stale older sort requests; load-more preserves the selected order. Switches back to All retain Latest-ordered public reviews in the mixed timeline. Spotlight remains independent and newest-first.
- Backend dependency: `feature/fiza-review-latest-popular-stage-v1` must pass validation then be staged before Popular acceptance. Until then API may ignore `sortBy`.
- Regression: sort parameter mapping and existing review media parsing; manually test repeated Reviews Latest/Popular switching, page 1+, refresh, no duplicate or stale reviews; also Shop Popular/Latest and design auto-scroll remain unchanged.
- No production deployment, S3/media changes, private data exposure, or new review model.
