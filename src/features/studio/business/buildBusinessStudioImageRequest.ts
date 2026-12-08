import type { BusinessDesign } from './BusinessAIStudio';
import { mainVisualPrompt } from './studioVisualPrompt';
import { safeVisualDimensions, studioVisualContext } from './studioGenerationContext';

/**
 * Adapt existing Darzee service selections to Fiza's established
 * fiza/image/generate request shape. This never sets checkout prices or
 * implies the business has approved selected product/material compatibility.
 */
export function buildBusinessStudioImageRequest(design: BusinessDesign, aboutYou: unknown) {
  const describePlacement = (product: BusinessDesign['referenceProducts'][number]) => {
    const ids = product.pieceIds?.length
      ? product.pieceIds
      : product.pieceId
        ? [product.pieceId]
        : [];

    return ids.length
      ? ids.map((id, index) => `${product.pieceNames?.[index] || id}`).join(', ')
      : 'overall design';
  };
  const visual = studioVisualContext({
    title: design.serviceName,
    category: design.serviceCategory,
    mode: design.visualMode || 'generic',
    profile: aboutYou && typeof aboutYou === 'object' ? (aboutYou as Record<string, any>) : {},
  });
  const dimensions = design.useVisualMeasurements
    ? safeVisualDimensions(design.visualMeasurements || [])
    : '';
  const instructions = [
    mainVisualPrompt(
      {
        name: design.serviceName,
        category: design.serviceCategory,
        pieces: design.pieceNames,
      },
      design.optionDescriptions
    ),
    visual.prompt,
    ...(dimensions
      ? [
          `OPTIONAL PROPORTION GUIDANCE — ${dimensions}. Keep these measurements invisible. Do not draw dimension arrows, numeric labels, rulers or a manufacturing diagram.`,
        ]
      : []),
    ...design.optionDescriptions,
    ...(design.pieceReferences || []).map(
      (reference, index) =>
        `Uploaded visual reference ${index + 1} for piece "${reference.pieceName}".`
    ),
    ...design.referenceProducts.map(
      (product) =>
        `Design reference: ${product.name}${
          product.variantLabel ? ` (${product.variantLabel})` : ''
        }; use as ${describePlacement(product)}.`
    ),
    ...design.orderProducts.map(
      (product) =>
        `Selected catalog product: ${product.name}${
          product.variantLabel ? ` (${product.variantLabel})` : ''
        }; use as ${describePlacement(product)}.
          Quantity ${product.quantity || 1}. Merchant suitability not confirmed.`
    ),
    design.instructions.trim(),
    'This is an AI visualization; do not assume material compatibility or merchant approval.',
  ]
    .filter(Boolean)
    .join('\n');

  const form = {
    aboutYou: visual.aboutYou,
    selectedOutfit: design.serviceName,
    creationCategory: 'custom',
    creationItemType: design.serviceName,
    creationMode: 'custom-search',
    topColor: null,
    bottomColor: null,
    fabricImageTop: undefined,
    fabricImageBottom: undefined,
    colorFabricInstructions: design.optionDescriptions.join('; '),
    specialInstructions: instructions,
    stitchOptions: {},
    // Persist only public service identity and fixed-choice options with Fiza's
    // existing image-version record. Never publish free-form instructions,
    // measurements, or customer personal data in the Collective pointer.
    businessStudio: {
      schema: 1,
      username: design.username,
      serviceId: design.serviceId,
      serviceName: design.serviceName,
      serviceCategory: design.serviceCategory || '',
      pieceNames: design.pieceNames || [],
      publicOptions: design.publicOptions || {},
      optionLabels: (design.publicOptionLabels || []).slice(0, 30),
      // Public design recipe only: no buyer measurements, private images,
      // free-form prompts, stock assertions, or checkout price.
      materials: [
        ...design.referenceProducts.map((item) => ({ ...item, mode: 'reference' })),
        ...design.orderProducts.map((item) => ({ ...item, mode: 'order' })),
      ]
        .slice(0, 30)
        .map(
          ({
            id,
            name,
            mode,
            pieceId,
            pieceIds,
            pieceNames,
            variantId,
            variantLabel,
            quantity,
          }) => ({
            productId: id,
            productName: name.slice(0, 120),
            mode,
            pieceIds: Array.from(
              new Set((pieceIds?.length ? pieceIds : pieceId ? [pieceId] : []).map(String))
            ).slice(0, 12),
            variantId: variantId || null,
            pieceNames: (pieceNames || [])
              .filter(Boolean)
              .slice(0, 12)
              .map((n) => n.slice(0, 80)),
            variantLabel: variantLabel?.slice(0, 140) || '',
            quantity: Math.max(1, Number(quantity) || 1),
          })
        ),
    },
  };
  // The existing generator supports two reference images, not one per
  // garment piece. Prefer explicitly uploaded piece images over product photos.
  const images = [
    // A freely generated creation can inspire a new merchant-specific image,
    // but it never becomes an approved design or a checkout attachment.
    design.originalFreeImageUrl || '',
    ...(design.pieceReferences || []).map((item) => item.imageUrl),
    ...design.referenceProducts.map((item) => item.imageUrl),
    ...design.orderProducts.map((item) => item.imageUrl),
  ].filter((url) => /^https:\/\//i.test(url));

  return {
    data: JSON.stringify(form),
    topFebric: images[0] || '',
    bottomFebric: images[1] || '',
  };
}
