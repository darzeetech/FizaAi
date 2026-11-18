# Finalized shared Studio galleries — Frontend QA

## Impact analysis
- Based on \`main\` with the existing Studio review branch integrated **only on a new feature branch**. Nothing is merged into \`main\` or deployed.
- Creator selects V1/V2 within Back, Left, Right, Front or named piece groups, as already supported. \`selectedPublicViewIds\` sends at most one real saved ID per group; internal draft history is not made public.
- Explicit Share/Publish/Update sends selected IDs via \`PUT /fiza/image/finalized_gallery\`, then existing public-link generation or Collective publishing. No extra AI request, coin deduction, image editing or checkout changes.
- \`StudioPublicShareEntry\` fetches only \`GET /link_share/decode_gallery?hashedId=...\`. New Free and Business Studio links show a swipeable Main + finalized views, no legacy outfit lookup, and an appropriate signup/create entry. Legacy unknown-format shares retain their old page.
- Existing Collective feed already displays multiple images when provided in \`images\`. The backend update populates that property for existing/new posts, preserving reactions.

## Database/schema and API changes
- **Frontend database/schema: none.** Backend reuses root \`ImageVersion.data\` JSON metadata and existing feed \`images\`. No migration.
- Backend prerequisites: \`review/fiza-finalized-public-gallery-v1\` and Subho's staging validation. New calls will fail until backend review/deployment.

## Developer references, logs, QA
- \`studioPublicGallery.saveStudioPublicGallery\`: explicit owner-authenticated selection save, propagates errors. No secrets or prompts logged.
- \`StudioPublicShareEntry\`: read-only public gallery and legacy compatibility. Never calls authenticated version-history API.
- \`BusinessAIStudio.toggleCollective\` and \`aifiza.handleGenerateShareLink\`: save finalized version selections before publishing/sharing.
- **Results:** GitHub source inspection and patch-level checks performed; TypeScript/Prettier/Jest and live staging tests are **not yet run**. Locally run \`npx --no-install tsc --noEmit\`, \`npx --no-install prettier --check src/pages/Fizaai/aifiza.tsx src/features/studio/business/BusinessAIStudio.tsx src/pages/Fizaai/StudioPublicShareEntry.tsx\` and \`CI=true npm test -- --watch=false --runInBand studioPublicGallery.test.ts\`.
- Stage QA: two finalized views and a piece, open share in Incognito, assert no outfit-type warning, verify swipe; select V2 and click Update Public Gallery to replace V1 publicly; ensure changing private V1/V2 without saving doesn't change public response; unpublished posts inaccessible on Collective; old link still opens; expired link fails; no private \`data\` field in new decode response.


## Regression additions
- New Jest test covers independent Back V1/V2 choice plus a named piece group; only one selected ID per group is sent.
- The public route checks a full UUID structure before attempting decode.
- Source branch was created from frontend \`main\` and integrates the existing Studio work as a dependent merge on this isolated branch; this PR should be reviewed against the Studio feature branch until that dependency is merged into main.
