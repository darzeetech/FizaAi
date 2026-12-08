import type { ConsumerAddress } from './api';

const str = (value?: string | null) => String(value || '').trim();

const norm = (value?: string | null) =>
  str(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Display-only cleanup: don't mutate checkout-address IDs or geocode/guess
 * postal codes. Omit repeated city/state/postcode if they already appear in
 * the merchant's freeform address line.
 */
export function addressDisplayLines(address: ConsumerAddress): string[] {
  const line1 = str(address.line1);
  const line2 = str(address.line2);
  const lines = [line1, line2].filter(Boolean);
  const raw = norm([line1, line2].join(' '));
  const parts = [address.city, address.state, address.pincode].map(str).filter(Boolean);
  const location = parts.filter((part) => !raw.includes(norm(part))).join(', ');

  if (location) {
    lines.push(location);
  }
  const country = str(address.country);

  if (country && !raw.includes(norm(country))) {
    lines.push(country);
  }

  return lines;
}

/**
 * Collapse exact display duplicates only WITHIN a boutique and the same
 * recipient. Never combine different saved customer IDs across businesses.
 * Keep customer-editable checkout address above a historic POS-only address.
 */
export function uniqueDisplayAddresses(addresses: ConsumerAddress[]): ConsumerAddress[] {
  const selected = new Map<string, ConsumerAddress>();
  for (const address of addresses) {
    const key = [
      address.business?.boutique_id ?? address.business?.username ?? '',
      norm(address.contact_name),
      norm(address.line1),
      norm(address.line2),
      norm(address.city),
      norm(address.state),
      norm(address.pincode),
      norm(address.country),
    ].join('|');
    const prior = selected.get(key);

    if (
      !prior ||
      (Boolean(address.usable_for_checkout) && !prior.usable_for_checkout) ||
      (Boolean(address.is_default) &&
        !prior.is_default &&
        Boolean(address.usable_for_checkout) === Boolean(prior.usable_for_checkout))
    ) {
      selected.set(key, address);
    }
  }

  return Array.from(selected.values());
}
