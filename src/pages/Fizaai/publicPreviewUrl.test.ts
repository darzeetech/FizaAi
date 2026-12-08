import { resolvePublishedPreviewUrl } from './publicPreviewUrl';

const base = 'https://backend.stage.darzeeapp.com/';

describe('published feed preview URLs', () => {
  it('resolves only authorized-format relative backend media paths', () => {
    expect(resolvePublishedPreviewUrl('/fiza/collective/public-preview/15/0/480.jpg', base)).toBe(
      'https://backend.stage.darzeeapp.com/fiza/collective/public-preview/15/0/480.jpg'
    );

    expect(
      resolvePublishedPreviewUrl('/fiza/collective/public-preview/15/1/960.jpg', base)
    ).toContain('/15/1/960.jpg');
  });

  it('never rewrites arbitrary S3, external, malformed or private routes', () => {
    for (const candidate of [
      'https://s3.ap-south-1.amazonaws.com/fiza.backend.versioning.stage/2/image.png',
      '//evil.example/fiza/collective/public-preview/15/0/480.jpg',
      '/fiza/collective/public-preview/15/0/10000.jpg',
      '/fiza/collective/public-preview/15/../480.jpg',
      '/customer/commerce/reviews/media/45',
      '/fiza/collective/public-preview/15/0/480.jpg?token=x',
    ]) {
      expect(resolvePublishedPreviewUrl(candidate, base)).toBe('');
    }
  });

  it('fails closed without HTTPS API origin', () => {
    expect(
      resolvePublishedPreviewUrl(
        '/fiza/collective/public-preview/15/0/480.jpg',
        'http://localhost:3000'
      )
    ).toBe('');
  });
});
