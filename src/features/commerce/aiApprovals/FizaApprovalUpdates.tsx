import { useEffect, useState } from 'react';
import { FaBell } from 'react-icons/fa';

import MarketplaceNotificationPanel from '../../notifications/MarketplaceNotificationPanel';
import { useMarketplaceInbox } from '../../notifications/MarketplaceInboxContext';
import type { MarketplaceInboxEntry } from '../../notifications/MarketplaceInboxContext';
import { resolveNotificationTarget } from '../../notifications/notificationTarget';
import { isMarketplaceNotificationsPreviewEnabled } from '../../notifications/previewFlag';

import { readFizaCheckoutOwner } from '../checkout/checkoutOwner';
import { merchantMoney } from '../pricing/businessCurrency';
import FizaAiApprovalPanel from './FizaAiApprovalPanel';
import {
  FIZA_AI_APPROVAL_ENABLED,
  listAiApprovals,
  reviewedMerchantQuote,
  type CustomerAiApproval,
} from './customerAiApprovalApi';

type Props = {
  business: { username: string; name: string } | null;
};

const statusLabel = (request: CustomerAiApproval) => {
  if (request.status === 'PENDING') return 'Awaiting business review';
  if (request.status === 'REJECTED') return 'Request rejected';
  if (request.status === 'CANCELLED') return 'Proposal cancelled';
  if (request.status === 'CHECKED_OUT') return 'Order placed';

  return request.customerAcceptedAt &&
    request.acceptedProposalRevision === request.proposalRevision
    ? 'Quotation accepted'
    : request.proposalRevision > 1
      ? 'Updated quotation received'
      : 'Quotation received';
};

/**
 * docs/fiza-approval-compact-ux-v1.md:
 * An owner-scoped approval activity shortcut, NOT a global notification inbox.
 * Push/WhatsApp and cross-business unread state require a backend event feed.
 */
export default function FizaApprovalUpdates({ business }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { unreadCount, unlockAudio } = useMarketplaceInbox();
  const [detailMessage, setDetailMessage] = useState('');
  const [tab, setTab] = useState<'approvals' | 'notifications'>('notifications');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailBusiness, setDetailBusiness] = useState<Props['business']>(null);
  const [requestId, setRequestId] = useState<number | undefined>();
  const [requests, setRequests] = useState<CustomerAiApproval[]>([]);
  const [loadedForUsername, setLoadedForUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [owner, setOwner] = useState(readFizaCheckoutOwner);

  const username = business?.username || '';

  useEffect(() => {
    const refreshOwner = () => {
      const current = readFizaCheckoutOwner();

      if (current !== owner) {
        setOwner(current);
        setRequests([]);
        setLoadedForUsername('');
        setExpanded(false);
        setTab('notifications');
        setDetailOpen(false);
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

  useEffect(() => {
    setRequests([]);
    setLoadedForUsername('');
  }, [username, owner]);

  useEffect(() => {
    if (!expanded || tab !== 'approvals' || !username || !owner || !FIZA_AI_APPROVAL_ENABLED) return;

    let cancelled = false;
    setLoading(true);
    setError('');

    void listAiApprovals(username, 0)
      .then(page => {
        if (!cancelled && readFizaCheckoutOwner() === owner) {
          setRequests(Array.isArray(page.content) ? page.content : []);
          setLoadedForUsername(username);
        }
      })
      .catch(reason => {
        if (!cancelled) {
          // docs/fiza-approval-compact-ux-v1.md: log no customer identity or tokens.
          console.warn('[Fiza approval] Could not load merchant-scoped approval activity.');
          setError(reason?.message || 'Could not load approvals.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [expanded, username, owner, tab]);

  if (!FIZA_AI_APPROVAL_ENABLED) return null;

  const openNotification = async (entry: MarketplaceInboxEntry): Promise<boolean> => {
    if (!entry.approvalId || readFizaCheckoutOwner() !== owner) {
      return false;
    }

    const target = await resolveNotificationTarget(entry.boutiqueId);
    if (!target || readFizaCheckoutOwner() !== owner) {
      return false;
    }

    setRequestId(entry.approvalId);
    setDetailBusiness(target);
    setExpanded(false);
    setDetailMessage('');
    setDetailOpen(true);
    return true;
  };

  const openDetails = (id?: number) => {
    setRequestId(id);
    setDetailBusiness(business);
    setExpanded(false);
    setDetailOpen(true);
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
              {unreadCount > 49 ? "49+" : unreadCount}
            </span>
          )}
        </button>
        {expanded && (
          <div
            role="dialog"
            aria-label="Fiza AI notifications"
            className="absolute right-0 top-11 z-[85] w-[min(340px,calc(100vw-1rem))] rounded-2xl border border-[#E9DDEA] bg-white p-3 text-left shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#33253A]">Notifications</h3>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close approval activity"
                className="rounded-lg px-2 py-1 text-sm text-[#766A79]"
              >
                ✕
              </button>
            </div>
            {isMarketplaceNotificationsPreviewEnabled() && owner && (
              <div role="tablist" aria-label="Notification categories" className="mt-3 flex rounded-lg bg-[#F5EFF6] p-1">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'approvals'}
                  onClick={() => setTab('approvals')}
                  className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold ${
                    tab === 'approvals' ? 'bg-white text-[#5F3055] shadow-sm' : 'text-[#817486]'
                  }`}
                >
                  Design history
                </button>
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
              </div>
            )}
            {tab === 'notifications' && isMarketplaceNotificationsPreviewEnabled() && owner ? (
              <MarketplaceNotificationPanel onOpen={openNotification} />
            ) : (
              <>
            <p className="mt-1 text-[11px] text-[#817486]">
              {business ? `Historical design requests for ${business.name}` : 'Design history is business-specific. Choose a business in Studio.'}
            </p>
            {!owner && <p className="mt-3 text-xs text-[#796C80]">Sign in to see your approval requests.</p>}
            {owner && business && loading && (
              <p className="mt-3 text-xs text-[#796C80]">Loading your requests…</p>
            )}
            {error && <p role="alert" className="mt-3 text-xs text-rose-700">{error}</p>}
            {owner && business && !loading && !error && requests.length === 0 && (
              <p className="mt-3 text-xs text-[#796C80]">No requests found for this business.</p>
            )}
            <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
              {owner && username && loadedForUsername === username && requests.map(request => {
                const quote = reviewedMerchantQuote(request);

                return (
                  <button
                    key={request.id}
                    type="button"
                    onClick={() => openDetails(request.id)}
                    className="w-full rounded-xl border border-[#F0E8F1] px-3 py-2 text-left hover:bg-[#FAF5FA]"
                  >
                    <span className="block text-xs font-bold text-[#49324D]">
                      Request #{request.id} · {statusLabel(request)}
                    </span>
                    {quote && (
                      <span className="mt-0.5 block text-[11px] text-[#74647A]">
                        {merchantMoney(quote.total, quote.currency)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {owner && business && (
              <button
                type="button"
                onClick={() => openDetails()}
                className="mt-3 w-full rounded-xl border border-[#E8DBE9] px-3 py-2 text-xs font-bold text-[#5F3055]"
              >
                View all requests for this business
              </button>
            )}
            <p className="mt-2 text-[10px] text-[#908394]">
              This is selected-business design history, not unread notifications.
            </p>
              </>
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
