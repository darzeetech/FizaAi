const darzeeApiHost = /^backend(?:\.stage)?\.darzeeapp\.com$/;

/** docs/fiza-production-data-qa-20261207.md: use only approved Darzee API origins. */
export function commerceEnvironment(base: string): 'stage' | 'production' | null {
  try {
    const url = new URL(base);

    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      return null;
    }

    if (url.protocol === 'https:' && darzeeApiHost.test(url.hostname) && !url.port) {
      return url.hostname.includes('.stage.') ? 'stage' : 'production';
    }
  } catch {
    // Invalid configuration must not receive customer credentials.
  }

  return null;
}
