import { consumerHistoryGet } from '../identity/consumerHistoryRead';
import type { ConsumerOrdersResponse } from './types';

export async function loadConsumerOrders(
  page = 0,
  size = 50,
  filters?: { search?: string; business?: string; status?: string; due_only?: boolean }
): Promise<ConsumerOrdersResponse> {
  const data = await consumerHistoryGet<Partial<ConsumerOrdersResponse>>('/consumer/orders', {
    page,
    size,
    ...filters,
  });

  return {
    orders: Array.isArray(data?.orders) ? data.orders : [],
    page: Number(data?.page || 0),
    size: Number(data?.size || size),
    total_orders: Number(data?.total_orders || 0),
    has_more: Boolean(data?.has_more),
    businesses_count: Number(data?.businesses_count || 0),
  };
}
