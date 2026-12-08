import { readFizaCheckoutOwner } from './checkoutOwner';

/** Browser convenience pointers only; provider state and authorization live in Darzee. */
export type MerchantCheckoutRecovery = {
  idempotencyKey: string;
  checkoutSessionId?: string;
  paymentCompleted?: boolean;
  razorpayPaymentId?: string;
  reminderHidden?: boolean;
  itemLineIds: string[];
  createdAt: number;
  owner?: string;
};

const PREFIX = 'fiza:merchant-checkout:v2:';
function key(username: string, owner: string) {
  return `${PREFIX}${encodeURIComponent(owner)}:${encodeURIComponent(username)}`;
}

export function createCheckoutIdempotencyKey(): string {
  if (typeof window !== 'undefined' && typeof window.crypto?.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }

  return `fiza-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function readCheckoutRecovery(username: string): MerchantCheckoutRecovery | null {
  try {
    const owner = readFizaCheckoutOwner();

    if (!owner) {
      return null;
    }
    const stored = window.sessionStorage.getItem(key(username, owner));

    if (!stored) {
      return null;
    }
    const value = JSON.parse(stored) as MerchantCheckoutRecovery;

    if (value?.owner !== owner || !value.idempotencyKey || !Array.isArray(value.itemLineIds)) {
      return null;
    }

    return value;
  } catch {
    return null;
  }
}

export function isUnstartedCheckoutRecovery(value: MerchantCheckoutRecovery): boolean {
  return !value.checkoutSessionId && !value.paymentCompleted && !value.razorpayPaymentId;
}

export function saveCheckoutRecovery(username: string, recovery: MerchantCheckoutRecovery) {
  const owner = readFizaCheckoutOwner();

  if (!owner) {
    throw new Error('Verify your Fiza account before saving a payment checkout.');
  }

  if (recovery.owner && recovery.owner !== owner) {
    throw new Error(
      'The signed-in Fiza account changed. Reopen checkout for the current customer.'
    );
  }
  window.sessionStorage.setItem(key(username, owner), JSON.stringify({ ...recovery, owner }));
}

export function clearCheckoutRecovery(username: string) {
  const owner = readFizaCheckoutOwner();

  if (!owner) {
    return;
  }
  window.sessionStorage.removeItem(key(username, owner));
}

export function setCheckoutRecoveryReminderHidden(username: string, hidden: boolean): boolean {
  const old = readCheckoutRecovery(username);

  if (!old?.checkoutSessionId) {
    return false;
  }
  saveCheckoutRecovery(username, { ...old, reminderHidden: hidden });

  return true;
}

export function listCheckoutRecoveries(): Array<{
  username: string;
  recovery: MerchantCheckoutRecovery;
}> {
  try {
    const owner = readFizaCheckoutOwner();

    if (!owner) {
      return [];
    }
    const prefix = `${PREFIX}${encodeURIComponent(owner)}:`;

    return Object.keys(window.sessionStorage)
      .filter((k) => k.startsWith(prefix))
      .flatMap((k) => {
        try {
          const username = decodeURIComponent(k.slice(prefix.length));
          const recovery = readCheckoutRecovery(username);

          return recovery && username ? [{ username, recovery }] : [];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}
// v1 merchant-only keys remain quarantined in sessionStorage; never claim ownership.

/**
 * Recover old merchant-only v1 pointers ONLY after the authenticated Darzee
 * status endpoint confirms the current verified user owns this session.
 * Never display unverified legacy entries to another customer.
 */
export async function migrateVerifiedLegacyRecoveries(
  verifyOwner: (username: string, sessionId: string) => Promise<{ checkout_session_id?: string }>
): Promise<number> {
  const originalOwner = readFizaCheckoutOwner();

  if (!originalOwner) {
    return 0;
  }
  let migrated = 0;
  for (const storageKey of Object.keys(window.sessionStorage).filter((k) =>
    k.startsWith('fiza:merchant-checkout:v1:')
  )) {
    if (readFizaCheckoutOwner() !== originalOwner) {
      break;
    }
    try {
      const username = decodeURIComponent(storageKey.slice('fiza:merchant-checkout:v1:'.length));
      const old = JSON.parse(
        window.sessionStorage.getItem(storageKey) || '{}'
      ) as MerchantCheckoutRecovery;

      if (
        !username ||
        !old?.checkoutSessionId ||
        !old.idempotencyKey ||
        !Array.isArray(old.itemLineIds)
      ) {
        continue;
      }
      const status = await verifyOwner(username, old.checkoutSessionId);

      if (readFizaCheckoutOwner() !== originalOwner) {
        break;
      }

      if (status.checkout_session_id !== old.checkoutSessionId) {
        continue;
      }

      if (!readCheckoutRecovery(username)) {
        saveCheckoutRecovery(username, { ...old, owner: originalOwner });
      }

      // Remove only after the backend has established ownership and a v2
      // recovery record exists. Never discard an unverified payment reference.
      if (readCheckoutRecovery(username)?.checkoutSessionId) {
        window.sessionStorage.removeItem(storageKey);
        migrated++;
      }
    } catch {
      // Backend 401/403/404, identity conflict, network error: fail closed.
    }
  }

  return migrated;
}
