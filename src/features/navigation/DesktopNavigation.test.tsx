import { fireEvent, render, screen } from '@testing-library/react';

import DesktopNavigation from './DesktopNavigation';
import type { MobileNavKey } from './MobileBottomNav';

describe('Fiza desktop navigation parity', () => {
  it('exposes five sections and calls the shared navigation handler', () => {
    const navigate = jest.fn();
    const warm = jest.fn();
    const onHistory = jest.fn();
    const onNewDesign = jest.fn();

    render(
      <DesktopNavigation
        activeKey="studio"
        onNavigate={navigate}
        onWarmNavigate={warm}
        onOpenHistory={onHistory}
        onNewDesign={onNewDesign}
      />
    );

    const names: MobileNavKey[] = [
      'explore',
      'collective',
      'studio',
      'favorites',
      'profile',
    ];

    for (const name of names) {
      const button = screen.getByRole('button', {
        name: name.charAt(0).toUpperCase() + name.slice(1),
      });
      fireEvent.click(button);
      expect(navigate).toHaveBeenLastCalledWith(name);
    }

    expect(screen.getByRole('button', { name: 'Studio' })).toHaveAttribute(
      'aria-current',
      'page'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open design history' }));
    expect(onHistory).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Start a new design' }));
    expect(onNewDesign).toHaveBeenCalledTimes(1);
    expect(warm).not.toHaveBeenCalled();
  });
});
