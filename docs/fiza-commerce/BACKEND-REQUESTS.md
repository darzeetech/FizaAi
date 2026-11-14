# Fiza frontend -> backend requests

These requests support `feature/fiza-v32-react-marketplace`. They are backend
contracts only; do not merge or deploy the frontend branch as part of this work.

## 1. Trusted-business signal

### Why

Collective currently receives a legacy active-subscription signal for some
business creators, but Explore / Favorites / business detail do not reliably
receive the same signal. The frontend will not make N extra profile requests
just to decide whether to render a blue trust tick.

### Requested field

Prefer:

```json
{
  "trustedBusiness": true
}
```

The frontend already understands both `trustedBusiness` and
`businessVerified`, while retaining `activeSuscription` only as a legacy
fallback.

### Add it to

- `portfolio/fetch-all`
- `portfolio/fav-list`
- `portfolio/fetch-by-username`
- Collective creator/business identity payload where applicable

### Meaning

`trustedBusiness=true` means a Darzee-recognized/trusted business account. It
must be calculated by backend policy. It does not have to mean KYC/legal
verification.

### Acceptance

The same business should return the same trust boolean on Explore, Favorites,
Business Profile and Collective without an additional frontend request.

---

## 2. Generic Fiza Studio generation

### Current migration behavior

Frontend still uses:

```text
POST fiza/image/generate
POST fiza/image/edit?id={versionId}
```

and sends generic items inside the existing serialized `data` object. Example:

```json
{
  "selectedOutfit": "Ceramic Vase",
  "creationCategory": "pottery",
  "creationItemType": "Ceramic Vase",
  "creationMode": "generic-item",
  "colorFabricInstructions": "matte cream glaze with a hand-painted blue rim",
  "specialInstructions": "minimal modern shape"
}
```

Please keep this backward-compatible while making the prompt builder understand
non-fashion item types.

### Target contract

The same endpoint can evolve to accept a category-neutral object, for example:

```json
{
  "category": "pottery",
  "itemType": "vase",
  "prompt": "minimal ceramic vase with a hand-painted blue rim",
  "referenceImages": [
    "https://..."
  ],
  "attributes": {
    "primaryColor": "#EFE7D5",
    "material": "ceramic",
    "finish": "matte"
  },
  "userContext": {
    "gender": null
  }
}
```

Fashion-specific fields should remain supported during migration.

### Initial categories

- fashion
- furniture
- pottery / ceramics
- jewelry
- home decor
- accessories
- custom item

The API should not require a fashion `outfit_index` for non-fashion items.

### Response

Keep the existing image-version response shape if possible so version history,
coin deduction, Collective and sharing do not need another rewrite.

---

## 3. Explore portfolio richness

Expose either:

```text
portfolioOutfitCount
portfolioImageCount
```

on `portfolio/fetch-all`, or provide server-side portfolio-count sorting.

This lets Explore prioritize businesses with meaningful work without one
portfolio-detail request per business.
