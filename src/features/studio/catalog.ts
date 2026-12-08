export type StudioCategoryId =
  | 'fashion'
  | 'furniture'
  | 'pottery'
  | 'jewelry'
  | 'home-decor'
  | 'accessories'
  | 'custom';

export type StudioCategoryFilter = 'all' | StudioCategoryId;

export type StudioIconKey =
  | 'fashion'
  | 'furniture'
  | 'pottery'
  | 'jewelry'
  | 'home-decor'
  | 'accessories'
  | 'custom';

export type StudioGenericItem = {
  id: string;
  label: string;
  category: StudioCategoryId;
  iconKey: StudioIconKey;
  aliases: string[];
  featured?: boolean;
};

export const STUDIO_CATEGORIES: Array<{
  id: StudioCategoryFilter;
  label: string;
  iconKey: StudioIconKey;
}> = [
  { id: 'all', label: 'All', iconKey: 'custom' },
  { id: 'fashion', label: 'Fashion', iconKey: 'fashion' },
  { id: 'furniture', label: 'Furniture', iconKey: 'furniture' },
  { id: 'pottery', label: 'Pottery', iconKey: 'pottery' },
  { id: 'jewelry', label: 'Jewelry', iconKey: 'jewelry' },
  { id: 'home-decor', label: 'Home decor', iconKey: 'home-decor' },
  { id: 'accessories', label: 'Accessories', iconKey: 'accessories' },
  { id: 'custom', label: 'Custom', iconKey: 'custom' },
];

export const GENERIC_STUDIO_ITEMS: StudioGenericItem[] = [
  {
    id: 'furniture-chair',
    label: 'Chair',
    category: 'furniture',
    iconKey: 'furniture',
    aliases: ['seat', 'dining chair'],
    featured: true,
  },
  {
    id: 'furniture-sofa',
    label: 'Sofa',
    category: 'furniture',
    iconKey: 'furniture',
    aliases: ['couch', 'settee'],
    featured: true,
  },
  {
    id: 'furniture-table',
    label: 'Table',
    category: 'furniture',
    iconKey: 'furniture',
    aliases: ['desk', 'coffee table', 'dining table'],
  },
  {
    id: 'furniture-cabinet',
    label: 'Cabinet',
    category: 'furniture',
    iconKey: 'furniture',
    aliases: ['cupboard', 'storage'],
  },
  {
    id: 'furniture-bed',
    label: 'Bed',
    category: 'furniture',
    iconKey: 'furniture',
    aliases: ['bedframe', 'headboard'],
  },
  {
    id: 'furniture-shelf',
    label: 'Shelf',
    category: 'furniture',
    iconKey: 'furniture',
    aliases: ['bookshelf', 'rack'],
  },

  {
    id: 'pottery-vase',
    label: 'Ceramic Vase',
    category: 'pottery',
    iconKey: 'pottery',
    aliases: ['vase', 'pot', 'ceramic'],
    featured: true,
  },
  {
    id: 'pottery-mug',
    label: 'Mug',
    category: 'pottery',
    iconKey: 'pottery',
    aliases: ['cup', 'coffee mug'],
    featured: true,
  },
  {
    id: 'pottery-bowl',
    label: 'Bowl',
    category: 'pottery',
    iconKey: 'pottery',
    aliases: ['ceramic bowl'],
  },
  {
    id: 'pottery-plate',
    label: 'Plate',
    category: 'pottery',
    iconKey: 'pottery',
    aliases: ['dish', 'ceramic plate'],
  },
  {
    id: 'pottery-planter',
    label: 'Planter',
    category: 'pottery',
    iconKey: 'pottery',
    aliases: ['plant pot', 'flower pot'],
  },
  {
    id: 'pottery-decor',
    label: 'Decorative Pot',
    category: 'pottery',
    iconKey: 'pottery',
    aliases: ['decor pot', 'urn'],
  },

  {
    id: 'jewelry-ring',
    label: 'Ring',
    category: 'jewelry',
    iconKey: 'jewelry',
    aliases: ['finger ring', 'band'],
    featured: true,
  },
  {
    id: 'jewelry-necklace',
    label: 'Necklace',
    category: 'jewelry',
    iconKey: 'jewelry',
    aliases: ['chain', 'neckpiece'],
    featured: true,
  },
  {
    id: 'jewelry-earrings',
    label: 'Earrings',
    category: 'jewelry',
    iconKey: 'jewelry',
    aliases: ['earring', 'studs'],
  },
  {
    id: 'jewelry-bracelet',
    label: 'Bracelet',
    category: 'jewelry',
    iconKey: 'jewelry',
    aliases: ['bangle', 'wrist'],
  },
  {
    id: 'jewelry-pendant',
    label: 'Pendant',
    category: 'jewelry',
    iconKey: 'jewelry',
    aliases: ['charm'],
  },
  {
    id: 'jewelry-brooch',
    label: 'Brooch',
    category: 'jewelry',
    iconKey: 'jewelry',
    aliases: ['pin'],
  },

  {
    id: 'decor-lamp',
    label: 'Lamp',
    category: 'home-decor',
    iconKey: 'home-decor',
    aliases: ['lighting', 'table lamp'],
    featured: true,
  },
  {
    id: 'decor-mirror',
    label: 'Mirror',
    category: 'home-decor',
    iconKey: 'home-decor',
    aliases: ['wall mirror'],
    featured: true,
  },
  {
    id: 'decor-cushion',
    label: 'Cushion',
    category: 'home-decor',
    iconKey: 'home-decor',
    aliases: ['pillow'],
  },
  {
    id: 'decor-wall-art',
    label: 'Wall Art',
    category: 'home-decor',
    iconKey: 'home-decor',
    aliases: ['art', 'wall decor', 'painting'],
  },
  {
    id: 'decor-candle-holder',
    label: 'Candle Holder',
    category: 'home-decor',
    iconKey: 'home-decor',
    aliases: ['candle stand'],
  },
  {
    id: 'decor-object',
    label: 'Decor Object',
    category: 'home-decor',
    iconKey: 'home-decor',
    aliases: ['ornament', 'sculpture'],
  },

  {
    id: 'accessory-handbag',
    label: 'Handbag',
    category: 'accessories',
    iconKey: 'accessories',
    aliases: ['bag', 'purse'],
    featured: true,
  },
  {
    id: 'accessory-shoes',
    label: 'Shoes',
    category: 'accessories',
    iconKey: 'accessories',
    aliases: ['footwear'],
    featured: true,
  },
  {
    id: 'accessory-wallet',
    label: 'Wallet',
    category: 'accessories',
    iconKey: 'accessories',
    aliases: ['purse'],
  },
  {
    id: 'accessory-belt',
    label: 'Belt',
    category: 'accessories',
    iconKey: 'accessories',
    aliases: ['waist belt'],
  },
  {
    id: 'accessory-scarf',
    label: 'Scarf',
    category: 'accessories',
    iconKey: 'accessories',
    aliases: ['stole'],
  },
  {
    id: 'accessory-sunglasses',
    label: 'Sunglasses',
    category: 'accessories',
    iconKey: 'accessories',
    aliases: ['glasses', 'eyewear'],
  },
];

const APPEARANCE_LABELS: Record<StudioCategoryId, string> = {
  fashion: 'Color & fabric',
  furniture: 'Material & color',
  pottery: 'Color & finish',
  jewelry: 'Material & stone',
  'home-decor': 'Material & finish',
  accessories: 'Material & style',
  custom: 'Materials & appearance',
};

export function getStudioAppearanceLabel(category?: StudioCategoryId | null) {
  return APPEARANCE_LABELS[category || 'custom'];
}

export function getStudioCategoryLabel(category?: StudioCategoryId | null) {
  return STUDIO_CATEGORIES.find((item) => item.id === category)?.label || 'Custom';
}
