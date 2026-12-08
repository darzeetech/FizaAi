import { getValueFromLocalStorage } from '../../../utils/common';

/** Browser namespace only; the backend validates JWT and checkout ownership. */
export function readFizaCheckoutOwner(): string | null {
  try {
    const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    if (typeof token !== 'string' || !token.trim()) {
      return null;
    }
    const parts = token.trim().split('.');

    if (parts.length !== 3) {
      return null;
    }
    const claim = JSON.parse(
      window.atob(
        parts[1]
          .replace(/-/g, '+')
          .replace(/_/g, '/')
          .padEnd(Math.ceil(parts[1].length / 4) * 4, '=')
      )
    );
    const sub = claim?.sub;

    if (
      (typeof sub !== 'string' && typeof sub !== 'number') ||
      !String(sub).trim() ||
      String(sub).length > 200 ||
      /\s/.test(String(sub))
    ) {
      return null;
    }

    if (typeof claim.exp === 'number' && claim.exp * 1000 <= Date.now()) {
      return null;
    }

    return `verified:${String(sub)}`;
  } catch {
    return null;
  }
}

/** Anonymous selections have their own temporary cart, never another user's. */
export function currentCartOwner(): string {
  return readFizaCheckoutOwner() || 'anonymous';
}
