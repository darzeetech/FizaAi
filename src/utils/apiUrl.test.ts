import { resolveApiUrl } from './apiUrl';

describe('Fiza API base URL normalization', () => {
  const host = 'https://backend.stage.darzeeapp.com';
  it('joins API paths when Termux exports the host WITHOUT its final slash', () => {
    expect(resolveApiUrl(host, 'master-data/height-units'))
      .toBe(host + '/master-data/height-units');
  });
  it('does not double slashes when the env URL ends in /', () => {
    expect(resolveApiUrl(host + '/', '/api/v1/auth/user/generate_otp'))
      .toBe(host + '/api/v1/auth/user/generate_otp');
  });
  it('preserves supplied absolute URLs and default same-origin paths', () => {
    expect(resolveApiUrl(host, 'https://other.example.com/feed')).toBe('https://other.example.com/feed');
    expect(resolveApiUrl('', '/api/path')).toBe('/api/path');
    expect(resolveApiUrl('', 'api/path')).toBe('api/path');
  });
});
