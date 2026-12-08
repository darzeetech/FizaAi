type Props = { itemName?: string };

/** Shares the generation visual language used in Fiza Create Freely. */
export default function StudioGenerationLoading({ itemName }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative mx-auto aspect-[4/5] w-full max-w-[560px] overflow-hidden rounded-[28px] border border-white/80 bg-white/50 shadow-[0_26px_78px_rgba(73,48,65,0.13)] backdrop-blur-2xl"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[#EFE5F1] via-white/90 to-[#E8E5F6]" />
      <div
        className="absolute inset-x-[-30%] top-[12%] h-32 rotate-[-10deg] animate-pulse bg-gradient-to-r from-transparent via-white/95 to-transparent blur-2xl"
        style={{ animationDuration: '1.25s' }}
      />
      <div className="absolute -left-16 top-[48%] h-40 w-40 rounded-full bg-[#DCCDE3]/50 blur-3xl animate-pulse" />
      <div className="absolute -right-12 top-[28%] h-36 w-36 rounded-full bg-[#D8D8F5]/60 blur-3xl animate-pulse" />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <div className="relative grid h-[74px] w-[74px] place-items-center">
          <div
            className="absolute inset-0 animate-spin rounded-[24px] border-2 border-[#5F3055]/20 border-t-[#5F3055]"
            style={{ animationDuration: '1.7s' }}
          />
          <div
            className="grid h-14 w-14 animate-pulse place-items-center rounded-2xl border border-white/90 bg-white/80 text-[28px] text-[#5F3055] shadow-[0_8px_24px_rgba(95,48,85,0.14)]"
            style={{ animationDuration: '1.05s' }}
          >
            ✦
          </div>
          <span className="absolute -right-1 top-0 animate-pulse text-[13px] text-[#8C5BEE]">
            ✦
          </span>
          <span className="absolute -left-1 bottom-1 animate-pulse text-[9px] text-[#5B5FEC]">
            ✦
          </span>
        </div>
        <p className="mt-6 text-center text-[18px] font-extrabold tracking-[-0.01em] text-[#2E2530]">
          Creating {itemName || 'your design'}
        </p>
        <p className="mt-1.5 text-xs font-semibold text-[#756A78]">Preparing the final image…</p>
        <div className="mt-5 flex items-center gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#5F3055]/50"
              style={{ animationDelay: `${dot * 140}ms`, animationDuration: '900ms' }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
