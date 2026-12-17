# Global mobile design history

## Impact analysis
Expose the existing history drawer on all main mobile tab headers, including Profile. The drawer overlays Profile instead of closing it; selecting a saved version closes Profile and restores Studio. Existing desktop navigation and lazy history reads remain unchanged. Business-detail screens and collapsed feed headers retain existing layout behavior. No API, database schema, order, pricing or payment changes.

## Developer references and validation
`aifiza.handleShowStudio`, `handleVersionSelect`, `UserProfile.onOpenHistory`, existing `StudioSidebar`. No new logs or personal data handling. Source review only; CI and device QA pending. Verify left button on all five tabs, drawer close retains current tab, profile back history, saved selection, and narrow headers. Integrate with #11 tab persistence before claiming draft retention; explicitly opening another design still replaces the current draft. No deployment.
