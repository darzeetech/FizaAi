# Fiza PWA performance diagnostics

## Impact analysis
Opt-in QA-only Web Vitals logging using the existing lazy reporter. No production collection, new dependency, API calls, service worker changes, cache changes or database schema changes. Logs contain metric name and numeric value only.

## Developer references
`shouldReportPwaPerformance`, `logPwaPerformance`, `src/index.tsx`: open `https://qa.fizaai.com/?fizaPerf=1` and filter browser console for `FIZA_PWA_WEB_VITAL`. Compare cold and warm runs under equivalent network/device conditions. Existing web-vitals v2 reports CLS, FID (when supported), FCP, LCP and TTFB, not INP.

## Validation
Added exact-host and opt-in regression test and focused no-deploy CI. CI pending. Direct QA header requests failed DNS resolution in the execution environment; no cache policy changed without live verification. Device measurements pending. No deployment.
