import { getValueFromLocalStorage } from '../../utils/common';

/**
 * docs/fiza-profile-onboarding-impact.md
 * Recover the verified phone from the backend-issued authentication token.
 * This is a UI hint only; the backend MUST authenticate and match phone ownership.
 * Never log or send the raw JWT or its decoded claims to developer logs.
 */
export function getVerifiedFizaPhone(): string {
  try {
    const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    if (typeof token !== 'string' || token.split('.').length !== 3) {
      return '';
    }

    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(window.atob(payload)) as Record<string, unknown>;
    const dialCode = String(claims.dial_code || '').replace(/\D/g, '');
    const localNumber = String(claims.phone_number || '').replace(/\D/g, '');

    if (!dialCode || !localNumber) {
      return '';
    }

    return `+${dialCode}${localNumber}`;
  } catch {
    return '';
  }
}

export function isSameFizaPhone(a: string, b: string): boolean {
  return Boolean(a && b) && a.replace(/\D/g, '') === b.replace(/\D/g, '');
}
