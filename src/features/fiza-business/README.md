# Fiza business identity

This folder centralizes consumer-facing business identity rules.

## Trusted blue tick

The blue tick means **trusted Darzee business** in the Fiza UI. Today the public
payload exposes this through the legacy `activeSuscription` signal (plus a few
normalized spelling variants).

It must not be described as KYC, legal identity verification, or payment
verification.

When backend ships a dedicated business-verification field, update
`isTrustedBusiness` here rather than scattering new checks across Explore,
Collective, Favorites, and Business Profile.
