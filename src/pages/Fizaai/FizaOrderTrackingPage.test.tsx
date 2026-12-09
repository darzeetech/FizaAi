import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import FizaOrderTrackingPage from './FizaOrderTrackingPage';

const invoiceSummaryItem = {
  id: 77,
  outfit_alias: 'Custom Shirt',
  quantity: 1,
  outfit_type_image_link: 'https://example.com/shirt.png',
  item_price_including_taxes: 120,
  price_breakup: [
    {
      component: 'Stitching',
      breakup_type: 'BASE_PRICE',
      value: 100,
      component_quantity: 1,
      currency: 'USD',
    },
    {
      component: 'Collar',
      breakup_type: 'OPTIONS',
      value: 10,
      component_quantity: 1,
      currency: 'USD',
    },
    {
      component: 'Tax',
      breakup_type: 'TAX',
      value: 10,
      component_quantity: 1,
      currency: 'USD',
    },
  ],
};

const invoiceResponse = {
  invoice: {
    boutique_name: 'Diamond Boutique',
    customer_name: 'A Customer',
    boutique_contact: '+1 555 0100',
    order_summary: {
      order_id: 9001,
      boutique_order_id: 321,
      invoice_no: 'INV-321',
      total_order_amount: 120,
      total_amount_after_taxes: 120,
      order_advance_recieved: 20,
      balance_due: 100,
      currency: 'USD',
      order_item_summary_list: [invoiceSummaryItem],
    },
  },
};

const fullOrderResponse = {
  ...invoiceResponse,
  order_item_details_list: [
    {
      id: 77,
      outfit_alias: 'Custom Shirt',
      outfit_type_image_link: 'https://example.com/shirt.png',
      status: 'Under Stitching',
      status_ordinal: 6,
      order_type: 'Stitching',
      item_price_including_taxes: 120,
      price_breakup_summary_list: invoiceSummaryItem.price_breakup,
      measurement_details: {
        inner_measurement_details: [
          {
            atomic_outfit_id: 11,
            atomic_outfit_display_name: 'Top',
            outfit_image_link: 'https://example.com/top-measurements.png',
            measurement_details_list: [
              {
                title: 'Chest',
                value: '40',
                image_link: 'https://example.com/chest.png',
              },
              {
                title: 'Length',
                value: '29',
                image_link: 'https://example.com/length.png',
              },
            ],
          },
        ],
      },
      new_stitch_options_state: [
        {
          atomic_outfit_id: 11,
          atomic_outfit: { name: 'Top' },
          single_select: [
            {
              origin_id: 1,
              label: 'Collar',
              values: ['Spread'],
              image_urls: {
                Spread: {
                  image_url: 'https://example.com/spread-collar.png',
                },
              },
            },
          ],
          multi_select: [],
          input_number: [],
          multi_line_text: [],
        },
      ],
    },
  ],
};

const renderPage = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/order_tracking/:trackingId" element={<FizaOrderTrackingPage />} />
      </Routes>
    </MemoryRouter>
  );

const mockFetchJson = (data: any) => {
  (globalThis.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    statusText: 'OK',
    json: async () => data,
  });
};

describe('Fiza customer order tracking', () => {
  const originalBaseUrl = process.env.REACT_APP_BASE_API_URL;

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env.REACT_APP_BASE_API_URL;
    } else {
      process.env.REACT_APP_BASE_API_URL = originalBaseUrl;
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = jest.fn() as jest.Mock;
  });

  test.each([false, true])('uses valid tracking URLs (trailing slash: %s)', async (slash) => {
    const origin = 'https://backend.stage.darzeeapp.com';
    process.env.REACT_APP_BASE_API_URL = slash ? origin + '/' : origin;
    mockFetchJson(fullOrderResponse);

    renderPage('/order_tracking/tracking-123?is_invoice=false');

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://backend.stage.darzeeapp.com/tracking/track/tracking-123/review-eligibility',
        expect.any(Object)
      );
      expect(globalThis.fetch).toHaveBeenCalledWith(
        'https://backend.stage.darzeeapp.com/tracking/track/tracking-123?is_invoice=false',
        expect.any(Object)
      );
    });

    expect(await screen.findByText('Custom Shirt')).toBeInTheDocument();
  });

  test('invoice item opens financial breakdown only', async () => {
    mockFetchJson(invoiceResponse);

    renderPage('/order_tracking/tracking-123?is_invoice=true');

    expect(await screen.findByText('Diamond Boutique')).toBeInTheDocument();
    expect(await screen.findByText('Custom Shirt')).toBeInTheDocument();

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('tracking/track/tracking-123?is_invoice=true'),
        expect.any(Object)
      );
    });

    fireEvent.click(screen.getByText('Custom Shirt'));

    expect(await screen.findAllByText('Invoice item breakdown')).not.toHaveLength(0);
    expect(screen.getByText('Stitching')).toBeInTheDocument();
    expect(screen.getByText('Collar')).toBeInTheDocument();
    expect(screen.queryByText('Piece details')).not.toBeInTheDocument();
    expect(screen.queryByText('Measurements')).not.toBeInTheDocument();
  });

  test('full customer order groups measurements and options under the same piece', async () => {
    mockFetchJson(fullOrderResponse);

    renderPage('/order_tracking/tracking-123');

    expect(await screen.findByText('Custom Shirt')).toBeInTheDocument();

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('tracking/track/tracking-123?is_invoice=false'),
        expect.any(Object)
      );
    });

    fireEvent.click(screen.getByText('Custom Shirt'));

    expect(await screen.findByText('Piece details')).toBeInTheDocument();
    expect(screen.getByText('Top')).toBeInTheDocument();
    expect(screen.getByText('Measurements')).toBeInTheDocument();
    expect(screen.getByText('Chest')).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('Options')).toBeInTheDocument();
    // Collar is shown in both financial breakdown and piece options.
    expect(screen.getAllByText('Collar')).toHaveLength(2);
    expect(screen.getAllByText('Spread').length).toBeGreaterThan(0);
  });
});
