import { isSafeUploadedItemImage, prepareItemImageReference } from './clientImageReference';

describe('prototype item image references', () => {
  it('only accepts small JPEG data URLs for display snapshots', () => {
    expect(isSafeUploadedItemImage('data:image/jpeg;base64,AA==')).toBe(true);
    expect(isSafeUploadedItemImage('data:text/html;base64,AA==')).toBe(false);
    expect(isSafeUploadedItemImage('https://example.com/customer.jpg')).toBe(false);
    expect(isSafeUploadedItemImage('data:image/png;base64,AA==')).toBe(false);
    expect(isSafeUploadedItemImage('data:image/jpeg;base64,' + 'A'.repeat(260_001))).toBe(false);
  });

  it('rejects unsupported formats before trying to create a local image URL', async () => {
    await expect(
      prepareItemImageReference(
        new File(['<svg/>'], 'preview.svg', {
          type: 'image/svg+xml',
        })
      )
    ).rejects.toThrow('Upload a JPG, PNG or WebP image.');
  });

  it('rejects empty images before using the browser canvas', async () => {
    await expect(
      prepareItemImageReference(
        new File([], 'empty.jpg', {
          type: 'image/jpeg',
        })
      )
    ).rejects.toThrow('Choose an image smaller than 8 MB.');
  });
});
