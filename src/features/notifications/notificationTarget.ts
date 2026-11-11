import { api } from '../../utils/apiRequest';
import { resolveCommerceBusiness } from '../commerce/business/resolveCommerceBusiness';

type Candidate = { userName: string; tailorName?: string };
export type NotificationTarget = { username: string; name: string };
const cache = new Map<number, NotificationTarget>();

/** docs/fiza-marketplace-notification-preview-v1.md
 * A notification only carries boutiqueId. Discover published portfolio usernames
 * and VERIFY the boutique ID using the existing public commerce-detail endpoint.
 * Never guess a merchant by list index or use a different merchant's approval.
 * Unpublished businesses need an eventual authenticated backend destination API.
 */
export async function resolveNotificationTarget(
  boutiqueId: number,
  known: Candidate[] = []
): Promise<NotificationTarget | null> {
  if (!Number.isSafeInteger(boutiqueId) || boutiqueId <= 0) {
    return null;
  }

  const cached = cache.get(boutiqueId);
  if (cached) {
    return cached;
  }

  const candidates = new Map<string, Candidate>();
  known.forEach((item) => {
    if (item.userName) {
      candidates.set(item.userName, item);
    }
  });

  // Browsable merchant directory; bounded pages for safety and load control.
  for (let page = 0; page < 5 && candidates.size < 150; page += 1) {
    const response = await api.getRequest(`portfolio/fetch-all?pageNo=${page}&pageSize=40`);
    const content = response?.data?.content;
    if (!response?.status || !Array.isArray(content)) {
      break;
    }

    content.forEach((item: Candidate) => {
      if (item.userName && candidates.size < 150) {
        candidates.set(item.userName, item);
      }
    });
    if (response.data.lastPage || response.data.isLastPage || content.length === 0) {
      break;
    }
  }

  const all = Array.from(candidates.values());
  // Limit concurrent detail lookups; fail closed rather than open a wrong proposal.
  for (let index = 0; index < all.length; index += 5) {
    const matches = await Promise.all(
      all.slice(index, index + 5).map(async (item) => {
        try {
          const response = await api.getRequest(
            `portfolio/fetch-by-username?username=${encodeURIComponent(item.userName)}`
          );
          if (!response?.status) {
            return null;
          }

          const business = resolveCommerceBusiness(response.data, item.userName);
          return business.boutiqueId === boutiqueId
            ? { username: item.userName, name: item.tailorName || item.userName }
            : null;
        } catch {
          return null;
        }
      })
    );

    const found = matches.find((item) => item !== null);
    if (found) {
      cache.set(boutiqueId, found);
      return found;
    }
  }

  return null;
}
