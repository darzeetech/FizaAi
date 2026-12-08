import { fireEvent, render, screen } from '@testing-library/react';

import StudioDiscoveryInspiration from './StudioDiscoveryInspiration';

describe('Imagination-first real business discovery', () => {
  it('uses inspiration cards to preset the actual service search instead of navigating to mock content', () => {
    const onChoose = jest.fn();
    render(<StudioDiscoveryInspiration onChoose={onChoose} onCreateFreely={jest.fn()} />);

    expect(screen.getByRole('heading', { name: /Imagine anything.*Make it real/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Explore furniture' }));
    expect(onChoose).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'Furniture',
        idea: 'Custom furniture',
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Explore hairstyles' }));
    expect(onChoose).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'all',
        idea: 'Custom hairstyle',
      })
    );
  });

  it('preserves the existing Create freely navigation and open-ended custom search', () => {
    const onChoose = jest.fn();
    const onCreateFreely = jest.fn();
    render(<StudioDiscoveryInspiration onChoose={onChoose} onCreateFreely={onCreateFreely} />);

    fireEvent.click(screen.getByRole('button', { name: /Create freely instead/i }));
    expect(onCreateFreely).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Describe anything custom/i }));
    expect(onChoose).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'all',
        idea: '',
      })
    );
  });

  it('highlights the active inspiration without preventing the user from editing', () => {
    render(
      <StudioDiscoveryInspiration
        selectedId="furniture"
        onChoose={jest.fn()}
        onCreateFreely={jest.fn()}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Explore furniture' }).getAttribute('aria-pressed')
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Explore outfits' }).getAttribute('aria-pressed')
    ).toBe('false');
  });
});
