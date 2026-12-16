# Studio dynamic variant selector

## Impact analysis
Replace the native material variant dropdown with merchant-defined attribute buttons. Only existing sellable variants are passed to the picker; ambiguous combinations require an explicit variant choice. Preserve exact IDs, quantity precision, stock checks and pricing. Use selected variant image in the popup and generation input, falling back to the parent if absent. No backend, checkout, payment or database schema changes.

## Developer references and validation
`StudioVariantPicker`, `matchingStudioVariants`, `studioVariantPhoto`, `BusinessAIStudio.buildDesign`. Existing diagnostics remain; no image URLs or private data logged. Added focused attribute and image tests to public catalogue CI. Device interaction and failed-image fallback testing pending. Integration with #14 required because both touch the material selector; multiple variants per product remain separate. No deployment.
