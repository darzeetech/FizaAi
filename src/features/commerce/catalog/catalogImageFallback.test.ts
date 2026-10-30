import { galleryImages } from '../item/galleryImages';
import { normalizeCustomerCommerceDetail } from '../item/normalizeCustomerCommerceDetail';

describe('real customer-safe catalog card cover fallback', () => {
  it('uses first available service piece image when the catalog has no cover', () => {
    const catalogSummary = {
      id: 755,
      name: '6 Seater Dining Table',
      price: 38000,
      image_url: '',
      image_urls: [],
      pieces: 3,
    };
    const publicDetails = {
      id: 755,
      outfit_name: '6 Seater Dining Table',
      icon_url: '',
      outfit_pieces: [
        { id: 11, name: 'Dining Table', image_url: 'https://example.com/table.png' },
        { id: 12, name: 'Chairs', image_url: 'https://example.com/chairs.png' },
        { id: 13, name: 'Other', image_url: '' },
      ],
    };
    const normalized = normalizeCustomerCommerceDetail(catalogSummary, publicDetails, 'service');
    const urls = galleryImages(normalized).map(({ url }) => url);
    expect(urls).toEqual([
      'https://example.com/table.png',
      'https://example.com/chairs.png',
    ]);
  });

  it('does not substitute unrelated portfolio images for missing catalog photos', () => {
    const item = normalizeCustomerCommerceDetail(
      { id: 777, name: 'Another service', image_url: '' },
      { id: 777, outfit_name: 'Another service', outfit_pieces: [{ id: 6, name: 'Piece' }] },
      'service'
    );
    expect(galleryImages(item)).toEqual([]);
  });
});
