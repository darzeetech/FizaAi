import { resolveApiUrl, resolveDevelopmentAuthApiUrl } from './apiUrl';

describe('Fiza API base URL normalization', () => {
  const host = 'https://backend.stage.darzeeapp.com';

  it('joins API paths when Termux exports the host WITHOUT its final slash', () => {
    expect(resolveApiUrl(host, 'master-data/height-units')).toBe(
      host + '/master-data/height-units'
    );
  });

  it('does not double slashes when the env URL ends in /', () => {
    expect(resolveApiUrl(host + '/', '/api/v1/auth/user/generate_otp')).toBe(
      host + '/api/v1/auth/user/generate_otp'
    );
  });

  it('preserves supplied absolute URLs and default same-origin paths', () => {
    expect(resolveApiUrl(host, 'https://other.example.com/feed')).toBe(
      'https://other.example.com/feed'
    );
    expect(resolveApiUrl('', '/api/path')).toBe('/api/path');
    expect(resolveApiUrl('', 'api/path')).toBe('api/path');
  });
});

describe('Fiza local mobile OTP proxy (development only)', () => {
  const host = 'https://backend.stage.darzeeapp.com';

  it.each(['generate_otp', 'verify_otp', 'refresh_token'])(
    'proxies only the opted-in configured auth endpoint %s',
    (action) => {
      const endpoint = `api/v1/auth/user/${action}`;
      expect(resolveDevelopmentAuthApiUrl(host, endpoint, true)).toBe(
        `/__fiza_dev_api/${endpoint}`
      );
      expect(resolveDevelopmentAuthApiUrl(host, endpoint, false)).toBe(`${host}/${endpoint}`);
    }
  );

  it('uses the production API when that environment is configured', () => {
    const production = 'https://backend.darzeeapp.com';
    const endpoint = 'api/v1/auth/user/generate_otp';

    expect(resolveDevelopmentAuthApiUrl(production, endpoint, true)).toBe(
      `/__fiza_dev_api/${endpoint}`
    );
  });

  it('keeps checkout, approvals, absolute URLs and non-OTP APIs unchanged', () => {
    const cases = [
      'customer/commerce/demo/checkout/capabilities',
      'customer/commerce/demo/design-approvals/mine',
      'master-data/height-units',
    ];

    cases.forEach((endpoint) => {
      expect(resolveDevelopmentAuthApiUrl(host, endpoint, true)).toBe(`${host}/${endpoint}`);
    });

    expect(resolveDevelopmentAuthApiUrl(host, 'https://example.com/verify_otp', true)).toBe(
      'https://example.com/verify_otp'
    );
  });

  it('refuses to proxy when the API target is not the approved HTTPS staging host', () => {
    const endpoint = 'api/v1/auth/user/generate_otp';

    for (const target of [
      'http://backend.stage.darzeeapp.com',
      'https://backend.stage.darzeeapp.com.evil.test',
      '/some-relative-path',
    ]) {
      expect(resolveDevelopmentAuthApiUrl(target, endpoint, true)).toBe(
        resolveApiUrl(target, endpoint)
      );
    }
  });
});
