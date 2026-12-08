import { lazy, Suspense, useEffect, useState } from 'react';

import { FizaCartProvider } from '../../features/commerce';
import { isCommercePreviewEnabled } from '../../features/commerce/preview/previewCommerce';
import { currentCartOwner } from '../../features/commerce/checkout/checkoutOwner';
import FizaAI from './aifiza';
import { MarketplaceInboxProvider } from '../../features/notifications/MarketplaceInboxContext';

const FizaCartSurface = lazy(() => import('../../features/commerce/cart/FizaCartSurface'));

function FizaCartUiGate() {
  return (
    <Suspense fallback={null}>
      <FizaCartSurface />
    </Suspense>
  );
}

export default function FizaApp() {
  const commercePreviewEnabled = isCommercePreviewEnabled();
  // docs/fiza-signup-otp-transition-qa-v1.md: preserve an anonymous Studio
  // session through OTP sign-in; reset it when switching away from a verified
  // account so one customer's private designs are never reused by another.
  const [authOwnerState, setAuthOwnerState] = useState(() => ({
    owner: currentCartOwner(),
    shellVersion: 0,
  }));
  const cartOwner = authOwnerState.owner;

  useEffect(() => {
    const checkOwner = () => {
      const nextOwner = currentCartOwner();
      setAuthOwnerState((previous) => {
        if (nextOwner === previous.owner) {
          return previous;
        }
        const leavingVerifiedAccount = previous.owner.startsWith('verified:');

        return {
          owner: nextOwner,
          shellVersion: previous.shellVersion + (leavingVerifiedAccount ? 1 : 0),
        };
      });
    };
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
      {/* docs/fiza-signup-otp-transition-qa-v1.md: preserve Fiza AI's mounted
          signup and Studio state while the cart/notification owner changes.
          MarketplaceInboxProvider already resets owner-scoped data itself. */}
      <MarketplaceInboxProvider owner={cartOwner}>
        <FizaAI key={authOwnerState.shellVersion} />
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
