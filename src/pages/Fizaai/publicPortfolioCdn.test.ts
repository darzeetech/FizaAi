import { resolvePublicPortfolioCdnUrl } from './publicPortfolioCdn';

describe('resolvePublicPortfolioCdnUrl', () => {
  it('rewrites only existing staging public portfolio objects', () => {
    expect(
      resolvePublicPortfolioCdnUrl(
        'https://s3.us-east-1.amazonaws.com/darzee.portfolio.stage/photo.JPG'
      )
    ).toBe('https://d3rt4i6p2dy1jp.cloudfront.net/stage/portfolio/photo.JPG');

    expect(
      resolvePublicPortfolioCdnUrl(
        'https://darzee.portfolio.stage.s3.us-east-1.amazonaws.com/outfits/dress.jpg'
      )
    ).toBe('https://d3rt4i6p2dy1jp.cloudfront.net/stage/portfolio/outfits/dress.jpg');
  });

  it('does not rewrite private, signed, unrelated or invalid URLs', () => {
    [
      'https://s3.ap-south-1.amazonaws.com/fizai.backend.versioning.stage/123/image.png',
      'https://s3.amazonaws.com/darzee.backend.stage/reviews/video.mp4',
      'https://s3.us-east-1.amazonaws.com/darzee.portfolio.stage/photo.JPG?X-Amz-Signature=abc',
      'http://s3.us-east-1.amazonaws.com/darzee.portfolio.stage/photo.JPG',
      'https://evil.example/darzee.portfolio.stage/photo.jpg',
      'https://s3.us-east-1.amazonaws.com/darzee.portfolio.stage/../secret.jpg',
    ].forEach((value) => {
      expect(resolvePublicPortfolioCdnUrl(value)).toBe('');
    });
  });
});
