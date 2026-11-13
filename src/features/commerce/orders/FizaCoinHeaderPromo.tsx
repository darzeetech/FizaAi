import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

import type { ReviewRewardOpportunities } from './reviewOpportunities';

type Props = {
  balance: number;
  coinImage: string;
  opportunities: ReviewRewardOpportunities | null;
  onTopUp: () => void;
  onReviewOrder: (orderId: number) => void;
  compact?: boolean;
  minimal?: boolean;
};

/**
 * Reuses the existing Top Up location. No payout or review submission occurs
 * from this control: all Coins are earned by uploading qualifying item media.
 */
export default function FizaCoinHeaderPromo({
  balance, coinImage, opportunities, onTopUp, onReviewOrder, compact = false, minimal = false,
}: Props) {
  const [showEarn, setShowEarn] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const available = Boolean(opportunities &&
    opportunities.earning_enabled && opportunities.max_earnable_coins > 0);

  useEffect(() => {
    if (!available) {
      setShowEarn(false);
      setShowOptions(false);
      return;
    }
    // Gentle alternate, not a rapidly changing ticker.
    const interval = window.setInterval(() => setShowEarn(old => !old), 6500);
    return () => window.clearInterval(interval);
  }, [available]);

  const earn = available && showEarn;
  const total = opportunities?.max_earnable_coins || 0;

  return (
    <>
      {minimal ? (
        <div className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#ECE9F8] bg-[#FBFAFE] pl-1.5 pr-1">
          <img src={coinImage} alt="" className="h-4 w-4 object-contain" />
          <span className="text-xs font-bold tabular-nums text-[#3E3141]">{balance}</span>
          <button
            type="button"
            onClick={earn ? () => setShowOptions(true) : onTopUp}
            aria-label={earn ? `Review items to earn up to ${total} Fiza Coins` : 'Top up Fiza Coins'}
            className="grid h-6 w-6 place-items-center rounded-full bg-[#5F3055] text-sm font-bold text-white"
          >
            +
          </button>
        </div>
      ) : (
        <div className={
          compact
            ? 'flex shrink-0 items-center gap-1 rounded-full border border-[#ECE9F8] bg-[#FBFAFE] py-1 pl-2 pr-1'
            : 'flex shrink-0 items-center gap-2 rounded-full border border-[#ECE9F8] bg-[#FBFAFE] py-1.5 pl-3 pr-1'
        }>
          <img src={coinImage} alt="" className={compact ? 'h-4 w-4 object-contain' : 'h-5 w-5 object-contain'} />
          <span className={compact ? 'text-xs font-bold text-[#3E3141]' : 'text-sm font-bold text-[#3E3141]'}>
            {balance}
          </span>
          <button type="button"
            key={earn ? 'earn' : 'topup'}
            onClick={earn ? () => setShowOptions(true) : onTopUp}
            aria-label={earn ? `Review items to earn up to ${total} Fiza Coins` : 'Top up Fiza Coins'}
            className={
              (compact ? 'max-w-[140px] px-2 py-2 text-[10px]' : 'max-w-[210px] px-3 py-2 text-xs') +
              ' animate-[fadeIn_250ms_ease-in] rounded-full bg-[#5F3055] font-bold text-white hover:opacity-90'
            }>
            {earn ? `Earn up to ${total}` : 'Top Up'}
          </button>
        </div>
  
      )}

      {showOptions && available && opportunities && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/50 p-4"
          role="presentation">
          <section role="dialog" aria-modal="true" aria-label="Earn Fiza Coins with reviews"
            className="w-full max-w-md overflow-hidden rounded-[24px] bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-3 border-b border-[#EEE5EE] p-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#35263C]">
                  Earn up to {total} Fiza Coins
                </h2>
                <p className="mt-1 text-xs text-[#776A7B]">
                  {opportunities.eligible_item_count} delivered{' '}
                  {opportunities.eligible_item_count === 1 ? 'item' : 'items'} eligible for more rewards
                </p>
              </div>
              <button type="button" onClick={() => setShowOptions(false)}
                aria-label="Close rewards"
                className="rounded-full border border-[#EDE5EF] px-3 py-1.5 text-sm font-bold">
                ✕
              </button>
            </header>
            <div className="max-h-[60dvh] space-y-2 overflow-y-auto p-4">
              <p className="mb-3 rounded-xl bg-[#F9F2FA] p-3 text-xs leading-5 text-[#624F64]">
                Rating and text alone earn 0 Coins. Upload an approved photo for 5 Coins
                {opportunities.max_coins_per_item === 10
                  ? ', or a video for 10 Coins total per verified item.'
                  : ' per verified item.'}
                {' '}Previously awarded Coins cannot be claimed twice.
              </p>
              {opportunities.items.map(item => (
                <article key={`${item.order_id}:${item.item_id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E8DDE8] p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#312237]">
                      {item.item_name || 'Purchased item'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#7E7180]">
                      {item.business_name || 'Darzee business'} · Order #{item.boutique_order_id || item.order_id}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#5F3055]">
                      Up to +{item.remaining_coins} Coins
                    </p>
                  </div>
                  <button type="button"
                    onClick={() => {
                      setShowOptions(false);
                      onReviewOrder(item.order_id);
                    }}
                    className="shrink-0 rounded-xl bg-[#5F3055] px-3 py-2 text-xs font-bold text-white">
                    Review
                  </button>
                </article>
              ))}
              {opportunities.eligible_item_count > opportunities.items.length && (
                <p className="text-center text-xs text-[#837787]">
                  More eligible items are available in My Orders.
                </p>
              )}
            </div>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
