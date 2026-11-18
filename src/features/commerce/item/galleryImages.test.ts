import { galleryImages } from './galleryImages';

describe('Fiza product detail gallery', () => {
  it('includes main photo, other photos and unique images for every service piece', () => {
    const images = galleryImages({
      image_url: 'https://example.com/main.jpg',
      image_urls: [
        'https://example.com/main.jpg',
        'https://example.com/side.jpg',
      ],
      pieces: [
        { id: 1, name: 'Blazer', imageUrl: 'https://example.com/blazer.jpg' },
        { id: 2, name: 'Waistcoat', image_url: 'https://example.com/waistcoat.jpg' },
        { id: 3, name: 'Trouser', imageUrl: 'https://example.com/main.jpg' },
      ],
    });
    expect(images).toEqual([
      { url: 'https://example.com/main.jpg', label: 'Item' },
      { url: 'https://example.com/side.jpg', label: 'Item' },
      { url: 'https://example.com/blazer.jpg', label: 'Blazer' },
      { url: 'https://example.com/waistcoat.jpg', label: 'Waistcoat' },
    ]);
  });

  it('omits empty, duplicate and placeholder images', () => {
    const images = galleryImages({
      image_url: 'https://example.com/no-image.png',
      pieces: [{ name: 'Jacket', imageUrl: '' }],
    });
    expect(images).toEqual([]);
  });

  it('includes variant-specific photos', () => {
    const images = galleryImages({
      image_url: 'https://example.com/shirt.jpg',
      variants: [{ name: 'Blue', image_urls: ['https://example.com/blue.jpg'] }],
    });
    expect(images.map((entry) => entry.label)).toEqual(['Item', 'Blue']);
  });
});
