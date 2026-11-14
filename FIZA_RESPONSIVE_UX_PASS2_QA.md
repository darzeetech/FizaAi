# Fiza responsive UX — Pass 2 QA

## Scope and impact analysis

- **Business Studio option imagery:** Enlarged the merchant-provided option picture from 32×32 to 56×56 on mobile and 64×64 on larger screens. Uses `object-contain` rather than destructive image cropping and gives each selection a comfortable touch target. No change to option ID, price, selection state, ordering or API contract.
- **Horizontal option choices:** Keep swipe/trackpad horizontal browsing but show a thin, neutral 5px scrollbar. Applies only to Studio option rows and selected-material chips, avoiding global scrollbar overrides. Option cards remain keyboard reachable.
- **Merchant business catalogue:** In `Lookbook.tsx`, keep the business identity/filter panel anchored as the main list advances and use the existing parent vertical scroller rather than a competing inner catalogue scrollbar. Mobile remains stacked. No data-fetch or pagination behavior changes.
- **Create Freely:** Makes profile setup an appropriately contained desktop form with a clear introductory explanation. Mobile keeps its existing scroller and personal-data validation requirements. All generation and authentication handlers remain unchanged.

## AI measurements and personalization — planned separately, not implemented

The optional **Measurements & Dimensions** section should be category-aware, not restricted to clothing: apparel/body fit, furniture overall/seat measurements, jewellery sizes, pottery dimensions/capacity, home décor space sizes, footwear, and custom free-form item dimensions. User-provided sizes should inform a realistic physical item preview without labels or printed measurements unless a technical annotated drawing is explicitly requested.

**Privacy and consent:** distinguish object dimensions from a person's sensitive measurements; profile photo/height/body details should be opt-in for person-dependent images, never silently uploaded for furniture or other products; ensure the output can also be rendered without a human. Public Collective gallery and share links must not disclose private body dimensions, photographs, instructions or identity metadata. Current `buildBusinessStudioImageRequest` uses an empty `aboutYou` object and Free Studio relies on an existing user-preference form; integration, consent and backend mapping require separate review. Avoid assuming personalized generations are accurate manufacturing or tailoring specs.

## Database/schema and API impact

None **in this UI PR**. No database changes, migrations, endpoint changes, coin deductions, merchant-auth, payment logic or publishing flow changes. The future measurements feature may require a schema/contract review before implementation; document any resulting schema changes in that future PR.

## Developer references and logging

- `BusinessAIStudio.tsx` step-2 option group → option image sizing and horizontal scroll.
- `sidebar.css` scoped `fiza-option-strip` class.
- `Lookbook.tsx` shared business profile/catalogue scroll ownership.
- `aifiza.tsx` Free Studio account-setup presentation.
- Do not log measurements, uploaded customer pictures, personal attributes, or prompts; inspect failures using status codes and safe event identifiers only. No new runtime logs were required for these layout-only changes.

## Validation plan and report

Source-level checks completed for class and handler preservation. **TypeScript, Prettier, Jest, Chrome desktop/mobile regression are pending.**

1. Windows desktop at 1440×900 and 1280×800: open business Explore, scroll several catalogue rows, confirm left business panel remains useful while right list advances, with no nested desktop vertical scrollbar.
2. Studio Business step 2: test 3-piece suit and Ladies Suit; verify full option drawings (not clipped), selected borders, text/price, horizontal swiping with mouse-wheel shift/trackpad/touch.
3. Mobile 390×844: options keep horizontal swipe and full images, no clipped CTA/sideways page scrolling; business catalogue remains vertically stacked.
4. Create Freely: profile/edit inputs, units, body type, photo picker and Save still work; no surprise requirement changes.
5. `npx.cmd tsc --noEmit` and `npm.cmd test -- --watch=false --runInBand DesktopNavigation.test.tsx`. Use existing formatting conventions. No real charges or public publishing in tests.
