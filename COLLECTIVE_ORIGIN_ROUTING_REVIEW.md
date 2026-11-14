# Collective AI creation → merchant discovery: source-specific routing

**Status:** isolated frontend review on `experiment/fiza-business-ai-studio-v1`.
**Related backend review:** `darzeetech/shankh` Draft PR #424 against `canary_v1`.
No merges, no deployments, no authenticated staging requests, no POS/backend
checkout/payment/coin changes.

## Non-negotiable routing rule

**Business Studio design:** only the ORIGINAL Darzee business specified by its
stored, validated public `businessStudio.username + serviceId` may be used for
shopping or design customization. We deliberately REMOVE the "Find another
business" action from such Collective cards and the Business Studio order step.
When its public recipe is missing, the post is **BUSINESS** but unavailable
for shopping; never infer freely created from an absent recipe. Existing
Darzee `customer_safe`, service/option/current-price checks still apply.

**Create Freely design:** only a post with an explicit public,
backend-projected `designSource: 'FREE'` may enter multi-merchant
"Find businesses for this design" discovery. Fiza keeps the **original
image** and title as a pinned visual reference, pre-fills the search
and category, and automatically checks a bounded sample of existing
real public Darzee services. Customer selects a real merchant/service;
no imaginary inventory or guaranteed ability to manufacture an AI image.
Buyer may use original image as a visual reference **without a second
AI generation or coin charge** and review existing Darzee service
configuration/cart. Or they may choose a new business-specific generation
through the **existing** charged Fiza generation flow.

**UNKNOWN origin:** if backend still omits `designSource`, or original
metadata is malformed, disable cross-merchant search and explain the
missing source. This is intentional fail-closed behavior to avoid rerouting
Business Studio posts to other sellers just because older backend feeds
omit `businessStudio`.

## Backend contract, Draft PR #424 (not yet deployed)

Existing `CollectiveAndPortfolioFeed.data` contains original Fiza
image-version generation data. The new safe projection:
- `designSource: 'BUSINESS' | 'FREE' | 'UNKNOWN'` for `platForm=FIZA`.
  Derive source ONLY on the server from the saved version's real data:
  **presence of `businessStudio` is BUSINESS even if the schema is invalid**.
  If no businessStudio and a known historical `creationMode` / Fiza free
  form exists, FREE; otherwise UNKNOWN.
- `data: { businessStudio: {...} }` only for a valid schema-1 Business
  Studio recipe (public merchant username, service ID/name, fixed
  option IDs, public catalog refs, labels); **never raw generation
  data** containing `aboutYou`, user images/measurements, free-form
  prompt, specialInstructions or private details.
- The original Fiza feed post ID and images remain unchanged.

Until PR #424 has passed backend review, compile, privacy tests and an
APPROVED staging deployment, the backend may not supply this source or
public businessStudio recipe. The frontend will consequently show
unverified-source state, rather than misleadingly suggesting other
businesses for an unknown origin. This is not a shipping-ready feature
before staging integration QA.

## Existing public Darzee discovery reused

Frontend uses `BusinessDiscovery` (bounded pages of `portfolio/fetch-all`
and public customer-safe service catalog reads). It does **not** search
all merchants globally; local matching results can be related rather
than exact. Category suggestions are based on the title, editable by
buyer. City and budget remain optional. No merchant suitability, real
geographic distance, verified product material compatibility, or
merchant approval is inferred.

The free original image stays client-side as a visual reference and may
be supplied as an HTTPS **input image** when the buyer explicitly
generates a new image. It is passed as a display-only image in the
existing shopping sheet and Cart while reviewing the selected business,
with `aiDesignIsReference` set. **Existing Darzee canonical checkout
does not persist/upload that AI image to the final order.** Buyer may
need to coordinate actual fulfillment with the merchant separately.

## QA before release

Frontend (Termux local):
```bash
cd ~/fiza-ai
git status --short
git pull --ff-only origin experiment/fiza-business-ai-studio-v1
npx --no-install tsc --noEmit
CI=true npm test -- --watch=false --runInBand collectiveDesignRouting buildBusinessStudioImageRequest collectiveDesignSafety businessStudioCreation studioDiscovery
PORT=3000 DISABLE_ESLINT_PLUGIN=true BROWSER=none npm run start-dev
```

Backend (separate clean shankh checkout on the **review branch**):
```bash
./mvnw -DskipTests compile
./mvnw -Dtest=PublicCollectiveDesignMetadataTest,CollectiveFeedSortingTest test
./mvnw test
```

Stage-only AFTER approval and deployment:
1. Account A publishes a known **Business Studio** design and a known
   **Create Freely** design, then Account B opens both Collective posts.
2. Business-created post shows only original merchant
   `Review design with this business` and `Customize this design`;
   no other-business search button. Original service ID and username
   must match, with current public options and prices confirmed.
3. Free-created post shows **Find businesses for this design**; tap
   pre-fills an editable title and category, and keeps original image.
   Search loads actual merchant services, not just merchant-name matches.
4. Select a service at a DIFFERENT eligible merchant. Confirm pinned
   original reference persists through steps 2–5 and shopping sheet.
   `Use original design as reference · 0 coins` does not call the
   generator. Manual Generate still uses existing Fiza Coins. No
   merchant Bearer tokens in browser, no new checkout payload fields.
5. Simulate a Fiza post missing `data.businessStudio` and without
   `designSource`; it must NOT allow multi-business discovery.
   Simulate `designSource='BUSINESS'` with invalid public recipe;
   it also must NOT redirect to new merchants.
6. Verify unrelated Create Freely Studio, Explore, ordinary Darzee
   service PDP/cart and Collective Like/Favorite/Share keep working.
7. Backend privacy regression: never emit `aboutYou`, uploaded
   customer references, personal measurements, `specialInstructions`
   or arbitrary image generation JSON.

**Not yet independently TypeScript-compiled, Jest-tested, Maven-built
or manually tested** since this change. Both related PRs stay draft,
unmerged and undeployed.


## Exact provenance nuance for custom-search designs

Newly generated **Create Freely** `fiza/image/generate` and edited
versions now persist `fizaCreationSource: 'FREE'` inside the existing
image-version generation `data`. Business Studio does NOT add that
marker; it stores `businessStudio`, which always has classification
precedence in the backend. The public feed projects the classification
without exposing raw personal generation JSON.

Old `creationMode='custom-search'` images may have come from either
Create Freely or Business Studio. Without an explicit source marker or
stored Business Studio recipe, they remain UNKNOWN. They cannot initiate
multi-business shopping until the source can be verified. Legacy
`backend-outfit` and `generic-item` modes are treated as freely
created. This is an intentional privacy/merchant-exclusivity safeguard.
