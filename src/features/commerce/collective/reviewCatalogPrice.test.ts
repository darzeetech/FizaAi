import { getPublicCommerce } from '../api/publicCommerceRead';
import { readReviewedCatalogPrice, reviewedItemKey } from './reviewCatalogPrice';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

jest.mock('../api/publicCommerceRead', () => ({
  getPublicCommerce: jest.fn(),
}));

const review = (overrides: Partial<VerifiedCollectiveReview> = {}): VerifiedCollectiveReview => ({
  id: 1,
  rating: 5,
  reviewText: 'Great fit',
  merchantReply: '',
  createdAt: '',
  businessUsername: 'testmerchant',
  businessName: 'The store',
  reviewerName: 'Jenni K.',
  itemName: 'Three-piece suit',
  catalogItemType: 'service',
  catalogItemId: 190,
  media: [],
  ...overrides,
});
const getDetail = getPublicCommerce as jest.MockedFunction<typeof getPublicCommerce>;

describe('verified review current public catalog pricing', () => {
  beforeEach(() => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.stage.darzeeapp.com';
    getDetail.mockReset();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { commerce: { currency: 'INR' } } }),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('uses the real linked service minimum and published merchant currency', async () => {
    getDetail.mockResolvedValue({
      status: true,
      message: '',
      data: { id: 190, min_value: 8100, max_value: 9250 },
    });
    const item = review({ businessUsername: 'service-for-price' });
    expect(await readReviewedCatalogPrice(item)).toMatch(/^From ₹8,100/);
    expect(getDetail).toHaveBeenCalledWith(
      'public/commerce/service-for-price/services/190?channel=COLLECTIVE'
    );
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('portfolio/fetch-by-username?username=service-for-price'),
      expect.objectContaining({ credentials: 'omit' })
    );
  });

  it('reads linked products in the Collective publication channel', async () => {
    getDetail.mockResolvedValue({
      status: true,
      message: '',
      data: { item: { id: 193, base_selling_price: 2500, currency: 'INR' } },
    });
    await readReviewedCatalogPrice(
      review({
        businessUsername: 'collective-product',
        catalogItemType: 'product',
        catalogItemId: 193,
      })
    );
    expect(getDetail).toHaveBeenCalledWith(
      'public/commerce/collective-product/products/193?channel=COLLECTIVE'
    );
  });

  it('deduplicates simultaneous requests to exactly one public item detail', async () => {
    getDetail.mockResolvedValue({
      status: true,
      message: '',
      data: { id: 191, base_price: 2000, currency: 'INR' },
    });
    const item = review({ businessUsername: 'dedup-merchant', catalogItemId: 191 });
    const [first, second] = await Promise.all([
      readReviewedCatalogPrice(item),
      readReviewedCatalogPrice(item),
    ]);
    expect(first).toBe(second);
    expect(getDetail).toHaveBeenCalledTimes(1);
  });

  it('never fetches or invents a price for offline unlinked purchases', async () => {
    const item = review({ catalogItemId: null });
    expect(reviewedItemKey(item)).toBeNull();
    expect(await readReviewedCatalogPrice(item)).toBeNull();
    expect(getDetail).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('does not invent a display price for unpriced catalog items', async () => {
    getDetail.mockResolvedValue({
      status: true,
      message: '',
      data: { id: 192, min_value: 0, max_value: 0 },
    });
    expect(
      await readReviewedCatalogPrice(
        review({
          businessUsername: 'unpriced-merchant',
          catalogItemId: 192,
        })
      )
    ).toBeNull();
  });
});
