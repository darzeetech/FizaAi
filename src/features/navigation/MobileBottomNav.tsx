import React, { useEffect, useState } from 'react';
import {
  FaCompass,
  FaHeart,
  FaLayerGroup,
  FaMagic,
  FaUser,
} from 'react-icons/fa';

export type MobileNavKey = 'explore' | 'collective' | 'studio' | 'favorites' | 'profile';

type Props = {
  activeKey: MobileNavKey;
  onNavigate: (target: MobileNavKey) => void;
  onWarmNavigate?: (target: MobileNavKey) => void;
};

export const FIZA_NAV_ITEMS: Array<{
  key: MobileNavKey;
  label: string;
  icon: React.ReactNode;
}> = [
  { key: 'explore', label: 'Explore', icon: <FaCompass size={18} /> },
  { key: 'collective', label: 'Collective', icon: <FaLayerGroup size={17} /> },
  { key: 'studio', label: 'Studio', icon: <FaMagic size={18} /> },
  { key: 'favorites', label: 'Favorites', icon: <FaHeart size={17} /> },
  { key: 'profile', label: 'Profile', icon: <FaUser size={17} /> },
];

export default function MobileBottomNav({
  activeKey,
  onNavigate,
  onWarmNavigate,
}: Props) {
  const [optimisticKey, setOptimisticKey] = useState<MobileNavKey>(activeKey);

  useEffect(() => {
    setOptimisticKey(activeKey);
  }, [activeKey]);

  const handlePointerDown = (target: MobileNavKey) => {
    // Warm the destination chunk while the finger is down, but do NOT mount the
    // destination until click. This keeps Profile safe from tap-through while
    // shaving most of the lazy-load delay from normal navigation.
    onWarmNavigate?.(target);
    setOptimisticKey(target);
  };

  const handleClick = (target: MobileNavKey) => {
    setOptimisticKey(target);
    // The completed tap should switch content immediately. Pointer-down remains
    // visual-only so Profile cannot receive the same touch as an action.
    onNavigate(target);
  };

  return (
    <nav
      className="md:hidden fixed inset-x-0 bottom-0 z-[80] grid h-[calc(70px+env(safe-area-inset-bottom))] grid-cols-5 border-t border-[#E9E2EB] bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgba(31,24,61,0.05)] backdrop-blur-xl"
      aria-label="Fiza navigation"
    >
      {FIZA_NAV_ITEMS.map((item) => {
        const active = optimisticKey === item.key;
        const isStudio = item.key === 'studio';

        return (
          <button
            key={item.key}
            type="button"
            onPointerDown={() => handlePointerDown(item.key)}
            onClick={() => handleClick(item.key)}
            className={`touch-manipulation select-none flex min-w-0 flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors duration-100 ${
              active ? 'text-[#5F3055]' : 'text-[#817783]'
            }`}
            aria-current={active ? 'page' : undefined}
          >
            {isStudio ? (
              <span
                className={`grid h-8 w-11 place-items-center rounded-xl border transition-[background-color,color,border-color,box-shadow,transform,opacity] duration-100 ${
                  active
                    ? 'border-[#5F3055] bg-[#5F3055] text-white shadow-[0_4px_10px_rgba(95,48,85,0.16)]'
                    : 'border-[#DED6E1] bg-transparent text-[#756A78] shadow-none'
                }`}
              >
                {item.icon}
              </span>
            ) : (
              <span
                className={`grid h-8 w-11 place-items-center rounded-full transition-[background-color,color] duration-100 ${
                  active ? 'bg-[#F5EEF6] text-[#5F3055]' : 'bg-transparent'
                }`}
              >
                {item.icon}
              </span>
            )}
            <span className="leading-4">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
