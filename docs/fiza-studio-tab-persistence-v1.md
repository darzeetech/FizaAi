# Fiza Studio tab persistence

## Impact analysis
Business Studio mounts on first use, remains mounted and hidden while another marketplace tab is active, and resumes on return. Ordinary navigation no longer clears the initial creation references. Explicit New design resets the session; the existing account-owner change handler also resets the Business Studio session and its opening references. Switching to Create Freely remains an explicit mode change. No persistent draft storage, API contracts, coin charges, checkout, payment or database schema changes.

## Developer references
`aifiza.navigateMobile`, `PersistentStudio`, `handleStartNewDesign`, account reset handler (`FIZA_STUDIO_OWNER_RESET`, no identity or prompt values). Existing generation callbacks remain unchanged; hidden Studio may finish pending work. Verify no offscreen overlay is visible, no duplicate paid generation and account isolation including pending generation. No new server requests are introduced by the wrapper.

## Validation
Component tests cover lazy mount, hidden state, returning to a populated input, and explicit session reset. Existing Studio CI extended. Source review only; CI and browser/device end-to-end testing pending. Test all five steps, all marketplace tabs, pending generation, saved design reopening, New design and sign-out/account switch. No deployment.
