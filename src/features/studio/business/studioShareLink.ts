/**
 * STUDIO_RESULT_MULTIVIEW_QA.md — normalize an existing backend-issued share
 * UUID to this frontend's origin, without trusting external redirect hosts.
 */
export function normalizeStudioShareLink(
  backendLink: unknown,
  frontendOrigin: string
): string {
  if (typeof backendLink !== 'string') {
    throw new Error('Fiza did not return a valid preview link.');
  }

  let backendUrl: URL;
  let frontendUrl: URL;

  try {
    backendUrl = new URL(backendLink);
    frontendUrl = new URL(frontendOrigin);
  } catch {
    throw new Error('Fiza did not return a valid preview link.');
  }

  if (
    !['http:', 'https:'].includes(backendUrl.protocol) ||
    !['http:', 'https:'].includes(frontendUrl.protocol) ||
    backendUrl.username ||
    backendUrl.password ||
    backendUrl.search ||
    backendUrl.hash
  ) {
    throw new Error('Fiza did not return a valid preview link.');
  }

  const segments = backendUrl.pathname.split('/').filter(Boolean);
  const linkId = segments[segments.length - 1];
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!linkId || segments.length !== 2 || !uuidPattern.test(linkId)) {
    throw new Error('Fiza did not return a valid preview link.');
  }

  const designSlug = segments[0];

  if (!/^outfit_[a-z0-9_]+$/i.test(designSlug)) {
    throw new Error('Fiza did not return a valid preview link.');
  }

  return new URL('/' + designSlug + '/' + linkId, frontendUrl.origin).href;
}
