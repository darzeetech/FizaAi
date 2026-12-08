import parsePhoneNumberFromString from 'libphonenumber-js';

/**
 * Invoice responses concatenate country_code and phone_number. If the latter
 * is blank, the string can be merely "+91". Never treat this as an identity.
 * Only a valid, formatted customer number may prefill OTP/auto-link.
 */
export function trackingCustomerE164(raw?: string | null): string | null {
  if (!raw || !raw.trim()) {
    return null;
  }
  const text = raw.trim();
  const digits = text.replace(/\D/g, '');
  const candidate = text.startsWith('+') ? text : digits.length > 10 ? '+' + digits : text;
  try {
    const number = parsePhoneNumberFromString(candidate, 'IN');

    return number?.isValid() ? number.number : null;
  } catch {
    return null;
  }
}
