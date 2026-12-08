import { useCallback, useEffect, useRef, useState } from 'react';

import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';
import type { CustomerAiApproval } from '../commerce/aiApprovals/customerAiApprovalApi';

export type GlobalDesignHistoryEntry = {
  boutiqueId: number;
  businessUsername: string | null;
  businessName: string;
  approval: CustomerAiApproval;
};

type Page = {
  content: GlobalDesignHistoryEntry[];
  totalPages: number;
  number: number;
  last?: boolean;
};

/** docs/fiza-marketplace-notification-preview-v1.md
 * Paginated historical approval requests across all businesses.
 * Unlike notifications, history includes requests predating inbox activation.
 */
export default function FizaGlobalDesignHistory({
  owner,
  onOpen,
}: {
  owner: string;
  onOpen: (entry: GlobalDesignHistoryEntry) => void;
}) {
  const [items, setItems] = useState<GlobalDesignHistoryEntry[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const busy = useRef(false);

  const load = useCallback(
    async (pageNumber: number) => {
      if (!owner.startsWith('verified:') || readFizaCheckoutOwner() !== owner || busy.current) {
        return;
      }
      const request = generation.current;
      busy.current = true;
      setLoading(true);
      setError('');

      try {
        const response = await api.getRequest(
          `customer/marketplace-design-history?page=${pageNumber}&size=20`
        );

        if (request !== generation.current || readFizaCheckoutOwner() !== owner) {
          return;
        }

        if (!response?.status || !Array.isArray(response.data?.content)) {
          setError('Could not load design history. Try again.');

          return;
        }

        const next = response.data as Page;
        setItems((previous) =>
          pageNumber === 0
            ? next.content
            : [
                ...previous,
                ...next.content.filter(
                  (item) => !previous.some((existing) => existing.approval.id === item.approval.id)
                ),
              ]
        );
        setPage(pageNumber);
        setTotalPages(Math.max(1, Number(next.totalPages) || 1));
      } catch {
        if (request === generation.current) {
          setError('Could not load design history. Try again.');
        }
      } finally {
        if (request === generation.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [owner]
  );

  useEffect(() => {
    generation.current += 1;
    busy.current = false;
    setItems([]);
    setPage(0);
    setTotalPages(1);
    void load(0);

    return () => {
      generation.current += 1;
    };
  }, [load]);

  return (
    <section className="mt-3" aria-label="Design history across businesses">
      <p className="text-[11px] text-[#817486]">
        All previous design requests across businesses · newest first
      </p>
      {loading && (
        <p role="status" className="mt-2 text-xs">
          Loading history…
        </p>
      )}
      {error && (
        <div role="alert" className="mt-2 space-y-2 text-xs text-rose-700">
          <p>{error}</p>
          <button type="button" className="underline" onClick={() => void load(page)}>
            Retry
          </button>
        </div>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="mt-3 text-xs text-[#796C80]">No design requests yet.</p>
      )}
      <div className="mt-2 max-h-80 space-y-2 overflow-y-auto">
        {items.map((item) => (
          <button
            type="button"
            key={item.approval.id}
            disabled={!item.businessUsername}
            onClick={() => onOpen(item)}
            className="w-full rounded-xl border border-[#F0E8F1] p-3 text-left hover:bg-[#FAF5FA] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span className="block text-xs font-bold text-[#49324D]">
              Request #{item.approval.id} · {String(item.approval.status).replace(/_/g, ' ')}
            </span>
            <span className="mt-1 block text-[11px] text-[#74647A]">
              {item.businessName || item.businessUsername || 'Business'}
            </span>
            <span className="mt-1 block text-[11px] text-[#5F3055]">
              {item.businessUsername ? 'View design →' : 'Business profile unavailable'}
            </span>
          </button>
        ))}
        {!loading && page + 1 < totalPages && (
          <button
            type="button"
            className="w-full rounded-lg border border-[#E8DBE9] p-2 text-xs font-semibold text-[#5F3055]"
            onClick={() => void load(page + 1)}
          >
            Load older requests
          </button>
        )}
      </div>
    </section>
  );
}
