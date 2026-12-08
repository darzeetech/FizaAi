import { fireEvent, render, screen } from '@testing-library/react';

import FizaHeaderCartButton from './FizaHeaderCartButton';

const mockOpenCart = jest.fn();
let mockItemCount = 0;

jest.mock('./FizaCartContext', () => ({
  useFizaCart: () => ({ itemCount: mockItemCount, openCart: mockOpenCart }),
}));

describe('FizaHeaderCartButton', () => {
  beforeEach(() => {
    mockOpenCart.mockClear();
    mockItemCount = 0;
  });

  it('renders a visible mobile bag even when the cart is empty', () => {
    render(<FizaHeaderCartButton compact />);

    const button = screen.getByRole('button', { name: 'Open Fiza cart with 0 items' });

    expect(button).toHaveAttribute('data-fiza-header-cart', 'mobile');
    expect(button).toHaveClass('min-w-[36px]');
    expect(button).toHaveTextContent('0');
    fireEvent.click(button);
    expect(mockOpenCart).toHaveBeenCalledTimes(1);
  });

  it('shows the current item count in the compact badge', () => {
    mockItemCount = 3;
    render(<FizaHeaderCartButton compact />);

    expect(screen.getByRole('button', { name: 'Open Fiza cart with 3 items' })).toHaveTextContent(
      '3'
    );
  });

  it('preserves the desktop cart action', () => {
    mockItemCount = 2;
    render(<FizaHeaderCartButton />);

    const button = screen.getByRole('button', { name: 'Open Fiza cart with 2 items' });
    expect(button).toHaveAttribute('data-fiza-header-cart', 'desktop');
    fireEvent.click(button);
    expect(mockOpenCart).toHaveBeenCalledTimes(1);
  });
});
