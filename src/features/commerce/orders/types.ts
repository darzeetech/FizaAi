export type FizaCheckoutGroupReference = {
  /**
   * Fiza-side correlation id for one customer checkout attempt.
   * Several merchant orders may belong to the same Fiza checkout group.
   */
  checkoutGroupId: string;
  createdAt: string;
};

export type DarzeeMerchantOrderReference = {
  checkoutGroupId: string;
  boutiqueId: number;
  darzeeOrderId: string | number;
  customerId: number;
  paymentReference?: string;
};


export type ConsumerOrderBusiness = {
  /** Optional public shop image. Current /consumer/orders may omit it. */
  logo_url?: string | null;
  username?: string | null;
  name?: string | null;
};

export type ConsumerOrderSummary = {
  order_id: number;
  boutique_order_id?: number | null;
  order_status?: string | null;
  status_label?: string | null;
  fulfillment_status?: string | null;
  fulfillment_status_label?: string | null;
  total_items?: number | null;
  delivered_items?: number | null;
  completed_items?: number | null;
  in_transit_items?: number | null;
  order_date?: string | null;
  created_at?: string | null;
  delivery_date?: string | null;
  total_amount?: number | null;
  paid_amount?: number | null;
  pending_amount?: number | null;
  delivery_charge?: number | null;
  currency?: string | null;
  fulfilment_type?: string | null;
  /** Verified backend order provenance, distinct from fulfillment and payment method. */
  order_source?: 'FIZA_AI' | 'STOREFRONT' | 'DARZEE_POS' | null;
  business?: ConsumerOrderBusiness | null;
};

export type ConsumerOrdersResponse = {
  orders: ConsumerOrderSummary[];
  page: number;
  size: number;
  total_orders: number;
  has_more: boolean;
  businesses_count: number;
};
