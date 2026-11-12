# Fiza AI purchased materials in approval estimates

## Impact analysis
Business Studio now submits PURCHASE only for buy-with-business selected material variants and REFERENCE for design-only merchant fabrics. A purchase requires a valid variant ID and quantity; the client never sends product selling price as authority. The pre-submit local estimate and pending request breakdown display service/Options separately from purchased products, while Shankh is authoritative for prices and taxes. Product tax remains explicitly pending merchant confirmation; no automatic payment or order is created at submission.

The Fiza approval modal and Studio CTA consume saved server submittedQuote.materialsSubtotal. The customer must still accept the exact approved SHA/revision before checkout.

## Functions and developer diagnostics
BusinessAIStudio.openCustomerAiApproval; BusinessAIStudio estimate computation; approvalSubmission; submittedCustomerQuote; FizaAiApprovalPanel pending quote display. Use existing error UI/network diagnostics and never log bearer tokens, personal data, or image URLs.

## Schema
No database schema changes or migrations. Optional response properties and material purchase modes are introduced in JSON contracts. Staging backend PR #500 required before new submissions.

## Validation
Focused Jest coverage added for purchase vs reference mode and variant requirement. Local build and authenticated staging tests pending: initial purchase subtotal, reference-only zero charge, merchant revision, accepted quote amount, no duplicate cart/products, and order check. No production deployment.

## Scoped formatting and build verification
The legacy full repository CI build reports existing unrelated Prettier/ESLint warnings. This feature runs scoped Prettier on only its changed approval and Business Studio files, followed by TypeScript, focused approval tests and a no-deploy stage build. It does not disable security/payment tests, and global CI remains separately reported. GitHub Actions logs are the developer validation report; no frontend token or customer data logging is added.

## Sent proposal product breakdown and acceptance safety
The customer approval details display service/Options and PURCHASE products separately, including charged unit price × quantity. Design references and customer-supplied fabrics show Not charged. Before acceptance, the reviewed quote contract rejects inconsistencies between product line prices, materialsSubtotal, serviceSubtotal and the signed quote's subtotal. No schema change; staging verification of revised customer acceptance remains required.

## Customer fulfillment preference (v2 stage dependency)
Fiza's approval submission now includes a customer-selected pickup/delivery preference and verified-positive saved address ID for delivery. Defaults to pickup when no saved preference is provided; an optional draft preference is honored. These are only customer choices, not carrier rates or proof of delivery-address ownership. Backend PR #501 stores the preference and blocks pickup-only auto pricing for delivery. Fiza's final verified checkout still validates the actual address/fulfillment. No DB schema change. Validation: focused pickup/delivery API tests; CI and authenticated delivery UI test pending. Function references: FizaAiApprovalPanel.send and approvalSubmission; existing errors are displayed without logging customer addresses.

## Canonical Option ID handoff
`BusinessAIStudio.configurationOptionHints` includes numeric public merchant piece/Option IDs and actual value reference IDs only when the public catalog provided all stable identifiers. These are optional and carry no price; unsupported text/counter values still use the existing label-only matching. `approvalSubmission` enforces max 40 unique selection keys, bounded refs, and corresponding customer Option labels. Backend PR #501 snapshots the untrusted hints. Darzee Web PR #80 validates each hint against the current merchant configuration; stale/missing hints never silently select or price a value. No DB schema change, no new sensitive logging. Added focused serialization/validation tests; CI and stage verification pending.

## Latest canonical Option regression coverage
Customer-side tests now reject repeated Option selection keys and nonpositive merchant piece/Option IDs. The last non-format Fiza commit passed isolated approval/checkout checks; the latest formatting-only commit has `action_required` workflows with no completed checks. These added tests request a fresh validation cycle. No database schema impact, no customer-data logs, no production deploy.

## Locked delivery in Fiza checkout
`reviewedMerchantQuote` validates the approved merchant's saved address ID, destination pincode, payer and courier rate against the signed total. When the merchant has quoted DELIVERY, `FizaAiApprovalPanel.fulfilmentRequest` uses that address for both zero-advance and paid-advance flows and no longer offers another saved address or Pickup. An address deleted after approval triggers a fresh-proposal error. The backend separately verifies ownership, rate and unchanged destination PIN at checkout (PR #502). Added quote-tampering tests. No schema changes or sensitive logs. Both frontend CI and authenticated staging checkout remain pending.

## Customer-visible delivery terms
The itemized merchant quotation now shows the approved delivery method, destination PIN and who pays. The total remains the exact signed proposal amount; the display does not perform a new courier lookup or permit browser price changes. Acceptance of revisions remains mandatory. No schema changes or sensitive diagnostics.

## Signed pickup contract
New approval proposals with fulfillmentType=PICKUP must have zero delivery fee, no courier payer, and no address override. Fiza verifies this and only exposes Pickup for accepted signed pickup proposals. Added focused regression test. No schema change, no sensitive logs.

## Signed delivery address TypeScript narrowing (PowerShell QA, 2026-10-31)
**Impact analysis:** In `FizaAiApprovalPanel.fulfilmentRequest`, normalize the merchant-signed `deliveryAddressId?: number` through `verifiedPositive` into a local, verified-positive number. Reuse that exact ID to check membership in the customer's loaded saved addresses and to submit the locked fulfillment request. No fallback address, pickup substitution, address selector override, total/quote change, or payment initiation behavior is introduced.

**Developer function reference / diagnostics:** `FizaAiApprovalPanel.fulfilmentRequest` is the only runtime function changed. It retains the existing visible failures for missing or deleted customer-owned addresses, without logging address data, personal identifiers, or payment tokens.

**Validation report:** Windows PowerShell on feature-branch commit `e7e7aafb` installed 1,850 npm packages successfully with `npm ci --ignore-scripts`, then TypeScript reported TS2322 at `FizaAiApprovalPanel.tsx:313`: optional `number | undefined` was assigned to `ApprovalFulfilment.deliveryAddressId: number | null`. This change resolves that type mismatch by using the already validated local number. Re-run `npx tsc --noEmit --pretty false`, customer approval/checkout focused Jest tests and stage-flagged build locally; these have not yet been verified as passing.

**Database schema:** No database schema, migration, table, index, or field change. No backend API contract change. No deployment or merge.

## Signed-delivery regression fixture correction (PowerShell QA, 2026-10-31)

**Impact analysis:** The delivery regression fixture now matches the server's locked total/advance contract: both the merchant proposal and approval response declare a zero advance. The previous fixture inherited `requiredAdvance: 3000` from a general example while its signed proposal required zero, causing `reviewedMerchantQuote` to correctly reject even the valid delivery example. The delivery-fee tampering case now aligns the response total with the manipulated proposal total, so rejection specifically exercises the courier payer/rate constraint rather than an unrelated total mismatch. No production execution logic changes.

**Developer references:** `customerAiApprovalApi.test.ts` exercises `reviewedMerchantQuote` (from `customerAiApprovalApi.ts`) and signed fulfillment rate/address tampering. No new logs, customer data, or payment tokens are recorded.

**Local validation report:** PowerShell on commit `d5b653b`: TypeScript **passed**, four focused Jest suites produced **33 passed / 1 failed**, with failure at `customerAiApprovalApi.test.ts:217` (expected delivery address 111, received undefined because quote validation returned null). Focused Jest and staging-flagged build must be re-run on this correction; no success is claimed yet.

**Database schema:** No tables, fields, indexes, migrations, or schema changes. No backend API, checkout, payment, deploy, or merge change.
