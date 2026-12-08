export type CommerceItemType = 'product' | 'service';

export type CommerceCatalogItem = {
  id: string | number;
  type: CommerceItemType;
  name: string;
  price?: number | null;
  currency?: string;
  imageUrl?: string;
  images?: string[];
  category?: string;
  backendId?: string | number | null;
  raw?: unknown;
};

export type CommerceCatalogPage = {
  items: CommerceCatalogItem[];
  page: number;
  pageSize: number;
  hasMore?: boolean;
};
