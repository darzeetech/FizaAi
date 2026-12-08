import { publishedPolicySections } from './BusinessPolicies';

describe('published business policies', () => {
  it('does not render drafts or unpublished policies', () => {
    expect(publishedPolicySections({ published: false, shipping_policy: 'Private' })).toEqual([]);
  });

  it('renders only configured customer policy fields as text', () => {
    expect(
      publishedPolicySections({
        published: true,
        shipping_policy: 'Ships in two days',
        cancellation_policy: '',
        terms_and_conditions: ['Invoice term', ''],
        tax_registration_number: 'private',
      })
    ).toEqual([
      { key: 'shipping_policy', title: 'Shipping & Delivery', paragraphs: ['Ships in two days'] },
      { key: 'terms_and_conditions', title: 'Terms & Conditions', paragraphs: ['Invoice term'] },
    ]);
  });
});
