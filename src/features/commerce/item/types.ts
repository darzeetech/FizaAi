import type { CommerceItemType } from '../catalog/types';

export type CommerceItemDetail = {
  id: string | number;
  backendId: string | number | null;
  type: CommerceItemType;
  name: string;
  variants?: any[];
  variantGroups?: any[];
  pieces?: any[];
  requiresMeasurements?: boolean;
  hasStitchOptions?: boolean;
  raw?: unknown;
};
