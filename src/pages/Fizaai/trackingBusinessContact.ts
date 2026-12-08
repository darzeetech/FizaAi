/**
 * The number in this text comes from the just-verified Fiza OTP session.
 * The business contact is from the tracked Darzee invoice, not an arbitrary
 * recipient supplied by a URL query parameter.
 */
export function makeOrderLinkRequest(
  business: string,
  displayOrderNumber: string | number,
  verifiedPhone: string
): string {
  return `Hi ${business}! Please link my verified phone number ${verifiedPhone} to Darzee Order #${displayOrderNumber}. I want to view the order in Fiza AI and leave a review. Thank you!`;
}

export function businessMessagingLinks(
  rawBusinessPhone: string | null | undefined,
  message: string
): { whatsapp: string | null; sms: string | null } {
  const digits = String(rawBusinessPhone || '').replace(/\D/g, '');

  if (digits.length < 10 || digits.length > 15) {
    return { whatsapp: null, sms: null };
  }
  const encoded = encodeURIComponent(message);

  return {
    whatsapp: `https://wa.me/${digits}?text=${encoded}`,
    sms: `sms:+${digits}?body=${encoded}`,
  };
}
