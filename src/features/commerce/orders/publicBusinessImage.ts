import { commerceEnvironment } from '../api/commerceEnvironment';

/**
 * Same public business profile picture used by Darzee Storefront / Fiza.
 * Load once per unique business, not once per order. Does not send Fiza tokens,
 * private merchant headers or reveal any customer information.
 */
export async function publicBusinessPicture(username: string): Promise<string | null> {
  if (!/^[a-z0-9_.-]{2,80}$/i.test(username)) {
    return null;
  }
  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!commerceEnvironment(base)) {
    return null;
  }
  try {
    const result = await fetch(`${base}/portfolio/?username=${encodeURIComponent(username)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    if (!result.ok) {
      return null;
    }
    const profile = await result.json();
    const src = profile?.profileImageLink || profile?.profile_image_link;

    return typeof src === 'string' && /^https:\/\//.test(src) ? src : null;
  } catch {
    return null;
  }
}
