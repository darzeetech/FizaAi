# Studio material catalogue search

## Impact analysis
Use the same username-scoped public query parameter as existing Shop search, with debounce, independent product pagination, stale response guard and retry. Preserve selected materials separately from search results and service catalogue state. Category filtering remains local to loaded rows; full category discovery and multi-variant lines remain follow-up. No backend API contract, stock, pricing, payment or database schema changes.

## Developer references and validation
`useStudioMaterialSearch`, `studioMaterialSearchPath`, `BusinessAIStudio` materials list. `FIZA_STUDIO_MATERIAL_SEARCH_FAILED` logs only page number. Added URL contract test to public catalog CI. CI and real backend query behavior pending; test rapid query changes, merchant switches, pagination, selected material retention, errors and empty results. Integrate with #12/#15 without replacing their changes. No deployment.
