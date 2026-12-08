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
 * docs/fiza-earned-coin-wallet-v1.md
 * One wallet entry point: Earn and Buy tabs live in TokenPopup.
 * The sparkle is triggered exclusively by a backend-confirmed credit event.
 */
export default function FizaCoinHeaderPromo({
  balance,
  coinImage,
  opportunities,
  onTopUp,
  compact = false,
  minimal = false,
}: Props) {
  const available = Boolean(opportunities?.earning_enabled && opportunities.max_earnable_coins > 0);
  const potential = available ? opportunities!.max_earnable_coins : 0;
  const [creditedNow, setCreditedNow] = useState(0);

  useEffect(() => {
    let timeout: number | undefined;
    const onCredited = (event: Event) => {
      const credit = Number((event as CustomEvent<{ amount: number }>).detail?.amount || 0);

      if (!Number.isSafeInteger(credit) || credit <= 0 || credit > 10) {
        return;
      }
      setCreditedNow(credit);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => setCreditedNow(0), 2100);
    };

    window.addEventListener('fiza:review-coins-credited', onCredited);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('fiza:review-coins-credited', onCredited);
    };
  }, []);

  return (
    <div
      className={
        (minimal
          ? 'h-9 gap-1 py-1 pl-1.5 pr-1'
          : compact
            ? 'gap-1 py-1 pl-2 pr-1'
            : 'gap-2 py-1.5 pl-3 pr-1') +
        ' relative flex shrink-0 items-center rounded-full border border-[#ECE9F8] bg-[#FBFAFE]'
      }
    >
      <img
        src={coinImage}
        alt=""
        className={minimal || compact ? 'h-4 w-4 object-contain' : 'h-5 w-5 object-contain'}
      />
      <span className="text-xs font-bold tabular-nums text-[#3E3141]">{balance}</span>
      <button
        type="button"
        onClick={onTopUp}
        aria-label={
          available
            ? `Open wallet; earn up to ${potential} Fiza AI Coins`
            : 'Open Fiza AI coin wallet'
        }
        className={
          minimal
            ? 'relative grid h-6 w-6 place-items-center rounded-full bg-[#5F3055] text-sm font-bold text-white'
            : 'relative rounded-full bg-[#5F3055] px-3 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90'
        }
      >
        {minimal ? '+' : available ? `Earn up to ${potential}` : 'Top Up'}
        {available && minimal && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#BA8B4E]"
          />
        )}
      </button>
      {creditedNow > 0 && (
        <span
          role="status"
          className="pointer-events-none absolute -bottom-8 right-0 z-10 whitespace-nowrap rounded-full bg-[#F3E6F4] px-3 py-1 text-xs font-extrabold text-[#5F3055] shadow-sm motion-safe:animate-[fadeIn_250ms_ease-in]"
        >
          ✨ +{creditedNow} Coins
        </span>
      )}
    </div>
  );
}
