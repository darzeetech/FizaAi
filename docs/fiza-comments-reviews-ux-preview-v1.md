# Comments and public review UX preview

This draft extends comments UX on the current Fiza UI, stacked on comments PR #25 and reviews PR #23.

- Comments: desktop right-side drawer, mobile bottom sheet, eight localhost-only sample posts showing customer initials and business reply badges.
- The public comment API currently **does not return author name, avatar, business-author flag or total count**. Real comments therefore show the safe 'Community member' fallback. The business identity in samples is illustrative only; do not classify real users from a client-submitted label.
- Local review preview: four sample reviews, average 4.5 (sample only), illustrative photo slot using the current catalog item image, static sample video card (no real uploaded video), sample business reply. All sample content is clearly labeled, never submitted, and gated to localhost.
- Explore merchant cards: uses actual **order-only business rating** via existing public review reader. On localhost, cards can opt into a sample rating where backend returns nothing. Catalog cards continue to use item-only ratings.
- No actual media upload/transcoding, public profile links, star aggregates, order review submissions, review ownership reads, or backend migrations are implemented here.
- UI improvements do not affect cart, checkout, catalog reads or Studio.

## Test plan

Run `npx.cmd tsc --noEmit --pretty false`, then `$env:DISABLE_ESLINT_PLUGIN='true'; npm.cmd run build-dev; Remove-Item Env:DISABLE_ESLINT_PLUGIN`. **Latest changes have not yet been compiled or visually tested.** Regular CRA lint still fails from the broader pre-existing ESLint/Prettier backlog.

On localhost: Collective AI/portfolio comments opening; right drawer on desktop and bottom sheet on mobile; sample identity and counts without backend; verify no stale API errors in sample mode. Collective Shop item details: enable sample reviews with photo and video placeholders, check mobile overflow and no fake server ratings. Explore: business ratings sourced from order-only endpoint. Confirm no sample data outside localhost.

Backend follow-ups (separate PRs): safe comment author summary + business auth badge derived server side + count summary; authenticated customer review history for My Orders; future verified review media and consent.
