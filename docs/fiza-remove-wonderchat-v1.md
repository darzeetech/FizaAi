# FizaAI — Remove Wonderchat

## Impact analysis
- Removes the third-party floating chat widget and its startup script request from production FizaAI. Existing mobile navigation is unchanged.
- App initialization retains Google Analytics and the existing order-tracking exclusion. Native Studio, authentication, checkout and payment flows are not modified.
- Backend APIs and database schema: no changes.

## Developer reference
- `src/App.tsx`: production startup no longer calls `installAIBot`.
- `src/utils/common.tsx`: unused Wonderchat installer removed. No new runtime logging is necessary for a removed integration; use browser Network to verify the script is absent.

## Validation
- Source inspection: removed the only indexed installer call and definition; Google Analytics initialization retained.
- CI and browser/device validation pending. Verify no requests to Wonderchat on a fresh production-mode session, all five mobile navigation tabs remain tappable, and Studio and order tracking still work.
- No deployment or merge performed.
