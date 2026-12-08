import { act, fireEvent, render, screen } from '@testing-library/react';
import FizaApp from './FizaApp';

const mockFizaMount = jest.fn();
const mockFizaUnmount = jest.fn();

jest.mock('./aifiza', () => {
  const React = require('react');

  return {
    __esModule: true,
    default: function MockFizaAI() {
      const [draft, setDraft] = React.useState('');

      React.useEffect(() => {
        mockFizaMount();

        return () => mockFizaUnmount();
      }, []);

      return React.createElement('input', {
        'aria-label': 'Studio draft',
        value: draft,
        onChange: (event: { target: { value: string } }) => setDraft(event.target.value),
      });
    },
  };
});

jest.mock('../../features/commerce', () => {
  const React = require('react');

  return {
    FizaCartProvider: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
  };
});

jest.mock('../../features/notifications/MarketplaceInboxContext', () => {
  const React = require('react');

  return {
    MarketplaceInboxProvider: ({ owner, children }: { owner: string; children: React.ReactNode }) =>
      React.createElement(
        'section',
        { 'data-testid': 'inbox-owner', 'data-owner': owner },
        children
      ),
  };
});

jest.mock('../../features/commerce/cart/FizaCartSurface', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('../../features/commerce/preview/previewCommerce', () => ({
  isCommercePreviewEnabled: () => false,
}));

function tokenFor(sub: string) {
  const header = window.btoa(JSON.stringify({ alg: 'none' }));
  const payload = window.btoa(
    JSON.stringify({
      sub,
      exp: Math.floor(Date.now() / 1000) + 3600,
    })
  );

  return `${header}.${payload}.test-only-signature`;
}

describe('Fiza AI auth-owner lifecycle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    mockFizaMount.mockClear();
    mockFizaUnmount.mockClear();
  });

  it('retains the active signup/Studio screen when OTP changes anonymous ownership', () => {
    render(<FizaApp />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Studio draft' }), {
      target: { value: 'in-progress-design' },
    });
    expect(screen.getByTestId('inbox-owner')).toHaveAttribute('data-owner', 'anonymous');

    window.localStorage.setItem('userToken', JSON.stringify(tokenFor('qa-account-a')));
    act(() => window.dispatchEvent(new Event('fiza:auth-changed')));

    expect(screen.getByTestId('inbox-owner')).toHaveAttribute(
      'data-owner',
      'verified:qa-account-a'
    );
    expect(screen.getByRole('textbox', { name: 'Studio draft' })).toHaveValue('in-progress-design');
    expect(mockFizaMount).toHaveBeenCalledTimes(1);
    expect(mockFizaUnmount).not.toHaveBeenCalled();
  });

  it('resets private Studio state on a verified-account switch', () => {
    window.localStorage.setItem('userToken', JSON.stringify(tokenFor('qa-account-a')));
    render(<FizaApp />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Studio draft' }), {
      target: { value: 'preserve-me' },
    });

    window.localStorage.setItem('userToken', JSON.stringify(tokenFor('qa-account-b')));
    act(() => window.dispatchEvent(new Event('fiza:auth-changed')));

    expect(screen.getByTestId('inbox-owner')).toHaveAttribute(
      'data-owner',
      'verified:qa-account-b'
    );
    expect(screen.getByRole('textbox', { name: 'Studio draft' })).toHaveValue('');
    expect(mockFizaMount).toHaveBeenCalledTimes(2);
    expect(mockFizaUnmount).toHaveBeenCalledTimes(1);
  });
});
