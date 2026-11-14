import FizaWebPushOptIn from '../../../pages/Fizaai/FizaWebPushOptIn';
import { useEffect, useState } from 'react';
import { FaBell } from 'react-icons/fa';
import { createPortal } from 'react-dom';

import MarketplaceNotificationPanel from '../../notifications/MarketplaceNotificationPanel';
import { useMarketplaceInbox } from '../../notifications/MarketplaceInboxContext';
import type { MarketplaceInboxEntry } from '../../notifications/MarketplaceInboxContext';
import { resolveNotificationDestination } from '../../notifications/notificationTarget';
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
  const [desktop, setDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 768
  );

  useEffect(() => {
    const handleResize = () => setDesktop(window.innerWidth >= 768);

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!expanded || desktop) {
      return;
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpanded(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded, desktop]);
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

    // docs/fiza-notification-direct-approval-destination-qa-v1.md:
    // Resolve directly from this verified customer's historical approval,
    // not by scanning public merchant profiles. Completed orders open My Orders.
    const destination = await resolveNotificationDestination(entry.approvalId, entry.boutiqueId);
    if (!destination || readFizaCheckoutOwner() !== owner) return false;

    if (destination.kind === 'order') {
      const target = new URL(window.location.href);
      target.searchParams.set('fiza_panel', 'orders');
      target.searchParams.set('focus_order_id', String(destination.orderId));
      window.location.assign(target.toString());
      return true;
    }

    setRequestId(destination.approvalId);
    setDetailBusiness({
      username: destination.username,
      name: destination.name,
    });
    setExpanded(false);
    setDetailOpen(true);
    return true;
  };

  const panelContent = (
    <>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#F0E8F0] px-4 py-3">
        <h3 className="text-base font-extrabold text-[#33253A]">Notifications</h3>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Close notifications"
          className="rounded-lg px-2 py-1 text-sm text-[#766A79]"
        >
          ✕
        </button>
      </div>
      {/* docs/fiza-qa-notification-test-popup-cleanup-v1.md: push consent inside bell; no QA send popup. */}
      <FizaWebPushOptIn signedIn={Boolean(owner?.startsWith('verified:'))} controlsOnly />
      {isMarketplaceNotificationsPreviewEnabled() && owner && (
        <div
          role="tablist"
          aria-label="Notification categories"
          className="mx-3 mt-3 flex shrink-0 rounded-lg bg-[#F5EFF6] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'notifications'}
            onClick={() => setTab('notifications')}
            className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold ${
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
            className={`flex-1 rounded-md px-2 py-2 text-xs font-semibold ${
              tab === 'history' ? 'bg-white text-[#5F3055] shadow-sm' : 'text-[#817486]'
            }`}
          >
            Design history
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
        {tab === 'history' && isMarketplaceNotificationsPreviewEnabled() && owner ? (
          <FizaGlobalDesignHistory owner={owner} onOpen={openHistory} />
        ) : (
          <MarketplaceNotificationPanel onOpen={openNotification} />
        )}
      </div>
    </>
  );

  return (
    <>
      <div
        className="relative flex h-10 items-center justify-center self-center"
        style={{ top: 0, transform: 'none' }}
      >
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
        {expanded && desktop && (
          <div
            role="dialog"
            aria-label="Fiza AI notifications"
            className="absolute right-0 top-11 z-[200] flex max-h-[min(70vh,620px)] w-[340px] flex-col overflow-hidden rounded-2xl border border-[#E9DDEA] bg-white text-left shadow-xl"
          >
            {panelContent}
          </div>
        )}
      </div>
      {expanded &&
        !desktop &&
        createPortal(
          <div className="fixed inset-0 z-[800]" data-fiza-notification-drawer>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close notification drawer"
              className="absolute inset-0 h-full w-full bg-black/40"
            />
            <section
              role="dialog"
              aria-label="Fiza AI notifications"
              aria-modal="true"
              className="absolute inset-y-0 right-0 flex w-[min(420px,100vw)] flex-col overflow-hidden bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-2xl"
            >
              {panelContent}
            </section>
          </div>,
          document.body
        )}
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
