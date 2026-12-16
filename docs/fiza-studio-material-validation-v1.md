# Studio material completion validation

## Impact analysis
Done is disabled before a material usage mode is selected or while details load. Purchased materials require a piece assignment when pieces exist and the existing verified variant and quantity checks. A single service piece is preselected for new choices. Reference-only selections remain optional. No pricing, stock, API, checkout, coin or database schema changes.

## Developer references
`BusinessAIStudio.setMaterial`, material popup Done and `materialReadyForReview`. Existing diagnostics remain; no sensitive logging added. Validation: source inspection; CI and browser testing pending. Check initial Done, invalid purchase, valid decimal quantity, reference only, single/multiple pieces and no variants. Closing via X/backdrop still uses existing draft behavior; transactional cancel and scroll-to-invalid-field are follow-up work. No deployment.
