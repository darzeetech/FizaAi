import { catalogItemDescription } from './itemDescription';

describe('public Darzee catalog descriptions', () => {
  it('reads existing product and service copy', () => {
    expect(catalogItemDescription({ description: 'Pure cotton' })).toBe('Pure cotton');
    expect(catalogItemDescription({ service_description: 'Made to order' })).toBe('Made to order');
  });
  it('never fabricates a description from a missing or nested field', () => {
    expect(catalogItemDescription({ description: { private: true } })).toBe('');
    expect(catalogItemDescription({})).toBe('');
  });
});
