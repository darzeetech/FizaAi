import type { FizaCartDraft } from '../cart/types';

export type FizaMerchantCheckoutGroup = {
  key: string;
  boutiqueId: number | null;
  portfolioId: number | null;
  username: string;
  items: FizaCartDraft[];
  checkoutReady: boolean;
};

export type FizaMerchantCheckoutResult = {
  key: string;
  boutiqueId: number;
  status: 'pending' | 'processing' | 'placed' | 'failed';
  darzeeOrderId?: string | number;
  error?: string;
};
