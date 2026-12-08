import type { MobileNavKey } from './MobileBottomNav';
import { FIZA_NAV_ITEMS } from './MobileBottomNav';
import { FaHistory, FaPlus } from 'react-icons/fa';

type Props = {
  activeKey: MobileNavKey;
  onNavigate: (target: MobileNavKey) => void;
  onWarmNavigate?: (target: MobileNavKey) => void;
  onOpenHistory: () => void;
  onNewDesign: () => void;
};

/**
 * FIZA_DESKTOP_PASS1_QA.md — desktop mirrors the existing five-section
 * mobile navigation without introducing a separate route or auth model.
 */
export default function DesktopNavigation({
  activeKey,
  onNavigate,
  onWarmNavigate,
  onOpenHistory,
  onNewDesign,
}: Props) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="flex shrink-0 items-center gap-2 pr-3">
        <span
          className="grid h-9 w-9 place-items-center rounded-xl bg-[#5F3055] text-xl font-bold text-white"
          aria-hidden="true"
        >
          ✦
        </span>
        <span className="hidden text-base font-extrabold text-[#281E2D] lg:block">Fiza AI</span>
      </div>

      <nav aria-label="Fiza navigation" className="flex min-w-0 items-center gap-1">
        {FIZA_NAV_ITEMS.map((item) => {
          const active = activeKey === item.key;

          return (
            <button
              key={item.key}
              type="button"
              onPointerEnter={() => onWarmNavigate?.(item.key)}
              onFocus={() => onWarmNavigate?.(item.key)}
              onClick={() => onNavigate(item.key)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055] xl:px-4 ${
                active
                  ? 'bg-[#F0E8F3] text-[#5F3055]'
                  : 'text-[#776B7B] hover:bg-[#F8F3F8] hover:text-[#5F3055]'
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="ml-2 hidden shrink-0 items-center gap-1 border-l border-[#E9E1EA] pl-3 xl:flex">
        <button
          type="button"
          onClick={onOpenHistory}
          title="Open design history"
          aria-label="Open design history"
          className="grid h-10 w-10 place-items-center rounded-xl text-[#745E78] hover:bg-[#F7F0F8]"
        >
          <FaHistory aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onNewDesign}
          title="Start a new design"
          aria-label="Start a new design"
          className="grid h-10 w-10 place-items-center rounded-xl text-[#745E78] hover:bg-[#F7F0F8]"
        >
          <FaPlus aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
