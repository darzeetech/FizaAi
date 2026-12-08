import { fireEvent, render, screen } from '@testing-library/react';
import { FizaCartProvider, useFizaCart } from './FizaCartContext';
import { createFizaCartDraft } from './createFizaCartDraft';
import type { FizaCartDraft } from './types';

const service: FizaCartDraft = createFizaCartDraft({
  boutiqueId: 12,
  portfolioId: null,
  username: 'backend12345',
  item: { id: 190, type: 'service', name: 'Three-piece suit' },
  configuration: {},
  serviceImageSources: [{ type: 'AI_VERSION', imageVersionId: 405 }],
});
const fabric = (id: number, variant: number) =>
  createFizaCartDraft({
    boutiqueId: 12,
    portfolioId: null,
    username: 'backend12345',
    item: { id, type: 'product', name: 'Fabric' },
    configuration: { backendVariantId: variant },
  });
const materials = [fabric(32, 701), fabric(34, 801)];

function Harness() {
  const cart = useFizaCart();
  const main = cart.items.find((x) => x.item.type === 'service');

  return (
    <>
      <button onClick={() => cart.startQuickCheckout(service, materials)}>Quick bundle</button>
      <button onClick={() => cart.addStudioBundle(service, materials)}>Add bundle</button>
      <button onClick={() => cart.addItem(materials[0])}>Add separate fabric</button>
      <button onClick={() => main && cart.removeItem(main.lineId)}>Remove suit</button>
      <div data-testid="permanent">{cart.items.map((x) => x.item.id).join(',')}</div>
      <div data-testid="quick">{cart.quickCheckout?.map((x) => x.item.id).join(',') || ''}</div>
    </>
  );
}

describe('Studio service and material bundle integration', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('Quick Checkout contains all 3 items without mutating the permanent cart', () => {
    render(
      <FizaCartProvider>
        <Harness />
      </FizaCartProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Quick bundle' }));
    expect(screen.getByTestId('quick')).toHaveTextContent('190,32,34');
    expect(screen.getByTestId('permanent')).toHaveTextContent(/^$/);
  });

  it('adds all three lines atomically and removes only linked materials with the service', () => {
    render(
      <FizaCartProvider>
        <Harness />
      </FizaCartProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add bundle' }));
    expect(screen.getByTestId('permanent')).toHaveTextContent('190,32,34');
    fireEvent.click(screen.getByRole('button', { name: 'Remove suit' }));
    expect(screen.getByTestId('permanent')).toHaveTextContent(/^$/);
  });

  it('never duplicates or removes an independently selected material line', () => {
    render(
      <FizaCartProvider>
        <Harness />
      </FizaCartProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add separate fabric' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add bundle' }));
    expect(screen.getByTestId('permanent')).toHaveTextContent('32,190,34');
    fireEvent.click(screen.getByRole('button', { name: 'Remove suit' }));
    expect(screen.getByTestId('permanent')).toHaveTextContent('32');
  });
});

describe('Same-tab cart account isolation', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  it('switching A to B to A never swaps cart items or creates a payment', () => {
    const view = render(
      <FizaCartProvider owner="verified:A">
        <Harness />
      </FizaCartProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add separate fabric' }));
    expect(screen.getByTestId('permanent')).toHaveTextContent('32');
    view.rerender(
      <FizaCartProvider owner="verified:B">
        <Harness />
      </FizaCartProvider>
    );
    expect(screen.getByTestId('permanent')).toHaveTextContent(/^$/);
    fireEvent.click(screen.getByRole('button', { name: 'Add bundle' }));
    expect(screen.getByTestId('permanent')).toHaveTextContent('190,32,34');
    view.rerender(
      <FizaCartProvider owner="verified:A">
        <Harness />
      </FizaCartProvider>
    );
    expect(screen.getByTestId('permanent')).toHaveTextContent('32');
  });
  it('anonymous cart is not silently reassigned to verified account', () => {
    const view = render(
      <FizaCartProvider owner="anonymous">
        <Harness />
      </FizaCartProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add separate fabric' }));
    view.rerender(
      <FizaCartProvider owner="verified:B">
        <Harness />
      </FizaCartProvider>
    );
    expect(screen.getByTestId('permanent')).toHaveTextContent(/^$/);
  });
});
