import { lazy, Suspense, useEffect, useState } from 'react';

import { FizaCartProvider } from '../../features/commerce';
import { isCommercePreviewEnabled } from '../../features/commerce/preview/previewCommerce';
import { currentCartOwner } from '../../features/commerce/checkout/checkoutOwner';
import FizaAI from './aifiza';
import { MarketplaceInboxProvider } from '../../features/notifications/MarketplaceInboxContext';

const FizaCartSurface = lazy(
  () => import('../../features/commerce/cart/FizaCartSurface')
);

function FizaCartUiGate() {
  return (
    <Suspense fallback={null}>
      <FizaCartSurface />
    </Suspense>
  );
}

export default function FizaApp() {
  const commercePreviewEnabled = isCommercePreviewEnabled();
  const [cartOwner, setCartOwner] = useState(currentCartOwner);
  useEffect(() => {
    const checkOwner = () => setCartOwner(currentCartOwner());
    // Same-tab OTP login, other tabs, and restored/focused pages.
    window.addEventListener('fiza:auth-changed', checkOwner);
    window.addEventListener('storage', checkOwner);
    window.addEventListener('focus', checkOwner);
    window.addEventListener('pageshow', checkOwner);
    return () => {
      window.removeEventListener('fiza:auth-changed', checkOwner);
      window.removeEventListener('storage', checkOwner);
      window.removeEventListener('focus', checkOwner);
      window.removeEventListener('pageshow', checkOwner);
    };
  }, []);

  return (
    <FizaCartProvider owner={cartOwner}>
      <MarketplaceInboxProvider key={cartOwner} owner={cartOwner}>
        <FizaAI />
      </MarketplaceInboxProvider>
      <FizaCartUiGate key={cartOwner} />
      {commercePreviewEnabled && (
        <div className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+0.5rem)] z-[300] -translate-x-1/2 rounded-full border border-[#D9D5FF] bg-[#F7F5FF]/95 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#5B5FEC] shadow-sm backdrop-blur">
          Commerce Preview active
        </div>
      )}
    </FizaCartProvider>
  );
}
