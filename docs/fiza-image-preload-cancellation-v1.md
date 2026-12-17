# Fiza image preload cancellation

## Impact analysis
Background warm queues stop scheduling on cleanup; bounded image batches stop scheduling on timeout or caller abort. The visible image batch hook aborts obsolete work on source changes/unmount. Existing in-flight requests finish and remain shared. No URL rewriting, variant selection, CDN configuration, APIs, payment or database schema changes.

## Developer references and validation
`runImageQueue`, `warmImages`, `waitForImageBatch`, `useImageBatchReady`: inspect browser Network image request counts during rapid navigation. No new URL or customer-data logs. Tests cover cancellation, timeout and shared active requests; existing image-delivery CI now includes them. CI and device measurements pending; no deployment.
