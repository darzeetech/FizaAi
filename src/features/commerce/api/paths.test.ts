import { commerceApiPaths } from './paths';

describe('shared customer-safe commerce paths', () => {
  it('scopes catalog reads by encoded business username', () => {
    expect(commerceApiPaths.customerCatalog('my business', 2, 24)).toBe(
      'public/commerce/my%20business/catalog?count_per_page=24&page_count=2'
    );
  });

  it('selects the Fiza Collective public channel without changing Storefront defaults', () => {
    expect(commerceApiPaths.customerCatalog('shop', 1, 24, 'COLLECTIVE')).toBe(
      'public/commerce/shop/catalog?count_per_page=24&page_count=1&channel=COLLECTIVE'
    );
    expect(commerceApiPaths.customerProductDetails('shop', 10, 'COLLECTIVE')).toBe(
      'public/commerce/shop/products/10?channel=COLLECTIVE'
    );
    expect(commerceApiPaths.customerServiceDetails('shop', 20, 'COLLECTIVE')).toBe(
      'public/commerce/shop/services/20?channel=COLLECTIVE'
    );
    expect(commerceApiPaths.customerServiceMeasurements('shop', 30, 'COLLECTIVE')).toBe(
      'public/commerce/shop/service-pieces/30/measurements?channel=COLLECTIVE'
    );
    expect(commerceApiPaths.customerServiceStitchOptions('shop', 30, 'COLLECTIVE')).toBe(
      'public/commerce/shop/service-pieces/30/options?channel=COLLECTIVE'
    );
  });

  it('builds the authenticated global consumer orders route', () => {
    expect(commerceApiPaths.consumerOrders(1, 75)).toBe('consumer/orders?page=1&size=75');
  });

  it('uses only the shared public customer-commerce namespace for customer item/configuration reads', () => {
    expect(commerceApiPaths.customerProductDetails('shop', 10)).toBe(
      'public/commerce/shop/products/10'
    );
    expect(commerceApiPaths.customerServiceDetails('shop', 20)).toBe(
      'public/commerce/shop/services/20'
    );
    expect(commerceApiPaths.customerServiceMeasurements('shop', 30)).toBe(
      'public/commerce/shop/service-pieces/30/measurements'
    );
    expect(commerceApiPaths.customerServiceStitchOptions('shop', 30)).toBe(
      'public/commerce/shop/service-pieces/30/options'
    );
  });
});
