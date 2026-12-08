/**
 * FIZA_PDP_CONTEXT_AI_FINAL_QA.md — explicit, category-aware visualization
 * choices. Never automatically attach a user's profile photo to an AI request.
 */
export type StudioVisualMode = 'generic' | 'my-photo' | 'item-only';
export type VisualProfile = Record<string, any>;

export function studioSubjectIsWearable(category: unknown, title: unknown): boolean {
  const categoryText = String(category || '').toLowerCase();
  const nameText = String(title || '').toLowerCase();

  if (
    /furniture|home decor|home décor|pottery|ceramic|lighting|table|chair|sofa|vase|artwork|interior|cabinet|sculpture/.test(
      categoryText
    )
  ) {
    return false;
  }

  if (/apparel|fashion|clothing|garment|outfit|tailor|footwear|jewel|accessor/.test(categoryText)) {
    return true;
  }

  if (
    /dining table|coffee table|side table|dining chair|sofa|cabinet|vase|pottery|lamp|bookshelf|bed frame|wall art/.test(
      nameText
    )
  ) {
    return false;
  }

  return /shirt|suit|blazer|jacket|dress|gown|kurta|saree|sari|lehenga|trouser|pants|skirt|shoes|sneaker|necklace|ring|bracelet|earring|coat|top|dupatta/.test(
    nameText
  );
}

function profilePhotoUrl(profile: VisualProfile | undefined): string {
  const picture = profile?.profilePicture;
  const raw =
    typeof picture === 'string'
      ? picture
      : Array.isArray(picture)
        ? picture[0]?.short_lived_url || picture[0]?.url
        : '';

  return typeof raw === 'string' && /^https:\/\//i.test(raw) ? raw : '';
}

export function studioVisualContext(params: {
  title: string;
  category?: string;
  mode: StudioVisualMode;
  profile?: VisualProfile;
}) {
  const wearable = studioSubjectIsWearable(params.category, params.title);
  const photoUrl = wearable && params.mode === 'my-photo' ? profilePhotoUrl(params.profile) : '';
  const aboutYou = photoUrl
    ? {
        profilePicture: [{ short_lived_url: photoUrl }],
        gender: String(params.profile?.gender || ''),
        bodyType: String(params.profile?.bodyType || ''),
        height: String(params.profile?.height || ''),
        weight: String(params.profile?.weight || ''),
        heightUnit: String(params.profile?.heightUnit || ''),
        weightUnit: String(params.profile?.weightUnit || ''),
      }
    : {};
  const prompt =
    !wearable || params.mode === 'item-only'
      ? 'Show the designed item on its own, without a person or unrelated human figure.'
      : photoUrl
        ? 'For this wearable item, use the explicitly provided profile photograph as the wearer reference. Preserve recognizable appearance; do not render text or measurements.'
        : 'For this wearable item, show a natural, anonymous person if a model is useful. Do not infer or reproduce a specific customer face or body.';

  return { wearable, photoAvailable: Boolean(photoUrl), aboutYou, prompt };
}

export function studioDimensionPresets(category: unknown, title: unknown): string[] {
  const label = `${category || ''} ${title || ''}`.toLowerCase();

  if (/jewel|ring|bracelet|necklace/.test(label)) {
    return ['Diameter', 'Width', 'Thickness'];
  }

  if (studioSubjectIsWearable(category, title)) {
    return ['Length', 'Chest', 'Shoulder'];
  }

  if (/pottery|vase|ceramic|bowl/.test(label)) {
    return ['Height', 'Diameter', 'Depth'];
  }

  return ['Length', 'Width', 'Height'];
}

export function safeVisualDimensions(
  values: Array<{ piece?: string; label: string; value: string; unit?: string }>
): string {
  // Product proportions only: no identity, names, phone numbers or hidden
  // checkout/customer measurements are included.
  const clean = (value: string, max: number) =>
    value
      .replace(/[^a-zA-Z0-9 .,_()-]/g, '')
      .trim()
      .slice(0, max);

  return values
    .slice(0, 24)
    .flatMap((entry) => {
      const value = Number(entry.value);
      const label = clean(entry.label, 60);

      if (!label || !Number.isFinite(value) || value <= 0 || value > 100000) {
        return [];
      }
      const piece = clean(entry.piece || '', 60);
      const unit = clean(entry.unit || '', 12);

      return [`${piece ? `${piece} — ` : ''}${label}: ${value}${unit ? ` ${unit}` : ''}`];
    })
    .join('; ');
}
