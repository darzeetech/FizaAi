import { Outlet, useLocation } from 'react-router-dom';

import PublicShareHeader from '../PublicShareHeader';

/**
 * docs/fiza-public-share-navigation-qa-20261118.md:
 * Reuse the Fiza AI public header on old Gallery permalinks. Do not mount a
 * second navigation drawer over image gestures or redirect authenticated users.
 */
export default function PublicShareLayout() {
  const { pathname } = useLocation();
  const section = pathname.startsWith('/explore') ? 'Explore businesses' : 'Collective';

  return (
    <div className="flex h-[100dvh] w-full min-w-0 flex-col overflow-hidden bg-[#F8F9FB] text-[#302339]">
      <PublicShareHeader section={section} />
      <main
        data-public-explore-scroll-root="true"
        className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain custom-scrollbar"
      >
        <Outlet />
      </main>
    </div>
  );
}
