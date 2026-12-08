# Fiza tracking API URL normalization — December 8, 2026

## Impact analysis

The publicTrackingRequest helper in FizaOrderTrackingPage.tsx previously concatenated the configured API base and a relative endpoint without a separator. The QA base has no trailing slash. Normalize the separator once, retaining absolute HTTP(S) paths, query strings, encoded IDs, request method, headers and body. This covers review eligibility, order tracking, invoice details and invoice file links. No global API configuration or payment behavior changed.

## Database schema impact

None; frontend-only. No backend or environment variable changes.

## Validation and developer references

FizaOrderTrackingPage.test.tsx asserts exact GET URLs for both base forms with and without a trailing slash. Existing tracking tests remain. The image delivery CI includes these tests and a production build. Runtime validation pending: confirm both tracking requests use the correct host and path in browser Network, verify invoice-only and full tracking links, and check eligibility responses. Avoid logging tracking IDs or customer data. Rollback: revert the PR or restore the previous QA deployment.
