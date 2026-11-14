export type PreviewCommerceItem = Record<string, any> & {
  id: string;
  type: 'product' | 'service';
  name: string;
  price: number;
  currency: string;
  previewOnly: true;
};

type PreviewCatalogInput = {
  username: string;
  images?: string[];
};

const uniqueImages = (images: string[] = []) =>
  Array.from(
    new Set(
      images
        .map((image) => String(image || '').trim())
        .filter(Boolean)
    )
  );

export function isCommercePreviewEnabled() {
  if (typeof window === 'undefined') return false;

  // Real, customer-safe Darzee catalog data is the default on every route.
  // Demo fixtures are strictly opt-in for local development and must not
  // reactivate when the router drops a query parameter during navigation.
  if (process.env.NODE_ENV !== 'development') return false;

  const params = new URLSearchParams(window.location.search);
  return params.get('commercePreview') === '1';
}

export function buildPreviewCommerceCatalog({
  username,
  images = [],
}: PreviewCatalogInput): PreviewCommerceItem[] {
  const media = uniqueImages(images);

  return [
    {
      id: `preview-product-${username || 'business'}`,
      backendId: `preview-product-${username || 'business'}`,
      type: 'product',
      name: 'Signature Ready-to-Wear',
      title: 'Signature Ready-to-Wear',
      price: 2499,
      currency: '₹',
      image_url: media[0] || '',
      imageUrl: media[0] || '',
      category: 'Ready-to-wear',
      previewOnly: true,
    },
    {
      id: `preview-service-${username || 'business'}`,
      backendId: `preview-service-${username || 'business'}`,
      type: 'service',
      name: "Custom 3-Piece Men's Suit",
      title: "Custom 3-Piece Men's Suit",
      price: 3999,
      currency: '₹',
      image_url: media[1] || media[0] || '',
      imageUrl: media[1] || media[0] || '',
      category: 'Custom service',
      measurement_count: 4,
      stitch_options_count: 2,
      previewOnly: true,
    },
    {
      id: `preview-product-2-${username || 'business'}`,
      backendId: `preview-product-2-${username || 'business'}`,
      type: 'product',
      name: 'Premium Everyday Piece',
      title: 'Premium Everyday Piece',
      price: 1899,
      currency: '₹',
      image_url: media[2] || media[0] || '',
      imageUrl: media[2] || media[0] || '',
      category: 'Collection',
      previewOnly: true,
    },
  ];
}

export function getPreviewCommerceItemDetail(item: PreviewCommerceItem) {
  const detailImage = String(item.image_url || item.imageUrl || '').trim();
  const detailImages = detailImage ? [detailImage] : [];

  if (item.type === 'service') {
    return {
      ...item,
      image_url: detailImages,
      commerceItem: true,
      type: 'service' as const,
      backendId: item.backendId || item.id,
      pieces: [
        {
          id: 'preview-jacket',
          name: 'Jacket',
          label: 'Jacket',
          imageUrl: detailImage,
        },
        {
          id: 'preview-waistcoat',
          name: 'Waistcoat',
          label: 'Waistcoat',
          imageUrl: detailImage,
        },
        {
          id: 'preview-trousers',
          name: 'Trousers',
          label: 'Trousers',
          imageUrl: detailImage,
        },
      ],
      requiresMeasurements: true,
      hasStitchOptions: true,
      previewOnly: true,
    };
  }

  const sizes = [
    { id: 's', name: 'S' },
    { id: 'm', name: 'M' },
    { id: 'l', name: 'L' },
    { id: 'xl', name: 'XL' },
  ];
  const colors = [
    { id: 'black', name: 'Black' },
    { id: 'navy', name: 'Navy' },
    { id: 'beige', name: 'Beige' },
  ];

  return {
    ...item,
    image_url: detailImages,
    commerceItem: true,
    type: 'product' as const,
    backendId: item.backendId || item.id,
    variantGroups: [
      {
        id: 'size',
        name: 'Size',
        required: true,
        values: sizes,
      },
      {
        id: 'color',
        name: 'Color',
        required: true,
        values: colors,
      },
    ],
    variants: sizes.flatMap((size) =>
      colors.map((color) => ({
        id: `${item.id}-${size.id}-${color.id}`,
        sku: `PREVIEW-${size.id.toUpperCase()}-${color.id.toUpperCase()}`,
        price: item.price,
        available: true,
        variant_attributes: {
          Size: size.name,
          Color: color.name,
        },
      }))
    ),
    pieces: [],
    requiresMeasurements: false,
    hasStitchOptions: false,
    previewOnly: true,
  };
}

export function getPreviewServicePieceConfiguration(
  pieceId = 'preview-jacket',
  imageUrl = ''
) {
  const measurement = (id: string, name: string, sortIndex: number) => ({
    id: `${pieceId}-${id}`,
    name,
    unit: 'in',
    iconUrl: imageUrl,
    sort_index: sortIndex,
  });

  const singleSelect = (
    id: string,
    key: string,
    sortIndex: number,
    labels: Array<{ id: string; label: string; price?: number }>
  ) => ({
    id: `${pieceId}-${id}`,
    key,
    type: 'SINGLE_SELECT',
    required: true,
    sort_index: sortIndex,
    values: labels.map((entry) => ({
      ref_id: `${pieceId}-${id}-${entry.id}`,
      field_label: entry.label,
      price: entry.price,
    })),
  });

  if (pieceId === 'preview-waistcoat') {
    return {
      measurements: [
        measurement('chest', 'Chest', 1),
        measurement('waist', 'Waist', 2),
        measurement('length', 'Length', 3),
      ],
      optionGroups: [
        singleSelect('fit', 'Fit', 1, [
          { id: 'regular', label: 'Regular' },
          { id: 'slim', label: 'Slim' },
        ]),
        singleSelect('buttons', 'Button style', 2, [
          { id: 'five', label: '5 Button' },
          { id: 'six', label: '6 Button' },
        ]),
      ],
    };
  }

  if (pieceId === 'preview-trousers') {
    return {
      measurements: [
        measurement('waist', 'Waist', 1),
        measurement('hip', 'Hip', 2),
        measurement('thigh', 'Thigh', 3),
        measurement('inseam', 'Inseam', 4),
        measurement('outseam', 'Outseam', 5),
      ],
      optionGroups: [
        singleSelect('fit', 'Fit', 1, [
          { id: 'slim', label: 'Slim' },
          { id: 'straight', label: 'Straight' },
          { id: 'relaxed', label: 'Relaxed' },
        ]),
        singleSelect('pleat', 'Pleat', 2, [
          { id: 'flat', label: 'Flat front' },
          { id: 'single', label: 'Single pleat' },
          { id: 'double', label: 'Double pleat', price: 250 },
        ]),
      ],
    };
  }

  return {
    measurements: [
      measurement('chest', 'Chest', 1),
      measurement('waist', 'Waist', 2),
      measurement('shoulder', 'Shoulder', 3),
      measurement('sleeve', 'Sleeve', 4),
      measurement('length', 'Jacket length', 5),
    ],
    optionGroups: [
      singleSelect('fit', 'Fit', 1, [
        { id: 'regular', label: 'Regular' },
        { id: 'slim', label: 'Slim' },
        { id: 'relaxed', label: 'Relaxed' },
      ]),
      singleSelect('lapel', 'Lapel', 2, [
        { id: 'notch', label: 'Notch' },
        { id: 'peak', label: 'Peak', price: 350 },
        { id: 'shawl', label: 'Shawl', price: 500 },
      ]),
      singleSelect('buttons', 'Button style', 3, [
        { id: 'one', label: '1 Button' },
        { id: 'two', label: '2 Button' },
        { id: 'three', label: '3 Button' },
      ]),
    ],
  };
}
