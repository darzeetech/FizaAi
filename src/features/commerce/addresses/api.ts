import { consumerHistoryGet } from '../identity/consumerHistoryRead';

export type ConsumerAddress = {
  id: number | null;
  label?: string | null;
  contact_name?: string | null;
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  source?: string | null;
  is_default?: boolean | null;
  usable_for_checkout?: boolean | null;
  business?: {
    boutique_id?: number;
    name?: string | null;
    username?: string | null;
  } | null;
};

/**
 * The authenticated API derives consumer identity from Fiza's OTP Bearer
 * token. No phone, boutique ID or customer ID is sent as a selector.
 */
export async function loadConsumerAddresses(): Promise<ConsumerAddress[]> {
  const data = await consumerHistoryGet<ConsumerAddress[]>('/consumer/addresses');

  return Array.isArray(data) ? data : [];
}
