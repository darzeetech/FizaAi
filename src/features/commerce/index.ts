export { commerceApiPaths } from './api/paths';
export {
  resolveCommerceBusiness,
  type CommerceBusinessResolution,
} from './business/resolveCommerceBusiness';
export { createFizaCartDraft } from './cart/createFizaCartDraft';
export {
  FizaCartProvider,
  useFizaCart,
  type FizaCartLine,
  type FizaCartViewGroup,
} from './cart/FizaCartContext';
export type {
  FizaCartChannel,
  FizaCartDraft,
  FizaCartItemRef,
  FizaCartMerchant,
} from './cart/types';
export type { CommerceCatalogItem, CommerceCatalogPage, CommerceItemType } from './catalog/types';
export type {
  CommerceConfiguration,
  ProductConfiguration,
  ServiceConfiguration,
  ServiceMeasurementConfiguration,
} from './configuration/types';
export {
  getFizaMerchantKey,
  groupFizaCartByMerchant,
} from './checkout/groupCartByMerchant';
export type {
  FizaMerchantCheckoutGroup,
  FizaMerchantCheckoutResult,
} from './checkout/types';
export type {
  FizaCustomerIdentity,
  MerchantCustomerDirectory,
  MerchantCustomerLink,
} from './identity/types';
export type {
  DarzeeMerchantOrderReference,
  FizaCheckoutGroupReference,
} from './orders/types';

export { normalizeCommerceCatalogResponse } from './catalog/normalizeCatalogResponse';
export type { CommerceItemDetail } from './item/types';
