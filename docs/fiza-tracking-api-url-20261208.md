# Fiza tracking API URL normalization — December 8, 2026

## Impact analysis

The publicTrackingRequest helper in FizaOrderTrackingPage.tsx previously concatenated the configured API base and a relative endpoint without a separator. The QA base has no trailing slash. Normalize the separator once, retaining absolute HTTP(S) paths, query strings, encoded IDs, request method, headers and body. This covers review eligibility, order tracking, invoice details and invoice file links. No global API configuration or payment behavior changed.

## Database schema impact

None; frontend-only. No backend or environment variable changes.

## Validation and developer references

FizaOrderTrackingPage.test.tsx asserts exact GET URLs for both base forms with and without a trailing slash. Existing tracking tests remain. The image delivery CI includes these tests and a production build. Runtime validation pending: confirm both tracking requests use the correct host and path in browser Network, verify invoice-only and full tracking links, and check eligibility responses. Avoid logging tracking IDs or customer data. Rollback: revert the PR or restore the previous QA deployment.

## CI follow-up

PR #107 merged as dc3cb63. Workflow 48129949755 passed TypeScript and both new exact URL regression cases; 20/21 tests passed. The existing full-order test failed because Collar is displayed in both the financial breakdown and piece options. Workflow 48129949745 passed all 21 feed tests but its strict CRA build rejected the multiline URL expression on Prettier grounds. This follow-up formats that expression, asserts both Collar labels, and adds both tracking files to scoped Prettier. No runtime behavior or schema change. Re-run CI before claiming the suite passes.

## Follow-up CI

Run 48131269846 failed scoped Prettier on the table-driven tracking test; run 48131270044 passed its integration build. Simplify the two-case parameterization without changing either exact URL assertion. Revalidate the updated commit before merge. No runtime changes.
