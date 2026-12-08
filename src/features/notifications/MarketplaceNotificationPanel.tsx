import { useEffect, useState } from 'react';
import { loadReviewRewardOpportunities } from '../commerce/orders/reviewOpportunities';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';
import { FaSyncAlt } from 'react-icons/fa';

import { useMarketplaceInbox } from './MarketplaceInboxContext';
import type { MarketplaceInboxEntry } from './MarketplaceInboxContext';

/** docs/fiza-marketplace-notification-preview-v1.md
 * Approval click-through uses the existing approval panel; order click-through
 * reuses authenticated Fiza My Orders.
 */
export default function MarketplaceNotificationPanel({
  onOpen,
}: {
  onOpen: (entry: MarketplaceInboxEntry) => Promise<boolean>;
}) {
  const { entries, loading, error, muted, setMuted, unlockAudio, refresh, markRead } =
    useMarketplaceInbox();
  const [opening, setOpening] = useState<number | null>(null);
  const [openError, setOpenError] = useState('');

  // docs/fiza-earned-coin-wallet-v1.md: decorate only the EXISTING deduplicated
  // Delivered notification, and only when the verified ledger confirms rewards.
  const [earnableOrders, setEarnableOrders] = useState<Record<number, number>>({});
  const deliveryKey = entries
    .filter((entry) => entry.orderId && entry.eventType.endsWith('_ITEM_DELIVERED'))
    .map((entry) => `${entry.id}:${entry.orderId}`)
    .sort()
    .join(',');

  useEffect(() => {
    let cancelled = false;
    setEarnableOrders({});

    if (!deliveryKey) {
      return () => {
        cancelled = true;
      };
    }
    const owner = readFizaCheckoutOwner();

    if (!owner?.startsWith('verified:')) {
      return () => {
        cancelled = true;
      };
    }

    void loadReviewRewardOpportunities()
      .then((opportunities) => {
        if (cancelled || readFizaCheckoutOwner() !== owner || !opportunities) {
          return;
        }
        const available: Record<number, number> = {};
        for (const item of opportunities.items) {
          available[item.order_id] = (available[item.order_id] || 0) + item.remaining_coins;
        }
        setEarnableOrders(available);
      })
      .catch(() => {
        // The delivered event remains visible without any unsupported reward copy.
      });

    return () => {
      cancelled = true;
    };
  }, [deliveryKey]);

  const open = async (entry: MarketplaceInboxEntry) => {
    if (opening !== null) {
      return;
    }
    setOpenError('');
    setOpening(entry.id);

    try {
      // docs/fiza-notification-direct-approval-destination-qa-v1.md:
      // Both explicit orders and CHECKED_OUT approval notifications can navigate
      // immediately. Acknowledge the click before leaving this browser page.
      if (!entry.readAt) {
        await markRead(entry.id);
      }

      const opened = await onOpen(entry);

      if (!opened) {
        setOpenError('Could not open this update. Try Design history or Fiza AI My Orders.');
      }
    } catch {
      setOpenError('Could not open this notification. Please try again.');
    } finally {
      setOpening(null);
    }
  };

  return (
    <section aria-label="All marketplace notifications" className="mt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[#817486]">Updates from all your Fiza AI businesses</p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label={muted ? 'Enable notification sound' : 'Mute notification sound'}
            onClick={() => {
              if (muted) {
                setMuted(false);
                // Sound is unlocked on this click under browser autoplay rules.
                unlockAudio();
              } else {
                setMuted(true);
              }
            }}
            className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#5F3055]"
          >
            {muted ? 'Sound off' : 'Sound on'}
          </button>
          <button
            type="button"
            aria-label="Refresh all notifications"
            onClick={() => void refresh(true)}
            disabled={loading}
            className="rounded-lg p-2 text-[#5F3055] disabled:opacity-50"
          >
            <FaSyncAlt aria-hidden="true" />
          </button>
        </div>
      </div>
      {loading && (
        <p role="status" className="mt-2 text-xs">
          Loading notifications…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {error}
        </p>
      )}
      {openError && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {openError}
        </p>
      )}
      {!loading && !error && entries.length === 0 && (
        <p className="mt-2 text-xs text-[#796C80]">No notifications yet.</p>
      )}
      <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={`rounded-xl border p-3 text-left ${
              entry.readAt ? 'border-[#F0E8F1]' : 'border-[#C7A9C6] bg-[#FAF5FA]'
            }`}
          >
            <button
              type="button"
              onClick={() => void open(entry)}
              disabled={opening !== null || (!entry.approvalId && !entry.orderId)}
              aria-label={`Open ${entry.title}`}
              className="block w-full text-left disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span className="block text-xs font-bold text-[#49324D]">{entry.title}</span>
              <span className="mt-1 block text-xs text-[#74647A]">{entry.body}</span>
              {entry.orderId &&
                entry.eventType.endsWith('_ITEM_DELIVERED') &&
                earnableOrders[entry.orderId] > 0 && (
                  <span className="mt-2 block text-xs font-bold text-[#5F3055]">
                    ✨ Eligible delivered items can earn up to +{earnableOrders[entry.orderId]}{' '}
                    Coins with approved review media.
                  </span>
                )}
              {entry.orderId && (
                <span className="mt-1 block text-[11px] font-semibold text-[#5F3055]">
                  Order reference #{entry.orderId}
                </span>
              )}
              {(entry.approvalId || entry.orderId) && (
                <span className="mt-2 block text-[11px] font-semibold text-[#5F3055]">
                  {opening === entry.id
                    ? 'Opening…'
                    : entry.approvalId
                      ? 'View proposal →'
                      : earnableOrders[entry.orderId || 0] > 0
                        ? 'View eligible items →'
                        : 'View order →'}
                </span>
              )}
            </button>
            {!entry.readAt && (
              <button
                type="button"
                className="mt-2 text-[11px] font-semibold text-[#5F3055] underline"
                onClick={() => void markRead(entry.id)}
              >
                Mark as read
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
