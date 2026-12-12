import {
  approvalSubmission,
  originalApprovalDesign,
  previewImage,
  reviewedMerchantQuote,
  submittedCustomerQuote,
  previousProposalTotal,
  matchingStudioApproval,
  canonicalApprovalPayload,
  findExistingStudioApprovalAcrossPages,
  type CustomerAiApproval,
  type StudioApprovalDraft,
} from './customerAiApprovalApi';

const draft: StudioApprovalDraft = {
  serviceId: 123,
  imageVersionId: 456,
  selectedImageVersionIds: [457, 458],
  serviceName: 'Custom suit',
  materials: [{ productId: 98, variantId: 19, pieceIds: ['blazer'], quantity: 2, mode: 'CATALOG' }],
  options: { 'Selection 1': 'Blazer lapel: peak' },
  instructions: 'Tailoring reference',
};

const quote: CustomerAiApproval = {
  id: 81,
  serviceId: 123,
  status: 'APPROVED',
  proposalRevision: 2,
  createdAt: '2026-10-23T00:00:00',
  originalDesignJson: '{"views":[{"imageUrl":"https://example.com/1.png"}]}',
  approvedProposalJson: JSON.stringify({
    sourceServiceId: 123,
    subtotal: 8500,
    tax: 500,
    delivery: 300,
    discount: 100,
    total: 9200,
    requiredAdvance: 3000,
    currency: 'INR',
  }),
  approvedTotal: 9200,
  requiredAdvance: 3000,
  currency: 'INR',
  decisionReason: null,
  acceptedProposalRevision: null,
  customerAcceptedAt: null,
  approvedProposalSha256: 'a'.repeat(64),
};

describe('Fiza customer AI approval contract and safety', () => {
  it('matches only the immutable source root and service, not unrelated request photos', () => {
    const original = {
      ...quote,
      id: 81,
      originalDesignJson: JSON.stringify({
        rootImageVersionId: 456,
        views: [{ imageVersionId: 456, imageUrl: 'https://example.com/a.png' }],
      }),
    };
    const anotherService = { ...original, id: 82, serviceId: 777 };
    const newer = { ...original, id: 83, status: 'PENDING' as const };

    expect(matchingStudioApproval([anotherService, original, newer], 456, 123)?.id).toBe(83);
    expect(matchingStudioApproval([original], 457, 123)).toBeNull();
    const cancelled = { ...original, id: 84, status: 'CANCELLED' as const };
    expect(matchingStudioApproval([original, cancelled], 456, 123)?.id).toBe(84);
    // New owner-scoped replacement becomes the most recent request for this
    // same immutable design and is discoverable instead of the cancelled one.
    const retried = { ...original, id: 85, status: 'PENDING' as const };
    expect(matchingStudioApproval([cancelled, retried], 456, 123)?.id).toBe(85);
    expect(matchingStudioApproval([original], 456, 777)).toBeNull();
    expect(
      matchingStudioApproval(
        [
          {
            ...original,
            originalDesignJson: '{"views":[{"imageVersionId":456}]}',
          },
        ],
        456,
        123
      )
    ).toBeNull();
  });

  it('sends original merchant service / owner image ID and stable idempotency, never price', () => {
    const request = approvalSubmission(draft);
    expect(request).toEqual({
      serviceId: 123,
      imageVersionId: 456,
      idempotencyKey: 'fiza-studio-456-123',
      selectedImageVersionIds: [457, 458],
      materials: draft.materials,
      options: draft.options,
      instructions: draft.instructions,
    });
    expect(JSON.stringify(request)).not.toMatch(/approvedTotal|requiredAdvance|price|payment/);
    expect(approvalSubmission(draft).idempotencyKey).toBe(request.idempotencyKey);
  });

  it('accepts bounded canonical merchant Option identity hints without prices', () => {
    const hints = [
      { selectionKey: 'Selection 1', pieceId: 13, optionId: 21, valueRefs: ['value-ref-17'] },
    ];
    expect(approvalSubmission({ ...draft, optionHints: hints }).optionHints).toEqual(hints);
    expect(() =>
      approvalSubmission({ ...draft, optionHints: [{ ...hints[0], selectionKey: 'Selection 2' }] })
    ).toThrow(/Option identity/i);
    expect(() =>
      approvalSubmission({ ...draft, optionHints: [{ ...hints[0], valueRefs: ['x', 'x'] }] })
    ).toThrow(/Option identity/i);
    expect(JSON.stringify(approvalSubmission({ ...draft, optionHints: hints }))).not.toMatch(
      /unitPrice|selectedPrice|optionPrice/i
    );
  });

  it('rejects duplicate submitted Option keys and invalid canonical IDs', () => {
    const hint = {
      selectionKey: 'Selection 1',
      pieceId: 13,
      optionId: 21,
      valueRefs: ['value-ref-17'],
    };
    expect(() => approvalSubmission({ ...draft, optionHints: [hint, hint] })).toThrow(
      /Option identity/i
    );
    expect(() => approvalSubmission({ ...draft, optionHints: [{ ...hint, pieceId: 0 }] })).toThrow(
      /Option identity/i
    );
    expect(() =>
      approvalSubmission({ ...draft, optionHints: [{ ...hint, optionId: -1 }] })
    ).toThrow(/Option identity/i);
  });

  it('preserves request-level pickup/delivery preference without trusting a shipping price', () => {
    expect(
      approvalSubmission({ ...draft, fulfillmentPreference: 'PICKUP' }).fulfillmentPreference
    ).toBe('PICKUP');
    expect(
      approvalSubmission({
        ...draft,
        fulfillmentPreference: 'DELIVERY',
        preferredDeliveryAddressId: 17,
      }).preferredDeliveryAddressId
    ).toBe(17);
    expect(() => approvalSubmission({ ...draft, fulfillmentPreference: 'DELIVERY' })).toThrow(
      /delivery address/i
    );
    expect(() =>
      approvalSubmission({
        ...draft,
        fulfillmentPreference: 'PICKUP',
        preferredDeliveryAddressId: 17,
      })
    ).toThrow(/pickup/i);
  });

  it('keeps reference materials uncharged and requires variants for purchases', () => {
    const purchase = { ...draft.materials[0], mode: 'PURCHASE' as const };
    expect(approvalSubmission({ ...draft, materials: [purchase] }).materials[0].mode).toBe(
      'PURCHASE'
    );
    expect(() =>
      approvalSubmission({ ...draft, materials: [{ ...purchase, variantId: null }] })
    ).toThrow();
    expect(
      approvalSubmission({ ...draft, materials: [{ ...purchase, mode: 'REFERENCE' }] }).materials[0]
        .mode
    ).toBe('REFERENCE');
  });

  it('submits mixed whole and measured purchased materials without rounding or client prices', () => {
    const measured = {
      productId: 99,
      variantId: 20,
      pieceIds: ['blazer'],
      mode: 'PURCHASE' as const,
      quantityDecimal: '0.750',
    };
    const whole = { ...draft.materials[0], mode: 'PURCHASE' as const };

    expect(approvalSubmission({ ...draft, materials: [whole, measured] }).materials).toEqual([
      whole,
      measured,
    ]);
    expect(
      approvalSubmission({ ...draft, materials: [{ ...measured, quantityDecimal: '1.000' }] })
        .materials[0]
    ).not.toHaveProperty('quantity');
    ['0', '0.000', '-1', '1e2', '0.1234', '01', '1000000000000000'].forEach((quantityDecimal) => {
      expect(() =>
        approvalSubmission({ ...draft, materials: [{ ...measured, quantityDecimal }] })
      ).toThrow();
    });
    expect(() =>
      approvalSubmission({ ...draft, materials: [{ ...measured, quantity: 1 }] })
    ).toThrow();
    expect(() =>
      approvalSubmission({ ...draft, materials: [{ ...measured, mode: 'REFERENCE' }] })
    ).toThrow();
    expect(() =>
      approvalSubmission({ ...draft, materials: [{ ...whole, quantity: 0.75 }] })
    ).toThrow();
  });

  it('does not silently truncate a large gallery or accept repeated/root child image IDs', () => {
    expect(() =>
      approvalSubmission({ ...draft, selectedImageVersionIds: [1, 2, 3, 4, 5] })
    ).toThrow();
    expect(() => approvalSubmission({ ...draft, selectedImageVersionIds: [457, 457] })).toThrow();
    expect(() => approvalSubmission({ ...draft, selectedImageVersionIds: [456] })).toThrow();
    expect(() => approvalSubmission({ ...draft, imageVersionId: 0 })).toThrow();
  });

  it('rejects malformed materials and Option values before customer submission', () => {
    expect(() =>
      approvalSubmission({ ...draft, materials: [{ ...draft.materials[0], productId: null }] })
    ).toThrow();
    expect(() =>
      approvalSubmission({ ...draft, options: { 'piece:key': 'unsafe identifier' } })
    ).toThrow();
    expect(() => approvalSubmission({ ...draft, instructions: 'a'.repeat(3001) })).toThrow();
  });

  it('requires exact backend-approved revision/hash and consistent authoritative amounts', () => {
    expect(reviewedMerchantQuote(quote)?.total).toBe(9200);
    expect(reviewedMerchantQuote({ ...quote, status: 'PENDING' })).toBeNull();
    expect(reviewedMerchantQuote({ ...quote, approvedProposalSha256: null })).toBeNull();
    expect(reviewedMerchantQuote({ ...quote, approvedTotal: 9201 })).toBeNull();
    expect(reviewedMerchantQuote({ ...quote, requiredAdvance: 10000 })).toBeNull();
    expect(reviewedMerchantQuote({ ...quote, approvedProposalJson: '{"total":99}' })).toBeNull();
  });

  it('accepts signed pickup but rejects any pickup delivery fee', () => {
    const pickup = {
      sourceServiceId: 123,
      subtotal: 8500,
      tax: 500,
      discount: 100,
      delivery: 0,
      total: 8900,
      requiredAdvance: 0,
      currency: 'INR',
      fulfillmentType: 'PICKUP',
    };
    const accepted = {
      ...quote,
      approvedTotal: 8900,
      requiredAdvance: 0,
      approvedProposalJson: JSON.stringify(pickup),
    };
    expect(reviewedMerchantQuote(accepted)?.fulfillmentType).toBe('PICKUP');
    expect(
      reviewedMerchantQuote({
        ...accepted,
        approvedTotal: 8901,
        approvedProposalJson: JSON.stringify({ ...pickup, delivery: 1, total: 8901 }),
      })
    ).toBeNull();
  });

  it('rejects changed merchant delivery terms and inconsistent customer charges', () => {
    const itemized = {
      sourceServiceId: 123,
      subtotal: 12500,
      tax: 0,
      discount: 0,
      delivery: 149.25,
      total: 12649.25,
      requiredAdvance: 0,
      currency: 'INR',
      fulfillmentType: 'DELIVERY',
      deliveryAddressId: 111,
      destinationPincode: '110001',
      deliveryPayer: 'CUSTOMER',
      deliveryMethod: 'SHIPROCKET',
      deliveryWeightKg: 2,
      courierRate: 149.25,
    };
    const accepted = {
      ...quote,
      approvedTotal: 12649.25,
      requiredAdvance: 0,
      approvedProposalJson: JSON.stringify(itemized),
    };
    expect(reviewedMerchantQuote(accepted)?.deliveryAddressId).toBe(111);
    expect(
      reviewedMerchantQuote({
        ...accepted,
        approvedTotal: 12500,
        approvedProposalJson: JSON.stringify({ ...itemized, delivery: 0, total: 12500 }),
      })
    ).toBeNull();
    expect(
      reviewedMerchantQuote({
        ...accepted,
        approvedProposalJson: JSON.stringify({ ...itemized, destinationPincode: 'garbage' }),
      })
    ).toBeNull();
  });

  it('validates approved product lines before customer acceptance', () => {
    const itemized = {
      sourceServiceId: 123,
      subtotal: 12500,
      serviceSubtotal: 8500,
      materialsSubtotal: 4000,
      materials: [{ mode: 'PURCHASE', productId: 12, variantId: 13, quantity: 1, unitPrice: 4000 }],
      tax: 500,
      delivery: 300,
      discount: 100,
      total: 13200,
      requiredAdvance: 0,
      currency: 'INR',
    };
    const accepted = {
      ...quote,
      approvedProposalJson: JSON.stringify(itemized),
      approvedTotal: 13200,
      requiredAdvance: 0,
    };
    expect(reviewedMerchantQuote(accepted)?.materialsSubtotal).toBe(4000);
    expect(
      reviewedMerchantQuote({
        ...accepted,
        approvedProposalJson: JSON.stringify({ ...itemized, materialsSubtotal: 2000 }),
      })
    ).toBeNull();
    expect(
      reviewedMerchantQuote({
        ...accepted,
        approvedProposalJson: JSON.stringify({
          ...itemized,
          materials: [{ ...itemized.materials[0], unitPrice: 3000 }],
        }),
      })
    ).toBeNull();
  });

  it('shows only safe HTTPS saved image references and treats invalid JSON as unavailable', () => {
    expect(previewImage('javascript:alert(1)')).toBeNull();
    expect(previewImage('http://example.org/x')).toBeNull();
    expect(previewImage('https://example.org/x')).toBe('https://example.org/x');
    expect(originalApprovalDesign(quote)?.views).toHaveLength(1);
    expect(originalApprovalDesign({ ...quote, originalDesignJson: 'invalid' })).toBeNull();
  });
});

it('surfaces the merchant approved typed Options instead of mistaking original labels for final choices', () => {
  const saved = {
    ...quote,
    approvedProposalJson: JSON.stringify({
      sourceServiceId: 123,
      subtotal: 8500,
      tax: 500,
      delivery: 300,
      discount: 100,
      total: 9200,
      requiredAdvance: 3000,
      currency: 'INR',
      options: { 'Selection 1': 'Blazer — Type: Tuxedo' },
      checkoutOptions: [
        {
          atomic_outfit_id: 13,
          single_select: [
            {
              origin_id: 21,
              label: 'Type',
              values: ['Jodhpuri'],
              price: 150,
              image_urls: { Jodhpuri: { image_url: 'https://example.org/option.png' } },
            },
          ],
        },
      ],
    }),
  };
  const parsed = reviewedMerchantQuote(saved);
  expect(parsed?.options?.['Selection 1']).toContain('Tuxedo');
  expect(parsed?.checkoutOptions?.[0].single_select?.[0].values).toEqual(['Jodhpuri']);
});

it('displays only the server-frozen submitted quote and rejects untrusted draft amounts', () => {
  const pending: CustomerAiApproval = {
    ...quote,
    status: 'PENDING',
    approvedProposalJson: null,
    approvedTotal: null,
    requiredAdvance: null,
    originalDesignJson: JSON.stringify({
      views: [],
      submittedQuote: {
        ready: true,
        needsConfirmation: [],
        serviceBaseSubtotal: 8100,
        optionsPrice: 100,
        subtotal: 8200,
        tax: 1476,
        total: 9676,
        currency: 'INR',
        fulfillmentAssumption: 'PICKUP_ONLY',
      },
    }),
  };
  expect(submittedCustomerQuote(pending)?.total).toBe(9676);
  expect(submittedCustomerQuote(pending)?.fulfillmentAssumption).toBe('PICKUP_ONLY');
  expect(submittedCustomerQuote({ ...pending, originalDesignJson: '{}' })).toBeNull();
  expect(
    submittedCustomerQuote({
      ...pending,
      originalDesignJson: JSON.stringify({
        submittedQuote: {
          ready: true,
          total: -1,
          currency: 'INR',
          needsConfirmation: [],
          fulfillmentAssumption: 'PICKUP_ONLY',
        },
      }),
    })
  ).toBeNull();
});

it('shows the immediately preceding merchant price for a resent proposal', () => {
  expect(
    previousProposalTotal({
      sourceServiceId: 1,
      subtotal: 900,
      tax: 0,
      delivery: 0,
      discount: 0,
      total: 900,
      requiredAdvance: 0,
      currency: 'INR',
      revisionHistory: [{ revision: 1, sha256: 'a', quote: { total: 1000 } }],
    })
  ).toBe(1000);
  expect(previousProposalTotal(null)).toBeNull();
});

/** docs/fiza-ai-old-approval-idempotency-qa-v1.md */
describe('Older saved design approval lookup', () => {
  const oldRequest = {
    ...quote,
    id: 45,
    status: 'CHECKED_OUT' as const,
    originalDesignJson: JSON.stringify({ rootImageVersionId: 456, serviceId: 123 }),
  };

  it('finds previously checked-out designs across history pages', async () => {
    const pages = [
      { content: [{ ...oldRequest, id: 12, status: 'REJECTED' as const }], totalPages: 3 },
      { content: [{ ...oldRequest, id: 39 }], totalPages: 3 },
      { content: [oldRequest], totalPages: 3 },
    ];
    const fetchPage = jest.fn(async (index: number) => ({
      ...pages[index],
      totalElements: 3,
      number: index,
    }));

    const existing = await findExistingStudioApprovalAcrossPages(fetchPage, 456, 123);
    expect(existing?.id).toBe(45);
    expect(existing?.status).toBe('CHECKED_OUT');
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it('ignores unrelated services and versions', async () => {
    const fetchPage = jest.fn(async () => ({
      content: [{ ...oldRequest, serviceId: 789 }],
      totalPages: 1,
      totalElements: 1,
      number: 0,
    }));

    expect(await findExistingStudioApprovalAcrossPages(fetchPage, 456, 123)).toBeNull();
    expect(await findExistingStudioApprovalAcrossPages(fetchPage, 457, 789)).toBeNull();
  });

  it('fails closed when the owner history is too large to scan', async () => {
    const fetchPage = jest.fn(async () => ({
      content: [],
      totalPages: 21,
      totalElements: 420,
      number: 0,
    }));

    await expect(findExistingStudioApprovalAcrossPages(fetchPage, 456, 123)).rejects.toThrow(
      'too large to safely check'
    );
    expect(fetchPage).toHaveBeenCalledTimes(20);
  });

  it('canonicalizes complete proposals independently of key insertion order', () => {
    const original = approvalSubmission(draft);
    const changed = { ...original, options: { ...original.options, Extra: 'Changed' } };

    expect(canonicalApprovalPayload(original)).toBe(
      canonicalApprovalPayload({
        ...original,
        options: { ...original.options },
      })
    );
    expect(canonicalApprovalPayload(original)).not.toBe(canonicalApprovalPayload(changed));
  });
});

describe('Measured approved quotation compatibility', () => {
  const fabric = {
    mode: 'PURCHASE',
    productId: 22,
    variantId: 9,
    productName: 'Fabric',
    quantityDecimal: '2.500',
    quantityPrecision: 3,
    quantityUnit: 'Meter (m)',
    unitPrice: 100,
    lineSubtotal: 250,
    lineTax: 12.5,
    lineTotal: 262.5,
    currency: 'INR',
  };
  const buttons = {
    mode: 'PURCHASE',
    productId: 23,
    variantId: 10,
    productName: 'Buttons',
    quantity: 6,
    quantityPrecision: 0,
    unitPrice: 10,
    lineSubtotal: 60,
    lineTax: 0,
    lineTotal: 60,
    currency: 'INR',
  };
  const proposal = {
    sourceServiceId: 123,
    priceTaxMode: 'EXCLUSIVE_COMPONENTS_V1',
    materials: [fabric, buttons],
    serviceSubtotal: 200,
    materialsSubtotal: 310,
    subtotal: 510,
    purchasedProductTax: 12.5,
    tax: 12.5,
    delivery: 0,
    discount: 70,
    total: 452.5,
    requiredAdvance: 100,
    currency: 'INR',
    fulfillmentType: 'PICKUP',
  };
  const approval = (patch: Record<string, unknown> = {}) => ({
    ...quote,
    approvedTotal: 452.5,
    requiredAdvance: 100,
    approvedProposalJson: JSON.stringify({ ...proposal, ...patch }),
  });

  it('retains signed decimal quantity, unit and subtotal alongside whole-unit materials', () => {
    const reviewed = reviewedMerchantQuote(approval());

    expect(reviewed?.materials?.[0].quantityDecimal).toBe('2.500');
    expect(reviewed?.materials?.[0].quantityUnit).toBe('Meter (m)');
    expect(reviewed?.materials?.[0].lineSubtotal).toBe(250);
    expect(reviewed?.materials?.[1].quantity).toBe(6);
    expect(reviewed?.purchasedProductTax).toBe(12.5);
    expect(reviewed?.total).toBe(452.5);
  });

  it('uses the signed line subtotal rather than recalculating the display unit price', () => {
    const rounded = {
      ...fabric,
      quantityDecimal: '0.375',
      unitPrice: 99.99,
      lineSubtotal: 37.5,
      lineTax: 1.88,
      lineTotal: 39.38,
    };
    const adjusted = {
      ...proposal,
      materials: [rounded, buttons],
      materialsSubtotal: 97.5,
      subtotal: 297.5,
      purchasedProductTax: 1.88,
      tax: 1.88,
      discount: 0,
      total: 299.38,
    };

    expect(
      reviewedMerchantQuote({
        ...approval(adjusted),
        approvedTotal: 299.38,
      })?.materials?.[0].lineSubtotal
    ).toBe(37.5);
  });

  it.each([
    { quantity: 1 },
    { quantityDecimal: 2.5 },
    { quantityDecimal: '2.5001' },
    { quantityDecimal: '0.000' },
    { quantityPrecision: 1 },
    { quantityUnit: '' },
    { lineSubtotal: null },
    { lineTax: 13 },
    { currency: 'USD' },
  ])('rejects malformed measured material %j', (patch) => {
    expect(
      reviewedMerchantQuote(approval({ materials: [{ ...fabric, ...patch }, buttons] }))
    ).toBeNull();
  });

  it('rejects a changed whole line, tax floor, duplicate variant and unsupported price mode', () => {
    expect(
      reviewedMerchantQuote(approval({ materials: [fabric, { ...buttons, lineTotal: 59 }] }))
    ).toBeNull();
    expect(reviewedMerchantQuote(approval({ purchasedProductTax: 10 }))).toBeNull();
    expect(
      reviewedMerchantQuote(approval({ materials: [fabric, { ...buttons, variantId: 9 }] }))
    ).toBeNull();
    expect(
      reviewedMerchantQuote(approval({ priceTaxMode: 'INCLUSIVE_COMPONENTS_V1' }))
    ).toBeNull();
  });
});
