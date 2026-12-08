/**
 * docs/fiza-public-share-navigation-qa-20261118.md:
 * Keep backend-issued share identifiers, but send a link to the current QA
 * frontend rather than a legacy Fiza host. Never share a media/storage URL.
 */
export function canonicalFizaShareLink(raw: string): string {
  if (typeof window === 'undefined') {
    return raw;
  }
  const value = String(raw || '').trim();
  const candidate = new URL(value, window.location.origin);

  if (candidate.protocol !== 'https:' && candidate.protocol !== 'http:') {
    throw new Error('Unsupported public share URL.');
  }
  const host = candidate.hostname.toLowerCase();

  if (
    host !== window.location.hostname &&
    host !== 'app.fizaai.com' &&
    host !== 'fizaai.com' &&
    host !== 'www.fizaai.com' &&
    host !== 'qa.fizaai.com'
  ) {
    throw new Error('Public share URL does not belong to Fiza AI.');
  }
  const path = candidate.pathname;
  const valid =
    /^\/(collective\/[a-zA-Z0-9_-]+|reviews\/\d+|designer\/[a-zA-Z0-9_-]+)$/.test(path) ||
    /^\/[a-zA-Z0-9_-]+\/[0-9a-f-]{36}$/i.test(path);

  if (!valid) {
    throw new Error('This is not an interactive Fiza AI share link.');
  }

  return window.location.origin + candidate.pathname + candidate.search + candidate.hash;
}
