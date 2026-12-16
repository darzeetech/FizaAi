import { commerceApiPaths } from '../api/paths';
import { getPublicCommerce } from '../api/publicCommerceRead';

/** docs/fiza-direct-item-navigation-v1.md: both public reads must succeed before opening. */
export function readCollectiveItemSources<T>(
  username: string,
  itemId: number | string,
  kind: 'product' | 'service',
  readProfile: (username: string) => Promise<T>
) {
  const path =
    kind === 'product'
      ? commerceApiPaths.customerProductDetails(username, itemId, 'COLLECTIVE')
      : commerceApiPaths.customerServiceDetails(username, itemId, 'COLLECTIVE');

  return Promise.all([readProfile(username), getPublicCommerce(path)]);
}
