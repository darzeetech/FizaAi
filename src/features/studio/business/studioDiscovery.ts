import { normalizedBusinessCurrency } from '../../commerce/pricing/businessCurrency';

export type DiscoveryCategory =
  | 'all'
  | 'Clothing'
  | 'Furniture'
  | 'Jewelry'
  | 'Home decor'
  | 'Accessories'
  | 'Other';

export const DISCOVERY_CATEGORIES: DiscoveryCategory[] = [
  'all',
  'Clothing',
  'Furniture',
  'Jewelry',
  'Home decor',
  'Accessories',
  'Other',
];

export type DiscoveryBusiness = {
  userName: string;
  tailorName: string;
  city?: string | null;
  country?: string | null;
  about?: string | null;
  profilePictureUrl?: string | null;
  coverPictureUrl?: string | null;
};

export type DiscoveryService = Record<string, any> & { type: 'service' };
export type DiscoveryPreferences = {
  idea: string;
  category: DiscoveryCategory;
  city: string;
  maxBudget: number | null;
  budgetCurrency: string;
};

export type DiscoveryResult = {
  business: DiscoveryBusiness;
  service: DiscoveryService | null;
  category: DiscoveryCategory;
  price: number | null;
  currency: string | null;
  reason: string;
  level: 'matching' | 'related' | 'unverified';
};

function value(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

export function normalizeDiscoveryBusiness(raw: any): DiscoveryBusiness | null {
  const userName = value(raw?.userName || raw?.username || raw?.base_info?.user_name);

  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(userName)) {
    return null;
  }

  return {
    userName,
    tailorName:
      value(raw?.tailorName || raw?.business_name || raw?.base_info?.tailor_name) || userName,
    city: value(raw?.city || raw?.base_info?.city),
    country: value(raw?.country || raw?.base_info?.country),
    about: value(raw?.about || raw?.description),
    profilePictureUrl: value(raw?.profilePictureUrl || raw?.profile_picture_url),
    coverPictureUrl: value(raw?.coverPictureUrl || raw?.cover_picture_url),
  };
}

export function discoveryServiceName(service: any): string {
  return (
    value(service?.display_name || service?.outfit_name || service?.name || service?.title) ||
    'Unnamed service'
  );
}

export function discoveryServicePrice(service: any): number | null {
  const fields = [
    service?.min_value,
    service?.minValue,
    service?.catalogMinValue,
    service?.base_price,
    service?.basePrice,
    service?.price,
    service?.catalogPrice,
  ];
  for (const field of fields) {
    if (field === null || field === undefined || field === '') {
      continue;
    }
    const amount = Number(field);

    if (Number.isFinite(amount) && amount > 0) {
      return amount;
    }
  }

  return null;
}

export function discoveryServiceCurrency(service: any): string | null {
  return normalizedBusinessCurrency(
    service?.currency || service?.business_currency || service?.businessCurrency
  );
}

const CATEGORY_WORDS: Record<Exclude<DiscoveryCategory, 'all' | 'Other'>, string[]> = {
  Clothing: [
    'shirt',
    'suit',
    'pant',
    'trouser',
    'dress',
    'blouse',
    'kurta',
    'lehenga',
    'jacket',
    'coat',
    'tailor',
    'clothing',
    'apparel',
    'garment',
    'skirt',
    'blazer',
    'waistcoat',
    'saree',
    'uniform',
  ],
  Furniture: [
    'furniture',
    'table',
    'chair',
    'desk',
    'sofa',
    'couch',
    'cabinet',
    'wardrobe',
    'bed',
    'shelf',
    'bookshelf',
    'stool',
    'dining',
  ],
  Jewelry: ['jewelry', 'jewellery', 'ring', 'necklace', 'earring', 'pendant', 'bracelet'],
  'Home decor': [
    'decor',
    'curtain',
    'lamp',
    'vase',
    'wall art',
    'cushion',
    'carpet',
    'rug',
    'upholstery',
  ],
  Accessories: ['bag', 'belt', 'wallet', 'watch strap', 'accessories', 'handbag'],
};

function categoryFromWords(fields: string): DiscoveryCategory {
  const name = fields.toLowerCase();
  for (const category of Object.keys(CATEGORY_WORDS) as Array<keyof typeof CATEGORY_WORDS>) {
    if (
      CATEGORY_WORDS[category].some((word) =>
        new RegExp(`\\b${word.replace(/[.*+?^\u0024{}()|[\]\\]/g, '\\$&')}(?:es|s)?\\b`, 'i').test(
          name
        )
      )
    ) {
      return category;
    }
  }

  return 'Other';
}

export function inferDiscoveryCategory(service: any): DiscoveryCategory {
  const explicitlyCategorized = [
    service?.category_name,
    service?.categoryName,
    service?.category?.name,
    typeof service?.category === 'string' ? service.category : '',
  ]
    .filter(Boolean)
    .join(' ');
  const declared = categoryFromWords(explicitlyCategorized);

  if (declared !== 'Other') {
    return declared;
  }

  // Legacy catalog rows often omit an authoritative category.
  return categoryFromWords(discoveryServiceName(service));
}

// Token matching ranks services by what the maker actually listed, NOT by
// products from its catalog. Material/style adjectives may continue into Studio.
const FILLER = new Set([
  'i',
  'me',
  'my',
  'we',
  'want',
  'need',
  'make',
  'made',
  'build',
  'create',
  'design',
  'custom',
  'customized',
  'bespoke',
  'with',
  'a',
  'an',
  'the',
  'and',
  'or',
  'of',
  'for',
  'from',
  'to',
  'in',
  'within',
  'at',
  'under',
  'below',
  'around',
  'wood',
  'wooden',
  'walnut',
  'oak',
  'metal',
  'black',
  'white',
  'brown',
  'blue',
  'red',
  'green',
  'leather',
  'cotton',
  'silk',
  'wool',
  'finish',
  'legs',
  'leg',
  'sleeves',
  'sleeve',
  'seater',
  'piece',
  'pieces',
  'seat',
  'seats',
  'budget',
  'less',
  'than',
  'up',
  'rupees',
  'dollars',
]);

/**
 * Local, opt-in suggestions only; they never silently change user filters
 * and do not call an AI API. An unclear budget is left unset.
 */
export function suggestDiscoveryFilters(idea: string): {
  category: DiscoveryCategory | null;
  maxBudget: number | null;
  budgetCurrency: string | null;
} {
  const guessedCategory = inferDiscoveryCategory({ name: idea });
  const category = guessedCategory === 'Other' ? null : guessedCategory;
  const explicit = idea.match(
    /(?:₹|inr\b|rs\.?\s*|\$|usd\b|aed\b|eur\b|gbp\b)\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(k|lakh)?/i
  );
  const contextual = !explicit
    ? idea.match(
        /(?:under|within|budget|up to|less than)\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(k|lakh)?\b/i
      )
    : null;
  const raw = explicit || contextual;
  let maxBudget: number | null = null;

  if (raw) {
    const unit = (raw[2] || '').toLowerCase();
    const multiplier = unit === 'k' ? 1000 : unit === 'lakh' ? 100000 : 1;
    const number = Number(raw[1].replace(/,/g, '')) * multiplier;

    if (Number.isFinite(number) && number >= 100 && number <= 100000000) {
      maxBudget = number;
    }
  }
  const prefix = explicit
    ? explicit[0]
        .replace(/\d[\d,]*(?:\.\d{1,2})?\s*(?:k|lakh)?$/i, '')
        .trim()
        .toLowerCase()
    : '';
  const budgetCurrency = !prefix
    ? null
    : /₹|inr|^rs/.test(prefix)
      ? 'INR'
      : /\$|usd/.test(prefix)
        ? 'USD'
        : /aed/.test(prefix)
          ? 'AED'
          : /eur/.test(prefix)
            ? 'EUR'
            : /gbp/.test(prefix)
              ? 'GBP'
              : null;

  return { category, maxBudget, budgetCurrency };
}

export function discoveryIntentWords(idea: string): string[] {
  return Array.from(
    new Set(
      idea
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length >= 3 && !FILLER.has(word) && !/^\d+$/.test(word))
    )
  ).slice(0, 8);
}

/** docs/fiza-studio-search-open-ux-qa-v1.md: limited, explicit catalog-item synonyms.
 * A sofa may match couch, but a chair never becomes a verified table listing.
 */
const ITEM_ALIASES: string[][] = [
  ['gown', 'dress', 'dresses', 'frock'],
  ['table', 'tables'],
  ['chair', 'chairs'],
  ['bed', 'beds'],
  ['trouser', 'trousers', 'pant', 'pants'],
  ['sofa', 'couch', 'settee'],
  ['jacket', 'blazer'],
  ['suit', 'suits'],
  ['shirt', 'shirts'],
  ['kurta', 'kurti'],
  ['lehenga', 'lehnga'],
  ['saree', 'sari'],
  ['jewelry', 'jewellery'],
  ['purse', 'handbag', 'bag'],
  ['cushion', 'pillow'],
  ['alteration', 'alterations', 'repair', 'repairs'],
];

/**
 * docs/fiza-studio-search-open-ux-qa-v1.md
 * Send bounded service nouns and known synonyms to the global public index,
 * not the full free-text design prompt or unrelated adjectives/measurements.
 */
export function discoveryServiceSearchTerms(idea: string): string[] {
  const words = discoveryIntentWords(idea);
  for (const word of words) {
    const aliases = ITEM_ALIASES.find((group) =>
      group.some((alias) => word.length >= 3 && alias.startsWith(word))
    );

    if (aliases) {
      return Array.from(new Set(aliases))
        .filter((term) => term.length >= 2)
        .slice(0, 8);
    }
  }

  return words.filter((word) => /^[a-z0-9]{2,30}$/.test(word)).slice(-3);
}

function hasItemConceptMatch(words: string[], serviceName: string): boolean {
  return words.some((word) =>
    ITEM_ALIASES.some(
      (aliases) =>
        aliases.some((alias) => alias.startsWith(word) && word.length >= 3) &&
        aliases.some((alias) => includesWord(serviceName, alias))
    )
  );
}

function includesWord(haystack: string, word: string): boolean {
  const words = haystack
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const stem = (text: string) => (text === 'mens' ? 'men' : text === 'womens' ? 'women' : text);

  return words.some(
    (candidate) =>
      stem(candidate) === stem(word) ||
      (word.length >= 3 && candidate.startsWith(word)) ||
      (candidate.length >= 4 && word.startsWith(candidate))
  );
}

export function serviceRelevance(
  service: DiscoveryService,
  pref: DiscoveryPreferences
): { level: 'matching' | 'related' | 'unverified'; reason: string; category: DiscoveryCategory } {
  const category = inferDiscoveryCategory(service);
  const categoryMismatch =
    pref.category !== 'all' &&
    (pref.category === 'Other' ? category !== 'Other' : category !== pref.category);
  const words = discoveryIntentWords(pref.idea);
  const itemName = discoveryServiceName(service);
  const matches = words.filter((word) => includesWord(itemName, word)).length;
  const itemConceptMatches = hasItemConceptMatch(words, itemName);
  const requestsNamedItem = words.some((word) =>
    ITEM_ALIASES.some((aliases) =>
      aliases.some((alias) => word.length >= 3 && alias.startsWith(word))
    )
  );
  // A shared adjective (such as "dining") must not turn Chair into Table.
  const closeMatch =
    itemConceptMatches ||
    (!requestsNamedItem &&
      words.length > 0 &&
      matches > 0 &&
      (matches / words.length >= 0.5 || matches >= 2));
  const categoryMatch = pref.category !== 'all' && category === pref.category;

  if (!words.length && pref.category === 'all') {
    return { level: 'matching', reason: 'Publicly listed service', category };
  }

  if (!words.length && categoryMatch && !categoryMismatch) {
    return {
      level: 'matching',
      reason: 'Service category suggested from its public listing',
      category,
    };
  }

  if (closeMatch && !categoryMismatch) {
    return { level: 'matching', reason: 'Name matches your requested service', category };
  }

  if (!categoryMismatch && (categoryMatch || matches > 0)) {
    return { level: 'related', reason: 'Related listed service — verify suitability', category };
  }

  return { level: 'unverified', reason: 'Requested service not verified', category };
}

export function discoveryWithinBudget(
  service: DiscoveryService,
  maxBudget: number | null,
  currency: string
): 'within' | 'above' | 'unknown' {
  if (!maxBudget || maxBudget <= 0) {
    return 'within';
  }
  const amount = discoveryServicePrice(service);
  const serviceCurrency = discoveryServiceCurrency(service);

  if (!amount || !serviceCurrency || serviceCurrency !== normalizedBusinessCurrency(currency)) {
    return 'unknown';
  }

  return amount <= maxBudget ? 'within' : 'above';
}

/**
 * Each discovered service is a distinct result; a business is never collapsed
 * to just its cheapest or first matching service.
 */
export function classifyDiscoveryServices(
  business: DiscoveryBusiness,
  services: DiscoveryService[],
  pref: DiscoveryPreferences
): DiscoveryResult[] {
  const hasBudget = Boolean(pref.maxBudget && pref.maxBudget > 0);
  const requestedItem = discoveryIntentWords(pref.idea);
  const expectedPieceCount = servicePieceCount(pref.idea);
  const requestedGender = serviceGender(pref.idea);
  const wantsAlterations = /\b(alteration|alterations|alter|repair|repairs|fix)\b/i.test(pref.idea);
  const matchedCity =
    !pref.city.trim() ||
    value(business.city).toLowerCase().includes(pref.city.trim().toLowerCase());
  const classified = services.flatMap((service) => {
    const itemId = Number(service?.id);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return [];
    }
    const relevance = serviceRelevance(service, pref);

    // Category-only searches show all checked services in this category.
    // Item searches show matching and related services, not unrelated items.
    if (relevance.level === 'unverified') {
      return [];
    }
    const price = discoveryServicePrice(service);
    const currency = discoveryServiceCurrency(service);
    const budget = discoveryWithinBudget(service, pref.maxBudget, pref.budgetCurrency);

    // A known starting price over the budget is excluded from the
    // budget-filtered results; unknown prices remain clearly marked.
    if (hasBudget && budget === 'above') {
      return [];
    }
    const actualPieceCount = servicePieceCount(discoveryServiceName(service));
    const numberMismatch =
      expectedPieceCount !== null &&
      actualPieceCount !== null &&
      actualPieceCount !== expectedPieceCount;
    const listedGender = serviceGender(discoveryServiceName(service));
    const genderMismatch =
      requestedGender !== null && listedGender !== null && requestedGender !== listedGender;
    const alterationMismatch =
      !wantsAlterations &&
      /\b(alteration|alterations|repair|repairs)\b/i.test(discoveryServiceName(service)) &&
      requestedItem.length > 0;
    const categoryOnly = requestedItem.length === 0;
    const level: DiscoveryResult['level'] =
      matchedCity &&
      (!hasBudget || budget === 'within') &&
      !numberMismatch &&
      !genderMismatch &&
      !alterationMismatch &&
      relevance.level === 'matching'
        ? 'matching'
        : 'related';
    const reason = numberMismatch
      ? 'Different piece count from your request; review before selecting'
      : genderMismatch
        ? 'Different garment audience from your request'
        : alterationMismatch
          ? 'Alteration or repair service — not a new custom-made item'
          : hasBudget && budget === 'unknown'
            ? 'Starting price or currency not verified for budget'
            : !matchedCity
              ? 'Business city does not match the city filter'
              : categoryOnly
                ? 'Listed service in the selected category'
                : relevance.reason;

    return [
      {
        business,
        service,
        category: relevance.category,
        price,
        currency,
        level,
        reason,
      },
    ];
  });

  return Array.from(
    new Map(
      classified.map((result) => [`${business.userName}:${result.service?.id}`, result] as const)
    ).values()
  );
}

export function serviceGender(text: string): 'men' | 'women' | null {
  if (/\b(women|womens|women's|ladies|female)\b/i.test(text)) {
    return 'women';
  }

  if (/\b(men|mens|men's|male)\b/i.test(text)) {
    return 'men';
  }

  return null;
}

export function servicePieceCount(text: string): number | null {
  const found = text.toLowerCase().match(/\b(\d{1,2})\s*[- ]?\s*pieces?\b/);

  return found ? Number(found[1]) : null;
}

/** Kept as a compatibility adapter for older focused unit tests. */
export function classifyDiscoveryBusiness(
  business: DiscoveryBusiness,
  services: DiscoveryService[],
  pref: DiscoveryPreferences
): DiscoveryResult {
  const results = classifyDiscoveryServices(business, services, pref);

  if (results.length) {
    return results.sort((a, b) => {
      const tier = (level: DiscoveryResult['level']) => (level === 'matching' ? 0 : 1);

      return tier(a.level) - tier(b.level) || (a.price ?? Infinity) - (b.price ?? Infinity);
    })[0];
  }

  return {
    business,
    service: null,
    price: null,
    currency: null,
    category: 'Other',
    reason: 'No matching public service verified in the checked catalog pages',
    level: 'unverified',
  };
}
