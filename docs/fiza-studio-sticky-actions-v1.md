# Studio contextual actions

## Impact analysis
Mobile configuration and review steps use a fixed safe-area-aware action footer; desktop uses sticky controls. Move existing generation action into the footer without changing eligibility or charging. Hide marketplace bottom nav only during active Business Studio steps 2–4. Existing result actions and service selection remain unchanged. No API, database schema, coin, payment or checkout contract changes.

## Developer references and validation
`BusinessAIStudio` workspace effect, `goToStep`, `generate`, and `aifiza` mobile navigation conditional. No new logs needed for layout; use browser responsive inspection and existing generation diagnostics. Source-only validation, CI and device QA pending. Test keyboard, safe areas, overlays, generation in progress, saved result link, desktop and narrow phone widths. Integration with #11 and #12 required; avoid overwriting their changes. No deployment.
