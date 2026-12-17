import type { CustomerAiApproval } from '../../commerce/aiApprovals/customerAiApprovalApi';
import { studioHistoryApprovalStatus } from './useStudioHistoryApprovals';

const approval = {
  id: 42,
  status: 'APPROVED',
  proposalRevision: 2,
  acceptedProposalRevision: 1,
  customerAcceptedAt: '2026-12-16',
} as CustomerAiApproval;

test('requires acceptance of the current revision for checkout status', () => {
  expect(studioHistoryApprovalStatus(approval).label).toBe('Quotation ready');
  expect(
    studioHistoryApprovalStatus({ ...approval, acceptedProposalRevision: 2 }).label
  ).toBe('Ready for checkout');
});

test('checked out means order placed, not delivered', () => {
  expect(studioHistoryApprovalStatus({ ...approval, status: 'CHECKED_OUT' }).label).toBe(
    'Order placed'
  );
});
