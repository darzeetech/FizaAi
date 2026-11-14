# Fiza frontend data layer

This folder contains browser-side read optimization shared by Studio, Explore,
Collective, Favorites and the token-purchase UI.

## Why this exists

Historically several large Fiza components called the same read endpoints
directly. That made remounts, fast tab changes and repeated Studio steps capable
of producing duplicate requests.

The helpers here intentionally stay small:

- `requestWithCache` collapses identical requests already in flight.
- Short TTL caching is used only for stable read-only data such as master data.
- IP region lookup is lazy and is not part of Explore/Collective discovery.
- Feed refreshes are still real refreshes; user-specific social data is not kept
  in a long-lived response cache.

## API rules

1. Do not cache mutations.
2. Do not put merchant tokens or protected Darzee merchant reads here.
3. Fiza public portfolio/Collective APIs are allowed browser reads.
4. Native Darzee commerce remains **BLOCKED BY BACKEND** until a customer-safe
   commerce contract identifies the boutique and explicitly exposes public
   catalog/configuration reads.
5. Do not add hardcoded portfolio -> boutique mappings.
6. Prefer one shared read plus local filtering over repeating equivalent API
   requests for each UI component.

## Cache policy

| Data | Policy |
| --- | --- |
| body colors / units / outfits / body types / stitch options | 30 min |
| coin packages | 5 min per currency |
| version children | 10 min, keyed by parent id + child count |
| Collective / Favorites / Explore pages | in-flight dedupe only |
| pull-to-refresh | bypasses resolved caches where applicable |

This is an incremental boundary. Existing UI can be moved here gradually rather
than rewriting working screens in one migration.


For the current endpoint-by-endpoint audit and known backend bottlenecks, see
[`API_AUDIT.md`](./API_AUDIT.md).
