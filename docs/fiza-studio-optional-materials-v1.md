# Studio optional materials

## Impact analysis
Materials remain optional for every service. Empty selections proceed to review and generation; a confirmed zero-product first page skips the material step on forward/back navigation. Unknown/failed catalogue responses are not treated as confirmed empty. Customers can explicitly clear selected materials and continue. Existing purchased-variant validation, approval payload, pricing, stock, coin deduction, APIs and database schema are unchanged.

## Developer references and validation
`BusinessAIStudio.loadCatalog`, `goToStep`, and step footer. Inspect the existing public catalog response in browser Network; confirmed empty requires `products.totalElements === 0` and no product records. No new sensitive logs. Existing public catalog workflow covers compilation and build; browser regression pending for empty/mixed catalogs, late-loaded catalog, failed reads, skip and Back. Internal step numbering still uses five steps; dynamic numbering and sticky footer are separate work. Frontend empty materials already pass approval payload validation; backend service-only eligibility remains unverified. No deployment.
