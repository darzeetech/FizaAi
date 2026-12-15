import { createFizaCartDraft } from '../cart/createFizaCartDraft';
import {
  buildCustomerCheckoutItems,
  buildCustomerCheckoutPrepareBody,
  isOnlineOrderingPaused,
} from './customerCheckoutApi';

describe('online ordering availability', () => {
  it('only blocks an explicit false, preserving older backend compatibility', () => {
    const baseline = { currency: 'INR', providers: [] };
    expect(isOnlineOrderingPaused({ ...baseline, online_ordering_available: false })).toBe(true);
    expect(isOnlineOrderingPaused({ ...baseline, onlineOrderingAvailable: false })).toBe(true);
    expect(isOnlineOrderingPaused({ ...baseline, online_ordering_available: true })).toBe(false);
    expect(isOnlineOrderingPaused(baseline)).toBe(false);
    expect(isOnlineOrderingPaused(null)).toBe(false);
  });
});

describe('Fiza multi-merchant customer checkout payload', () => {
  it('opts into quote-first without providing browser amounts or merchant ownership', () => {
    const line = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: null,
      username: 'backend12345',
      item: { id: 190, name: 'Suit', type: 'service' },
      configuration: {},
    });
    const payload = buildCustomerCheckoutPrepareBody({
      username: 'backend12345',
      idempotencyKey: 'unique-original',
      provider: 'RAZORPAY',
      fulfillment: 'pickup',
      addressId: null,
      customer: { first_name: 'Verified', last_name: 'Customer' },
      items: [line],
    });
    expect(payload).toMatchObject({
      idempotency_key: 'unique-original',
      payment_provider: 'RAZORPAY',
      defer_gateway_initialization: true,
      checkout_source: 'FIZA_AI',
    });
    expect(JSON.stringify(payload)).not.toMatch(
      /razorpay_order_id|payment_intent_id|boutique_id|customer_id|shipping_charge/i
    );
  });
  it('submits only the selected real product/variant IDs and quantity', () => {
    const draft = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: 3,
      username: 'boutique-a',
      item: { id: 755, name: 'Shirt', type: 'product' },
      quantity: 2,
      configuration: { backendVariantId: 920, sku: 'SHIRT-L', price: 77777 },
    });
    const [body] = buildCustomerCheckoutItems([draft]);
    expect(body).toEqual({
      origin_type: 'PRODUCT',
      readymade_outfit_id: 755,
      readymade_variant_id: 920,
      quantity: 2,
    });
    expect(JSON.stringify(body)).not.toMatch(/customer_id|boutique_id|price|amount|currency/i);
  });

  it('preserves measured quantities and rejects mixed or unsupported quantities', () => {
    const draft = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: null,
      username: 'boutique-a',
      item: { id: 755, name: 'Fabric', type: 'product' },
      quantity: 0.75,
      quantityPrecision: 3,
      configuration: { backendVariantId: 920 },
    });

    expect(buildCustomerCheckoutItems([draft])).toEqual([{
      origin_type: 'PRODUCT',
      readymade_outfit_id: 755,
      readymade_variant_id: 920,
      quantity_decimal: '0.750',
    }]);
    expect(buildCustomerCheckoutItems([{ ...draft, quantity: 2 }])[0])
      .toHaveProperty('quantity_decimal', '2.000');
    expect(() => buildCustomerCheckoutItems([{ ...draft, quantity: 0.7501 }])).toThrow();
    expect(() => buildCustomerCheckoutItems([{ ...draft, quantityPrecision: undefined }])).toThrow();
    expect(() => buildCustomerCheckoutItems([draft, { ...draft, quantityPrecision: undefined, quantity: 1 }])).toThrow('separately');
    expect(() => buildCustomerCheckoutPrepareBody({
      username: 'boutique-a',
      idempotencyKey: 'decimal-delivery',
      provider: 'STRIPE',
      fulfillment: 'delivery',
      addressId: 1,
      customer: { first_name: 'Verified', last_name: 'Customer' },
      items: [draft],
    })).toThrow('pickup');
  });

  it('preserves piece-specific measurements and real option labels', () => {
    const draft = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: 3,
      username: 'boutique-a',
      item: { id: 190, name: '3 Piece Mens Suit', type: 'service' },
      configuration: {
        measurementScale: 'cm',
        measurements: {
          choices: { '18': 'now', '19': 'later' },
          values: { '18': { '5': '101.5' } },
        },
        options: {
          '18:45': 'Peak',
          '19:88': 'Notched',
        },
      },
      serviceConfig: {
        pieces: [
          {
            id: 18,
            name: 'Blazer',
            measurements: [{ id: 5, name: 'Chest' }],
            optionGroups: [
              {
                id: 45,
                key: 'Lapel',
                type: 'SINGLE_SELECT',
                values: [{ field_label: 'Peak' }, { field_label: 'Notched' }],
              },
            ],
          },
          {
            id: 19,
            name: 'Waistcoat',
            measurements: [{ id: 10, name: 'Waist' }],
            optionGroups: [
              {
                id: 88,
                key: 'Lapel',
                type: 'SINGLE_SELECT',
                values: [{ field_label: 'Notched' }],
              },
            ],
          },
        ],
      },
    });
    const [body] = buildCustomerCheckoutItems([draft]);
    expect(body.custom_outfit_id).toBe(190);
    expect(body.measurement).toEqual({
      scale: 'cm',
      pieces: [{ atomic_outfit_id: 18, measurements: { Chest: 101.5 } }],
    });
    expect(body.new_stitch_options_state).toEqual([
      {
        atomic_outfit_id: 18,
        single_select: [
          { origin_id: 45, label: 'Lapel', values: ['Peak'], number_of_selection: 1 },
        ],
        multi_select: [],
        input_number: [],
        multi_line_text: [],
      },
      {
        atomic_outfit_id: 19,
        single_select: [
          { origin_id: 88, label: 'Lapel', values: ['Notched'], number_of_selection: 1 },
        ],
        multi_select: [],
        input_number: [],
        multi_line_text: [],
      },
    ]);
    expect(JSON.stringify(body)).not.toMatch(
      /boutique_id|customer_id|amount|payment_provider|shipping_charge/i
    );
  });

  it('rejects a selected variant without backend ID', () => {
    const draft = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: null,
      username: 'boutique-a',
      item: { id: 755, name: 'Shirt', type: 'product' },
      configuration: { variants: { size: 'L' } },
    });
    expect(() => buildCustomerCheckoutItems([draft])).toThrow('Select a valid variant');
  });

  it('allows services with no measurements or options selected', () => {
    const draft = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: null,
      username: 'boutique-a',
      item: { id: 190, name: 'Suit', type: 'service' },
      configuration: { measurements: {}, options: {} },
    });
    const [item] = buildCustomerCheckoutItems([draft]);
    expect(item.custom_outfit_id).toBe(190);
    expect(item.measurement).toBeNull();
    expect(item.new_stitch_options_state).toBeNull();
  });

  it('shows a Fiza AI image in cart but excludes it from the Darzee checkout write payload', () => {
    const imageUrl = 'https://images.example.test/customer-ai-suit.png';
    const draft = createFizaCartDraft({
      boutiqueId: 121,
      portfolioId: null,
      username: 'backend12345',
      item: { id: 190, name: '3 Piece Mens Suit', type: 'service' },
      configuration: { notes: 'Tailored suit', measurements: {}, options: {} },
      display: {
        imageUrl,
        aiDesignImageUrl: imageUrl,
        originalItemImageUrl: 'https://images.example.test/merchant-suit.jpg',
        basePrice: 8200,
        unitPrice: 8200,
        currency: 'INR',
      },
    });
    expect(draft.display?.imageUrl).toBe(imageUrl);
    const [body] = buildCustomerCheckoutItems([draft]);
    expect(body.origin_type).toBe('SERVICE');
    expect(body.custom_outfit_id).toBe(190);
    expect(JSON.stringify(body)).not.toMatch(
      /customer-ai-suit|merchant-suit|imageUrl|image_url|designImage|8200/
    );
  });
  it('forwards selected AI version IDs without browser image URLs', () => {
    const draft = createFizaCartDraft({
      boutiqueId: 11,
      portfolioId: null,
      username: 'shop-a',
      item: { id: 190, type: 'service', name: 'Suit' },
      quantity: 1,
      configuration: {},
      serviceImageSources: [
        { type: 'AI_VERSION', imageVersionId: 72 },
        { type: 'AI_VERSION', imageVersionId: 73 },
      ],
      display: {
        imageUrl: 'https://image.test/preview.png',
        aiDesignImageUrl: 'https://image.test/preview.png',
        basePrice: 7000,
        unitPrice: 7000,
        currency: 'INR',
      },
    });
    const [body] = buildCustomerCheckoutItems([draft]);
    expect(body.service_image_sources).toEqual([
      { type: 'AI_VERSION', image_version_id: 72 },
      { type: 'AI_VERSION', image_version_id: 73 },
    ]);
    expect(JSON.stringify(body)).not.toMatch(/preview.png|image_url|7000/);
  });

  it('forwards service review photo IDs, not product-review images', () => {
    const service = createFizaCartDraft({
      boutiqueId: 11,
      portfolioId: null,
      username: 'shop-a',
      item: { id: 190, type: 'service', name: 'Haircut' },
      configuration: {},
      serviceImageSources: [{ type: 'REVIEW_PHOTO', reviewId: 8, mediaId: 14 }],
    });
    expect(buildCustomerCheckoutItems([service])[0].service_image_sources).toEqual([
      { type: 'REVIEW_PHOTO', review_id: 8, media_id: 14 },
    ]);
    const product = createFizaCartDraft({
      boutiqueId: 11,
      portfolioId: null,
      username: 'shop-a',
      item: { id: 755, type: 'product', name: 'Shirt' },
      configuration: { backendVariantId: 920 },
      serviceImageSources: [{ type: 'REVIEW_PHOTO', reviewId: 8, mediaId: 14 }],
    });
    expect(product.serviceImageSources).toBeUndefined();
    expect(buildCustomerCheckoutItems([product])[0]).not.toHaveProperty('service_image_sources');
  });
});
