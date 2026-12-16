import { resolvePublicDirectoryCardPreview } from './publicDirectoryCardPreview';

const fingerprint = '0123456789abcdef01234567';
const stage = 'https://backend.stage.darzeeapp.com';
const prod = 'https://backend.darzeeapp.com';

describe('public directory card previews', () => {
  it('accepts the approved backend route for the matching portfolio and kind', () => {
    for (const base of [stage, prod]) {
      const url = `${base}/portfolio/public-card-preview/25/cover/${fingerprint}.jpg`;

      expect(resolvePublicDirectoryCardPreview(url, 25, 'cover', base)).toBe(url);
      expect(resolvePublicDirectoryCardPreview(url, 26, 'cover', base)).toBe('');
      expect(resolvePublicDirectoryCardPreview(url, 25, 'avatar', base)).toBe('');
    }
  });

  it('rejects guessed CDN routes, private media, and malformed preview paths', () => {
    const path = `/portfolio/public-card-preview/25/avatar/${fingerprint}.jpg`;

    for (const url of [
      path,
      `https://backend.stage.darzeeapp.com.evil.test${path}`,
      `${stage}${path}?token=private`,
      `${stage}${path}#fragment`,
      `${stage}/portfolio/public-card-preview/25/avatar/invalid.jpg`,
      'https://s3.ap-south-1.amazonaws.com/private/photo.png',
      'https://d3rt4i6p2dy1jp.cloudfront.net/prod/portfolio/private.png',
      null,
    ]) {
      expect(resolvePublicDirectoryCardPreview(url, 25, 'avatar', stage)).toBe('');
    }
  });
});
