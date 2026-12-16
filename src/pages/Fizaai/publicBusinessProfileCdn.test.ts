import {
  publicBusinessProfileSrc,
  resolvePublicBusinessProfilePreviewUrl,
} from './publicBusinessProfileCdn';

describe('public business profile CDN URLs', () => {
  const authorized =
    'https://backend.stage.darzeeapp.com/portfolio/public-profile-preview/25/0123456789abcdef01234567.jpg';
  const apiBase = 'https://backend.stage.darzeeapp.com/';

  it('uses only the backend-provided stage preview path', () => {
    expect(resolvePublicBusinessProfilePreviewUrl(authorized, apiBase)).toBe(authorized);
    expect(publicBusinessProfileSrc(authorized, 'https://s3.example/photo.png', apiBase)).toBe(
      authorized
    );
    expect(publicBusinessProfileSrc(null, 'https://s3.example/photo.png', apiBase)).toBe(
      'https://s3.example/photo.png'
    );
  });

  it('keeps originals for arbitrary/private/signed paths', () => {
    [
      'https://s3.us-east-1.amazonaws.com/darzee.backend.stage/photo.png',
      'https://backend.stage.darzeeapp.com/portfolio/public-profile-preview/25/bad.jpg',
      'https://backend.stage.darzeeapp.com/portfolio/public-profile-preview/25/0123456789abcdef01234567.jpg?token=x',
      'https://backend.stage.darzeeapp.com.evil.test/portfolio/public-profile-preview/25/0123456789abcdef01234567.jpg',
      'http://backend.stage.darzeeapp.com/portfolio/public-profile-preview/25/0123456789abcdef01234567.jpg',
    ].forEach((candidate) => {
      expect(resolvePublicBusinessProfilePreviewUrl(candidate, apiBase)).toBe('');
    });
  });
});
