import { useEffect, useState } from 'react';
import { FaBell } from 'react-icons/fa';

import MarketplaceNotificationPanel from '../../notifications/MarketplaceNotificationPanel';
import { useMarketplaceInbox } from '../../notifications/MarketplaceInboxContext';
import type { MarketplaceInboxEntry } from '../../notifications/MarketplaceInboxContext';
import { resolveNotificationTarget } from '../../notifications/notificationTarget';
import { isMarketplaceNotificationsPreviewEnabled } from '../../notifications/previewFlag';
import FizaGlobalDesignHistory from '../../notifications/FizaGlobalDesignHistory';
import type { GlobalDesignHistoryEntry } from '../../notifications/FizaGlobalDesignHistory';

import { readFizaCheckoutOwner } from '../checkout/checkoutOwner';
import FizaAiApprovalPanel from './FizaAiApprovalPanel';
import { FIZA_AI_APPROVAL_ENABLED } from './customerAiApprovalApi';

/**
 * docs/fiza-marketplace-notification-preview-v1.md
 * One globally scoped notification bell. Historical requests are NOT scoped to
 * the business currently selected in Studio.
 */
export default function FizaApprovalUpdates({
  business: _business,
}: {
  business: { username: string; name: string } | null;
}) {
  // The business prop is retained for compatibility with the existing Studio header.
  void _business;

  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'history' | 'notifications'>('notifications');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailBusiness, setDetailBusiness] = useState<{ username: string; name: string } | null>(
    null
  );
  const [requestId, setRequestId] = useState<number | undefined>();
  const [owner, setOwner] = useState(readFizaCheckoutOwner);
  const { unreadCount, unlockAudio } = useMarketplaceInbox();

  useEffect(() => {
    const refreshOwner = () => {
      const current = readFizaCheckoutOwner();

      if (current !== owner) {
        setOwner(current);
        setExpanded(false);
        setTab('notifications');
        setDetailOpen(false);
        setDetailBusiness(null);
      }
    };

    window.addEventListener('fiza:auth-changed', refreshOwner);
    window.addEventListener('storage', refreshOwner);
    window.addEventListener('focus', refreshOwner);

    return () => {
      window.removeEventListener('fiza:auth-changed', refreshOwner);
      window.removeEventListener('storage', refreshOwner);
      window.removeEventListener('focus', refreshOwner);
    };
  }, [owner]);

  if (!FIZA_AI_APPROVAL_ENABLED) {
    return null;
  }

  const openHistory = (item: GlobalDesignHistoryEntry) => {
    if (!item.businessUsername || readFizaCheckoutOwner() !== owner) {
      return;
    }

    setRequestId(item.approval.id);
    setDetailBusiness({
      username: item.businessUsername,
      name: item.businessName || item.businessUsername,
    });
    setExpanded(false);
    setDetailOpen(true);
  };

  const openNotification = async (entry: MarketplaceInboxEntry): Promise<boolean> => {
    if (!owner?.startsWith('verified:') || readFizaCheckoutOwner() !== owner) {
      return false;
    }

    if (entry.orderId && Number.isSafeInteger(entry.orderId) && entry.orderId > 0) {
      // docs/fiza-marketplace-notification-preview-v1.md: reuse authenticated My Orders.
      const destination = new URL(window.location.href);
      destination.searchParams.set('fiza_panel', 'orders');
      destination.searchParams.set('focus_order_id', String(entry.orderId));
      window.location.assign(destination.toString());

      return true;
    }

    if (!entry.approvalId) {
      return false;
    }

    const target = await resolveNotificationTarget(entry.boutiqueId);

    if (!target || readFizaCheckoutOwner() !== owner) {
      return false;
    }

    setRequestId(entry.approvalId);
    setDetailBusiness(target);
    setExpanded(false);
    setDetailOpen(true);

    return true;
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          aria-label="Fiza AI notifications"
          aria-expanded={expanded}
          onClick={() => {
            unlockAudio();
            setExpanded((value) => !value);
          }}
          className="relative grid h-9 w-9 place-items-center rounded-xl border border-[#ECE3EE] bg-white text-[#5F3055]"
        >
          <FaBell aria-hidden="true" />
          {isMarketplaceNotificationsPreviewEnabled() && unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 rounded-full bg-[#A23765] px-1.5 text-[10px] font-bold text-white">
              {unreadCount > 49 ? '49+' : unreadCount}
            </span>
          )}
        </button>
        {expanded && (
          <div
            role="dialog"
            aria-label="Fiza AI notifications"
            className="fixed left-3 right-3 top-[calc(env(safe-area-inset-top)+5.5rem)] z-[200] max-h-[calc(100dvh-12rem)] overflow-y-auto rounded-2xl border border-[#E9DDEA] bg-white p-3 text-left shadow-xl md:absolute md:left-auto md:right-0 md:top-11 md:w-[340px] md:max-h-[min(70vh,620px)]"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#33253A]">Notifications</h3>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close notifications"
                className="rounded-lg px-2 py-1 text-sm text-[#766A79]"
              >
                ✕
              </button>
            </div>
            {isMarketplaceNotificationsPreviewEnabled() && owner && (
              <div
                role="tablist"
                aria-label="Notification categories"
                className="mt-3 flex rounded-lg bg-[#F5EFF6] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'notifications'}
                  onClick={() => setTab('notifications')}
                  className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${
                    tab === 'notifications' ? 'bg-white text-[#5F3055] shadow-sm' : 'text-[#817486]'
                  }`}
                >
                  All notifications
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'history'}
                  onClick={() => setTab('history')}
                  className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${
                    tab === 'history' ? 'bg-white text-[#5F3055] shadow-sm' : 'text-[#817486]'
                  }`}
                >
                  Design history
                </button>
              </div>
            )}
            {tab === 'history' && isMarketplaceNotificationsPreviewEnabled() && owner ? (
              <FizaGlobalDesignHistory owner={owner} onOpen={openHistory} />
            ) : (
              <MarketplaceNotificationPanel onOpen={openNotification} />
            )}
          </div>
        )}
      </div>
      {detailOpen && owner && detailBusiness && (
        <FizaAiApprovalPanel
          username={detailBusiness.username}
          businessName={detailBusiness.name}
          initialRequestId={requestId}
          onClose={() => setDetailOpen(false)}
        />
      )}
    </>
  );
}
