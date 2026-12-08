import { normalizeStudioShareLink } from './studioShareLink';

const id = 'ab681b58-d52a-4dcc-8af2-77e1531e0ce9';

describe('Studio share-link normalization', () => {
  it('preserves a matching localhost link', () => {
    const link = 'http://localhost:3000/outfit_jacket/' + id;
    expect(normalizeStudioShareLink(link, 'http://localhost:3000')).toBe(link);
  });

  it('uses localhost even if backend returned a production hostname', () => {
    const link = 'https://app.fizaai.com/outfit_jacket/' + id;
    expect(normalizeStudioShareLink(link, 'http://localhost:3000')).toBe(
      'http://localhost:3000/outfit_jacket/' + id
    );
  });

  it('uses the same public staging frontend as the caller', () => {
    const link = 'http://localhost:3000/outfit_wedding_dress/' + id;
    expect(normalizeStudioShareLink(link, 'https://staging.fizaai.example')).toBe(
      'https://staging.fizaai.example/outfit_wedding_dress/' + id
    );
  });

  it('rejects S3 URLs, added query strings and unsafe schemes', () => {
    expect(() =>
      normalizeStudioShareLink('https://s3.example.com/image.png', 'http://localhost:3000')
    ).toThrow();
    expect(() =>
      normalizeStudioShareLink(
        'https://app.fizaai.com/outfit_jacket/' + id + '?debug=1',
        'http://localhost:3000'
      )
    ).toThrow();
    expect(() =>
      normalizeStudioShareLink('javascript:alert(1)', 'http://localhost:3000')
    ).toThrow();
  });
});
