import { useCallback, useEffect, useRef, useState } from 'react';
import { FaSyncAlt } from 'react-icons/fa';

import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';

/**
 * docs/fiza-marketplace-notification-preview-v1.md
 * Customer-scoped in-app notifications; does not send messages or modify checkout.
 * Account boundaries are enforced again by the backend's verified JWT.
 */
export type MarketplaceInboxEntry = {
  id: number;
  eventType: string;
  boutiqueId: number;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
};

export default function MarketplaceNotificationPanel({ owner }: { owner: string }) {
  const [entries, setEntries] = useState<MarketplaceInboxEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const version = useRef(0);

  const refresh = useCallback(async () => {
    if (readFizaCheckoutOwner() !== owner) return;

    const current = ++version.current;
    setLoading(true);
    setError('');

    try {
      const response = await api.getRequest('customer/marketplace-notifications?page=0&size=20');

      if (current !== version.current || readFizaCheckoutOwner() !== owner) return;

      if (response?.status && Array.isArray(response.data)) {
        setEntries(response.data);
      } else {
        setEntries([]);
        setError('Could not load notifications. Try again.');
      }
    } catch {
      if (current === version.current && readFizaCheckoutOwner() === owner) {
        setError('Could not load notifications. Try again.');
      }
    } finally {
      if (current === version.current) setLoading(false);
    }
  }, [owner]);

  useEffect(() => {
    void refresh();

    return () => {
      version.current += 1;
    };
  }, [refresh]);

  const acknowledge = async (id: number) => {
    if (readFizaCheckoutOwner() !== owner) return;

    const current = version.current;

    try {
      const response = await api.postRequest(`customer/marketplace-notifications/${id}/read`);

      if (current !== version.current || readFizaCheckoutOwner() !== owner) return;

      if (response?.status && response.data === true) {
        setEntries((previous) =>
          previous.map((item) =>
            item.id === id ? { ...item, readAt: new Date().toISOString() } : item
          )
        );
      } else {
        setError('Could not mark notification as read.');
      }
    } catch {
      if (current === version.current) setError('Could not mark notification as read.');
    }
  };

  return (
    <section aria-label="All marketplace notifications" className="mt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-[#817486]">Updates from all your Fiza AI businesses</p>
        <button
          type="button"
          aria-label="Refresh all notifications"
          onClick={() => void refresh()}
          disabled={loading}
          className="rounded-lg p-2 text-[#5F3055] disabled:opacity-50"
        >
          <FaSyncAlt aria-hidden="true" />
        </button>
      </div>
      {loading && <p role="status" className="mt-2 text-xs">Loading notifications…</p>}
      {error && <p role="alert" className="mt-2 text-xs text-rose-700">{error}</p>}
      {!loading && !error && entries.length === 0 && (
        <p className="mt-2 text-xs text-[#796C80]">No notifications yet.</p>
      )}
      <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className={`rounded-xl border p-3 text-left ${
              entry.readAt ? 'border-[#F0E8F1]' : 'border-[#C7A9C6] bg-[#FAF5FA]'
            }`}
          >
            <p className="text-xs font-bold text-[#49324D]">{entry.title}</p>
            <p className="mt-1 text-xs text-[#74647A]">{entry.body}</p>
            {!entry.readAt && (
              <button
                type="button"
                className="mt-2 text-[11px] font-semibold text-[#5F3055] underline"
                onClick={() => void acknowledge(entry.id)}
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
