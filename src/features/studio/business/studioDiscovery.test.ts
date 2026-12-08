import {
  classifyDiscoveryBusiness,
  classifyDiscoveryServices,
  servicePieceCount,
  serviceGender,
  discoveryIntentWords,
  discoveryServiceSearchTerms,
  discoveryServiceCurrency,
  discoveryServicePrice,
  discoveryWithinBudget,
  inferDiscoveryCategory,
  normalizeDiscoveryBusiness,
  serviceRelevance,
  suggestDiscoveryFilters,
  type DiscoveryPreferences,
  type DiscoveryService,
} from './studioDiscovery';

const merchant = {
  userName: 'testwood',
  tailorName: 'Wood Studio',
  city: 'Patiala',
  country: 'India',
};
const pref: DiscoveryPreferences = {
  idea: 'I want a six seater walnut dining table with black metal legs',
  category: 'Furniture',
  city: '',
  maxBudget: null,
  budgetCurrency: 'INR',
};
const table = {
  id: 101,
  type: 'service' as const,
  display_name: 'Dining Table',
  base_price: 15000,
  currency: 'INR',
} as DiscoveryService;
const chair = {
  id: 102,
  type: 'service' as const,
  name: 'Chairs',
  base_price: 1000,
  currency: 'INR',
} as DiscoveryService;

describe('Business Studio public catalog discovery', () => {
  it('suggests category and currency-aware budget without a paid AI call', () => {
    expect(suggestDiscoveryFilters('I want a 6 seater walnut dining table under ₹25,000')).toEqual({
      category: 'Furniture',
      maxBudget: 25000,
      budgetCurrency: 'INR',
    });
    expect(suggestDiscoveryFilters('a blue dress within $500')).toEqual({
      category: 'Clothing',
      maxBudget: 500,
      budgetCurrency: 'USD',
    });
    expect(suggestDiscoveryFilters('6 seater dining table')).toEqual({
      category: 'Furniture',
      maxBudget: null,
      budgetCurrency: null,
    });
    expect(suggestDiscoveryFilters('under 25k for a wood desk')).toEqual({
      category: 'Furniture',
      maxBudget: 25000,
      budgetCurrency: null,
    });
  });

  it('uses item-first intent words, not business-name substring search', () => {
    expect(discoveryIntentWords(pref.idea)).toEqual(['six', 'dining', 'table']);
    expect(inferDiscoveryCategory(table)).toBe('Furniture');
    expect(serviceRelevance(table, pref).level).toBe('matching');
    expect(serviceRelevance(chair, pref).level).toBe('related');
    const result = classifyDiscoveryBusiness(merchant, [chair, table], pref);
    expect(result.level).toBe('matching');
    expect(result.service?.id).toBe(101);
  });

  it('recognizes plural names across categories without inventing item matches', () => {
    expect(inferDiscoveryCategory({ name: 'Chairs' })).toBe('Furniture');
    expect(inferDiscoveryCategory({ name: 'Dining Tables' })).toBe('Furniture');
    expect(inferDiscoveryCategory({ name: 'Dresses' })).toBe('Clothing');
    expect(inferDiscoveryCategory({ name: 'Rings' })).toBe('Jewelry');
    expect(inferDiscoveryCategory({ name: 'Cushions' })).toBe('Home decor');

    // A maker listing only Chairs is related to a requested Dining Table,
    // not incorrectly promoted as an exact item match.
    expect(serviceRelevance(chair, pref).level).toBe('related');
    expect(classifyDiscoveryBusiness(merchant, [chair], pref).level).toBe('related');
  });

  it('returns every relevant service instead of one per business', () => {
    const alternatives: DiscoveryService[] = [
      { ...table, id: 103, display_name: 'Dining Table with Storage' },
      { ...table, id: 104, display_name: 'Custom Dining Table' },
      chair,
    ];
    const items = classifyDiscoveryServices(merchant, [table, ...alternatives], pref);
    expect(items.map((item) => item.service?.id)).toEqual([101, 103, 104, 102]);
    expect(items.filter((item) => item.level === 'matching')).toHaveLength(3);
    expect(items.filter((item) => item.level === 'related')).toHaveLength(1);
  });

  it('lists every public service when browsing All without an item query', () => {
    const items = classifyDiscoveryServices(
      merchant,
      [table, chair, { ...table, id: 105, display_name: 'Blazer' }],
      { ...pref, idea: '', category: 'all' }
    );
    expect(items).toHaveLength(3);
    expect(items.every((item) => item.level === 'matching')).toBe(true);
  });

  it('keeps suit piece-count mismatch out of exact matching', () => {
    expect(servicePieceCount("3 Piece Men's Suit")).toBe(3);
    expect(servicePieceCount('5-piece mens suit')).toBe(5);
    const alternatives = [
      { ...table, id: 201, display_name: "3 Piece Men's Suit" },
      { ...table, id: 202, display_name: "5 Piece Men's Suit" },
    ] as DiscoveryService[];
    const results = classifyDiscoveryServices(merchant, alternatives, {
      ...pref,
      idea: "3 piece men's suit",
      category: 'Clothing',
    });
    expect(results).toHaveLength(2);
    expect(results[0].level).toBe('matching');
    expect(results[1].level).toBe('related');
    expect(results[1].reason).toContain('Different piece count');
  });

  it('keeps alterations and mismatched audience out of exact-design results', () => {
    const query = { ...pref, idea: "3 piece men's suit", category: 'Clothing' as const };
    expect(serviceGender("Men's suit")).toBe('men');
    expect(serviceGender("Women's suit")).toBe('women');
    const results = classifyDiscoveryServices(
      merchant,
      [
        { ...table, id: 301, display_name: "Men's Suit Alteration" },
        { ...table, id: 302, display_name: "Women's 3 Piece Suit" },
        { ...table, id: 303, display_name: "3 Piece Men's Suit" },
      ],
      query
    );
    expect(results.map((item) => item.level)).toEqual(['related', 'related', 'matching']);
    expect(results[0].reason).toContain('Alteration');
    expect(results[1].reason).toContain('Different garment audience');
  });

  it('generates safe global catalog search terms from item intent', () => {
    expect(discoveryServiceSearchTerms('an elegant wedding gown')).toEqual([
      'gown',
      'dress',
      'dresses',
      'frock',
    ]);
    expect(discoveryServiceSearchTerms('pan')).toEqual(['trouser', 'trousers', 'pant', 'pants']);
    expect(discoveryServiceSearchTerms('6 seater wooden dining table')).toEqual([
      'table',
      'tables',
    ]);
    expect(discoveryServiceSearchTerms('under $500')).toEqual([]);
  });

  it('finds partial and synonymous service names without exact wording', () => {
    expect(
      serviceRelevance(
        {
          id: 901,
          type: 'service',
          name: 'Elegant evening dress',
        },
        { ...pref, idea: 'a beautiful wedding gown', category: 'Clothing' }
      ).level
    ).toBe('matching');
    expect(
      serviceRelevance(
        {
          id: 902,
          type: 'service',
          name: 'Tailored trousers',
        },
        { ...pref, idea: 'pan', category: 'Clothing' }
      ).level
    ).toBe('matching');
    expect(
      serviceRelevance(
        {
          id: 903,
          type: 'service',
          name: 'Custom couch',
        },
        { ...pref, idea: 'modern sofa', category: 'Furniture' }
      ).level
    ).toBe('matching');
    // A chair should never be relabeled as the requested table.
    expect(serviceRelevance(chair, pref).level).toBe('related');
    expect(
      serviceRelevance(chair, {
        ...pref,
        idea: 'walnut dining table',
      }).level
    ).toBe('related');
  });

  it('prefers declared service category over ambiguous display names', () => {
    expect(
      inferDiscoveryCategory({
        name: 'Custom Table',
        category_name: 'Apparel',
      })
    ).toBe('Clothing');
  });

  it('never treats a product alone as a verified service', () => {
    expect(classifyDiscoveryBusiness(merchant, [], pref).level).toBe('unverified');
  });

  it('treats budget in a different currency as unverified, not in range', () => {
    expect(discoveryServicePrice(table)).toBe(15000);
    expect(discoveryServiceCurrency(table)).toBe('INR');
    expect(discoveryWithinBudget(table, 25000, 'INR')).toBe('within');
    expect(discoveryWithinBudget(table, 25000, 'USD')).toBe('unknown');
    expect(discoveryWithinBudget(table, 10000, 'INR')).toBe('above');
    expect(
      classifyDiscoveryBusiness(merchant, [table], { ...pref, maxBudget: 10000 }).level
    ).not.toBe('matching');
    expect(
      classifyDiscoveryBusiness(
        merchant,
        [
          {
            ...table,
            currency: null,
          },
        ],
        { ...pref, maxBudget: 25000 }
      ).level
    ).not.toBe('matching');
  });

  it('does not claim matching city without merchant-provided city', () => {
    const selected = { ...pref, city: 'Boston' };
    const result = classifyDiscoveryBusiness(merchant, [table], selected);
    expect(result.level).not.toBe('matching');
    expect(result.reason).toContain('city');
  });

  it('keeps malformed directory identities out of query results', () => {
    expect(normalizeDiscoveryBusiness({ userName: '../admin' })).toBeNull();
    expect(normalizeDiscoveryBusiness({ userName: 'testwood' })?.userName).toBe('testwood');
    expect(normalizeDiscoveryBusiness({ userName: 'testwood' })?.tailorName).toBe('testwood');
  });

  it('includes an item category even when name matching is not enough', () => {
    const service = { ...chair, name: 'Custom Chair' };
    expect(serviceRelevance(service, { ...pref, idea: '', category: 'Furniture' }).level).toBe(
      'matching'
    );
    expect(serviceRelevance(service, { ...pref, category: 'Clothing' }).level).toBe('unverified');
  });
});
