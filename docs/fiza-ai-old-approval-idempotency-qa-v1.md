# Fiza AI older approval history and idempotency — QA

## Impact analysis

The old frontend used `fiza-studio-{imageVersionId}-{serviceId}` for all approval submissions of the same root and merchant service. The backend correctly rejects reuse for a different immutable design snapshot with HTTP 409. The UI also checked only its displayed 20-request page, so older completed submissions could be missed and offered for submission again.

The fix searches all owner- and merchant-scoped history pages (bounded to 20 pages / 400 approvals) before showing the Request action, and rechecks immediately before writing. Existing requests open their original PENDING/APPROVED/REJECTED/CANCELLED/CHECKED_OUT statuses without creating a new order, payment or approval. Cancelled requests retain the existing explicit request-again endpoint. Large or unreadable histories fail closed.

Genuinely new designs use a v2 deterministic SHA-256 idempotency key of all validated customer proposal fields, excluding the legacy key. Identical retries reuse the key; different selections receive a distinct key. No plaintext customer proposal, contact details, payment credentials or tokens are logged or stored in the key.

## Function references and developer logs

- `customerAiApprovalApi.approvalSubmission`: validates the proposal; legacy validation key remains for backward compatibility.
- `customerAiApprovalApi.canonicalApprovalPayload` and `approvalIdempotencyKeyV2`: stable canonical data and full-payload retry key.
- `customerAiApprovalApi.findExistingStudioApprovalAcrossPages`: bounded history search; logs `FIZA_APPROVAL_EXISTING_REQUEST_FOUND` or `FIZA_APPROVAL_HISTORY_SCAN_LIMIT` without customer IDs.
- `FizaAiApprovalPanel`: logs `FIZA_APPROVAL_HISTORY_CHECK_FAILED` and `FIZA_APPROVAL_IDEMPOTENCY_CONFLICT` for developer QA.
- Backend invariant unchanged: `CustomerAiDesignApprovalSubmissionService.existingOrConflict` on backend `canary_v1` binds idempotency to the immutable server-snapshot SHA.

## Validation and results

Added regression tests for old CHECKED_OUT history beyond page zero, newest matching approval, wrong-service/root exclusion, bounded fail-closed history, and canonical serialization. Jest execution and mobile/desktop browser QA remain pending until they are run; do not infer success from a compile alone. Required smoke test: reopening an old design shows its existing status; new version sends one approval; repeat submission never duplicates. No live user-account requests were sent as part of this fix.

## Database/schema impact

**No database schema changes, migrations or backend modifications**. Existing snapshots, completed orders, quotes and payment sessions remain untouched.

## Deployment

QA feature branch and staging URL only; no production merge or release until verified.
