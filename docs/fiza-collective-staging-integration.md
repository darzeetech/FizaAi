# Fiza Collective staging integration — 2026-10-19

## Impact analysis
- Integrates frontend PRs #46–#49 (content-first reviews, Latest/Popular stable session pagination, and filtered auto-paging guard) with the verified photo/video review flow of PR #45 and the sample-preview cleanup of #44.
- Keeps actual merchant catalog items in Collective; excludes synthetic `backend12345` Spotlight and automatic localhost catalog injections.
- Reuses the existing backend saved-item-review ID and multipart photo/video contract, public review media URL `/customer/commerce/reviews/media/{mediaId}`, and the already-configured staging flags.
- Adds failure-only diagnostics for malformed Collective feed responses, logging sort, page and status but no personal content, tokens or media.
- Affects only the Fiza frontend and non-deploying PR validation workflow. No checkout, merchant POS, order schema, S3, AWS credentials, Fiza Coins, production configs, DB migration or backend changes. **No new database schema change.**

## Relevant source functions
- `src/pages/Fizaai/aifiza.tsx` — `fetchCollective`, lifecycle and safe diagnostics.
- `src/pages/Fizaai/Collective.tsx` — pagination/filter/rendering, genuine reviews/Spotlight.
- `src/features/fiza-data/collectiveAutoPaging.ts` — guards runaway requests.
- `src/features/commerce/orders/customerReviewsApi.ts` — `uploadItemReviewMedia`.
- `src/features/commerce/orders/FizaOrderReviewSheet.tsx` — customer submission/persistence.
- `src/features/commerce/reviews/PublicCommerceReviews.tsx` — media gallery.

## Validation results / QA
- **Not yet executed or deployed.** Earlier PR #45 and #49 Vercel checks showed failures; avoid assuming cache issues.
- GitHub Actions in this draft runs TypeScript compilation, targeted Jest tests, and CRA build but **does not deploy**.
- Local Windows test commands:

```powershell
npm ci
npx tsc --noEmit --pretty false
$env:CI="true"
npm test -- --watch=false --runInBand --runTestsByPath src/features/fiza-data/collectiveAutoPaging.test.ts src/features/fiza-data/collectiveTimeline.test.ts src/features/fiza-data/collectiveFeedUtils.test.ts src/features/commerce/collective/collectiveVerifiedReviews.test.ts
npm run build
```

- Manual localhost:3000 checks: Latest initial fetch uses `sortBy=id&sortDir=DESC`, Popular uses `sortBy=likeCount&sortDir=DESC`. Rapid sort switching shows no stale cards, duplicate IDs or scroll jumps. An empty AI filter stops observer-driven page loops; manual Load more fetches one page.
- Submit/reopen verified photo and video reviews and verify My Orders, public item review gallery and Spotlight; deleted attachments disappear. No sample Spotlight cards in All, legitimate catalog posts remain. Verify actual running commit/build SHA before assigning a cache problem.
- Review CI output and staging smoke tests before merging. Do not deploy production.
