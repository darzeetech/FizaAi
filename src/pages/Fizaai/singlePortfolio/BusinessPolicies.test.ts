import { createElement } from 'react';
import { render, screen, waitFor } from '@testing-library/react';

import { api } from '../../../utils/apiRequest';

import BusinessPolicies, { publishedPolicySections } from './BusinessPolicies';

jest.mock('../../../utils/apiRequest', () => ({
  api: { getRequest: jest.fn() },
}));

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

describe('published policy visibility without a feature flag', () => {
  const getRequest = api.getRequest as jest.Mock;

  afterEach(() => {
    getRequest.mockReset();
  });

  it('reads current published policies even when the retired flag is false', async () => {
    const previous = process.env.REACT_APP_SHARED_BUSINESS_POLICIES_ENABLED;

    process.env.REACT_APP_SHARED_BUSINESS_POLICIES_ENABLED = 'false';
    getRequest.mockResolvedValue({
      status: true,
      data: { published: true, shipping_policy: 'Merchant shipping terms' },
    });

    try {
      render(createElement(BusinessPolicies, { username: 'merchant one' }));
      await waitFor(() => expect(screen.getByText('Merchant shipping terms')).toBeTruthy());
      expect(getRequest).toHaveBeenCalledWith('public/commerce/merchant%20one/policies');
    } finally {
      if (previous === undefined) {
        delete process.env.REACT_APP_SHARED_BUSINESS_POLICIES_ENABLED;
      } else {
        process.env.REACT_APP_SHARED_BUSINESS_POLICIES_ENABLED = previous;
      }
    }
  });

  it('clears a previous merchant snapshot when switching to an unpublished merchant', async () => {
    getRequest.mockResolvedValueOnce({
      status: true,
      data: { published: true, shipping_policy: 'First merchant policy' },
    });
    getRequest.mockResolvedValueOnce({
      status: true,
      data: { published: false, shipping_policy: 'Private draft' },
    });

    const view = render(createElement(BusinessPolicies, { username: 'first' }));

    await waitFor(() => expect(screen.getByText('First merchant policy')).toBeTruthy());
    view.rerender(createElement(BusinessPolicies, { username: 'second' }));
    expect(screen.queryByText('First merchant policy')).toBeNull();
    await waitFor(() => expect(getRequest).toHaveBeenCalledWith('public/commerce/second/policies'));
    expect(screen.queryByText('Private draft')).toBeNull();
  });
});
