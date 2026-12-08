import { fireEvent, render, screen } from '@testing-library/react';
import TokenPopup from '../../../pages/Fizaai/TokenPopup';
import type { ReviewRewardOpportunities } from './reviewOpportunities';

jest.mock('../../fiza-data', () => ({
  FIZA_CACHE_TTL: { coinPlans: 60000 },
  getIpRegion: jest.fn().mockResolvedValue({ currency: 'USD' }),
  requestWithCache: jest.fn().mockResolvedValue({
    status: true,
    data: [{ id: 1, coins: 5, currency: 'USD', price: 2.5, sortIndex: 1 }],
  }),
}));

const opportunities: ReviewRewardOpportunities = {
  earning_enabled: true,
  eligible_item_count: 4,
  max_earnable_coins: 35,
  max_coins_per_item: 10,
  earned_review_coins: 5,
  rewardable_coins_total: 40,
  items: [
    {
      order_id: 4112,
      item_id: 10,
      boutique_order_id: 1608,
      business_name: 'Example Boutique',
      business_username: 'example',
      item_name: 'Kurta',
      remaining_coins: 5,
      previously_awarded_coins: 5,
    },
  ],
};

describe('Fiza Earn and Buy Coins wallet', () => {
  it('defaults to Earn when real rewards exist and keeps wallet balance separate from review progress', () => {
    const onReviewOrder = jest.fn();
    const onClose = jest.fn();
    render(
      <TokenPopup
        onClose={onClose}
        balance={300}
        opportunities={opportunities}
        onReviewOrder={onReviewOrder}
      />
    );
    expect(screen.getByRole('tab', { name: 'Earn Coins' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('300 Coins')).toBeTruthy();
    expect(screen.getByText('35 Coins')).toBeTruthy();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '40');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '5');
    expect(screen.getByText('Kurta')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onReviewOrder).toHaveBeenCalledWith(4112);
  });

  it('preserves the existing Buy Coins selection tab', () => {
    render(<TokenPopup onClose={jest.fn()} opportunities={opportunities} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Buy Coins' }));
    expect(screen.getByText('Select Fiza AI coins package')).toBeTruthy();
    expect(screen.getByRole('button', { name: /buy coins/i })).toBeTruthy();
  });

  it('defaults to Buy when the verified backend reports no earning opportunities', () => {
    render(<TokenPopup onClose={jest.fn()} opportunities={null} />);
    expect(screen.getByRole('tab', { name: 'Buy Coins' })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('tab', { name: 'Earn Coins' }));
    expect(screen.getByText(/No verified review rewards are available/)).toBeTruthy();
  });
});
