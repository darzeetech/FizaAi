# Fiza AI Studio — Accurate Views and Components
## Backend handoff + controlled QA plan (October 2026)

**Status:** Proposed backend implementation / static repository audit complete; **not** production-ready or live-tested.  
**Frontend context:** [Draft PR #7](https://github.com/Nitish0604/Darzee-Fizaai/pull/7), branch experiment/fiza-business-ai-studio-v1.  
**Backend read-only baseline:** darzeetech/shankh, canary_v1, inspected commit 5fdc20848dd8d58b00876b6d52f6a553983f5467.  
**Owners for review:** Subha (backend/image pipeline), Nitish (frontend Studio integration).  
**Execution rule:** Any backend implementation must begin on a *new isolated feature branch from canary_v1*. Do not edit canary_v1 directly. For any new frontend implementation, branch from main and keep PR #7's existing experimental work isolated until it has passed checks and review. Do not deploy production, use production APIs, or consume Fiza Coins during static QA.

### 1. Problem / success definition

Current screenshots show that **Back** produces another front-facing outfit; **Women Pants** produces a full, differently styled outfit; colors, construction and framing change between variants. A user must be able to pick an original main design V1 and derive (a) true angle images and (b) isolated original components beneath that root without inadvertently redesigning it.

Maintain three *different* tasks:

1. **MAIN_DESIGN:** a new overall visual concept, saved as its own root. It may differ from prior main designs.
2. **ANGLE_VIEW:** a new front/back/left/right viewpoint of one root design. A Back B2 is a child of that root, not main V2.
3. **COMPONENT_VIEW:** an isolated named piece (trouser, pendant, tabletop, cushion, etc.) belonging to the same root. It is **not** a new full assembled design.

Unknown or unrenderable service subjects must be treated explicitly rather than automatically converted into a garment. Outputs are AI *visualizations*; previously unseen backs, insides and construction details are inferred, **not merchant-approved specifications**.

### 2. Verified code audit — why frontend prompts alone do not work

| Code location on canary_v1 | Observed behavior | Consequence / required action |
| --- | --- | --- |
| [ChatPromtConstant.java](https://github.com/darzeetech/shankh/blob/canary_v1/src/main/java/com/darzee/fiza/constant/ChatPromtConstant.java) | BASE_PROMPT and fabric add-ons are hard-coded for an AI fashion designer, human avatar, top/bottom outfit, frequently front/3/4 pose; IMAGE_EDIT_PROMPT asks to **preserve pose**. | Directly contradicts Back/Left/Right rotation and converts unrelated categories into outfits. Separate prompt *strategy by task*, not merely stronger appended sentences. |
| [PromptGenerator.java](https://github.com/darzeetech/shankh/blob/canary_v1/src/main/java/com/darzee/fiza/utils/PromptGenerator.java) | Appends old BASE_PROMPT + JSON data + top/bottom fabric add-on + IMAGE_EDIT_PROMPT based only on null checks. | Frontend sends empty-string bottomFebric (not null), so the “both fabrics present” prompt branch can be selected even with no bottom fabric. Use validated reference roles / blank checks for legacy; for Studio use a new task-specific builder. |
| [ImageGenServiceImpl.java](https://github.com/darzeetech/shankh/blob/canary_v1/src/main/java/com/darzee/fiza/serviceImpl/ImageGenServiceImpl.java) | On edit loads: top fabric, bottom fabric, saved previous image, Fiza profile photo, then sends non-null images to image provider; successful image saved as a child version and 1 coin deducted. | The source image can be duplicated or mixed with irrelevant avatar/fabric images. Use *one clearly identified main image* plus optional explicitly role-tagged references. |
| [ImageGenerationController.java](https://github.com/darzeetech/shankh/blob/canary_v1/src/main/java/com/darzee/fiza/controller/ImageGenerationController.java) | Existing POST /fiza/image/generate and POST /fiza/image/edit?id=… accept ImageGenerationReq (data, topFebric, bottomFebric, isEdit, prevId). | Preserve the old endpoints for compatibility; introduce a backward-compatible Studio task dispatcher or a separate v2 endpoint after review. |
| [ImageVersion.java](https://github.com/darzeetech/shankh/blob/canary_v1/src/main/java/com/darzee/fiza/entity/ImageVersion.java) | Root/child structure already exists via id, parentId, version and TEXT data. | Phase A can persist task metadata inside existing data JSON without an immediate DB migration. Keep existing parent links and image IDs stable. |
| [ImageVersionServiceImpl.java](https://github.com/darzeetech/shankh/blob/canary_v1/src/main/java/com/darzee/fiza/serviceImpl/ImageVersionServiceImpl.java) | Child list uses findByParentIdAndUserId. | Keep account-scoped reads, validate root ownership on every Studio write, and test cross-account access. |
| [studioGeneratedViews.ts](https://github.com/Nitish0604/Darzee-Fizaai/blob/experiment/fiza-business-ai-studio-v1/src/features/studio/business/studioGeneratedViews.ts) | Builds edited view from original main image using topFebric = mainImage, bottomFebric = empty string, and studioView labels in data JSON. | Ensure backend interprets the image as original source, **not** top-wear fabric. Existing frontend metadata can enable task routing during transition. |
| [buildBusinessStudioImageRequest.ts](https://github.com/Nitish0604/Darzee-Fizaai/blob/experiment/fiza-business-ai-studio-v1/src/features/studio/business/buildBusinessStudioImageRequest.ts) | Business main generation uses selectedOutfit, businessStudio metadata, chosen materials and up to two visual references. | Move to a general subject/component vocabulary. Keep the current service identity, option IDs and material provenance. |

**Additional reviewed risks, not yet proven at runtime:**

- ImageGenServiceImpl editPromt() and generateImage() use imageVersionRepo.findById() to access a previous image; the inspected code does not visibly check that the owner matches the authenticated consumer **before using the image**. Must validate authorization at both lookups *before network image downloads, model requests or charging*.
- The legacy path logs the **full prompt** and stores a prompt in ImagePreview. Avoid full customer instructions, photos, PII or sensitive source URLs in operational logs. Retention/redaction policy needs review.
- ImageGenServiceImpl uses OpenAI (gpt-image-1 in the inspected code) with fallback to Gemini after timeout. Provider changes may affect consistency; record provider/model/version per result, and make any fallback for constrained views explicit and testable.
- Current balance check plus Math.max(balance - 1, 0) is not a substitute for an **atomic idempotent debit**; simultaneous requests and ambiguous network retries must be tested.
- Current backend version number is a sequence among *all* root children, not Back B1/Back B2 separately. Per-view ordinal must be computed by task grouping rather than equating backend version to a view-specific ordinal.
- The separately documented Darzee staff **POST /ai/image-generation/tasks** workflow supports merchant catalog-piece/measurement/option images and image_count. It is **not** the authenticated Fiza consumer version/edit API or its coin contract. Do **not** repoint Studio to this endpoint without a separately reviewed integration and authorization model.

**Audit confidence:** These observations are based on the source at the pinned commits above; current staging deployments, actual provider payload acceptance, authorizations applied elsewhere, and production configuration have **not** been verified. A complete security review may identify additional controls outside the inspected classes.

### 3. Intended task contract (proposal, NOT an available endpoint)

Target future route: POST /fiza/image/studio/variations (name subject to backend review). Continue supporting legacy routes. Initial implementation may accept one output per request; UI can request 1–4 sequential images with distinct idempotency keys. Never fabricate version IDs.

~~~json
{
  "clientRequestId": "fiza-studio-example-001",
  "idempotencyKey": "uuid-per-intended-output",
  "mode": "ANGLE_VIEW",
  "rootVersionId": 2001,
  "view": { "key": "back", "cameraDegrees": 180 },
  "subject": {
    "serviceId": 501,
    "merchantUsername": "example-merchant",
    "name": "6 Seater Dining Table",
    "category": "Furniture",
    "components": [
      { "id": "top", "name": "Tabletop" },
      { "id": "legs", "name": "Legs" }
    ]
  },
  "source": {
    "imageVersionId": 2001,
    "role": "MAIN_DESIGN_REFERENCE"
  },
  "references": [
    { "referenceId": "optional-existing-reference", "role": "COMPONENT_DETAIL", "componentId": "legs" }
  ],
  "preserve": ["subject_identity", "geometry", "component_count", "materials", "colors", "finish"],
  "optionalInstructions": "Keep the walnut finish; show the true rear side.",
  "outputCount": 1
}
~~~

For a component use mode COMPONENT_VIEW, a merchant-listed componentId and no angle requirement unless explicitly requested. For MAIN_DESIGN, create an independent root (no fake parent), allow overall design variation while preserving the selected service/merchant context. Never infer merchant approval, item prices, measurements, stock or order fulfillment from image-generation JSON.

**Server-side validation and behavior:**

1. Derive consumer identity from authenticated session, resolve root image and verify ownership. Do not trust caller-supplied owner IDs, source URLs, merchant authorization or reference ownership.
2. Validate an authorized existing root image and the actual public-safe merchant service/component catalog; reject mismatches where a component does not belong to the selected service.
3. Build an **immutable authoritative reference set** with explicit roles: MAIN_DESIGN_REFERENCE, COMPONENT_DETAIL, MATERIAL_REFERENCE and optional PERSON_REFERENCE **only if the user opted into on-person visualization**. No automatic user profile photo for furniture/jewelry/generic subjects. Prefer internal reference IDs or allowlisted stored image objects over arbitrary URL fetching (SSRF/privacy review).
4. Validate generation mode, view key (front/back/left/right), count 1–4, optional text length and reference limits. For unrenderable service types, return a truthful unsupported/needs-reference result rather than silently generating clothing.
5. Dispatch to a task-specific prompt template: main design vs camera angle vs isolated component. For ANGLE_VIEW *allow pose/camera change*, preserve identity. For COMPONENT_VIEW use crop/segmentation/region references **when supported**, otherwise produce an explicitly labeled AI approximation or block the capability.
6. Invoke a confirmed editing-capable provider with the original reference as the primary image. No double insertion of the source as fabric. Record provider/model/promptTemplateVersion. Fallback must have equivalent reference behavior or fail safely (never silently return an unrelated outfit).
7. Save output version under the requested root with mode/view/component metadata. The response must contain actual new imageVersionId, rootVersionId, view key, component ID if any, image URL and source reference ID.
8. Atomically bill **once per successfully committed output** using idempotencyKey, and return authoritative actual chargedCoins, availableCoins, and transaction ID. If generation succeeds but the response is lost, retries return the prior committed result without a second debit. If provider fails, no coin debit or phantom version.
9. Full design selection/finalization remains a **separate phase**, with selected image IDs under the original root. This task must not create or mutate Darzee orders.

**Example response proposal** (not presently implemented):

~~~json
{
  "status": "COMPLETED",
  "clientRequestId": "fiza-studio-example-001",
  "idempotencyKey": "uuid-per-intended-output",
  "rootVersionId": 2001,
  "version": {
    "id": 2005,
    "parentId": 2001,
    "viewKey": "back",
    "componentId": null,
    "imageUrl": "https://example.invalid/generated-image.jpg",
    "sourceImageVersionId": 2001
  },
  "billing": {
    "chargedCoins": 1,
    "remainingCoins": 12,
    "transactionId": "txn-example"
  },
  "generation": {
    "provider": "provider-used",
    "model": "model-used",
    "promptTemplateVersion": "studio-angle-v2"
  }
}
~~~

### 4. Implementation milestones — minimal change first

**A0 / offline diagnosis (no coins, no DB changes).** Add unit tests of current Fiza prompt selection using mock requests: empty bottomFebric, true Back, side, component isolation, non-fashion, duplicate reference and edited parent. Snapshot effective prompt *shape* and reference roles (no PII). Prove which route currently wins and establish a reproducible regression.

**A1 / backend accuracy fix on new branch from canary_v1.** Add explicit Studio mode-specific prompt and image reference handling; use existing studioView + businessStudio metadata as temporary compatibility signals if a v2 route is not yet authorized. Preserve old Create Freely and non-Studio callers. Backend alone controls authoritative references, ownership, provider selection and cost. Unit tests and simulated providers required before stage.

**A2 / controlled staging pilot (paid API only with approved limited test credits).** Use the QA matrix below with 1 output per request and explicit manual approval of credit budget. Capture before/after samples and hashed prompt-template version, not private prompts. Select provider/strategy based on actual camera and isolation performance.

**A3 / optional backend v2 with idempotent billing and durable metadata.** Only after A1/A2 proves the need. Review concurrency, request lifecycle, idempotency and new columns/tables before adding migrations. Frontend moves from legacy fields to typed request behind a staging flag. Keep PR #7 draft until CI and pilot pass.

**A4 / final-selection manifest (out of scope for accuracy fix).** Once images are reliable, persist the chosen Front/Back/Left/Right/Component version IDs as one immutable or versioned package per root. Then design customer-sharing and merchant-review endpoints separately. Do not add a new Fiza order model; canonical Darzee orders remain the commerce source of truth.

### 5. QA matrix and release gates

**No production tests.** Start with deterministic mocks and static validation. **No live staging generation has been executed for this note.**

| ID | Subject and authoritative main reference | Request | Must pass |
| --- | --- | --- | --- |
| V01 | Ladies Suit (original front) | BACK 180° | Rear pose/view (not front/3/4); same dominant color, pieces and silhouette |
| V02 | Ladies Suit | LEFT 90° | Actual left profile, uncut full subject, no new outfit |
| V03 | Ladies Suit | RIGHT 90° | Actual right profile, material consistency |
| P01 | Ladies Suit | Women Pants component | Pants as separate subject, no full outfit/model by default |
| P02 | Ladies Suit | Dupatta component | Only selected dupatta; no regenerated full suit |
| V04 | 3 Piece Men's Suit | BACK 180° | Same suit/color/component count and true rear |
| P03 | 3 Piece Men's Suit | Waistcoat component | Isolated waistcoat, no replacement blazer/trouser |
| V05 | 6 Seater Dining Table | LEFT 90° | Same tabletop, legs, materials and dimensions relative to source |
| V06 | 6 Seater Dining Table | BACK 180° | Rear viewpoint, **no person/clothing** |
| P04 | 6 Seater Dining Table | Tabletop | Only tabletop with consistent finish/shape |
| P05 | Jewelry pendant | Pendant isolated | Same metal/stone and shape, no unrelated fashion imagery |
| N01 | Unrenderable service (e.g. policy/repair-only) | component with no valid visual target | Meaningful unsupported/reference-required response, **not** fabricated garment |

**First smoke stage:** V01, V02, P01, V05, P04, N01 = six requests maximum after explicit credit approval. Stop spending after two consecutive wrong-view or wrong-subject outputs. Only after smoke passes expand to all 12 cases and at least two samples of each high-risk task. Use fixed source images and controlled parameters when supported.

**Manual assessment per output (reviewer records YES/NO + notes):**

- VIEW_CORRECT: correct front/back/true 90° left/right; non-facing 3/4 does not count.
- IDENTITY_PRESERVED: same central design geometry, pattern/color/material/component count unless the requested component is isolated.
- COMPONENT_ISOLATED: no unrequested assembled full item or unrelated product; true for component requests only.
- FULLY_FRAMED: complete requested subject visible, no essential cropped pieces.
- CATEGORY_CORRECT: no forced clothing/model/person for a non-fashion subject.
- REFERENCES_USED: server logs confirm source role and resolved source ID, not a different image.
- SAFETY_BILLING: correct owner, no unauthorized references, correct charges, no duplicate debits.

**Suggested acceptance gate before enabling broad paid generation:** 0 cross-account leaks, 0 unauthorized image access, 0 duplicate charges, 0 phantom saved versions on failed outputs; >=90% correct requested angle and subject category, >=85% design-identity preservation, >=90% correct component isolation and >=95% full framing in a sufficiently sized staging sample. Gate thresholds are *product proposals*, not measured current performance. Any hidden/unseen structural feature must stay marked AI-estimated.

**Regression / API tests (offline first):**
- Legacy users can still generate and edit with unchanged request schema.
- New Studio mode chooses neutral template even when bottomFebric is "" (empty); no pose-preserving edit instruction for BACK/LEFT/RIGHT.
- Source image appears once as SOURCE, never repeated as fabric input. Profile picture appears only for explicitly requested and authorized person previews.
- All outputs share the exact rootVersionId; Back B1 and Back B2 remain separate children from the same original image.
- Wrong image owner, bad root ID, wrong merchant/component ID, malformed JSON, unknown view and unauthorized reference are rejected before model calls or charges.
- Insufficient balance, two concurrent requests, duplicate idempotency key, provider timeout, partial batch success, HTTP response loss and provider fallback do not double-charge.
- No sensitive prompts, token headers or personal image URLs in operational logs.
- Fiza user gallery remains account-scoped and does not imply checkout availability.
- Verify API timings, fallback source and per-view success in staging; capture any Vercel/CI failures independently of generation accuracy.

**QA result template** (fill only after actual execution):

| Case | Source version | Provider/template | Angle | Identity | Isolation | Framing | Charge | Result / image version |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V01 | TBD | TBD | NOT RUN | NOT RUN | N/A | NOT RUN | NOT CHECKED | Pending staging |
| P01 | TBD | TBD | N/A | NOT RUN | NOT RUN | NOT RUN | NOT CHECKED | Pending staging |
| V05 | TBD | TBD | NOT RUN | NOT RUN | N/A | NOT RUN | NOT CHECKED | Pending staging |

### 6. Logging, observability, privacy and security

**Developer logs:** New Studio functions must cite this document in their Javadoc or inline comments. Add structured logs with event names STUDIO_IMAGE_REQUESTED, STUDIO_IMAGE_REFERENCES_RESOLVED, STUDIO_IMAGE_PROVIDER_RESULT, STUDIO_IMAGE_VERSION_SAVED, STUDIO_IMAGE_BILLING_COMMITTED, STUDIO_IMAGE_FAILED. Fields: correlationId, hashed/account-internal user ID, rootVersionId, outputVersionId, mode, viewKey, componentId (safe internal ID), *role names/counts* of references, promptTemplateVersion, provider/model, elapsedMs, outcome/status code, billingTxnId, coinsCharged. Log level INFO/WARN/ERROR as appropriate. Never emit raw prompts, optional customer notes, full photo URLs, bearer tokens, provider keys, face data or raw payloads in standard logs.

**Security review required before code changes:** authorize root images and each referenced image, validate outbound-image download destinations and sizes (SSRF), avoid unauthorized image or merchant data exposure; retain least-privileged API keys and stage-only evaluation. If stored ImagePreview prompts are required, document retention, data minimization and who can access them. Review fallback provider processing and request data handling.

### 7. Database, API, commerce impact analysis

- **Documentation-only change in this PR:** 0 DB changes, 0 schema migrations, 0 endpoint changes, 0 provider calls, 0 Fiza Coins charged.
- **Phase A1 preferred:** image prompt selection, ownership validation and reference resolution can use existing ImageVersion fields and structured JSON in ImageVersion.data. **No new DB column expected**, subject to backend design review.
- **Phase A3 conditional database changes:** if exactly-once billing and durable generation jobs are not supported by existing tables, propose explicit reviewed additions, e.g. unique idempotency key tied to authenticated user/output and generation attempt state, durable provider metadata. If adding a table/column, **include a migration, index/uniqueness constraints, rollback, retention policy and update this section before implementation**.
- **Phase A4 conditional schema changes:** a saved final-selection manifest (root + each chosen viewKey/componentId + childImageVersionId + owner) may require tables or versioned JSON. Must be separately approved; do not build it in the accuracy patch.
- **No Darzee order data-model change**; images remain non-merchant-approved references until separate review/confirmation. Fiza remains consumer design; Darzee remains catalog, POS, orders and fulfillment.

### 8. Responsible next actions

1. **Subha:** review Fiza ImageGenServiceImpl, ChatPromtConstant and PromptGenerator on canary_v1. Confirm exact deployed model/edit endpoint behavior, reference roles, owner checks, logging and billing semantics. Create an isolated backend feature branch from canary_v1 **only when implementation is approved**.
2. **Nitish:** use PR #7 for reference only; do not merge yet. When backend compatibility/endpoint is agreed, develop isolated frontend integration based on main, preserve PR #7's version hierarchy and user instructions, and compare existing vs new requests using fixture data.
3. **QA:** offline mock test first; request explicit staging test-credit approval, then run six-case smoke and the full 12-case suite. Attach screenshots, version IDs and **actual results** to this document/PR.
4. **Handoff decision:** if controlled source-image editing still cannot preserve identity/true angles, gate angle and component generation instead of selling visually incorrect “accurate views.” Choose different provider/masking/reference strategy based on measured tests.

### 9. Static validation report for this handoff

**Completed:** inspected current draft frontend request builders, Fiza Java controller, legacy prompt generator/constants, service/edit & debit path, ImageVersion entity, account-scoped history reads, and separate merchant AI-image generation API documentation.

**Not run:** Java build/JUnit, TypeScript/Jest, model-provider calls, visual comparisons, live Fiza Coin deductions, staging/prod API tests, deployments or migrations. Runtime correctness, real production model/configuration and image-edit quality remain unverified.
