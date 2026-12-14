const stageOrigin = 'https://backend.stage.darzeeapp.com';
const productionOrigin = 'https://backend.darzeeapp.com';

/** docs/fiza-production-data-qa-20261207.md: use only approved Darzee API origins. */
export function commerceEnvironment(base: string): 'stage' | 'production' | null {
  try {
    const url = new URL(base);

    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      return null;
    }

    if (url.origin === stageOrigin) {
      return 'stage';
    }

    if (url.origin === productionOrigin) {
      return 'production';
    }
  } catch {
    // Invalid configuration must not receive customer credentials.
  }

  return null;
}
