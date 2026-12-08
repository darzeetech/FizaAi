# Fiza AI Public Share / Signup / Carousel QA — 2026-11-18

## Scope
Frontend-only improvements to `qa.fizaai.com` public share pages. **Darzee Web and Storefront are out of scope**, and their existing OTP routes remain unchanged. Fiza AI WhatsApp OTP, review permissions and cart checkout are reused, not reinvented.

## Impact analysis by route

| Route | Changes |
| --- | --- |
| `/` | `aifiza` reads a strictly validated `fiza_return` param and returns the visitor after a successful existing WhatsApp OTP; already authenticated visitors return immediately |
| `/reviews/:reviewId` | Router now supplies `FizaCartProvider` and `FizaCartSurface` to the standalone review item configurator; modern public header; review item options invoke existing item sheet instead of crashing for missing context |
| `/collective/:hashedId` | Modern public header, image contain sizing, real auth token check and safe sign-in return instead of hardcoded redirect home |
| `/designer/:username` | Modern header, share/copy/QR use same-origin canonical URL rather than undefined legacy environment variable; signup remembers destination |
| `/explore`, `/collective` | Shared public header, no double legacy navigation drawer; signed-in visitors no longer redirected; existing backend list/portfolio access and filters retained |
| `/:idd/:id` Studio share | Modern header for multi-view and legacy fallback, signup remembers original link; published image/gallery permission checks remain unchanged |
| Main Collective feed | Desktop arrows and image dots stop click propagation; swipes do not open details; image tap still opens details; WhatsApp share links normalize approved Fiza hosts and preserve existing IDs |

**Important:** Legacy business profile/filter and public gallery content remain backed by the existing components and APIs. This is a shared-header/navigation and interaction modernization, not a full rewrite of the business-profile data model.

## Privacy and security
- `publicShareAuth.publicShareSignupHref` encodes the current path/query/hash. `verifiedPublicShareReturn` accepts same-origin public routes only, blocking absolute external/protocol-relative redirects and private pages.
- `canonicalFizaShareLink` only returns recognized public Fiza routes on the current origin; it refuses raw media URLs/storage URLs and unknown hosts.
- Review media continues to use backend-approved `/customer/commerce/reviews/media/:id` and review details `/public/collective/reviews/:id/post`. No buyer order/customer private data is fetched or exposed by these changes.
- `FizaCartProvider` for reviews reuses `currentCartOwner()` session isolation. No new cart persistence or payment code. Reopening the main app reads owner-scoped session cart.
- Existing `SignupFlow` remains WhatsApp-only. No Firebase phone auth or SMS fallback is introduced; FCM push remains unchanged.
- Do not log tokens, personal info, full phone numbers, review payloads or media URLs.

## Developer function references / logs
- `CollectiveCard.handlePrevImage/handleNextImage/mediaSwipeHandlers`: suppress drawer opening on image navigation.
- `PublicVerifiedReviewRoute`: standalone review context boundary.
- `PublicShareHeader`: public signed-in and visitor header/signup behavior.
- `publicShareSignupHref/verifiedPublicShareReturn`: safe auth redirect.
- `canonicalFizaShareLink` and `CollectiveCard.getCollectiveShareLink`: share origin checks.
- `aifiza` auth hydration and `fiza:auth-changed` event handler: resume public context. Event `FIZA_PUBLIC_SHARE_AUTH_RETURN` carries no phone/token.
- `singlePortfolio.handleCopyClick/handleShareClick`: same-origin business URL.
- `VerifiedReviewEngagementActions.toggle`: login prompt routed through current WhatsApp auth while preserving review permalink.

## Database / backend schema
**No database changes, new migrations, or backend endpoint modifications.** Existing public review/commerce, merchant profile, Collective share decode, cart and WhatsApp OTP remain authoritative. Any unresolved review-media backend 403/404 must be diagnosed independently rather than weakening authorization.

## Validation report
- Inspected deployment `qa.fizaai.com` on Vercel commit `3917861` before editing. Branch created from frontend `main` then safely fast-forwarded to this exact QA commit.
- Source issues confirmed before editing: public review missing `FizaCartProvider`; feed media arrows bubbling to drawer; `PublicWrapper` redirecting authenticated visitors; `PublicWrapperContent` intrinsic width; legacy business share URLs built with `REACT_APP_BASE_AP_URL`.
- Added `publicShareAuth.test.ts` covering safe post-login links and refusal of external/storage links.
- **Real customer OTP delivery, media server responses, live catalog product selection, native share-sheet and browser E2E require browser QA.** Vercel build and CI results are to be recorded after deployment.

## QA acceptance checklist
1. Incognito opens `/reviews/9`: review displayed without login, image either loads or a diagnosed public-media error; View options / View item opens item sheet without `useFizaCart` exception, cart/checkout remains owner-scoped.
2. Collective first/middle/last image arrows and dots only navigate gallery, no overlay; tapping a main image opens details; mobile horizontal swipes change images without opening details; vertical page scrolling works.
3. Signed-in and signed-out users can open `/collective/:id`, `/designer/diamondjewellery`, `/explore`, `/collective` and existing Studio links without an unexpected redirect.
4. Public Sign in/Sign up invokes existing Fiza AI WhatsApp OTP; after verified login return to the same public permalink and query.
5. Copy/share/QR produce a valid public page URL on `qa.fizaai.com`, never an `undefineddesigner` string or direct S3/image link.
6. Existing authenticated Explore/Studio/Favorites/notifications/coin wallet/push and checkout continue to work; Darzee Web and Storefront unchanged.

## Rollback
Reassign `qa.fizaai.com` to its previous verified deployment if QA regression occurs; keep PR as draft until user browser verification. No production promotion.
