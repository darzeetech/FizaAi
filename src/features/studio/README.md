# Fiza Studio

Studio is being moved from an outfit-only creator to a category-neutral creation
experience while preserving the current generation endpoint during migration.

## Current frontend flow

```text
What do you want to create?
  ↓
Fashion / Furniture / Pottery / Jewelry / Home decor / Accessories / Custom
  ↓
Reference / material / color
  ↓
Options + instructions
  ↓
Generate / edit
  ↓
Version history / share / Collective / find businesses
```

The item picker lives in `StudioItemPicker.tsx`. Generic catalog metadata lives
in `catalog.ts`, not in the large legacy page component.

## Current API compatibility

For now the frontend still calls the existing:

```text
POST fiza/image/generate
POST fiza/image/edit?id=...
```

Generic items are serialized into the existing `data` JSON using
`selectedOutfit` for backward compatibility, plus additive metadata:

```json
{
  "selectedOutfit": "Ceramic Vase",
  "creationCategory": "pottery",
  "creationItemType": "Ceramic Vase",
  "creationMode": "generic-item"
}
```

The existing backend can ignore the additive fields. This lets us test whether
the current prompt/generation pipeline already handles non-fashion item names.

Generic items deliberately do **not** call the outfit stitch-options endpoint.

## Next backend contract

The generation API should become category-neutral and explicitly accept:

- category
- item type
- prompt / instructions
- reference images
- flexible attributes
- optional user context

See `docs/fiza-commerce/BACKEND-REQUESTS.md`.

## Merchant-aware mode later

Standalone Studio stays merchant-agnostic.

A future **Business -> Customize with Fiza** entry point should reuse the Studio
creation/preview engine while injecting the merchant's actual Darzee option
schema. Fiza controls the experience; Darzee defines what that business can
actually make.
