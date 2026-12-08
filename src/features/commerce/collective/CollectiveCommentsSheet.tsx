import React, { useCallback, useEffect, useState } from 'react';
import { collectiveSocialToken, fetchPublicCollectiveSocial } from './collectiveSocialAuth';

type Comment = {
  id: number;
  parentId: number | null;
  body: string;
  createdAt?: string;
  updatedAt?: string;
  authorName?: string;
  authorAvatarUrl?: string;
  businessAuthor?: boolean;
  canEdit?: boolean;
};
type Page = { content?: Comment[]; last?: boolean; lastPage?: boolean; totalElements?: number };
const apiBase = () => String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');
/** Preserve the server-recorded moment; show an explicit timezone, not Date.now(). */
export const commentTime = (value?: string) => {
  if (!value || !/(Z|[+-]\d{2}:\d{2})$/.test(value)) {
    return '';
  }
  const when = new Date(value);

  if (Number.isNaN(when.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(when);
};
/** docs/fiza-collective-comments-v1.md: public comments, authenticated writes. */
export default function CollectiveCommentsSheet({
  postId,
  reviewId = null,
  onClose,
}: {
  postId: number | null;
  reviewId?: number | null;
  onClose: () => void;
}) {
  const targetId = reviewId ?? postId;
  const resource =
    reviewId !== null ? `collective/reviews/${reviewId}` : `collective/posts/${postId}`;
  const [editing, setEditing] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [reportId, setReportId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState('spam');
  const [error, setError] = useState('');
  const load = useCallback(
    async (nextPage: number, append: boolean) => {
      if (targetId === null || targetId < 1) {
        return;
      }
      setBusy(true);
      setError('');
      try {
        const response = await fetchPublicCollectiveSocial(
          `${apiBase()}/public/${resource}/comments?page=${nextPage}&size=20`
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? 'This post or review is no longer public.'
              : 'Could not load comments. Please try again.'
          );
        }
        const data: Page = await response.json();
        const items = Array.isArray(data.content) ? data.content : [];
        setComments((current) => {
          const merged = new Map((append ? current : []).map((item) => [item.id, item] as const));
          items.forEach((item) => merged.set(item.id, item));

          return Array.from(merged.values());
        });
        setPage(nextPage);
        setMore(!(data.last ?? data.lastPage ?? true));
        setTotal(
          Number.isFinite(Number(data.totalElements)) ? Number(data.totalElements) : items.length
        );
      } catch (cause: any) {
        setError(cause?.message || 'Unable to load comments.');
      } finally {
        setBusy(false);
      }
    },
    [postId, reviewId, resource]
  );
  useEffect(() => {
    setComments([]);
    setTotal(0);
    setReplyTo(null);
    setEditing(null);
    setBody('');
    setError('');
    void load(0, false);
  }, [load]);
  const report = async () => {
    if (reviewId === null || reportId === null) {
      return;
    }
    const auth = collectiveSocialToken();

    if (!auth) {
      setError('Sign in to report a comment.');

      return;
    }
    setError('');
    try {
      const response = await fetch(`${apiBase()}/api/${resource}/comments/${reportId}/reports`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reportReason }),
      });

      if (!response.ok) {
        throw new Error('Could not submit report.');
      }
      setReportId(null);
    } catch (cause: any) {
      setError(cause?.message || 'Could not submit report.');
    }
  };

  if (targetId === null) {
    return null;
  }

  const submit = async () => {
    const value = body.trim();

    if (!value || value.length > 1000 || targetId === null || targetId < 1) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const token = collectiveSocialToken();

      if (!token) {
        throw new Error('Sign in to comment.');
      }
      const path = editing ? `/api/${resource}/comments/${editing}` : `/api/${resource}/comments`;
      const response = await fetch(`${apiBase()}${path}`, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ body: value, parentId: replyTo }),
      });

      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? 'Sign in to comment.'
            : 'Unable to post your comment.'
        );
      }
      setBody('');
      setReplyTo(null);
      setEditing(null);
      await load(0, false);
    } catch (cause: any) {
      setError(cause?.message || 'Unable to post your comment.');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (comment: Comment) => {
    if (targetId === null || targetId < 1 || !comment.canEdit) {
      return;
    }
    const token = collectiveSocialToken();

    if (!token) {
      setError('Sign in to manage comments.');

      return;
    }
    setWorkingId(comment.id);
    setError('');
    try {
      const response = await fetch(`${apiBase()}/api/${resource}/comments/${comment.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error(
          response.status === 409
            ? 'Delete replies first before deleting this comment.'
            : 'Could not delete comment.'
        );
      }

      if (replyTo === comment.id) {
        setReplyTo(null);
      }

      if (editing === comment.id) {
        setEditing(null);
        setBody('');
      }
      await load(0, false);
    } catch (cause: any) {
      setError(cause?.message || 'Could not delete comment.');
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <div
      className={`fixed inset-0 ${
        reviewId !== null ? 'z-[410]' : 'z-[320]'
      } flex items-end justify-center bg-black/45 md:items-stretch md:justify-end`}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Collective comments"
        className="flex max-h-[88dvh] w-full flex-col rounded-t-[26px] bg-white shadow-xl md:h-screen md:max-h-screen md:max-w-[440px] md:rounded-none"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h2 className="text-base font-extrabold">Comments</h2>
            <p className="text-xs text-[#827785]">{total} comments</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="rounded-full bg-[#F3EFF4] px-3 py-2"
          >
            ✕
          </button>
        </div>
        <div className="min-h-[160px] flex-1 space-y-3 overflow-y-auto p-4">
          {error && (
            <p role="alert" className="text-xs text-[#A53E54]">
              {error}
            </p>
          )}
          {busy && !comments.length && <p className="text-sm text-[#817785]">Loading comments…</p>}
          {!busy && !comments.length && !error && (
            <p className="text-sm text-[#817785]">No comments yet.</p>
          )}
          {comments.map((comment) => (
            <div
              key={comment.id}
              className={`flex gap-3 rounded-xl p-2 ${comment.parentId ? 'ml-6 bg-[#FBF8FC]' : ''}`}
            >
              <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[#F1E7F0] text-xs font-bold text-[#64365B]">
                {comment.authorAvatarUrl ? (
                  <img
                    src={comment.authorAvatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : comment.businessAuthor ? (
                  '🏬'
                ) : (
                  (comment.authorName || 'C').slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap gap-2 text-xs">
                  <strong>{comment.authorName || 'Community member'}</strong>
                  {comment.businessAuthor && (
                    <span className="font-bold text-[#5F3055]">Business</span>
                  )}
                  {commentTime(comment.createdAt) && (
                    <time
                      dateTime={comment.createdAt}
                      className="text-[#827785]"
                      title={comment.createdAt}
                    >
                      {commentTime(comment.createdAt)}
                      {comment.updatedAt &&
                      Date.parse(comment.updatedAt) - Date.parse(comment.createdAt || '') > 1000
                        ? ' · Edited'
                        : ''}
                    </time>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-[#342637]">{comment.body}</p>
                {!comment.parentId && (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(comment.id);
                      setEditing(null);
                      setBody('');
                    }}
                    className="mt-2 text-xs font-bold text-[#5F3055]"
                  >
                    Reply
                  </button>
                )}
                <div className="mt-1 flex gap-3">
                  {comment.canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(comment.id);
                        setReplyTo(null);
                        setBody(comment.body);
                      }}
                      className="text-xs font-bold text-[#5F3055]"
                    >
                      Edit
                    </button>
                  )}
                  {comment.canEdit && (
                    <button
                      type="button"
                      disabled={workingId === comment.id}
                      onClick={() => void remove(comment)}
                      className="text-xs font-bold text-[#A53E54]"
                    >
                      Delete
                    </button>
                  )}
                  {reviewId !== null && !comment.canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setReportId(comment.id);
                        setReportReason('spam');
                      }}
                      className="text-xs font-bold text-[#827785]"
                    >
                      Report
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {more && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void load(page + 1, true)}
              className="text-sm font-bold text-[#5F3055]"
            >
              Load more comments
            </button>
          )}
        </div>
        <div className="border-t p-4">
          {reportId !== null && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="comment-report-reason">Report reason</label>
              <select
                id="comment-report-reason"
                value={reportReason}
                onChange={(event) => setReportReason(event.target.value)}
                className="rounded-lg border px-2 py-1"
              >
                <option value="spam">Spam</option>
                <option value="abuse">Abuse</option>
                <option value="privacy">Privacy</option>
                <option value="other">Other</option>
              </select>
              <button
                type="button"
                onClick={() => void report()}
                className="font-bold text-[#A53E54]"
              >
                Submit report
              </button>
              <button type="button" onClick={() => setReportId(null)}>
                Cancel
              </button>
            </div>
          )}
          {(replyTo !== null || editing !== null) && (
            <button
              type="button"
              onClick={() => {
                setReplyTo(null);
                setEditing(null);
                setBody('');
              }}
              className="mb-2 text-xs text-[#5F3055]"
            >
              {editing !== null ? 'Editing comment' : 'Replying to comment'} · Cancel
            </button>
          )}
          <div className="flex gap-2">
            <input
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={1000}
              placeholder={editing !== null ? 'Edit your comment…' : 'Write a comment…'}
              aria-label="Write a comment"
              className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => void submit()}
              disabled={busy || !body.trim()}
              className="rounded-xl bg-[#5F3055] px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            >
              {editing !== null ? 'Save' : 'Post'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
