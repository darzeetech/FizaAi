import type { FizaCartDraft } from './types';

type CreateFizaCartDraftInput = {
  boutiqueId: number | null;
  portfolioId: number | null;
  username: string;
  item: {
    id: string | number;
    type: string;
    name: string;
  };
  quantity?: number;
  quantityPrecision?: number;
  configuration: unknown;
  display?: FizaCartDraft['display'];
  serviceConfig?: FizaCartDraft['serviceConfig'];
  serviceImageSources?: FizaCartDraft['serviceImageSources'];
};

/** docs/fiza-decimal-customer-checkout-20261209.md: keep numeric UI state at a valid scale. */
export function exactProductPrecision(item: Pick<FizaCartDraft, 'item' | 'quantityPrecision'>) {
  const precision = Number(item.quantityPrecision ?? 0);

  return item.item.type === 'product' && Number.isInteger(precision) && precision >= 1 && precision <= 3
    ? precision
    : 0;
}

export function validCartQuantity(
  item: Pick<FizaCartDraft, 'item' | 'quantityPrecision'>,
  quantity: number
) {
  const precision = exactProductPrecision(item);
  const scaled = quantity * 10 ** precision;

  return Number.isFinite(quantity) &&
    quantity > 0 &&
    Number.isSafeInteger(Math.round(scaled)) &&
    Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

export function createFizaCartDraft(input: CreateFizaCartDraftInput): FizaCartDraft {
  const precision = exactProductPrecision(input);
  const quantity = Number(input.quantity ?? 1);

  if (!validCartQuantity(input, quantity)) {
    throw new Error('Enter a valid quantity for this product or service.');
  }

  return {
    version: 1,
    channel: 'fiza',
    merchant: {
      boutiqueId: input.boutiqueId,
      portfolioId: input.portfolioId,
      username: input.username,
    },
    item: {
      id: input.item.id,
      type: input.item.type,
      name: input.item.name,
    },
    quantity,
    ...(precision ? { quantityPrecision: precision } : {}),
    configuration: input.configuration,
    display: input.display,
    serviceConfig: input.serviceConfig,
    serviceImageSources: input.item.type === 'service' ? input.serviceImageSources : undefined,
  };
}
