# Fiza AI compact approval UX — stage-only draft

## Scope and impact analysis

This pass deliberately improves the **existing** Business AI Studio ordering card and Fiza approval modal instead of replacing their layout or commercial workflow.

- Studio displays its **catalog-derived service and selected Option estimate above** the existing Request business approval button. This amount is preview-only, never posted as checkout or approval pricing. Before service pricing exists, the UI says price needs confirmation. Once a saved server-calculated pending price or validated merchant quotation exists, the existing card displays that amount instead.
- The Studio button responds to the exact saved original image and merchant service's latest owner-scoped request: waiting, quotation, revised quotation, accepted proposal, cancelled/rejected, or ordered. On lookup failure, a customer cannot accidentally send a second request from the CTA.
- The redundant secondary `My design approval requests` button is removed from Studio. The existing modal still has request history and a refresh action. It now prevents duplicate submissions for an already-matched saved design, can open a request by ID, and shows the final merchant quotation/advance/balance near the top.
- The current desktop/mobile Fiza header gains a **small approval-activity bell**. The dropdown reads only real merchant-scoped requests for the active Studio business using the verified Fiza account. It opens the existing approval modal; it does not create an independent order, payment, or approval system.
- The quotation SHA/revision acceptance, address/fulfilment, payment recovery, normal orders, images, and submitted Option mapping are otherwise unchanged.

### Important limitations

This header shortcut is **not** a global cross-business notifications API. The existing backend only exposes `/customer/commerce/{username}/design-approvals/mine` for an identified merchant. Accordingly, this pass does **not** display fabricated unread counts or claim that WhatsApp/push messages were delivered. Global inbox, unread acknowledgements, background push and WhatsApp should use approved backend notification events/links and per-user preferences in a later coordinated integration.

The header's existing mobile visibility rules are unchanged, including screens that intentionally hide it while previewing an AI result.

The user explicitly excluded investigating or changing the screenshot's mismatched images/Options issue in this pass. This pass does not alter the generated image mapping or Option submission implementation.

## Data, security and API impact

- **Database schema:** none. No migrations, table, column or enum changes.
- **Backend API:** none added or changed; calls existing owner- and merchant-scoped Fiza approval list/detail endpoints, feature-gated to staging. All new UI reads are read-only.
- **Pricing:** `estimatedServicePrice` is catalog-preview logic already present in BusinessAIStudio, not an authoritative server quotation. `submittedCustomerQuote` and `reviewedMerchantQuote` supply authenticated server-snapshot and final merchant amounts once available.
- **Request identity:** `matchingStudioApproval` compares `rootImageVersionId` from the immutable backend source snapshot to the saved main owner image, plus `serviceId`. It never matches by image URL or free-text title. Backend idempotency remains the final duplicate guard.
- **Authentication:** the bell rechecks `readFizaCheckoutOwner` and wipes request previews on account changes; no customer-owned request is displayed without the merchant-scoped authorized response.
- **Notifications:** header approval activity is refreshed on opening; not a live push subscription. WhatsApp/push events and deep-link route contracts remain backend dependent.

## Developer references and privacy-safe logs

- `src/features/studio/business/BusinessAIStudio.tsx`: estimate card, owner-request status refresh, dynamic primary CTA and `onApprovalBusinessChange`. Logs a generic warning when the status lookup fails, avoiding tokens, PII, URLs, prices or response payloads.
- `src/features/commerce/aiApprovals/customerAiApprovalApi.ts`: `matchingStudioApproval` helper (no network requests).
- `src/features/commerce/aiApprovals/FizaAiApprovalPanel.tsx`: open existing request, guarded submission, quote summary and business display name.
- `src/features/commerce/aiApprovals/FizaApprovalUpdates.tsx`: current merchant's owner-scoped activity dropdown and modal. Logs only a generic request-failure warning.
- `src/pages/Fizaai/aifiza.tsx`: retains the existing Fiza header placement and passes the active Studio merchant for the bell.
- `src/features/commerce/aiApprovals/customerAiApprovalApi.test.ts`: targeted identity/duplicate-request coverage.

## Validation and rollout plan

- Source-level invariants: saved owner root/service IDs must be valid; missing history should **not** enable new submissions; no payment sessions or backend approval quote writes are introduced by this patch.
- Focused tests added for current saved design matching, latest request precedence, unrelated service, unrelated image, and snapshots missing a root ID.
- **Not yet executed here:** TypeScript compilation, Jest, full CRA build or authenticated browser/staging E2E. Run the existing `fiza-customer-ai-approval-ci.yml` and stage smoke tests before any merge.
- Manual QA: submit once, reopen the same saved main image, confirm CTA changes; inspect pending and revised quotes; accept current SHA; checkout with both zero and partial advances in safe staging; switch Fiza accounts; open header activity from another Fiza tab; verify accurate request identity and business name.
- This is a dependent draft following unmerged customer approval PR #63. Do **not** merge or deploy to production until PR #63 and backend commercial prerequisites are staged and reviewed, and authenticated merchant/customer pilot QA is complete.
