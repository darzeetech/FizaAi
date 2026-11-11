import { useState } from 'react';
import { FaSyncAlt } from 'react-icons/fa';

import { useMarketplaceInbox } from './MarketplaceInboxContext';
import type { MarketplaceInboxEntry } from './MarketplaceInboxContext';

/** docs/fiza-marketplace-notification-preview-v1.md
 * Click-to-open is delegated to the existing approval panel, not a new checkout route.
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

  const open = async (entry: MarketplaceInboxEntry) => {
    if (opening !== null) {
      return;
    }
    setOpenError('');
    setOpening(entry.id);

    try {
      const opened = await onOpen(entry);
      if (opened && !entry.readAt) {
        void markRead(entry.id);
      } else if (!opened) {
        setOpenError(
          'Could not find this business. Open the business in Studio to review its proposal.'
        );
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
            onClick={() => void refresh()}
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
              disabled={opening !== null || !entry.approvalId}
              aria-label={`Open ${entry.title}`}
              className="block w-full text-left disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span className="block text-xs font-bold text-[#49324D]">{entry.title}</span>
              <span className="mt-1 block text-xs text-[#74647A]">{entry.body}</span>
              {entry.approvalId && (
                <span className="mt-2 block text-[11px] font-semibold text-[#5F3055]">
                  {opening === entry.id ? 'Opening proposal…' : 'View proposal →'}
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
