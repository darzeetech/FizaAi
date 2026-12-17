import { useEffect, useMemo, useState } from 'react';

import {
  FIZA_AI_APPROVAL_ENABLED,
  listAiApprovals,
  matchingStudioApproval,
  type CustomerAiApproval,
} from '../../commerce/aiApprovals/customerAiApprovalApi';
import { readFizaCheckoutOwner } from '../../commerce/checkout/checkoutOwner';
import { parseBusinessStudioCreation } from '../business/businessStudioCreation';

type HistoryEntry = {
  id: number;
  parentId: number | null;
  data: string;
  imageUrl: string;
};

type HistoryStatus = { label: string; action?: string; requestId?: number };

export function studioHistoryApprovalStatus(approval: CustomerAiApproval): HistoryStatus {
  const requestId = approval.id;

  switch (approval.status) {
    case 'PENDING':
      return { label: 'Awaiting approval', action: 'Open design request', requestId };
    case 'APPROVED':
      return approval.customerAcceptedAt &&
        approval.acceptedProposalRevision === approval.proposalRevision
        ? { label: 'Ready for checkout', action: 'Open design for checkout', requestId }
        : { label: 'Quotation ready', action: 'Open design quotation', requestId };
    case 'CHECKED_OUT':
      return { label: 'Order placed', action: 'Open design and order', requestId };
    case 'REJECTED':
      return { label: 'Request declined', action: 'Open design decision', requestId };
    case 'CANCELLED':
      return { label: 'Request cancelled', action: 'Open design request', requestId };
    default:
      return { label: 'Request status unavailable', requestId };
  }
}

/** Read owner-scoped history once per merchant, not once per design card. */
export function useStudioHistoryApprovals(items: HistoryEntry[]) {
  const roots = useMemo(
    () =>
      items.flatMap((entry) => {
        if (entry.parentId !== null) {
          return [];
        }
        const creation = parseBusinessStudioCreation({
          data: entry.data,
          images: [entry.imageUrl],
        });

        return creation
          ? [{ id: entry.id, username: creation.username, serviceId: creation.serviceId }]
          : [];
      }),
    [items]
  );
  const [owner, setOwner] = useState(readFizaCheckoutOwner);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    owner: string | null;
    statuses: Record<number, HistoryStatus>;
  }>({ owner: null, statuses: {} });

  useEffect(() => {
    const refresh = () => {
      setOwner(readFizaCheckoutOwner());
      setRevision((value) => value + 1);
    };
    window.addEventListener('fiza:auth-changed', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);

    return () => {
      window.removeEventListener('fiza:auth-changed', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setResult({ owner, statuses: {} });

    if (!FIZA_AI_APPROVAL_ENABLED || !owner || !roots.length) {
      return;
    }
    const merchants = Array.from(new Set(roots.map((root) => root.username)));
    const active = () => !cancelled && readFizaCheckoutOwner() === owner;
    const run = async () => {
      // Bound concurrency and history depth; incomplete reads never imply no request.
      for (let offset = 0; offset < merchants.length; offset += 2) {
        if (!active()) {
          return;
        }
        await Promise.all(
          merchants.slice(offset, offset + 2).map(async (username) => {
            const designs = roots.filter((root) => root.username === username);
            const statuses: Record<number, HistoryStatus> = {};
            try {
              const first = await listAiApprovals(username, 0);
              const pages = Math.max(1, Number(first.totalPages) || 1);
              const approvals = [...(first.content || [])];

              for (let page = 1; page < Math.min(pages, 20) && active(); page += 1) {
                const next = await listAiApprovals(username, page);
                approvals.push(...(next.content || []));
              }

              if (!active()) {
                return;
              }
              for (const design of designs) {
                const match = matchingStudioApproval(approvals, design.id, design.serviceId);
                statuses[design.id] = match
                  ? studioHistoryApprovalStatus(match)
                  : { label: pages > 20 ? 'Request status not verified' : 'Design only' };
              }
            } catch {
              console.debug('FIZA_STUDIO_HISTORY_APPROVAL_LOOKUP_FAILED');
              for (const design of designs) {
                statuses[design.id] = { label: 'Request status unavailable' };
              }
            }

            if (active()) {
              setResult((previous) => ({
                owner,
                statuses: { ...previous.statuses, ...statuses },
              }));
            }
          })
        );
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [owner, revision, roots]);

  return result.owner === owner && owner === readFizaCheckoutOwner() ? result.statuses : {};
}
