import React from 'react';
import { FaRegComment } from 'react-icons/fa';
import like from '../../../assets/icons/lked.png';
import notlike from '../../../assets/icons/not-liked.png';
import favorite from '../../../assets/icons/favoritselected.png';
import notfavorite from '../../../assets/icons/favorite.png';
import what from '../../../assets/icons/whatt.png';

/**
 * The shared social-action row for AI, Brought to Life, and merchant catalog
 * posts in Collective All. Never fabricate counts for unpublished previews.
 * The blue star represents a favorite, NOT a product-review rating.
 */
export function CollectivePostSocialActions({
  liked,
  saved,
  likeCount,
  savedCount,
  commentsCount,
  shareCount,
  onComments,
  onShare,
  onLike,
  onSave,
  commentsDisabled = false,
  shareDisabled = false,
  likeDisabled = false,
  saveDisabled = false,
}: {
  liked: boolean;
  saved: boolean;
  likeCount?: number | null;
  savedCount?: number | null;
  commentsCount?: number | null;
  shareCount?: number | string | null;
  onComments: () => void;
  onShare: () => void;
  onLike: () => void;
  onSave: () => void;
  commentsDisabled?: boolean;
  shareDisabled?: boolean;
  likeDisabled?: boolean;
  saveDisabled?: boolean;
}) {
  const actionClass =
    'inline-flex min-h-9 min-w-8 items-center justify-center gap-1 rounded-lg px-1 py-1 text-xs font-medium text-[#5F3055] transition-colors hover:bg-[#F6F0F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5F3055] disabled:cursor-not-allowed disabled:opacity-35';

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:w-auto sm:justify-end sm:gap-x-3">
      <button
        type="button"
        className={actionClass}
        onClick={onComments}
        disabled={commentsDisabled}
        aria-label={commentsCount == null ? 'Comments' : `Comments: ${commentsCount}`}
      >
        <FaRegComment className="h-4 w-4 shrink-0" aria-hidden="true" />
        {commentsCount != null ? (
          <span>{commentsCount}</span>
        ) : (
          <span className="hidden lg:inline">Comments</span>
        )}
      </button>
      <button
        type="button"
        className={actionClass}
        onClick={onShare}
        disabled={shareDisabled}
        aria-label="Share post"
      >
        <img src={what} alt="" className="h-5 w-5 shrink-0 object-contain" />
        {shareCount != null && shareCount !== '' && <span>{shareCount}</span>}
      </button>
      <button
        type="button"
        className={actionClass}
        onClick={onLike}
        disabled={likeDisabled}
        aria-label={liked ? 'Unlike post' : 'Like post'}
      >
        <img src={liked ? like : notlike} alt="" className="h-5 w-5 shrink-0 object-contain" />
        {likeCount != null && <span>{likeCount}</span>}
      </button>
      <button
        type="button"
        className={actionClass}
        onClick={onSave}
        disabled={saveDisabled}
        aria-label={saved ? 'Remove from favorites' : 'Add to favorites'}
      >
        <img
          src={saved ? favorite : notfavorite}
          alt=""
          className="h-5 w-5 shrink-0 object-contain"
        />
        {savedCount != null && <span>{savedCount}</span>}
      </button>
    </div>
  );
}

type CommerceStrip = {
  description: string;
  actionLabel: string;
  onAction: () => void;
};

/**
 * One structure for every social post in Collective All:
 * title and author left, matching social actions right, contextual commerce
 * strip below. Shop's compact marketplace cards intentionally stay separate.
 */
export default function CollectivePostFooter({
  title,
  onTitleClick,
  creatorName,
  creatorAvatarUrl,
  creatorType,
  onCreatorClick,
  socialActions,
  reviews,
  commerce,
}: {
  title: string;
  /** Reuse the existing product/service sheet when the headline is tapped. */
  onTitleClick?: () => void;
  creatorName: string;
  creatorAvatarUrl?: string;
  creatorType?: string;
  onCreatorClick?: () => void;
  socialActions: React.ReactNode;
  reviews?: React.ReactNode;
  commerce?: CommerceStrip;
}) {
  const creator = (
    <>
      <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-full bg-[#F2E9F3] text-[10px] font-bold text-[#643A61]">
        {creatorAvatarUrl ? (
          <img src={creatorAvatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          creatorName.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="min-w-0 truncate text-[11px] font-semibold text-[#756B79]">
        {creatorName}
      </span>
      {creatorType && <span className="shrink-0 text-[10px] text-[#938697]">· {creatorType}</span>}
    </>
  );

  return (
    <div className="w-full space-y-2.5 px-3 py-3 md:px-1">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          {onTitleClick ? (
            <button
              type="button"
              onClick={onTitleClick}
              title={title}
              className="block max-w-full truncate text-left text-[15px] font-extrabold text-[#241C2A] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
            >
              {title}
            </button>
          ) : (
            <h3 className="truncate text-[15px] font-extrabold text-[#241C2A]" title={title}>
              {title}
            </h3>
          )}
          {onCreatorClick ? (
            <button
              type="button"
              onClick={onCreatorClick}
              className="mt-1 flex max-w-full items-center gap-1.5 rounded-md text-left hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
            >
              {creator}
            </button>
          ) : (
            <div className="mt-1 flex max-w-full items-center gap-1.5">{creator}</div>
          )}
        </div>
        <div className="w-full shrink-0 sm:w-auto">{socialActions}</div>
      </div>
      {reviews}
      {commerce && (
        <button
          type="button"
          onClick={commerce.onAction}
          className="flex min-h-10 w-full items-center justify-between gap-3 rounded-xl border border-[#EAE1EC] bg-[#FAF7FA] px-3 py-2 text-left text-xs text-[#5F3055] transition-colors hover:bg-[#F3ECF4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
        >
          <span className="min-w-0 truncate">{commerce.description}</span>
          <span className="shrink-0 font-extrabold">{commerce.actionLabel} →</span>
        </button>
      )}
    </div>
  );
}
