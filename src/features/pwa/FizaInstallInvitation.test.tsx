import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

process.env.REACT_APP_PWA_INSTALL_PROMPT_ENABLED = 'true';

// Load the build flag before the module initializes.
const FizaInstallInvitation = require('./FizaInstallInvitation').default;

beforeEach(() => {
  window.localStorage.clear();

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(() => ({ matches: false })),
  });
});

test('shows immediately on eligible homepage without clicks or timers', () => {
  render(<FizaInstallInvitation pathname="/" />);

  expect(screen.getByLabelText('Install Fiza AI')).toBeInTheDocument();
  expect(screen.getByText('Keep Fiza AI on your Home Screen')).toBeInTheDocument();
});

test('not now dismisses for seven days on reload', () => {
  const { unmount } = render(<FizaInstallInvitation pathname="/" />);

  fireEvent.click(screen.getByText('Not now'));

  const until = Number(localStorage.getItem('fiza:pwa-install-dismissed-until'));

  expect(until - Date.now()).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
  expect(until - Date.now()).toBeLessThanOrEqual(7 * 24 * 60 * 60 * 1000);
  unmount();

  render(<FizaInstallInvitation pathname="/" />);

  expect(screen.queryByLabelText('Install Fiza AI')).not.toBeInTheDocument();
});

test('does not appear on checkout and hides after route change', () => {
  const { rerender } = render(<FizaInstallInvitation pathname="/" />);

  expect(screen.getByLabelText('Install Fiza AI')).toBeInTheDocument();

  rerender(<FizaInstallInvitation pathname="/checkout" />);

  expect(screen.queryByLabelText('Install Fiza AI')).not.toBeInTheDocument();
});

test('installed app does not show the invitation', () => {
  (window.matchMedia as jest.Mock).mockReturnValue({ matches: true });

  render(<FizaInstallInvitation pathname="/" />);

  expect(screen.queryByLabelText('Install Fiza AI')).not.toBeInTheDocument();
});

test('without native prompt, install action explains how to install', () => {
  render(<FizaInstallInvitation pathname="/" />);

  fireEvent.click(screen.getByText('How to install Fiza AI'));

  expect(screen.getByRole('status')).toHaveTextContent('browser menu');
});
