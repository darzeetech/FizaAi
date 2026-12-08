/**
 * docs/fiza-public-share-navigation-qa-20261118.md
 * Return visitors to the exact public URL after existing Fiza WhatsApp OTP.
 * Reject external schemes, protocol-relative paths and untrusted redirects.
 */
export function publicShareSignupHref(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  const destination = window.location.pathname + window.location.search + window.location.hash;

  return '/?fiza_return=' + encodeURIComponent(destination);
}

export function verifiedPublicShareReturn(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const raw = new URLSearchParams(window.location.search).get('fiza_return');

  if (
    !raw ||
    !raw.startsWith('/') ||
    raw.startsWith('//') ||
    raw.includes('\\') ||
    /[\r\n]/.test(raw)
  ) {
    return null;
  }
  try {
    const resolved = new URL(raw, window.location.origin);

    if (resolved.origin !== window.location.origin) {
      return null;
    }
    const pathname = resolved.pathname;
    const publicRoute =
      /^\/(reviews\/\d+|collective\/[a-zA-Z0-9_-]+|designer\/[a-zA-Z0-9_-]+|collective|explore)(\/)?$/.test(
        pathname
      ) || /^\/[a-zA-Z0-9_-]+\/[0-9a-f-]{36}$/.test(pathname);

    return publicRoute ? resolved.pathname + resolved.search + resolved.hash : null;
  } catch {
    return null;
  }
}
