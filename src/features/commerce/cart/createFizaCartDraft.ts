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
  configuration: unknown;
  display?: FizaCartDraft['display'];
  serviceConfig?: FizaCartDraft['serviceConfig'];
  serviceImageSources?: FizaCartDraft['serviceImageSources'];
};

export function createFizaCartDraft(input: CreateFizaCartDraftInput): FizaCartDraft {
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
    quantity: Math.max(1, Number(input.quantity || 1)),
    configuration: input.configuration,
    display: input.display,
    serviceConfig: input.serviceConfig,
    serviceImageSources: input.item.type === 'service' ? input.serviceImageSources : undefined,
  };
}
