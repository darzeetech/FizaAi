import { useEffect, useState } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const ENABLED = process.env.REACT_APP_PWA_INSTALL_PROMPT_ENABLED === 'true';
const DISMISS_KEY = 'fiza:pwa-install-dismissed-until';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function installed(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function canShow(): boolean {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) || '0');

    return Date.now() >= until;
  } catch {
    // Browsing and the invitation remain available if storage is unavailable.
    return true;
  }
}

/** docs/fiza-modern-marketplace-pwa-integration-v1.md — immediate home-only PWA invitation. */
export default function FizaInstallInvitation({ pathname }: { pathname: string }) {
  const [deferredPrompt, setDeferredPrompt] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(
    () => ENABLED && pathname === '/' && !installed() && canShow()
  );
  const [instructions, setInstructions] = useState(false);

  useEffect(() => {
    if (!ENABLED) {
      return;
    }

    // The router controls visibility as customers navigate between pages.
    setVisible(pathname === '/' && !installed() && canShow());
    setInstructions(false);
  }, [pathname]);

  useEffect(() => {
    if (!ENABLED || installed()) {
      return;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);

    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + COOLDOWN_MS));
    } catch {
      // Local storage is optional; never interrupt the customer.
    }
  };

  const install = async () => {
    if (!deferredPrompt) {
      setInstructions(true);

      return;
    }

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);

      if (choice.outcome === 'accepted') {
        setVisible(false);
      } else {
        dismiss();
      }
    } catch {
      setDeferredPrompt(null);
      setInstructions(true);
    }
  };

  if (!ENABLED || !visible || installed() || pathname !== '/') {
    return null;
  }

  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <aside
      aria-label="Install Fiza AI"
      className="fixed bottom-4 left-4 right-4 z-[90] mx-auto max-w-sm rounded-2xl border border-[#E7DCE7] bg-white p-4 text-[#49324D] shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-bold">Keep Fiza AI on your Home Screen</p>
          <p className="mt-1 text-sm text-[#74647A]">
            Open your designs and orders faster. Notification permissions are a separate choice.
          </p>
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss install invitation">
          ✕
        </button>
      </div>
      {instructions && (
        <p role="status" className="mt-3 rounded-lg bg-[#F5EFF6] p-2 text-xs">
          {isAppleMobile
            ? 'In Safari, tap Share, then Add to Home Screen. Open Fiza AI from your Home Screen.'
            : 'Open your browser menu and choose Install app or Add to Home Screen, if available.'}
        </p>
      )}
      <button
        type="button"
        onClick={() => void install()}
        className="mt-3 w-full rounded-lg bg-[#5F3055] px-4 py-2 text-sm font-bold text-white"
      >
        {deferredPrompt ? 'Install Fiza AI' : 'How to install Fiza AI'}
      </button>
      <button type="button" onClick={dismiss} className="mt-2 w-full text-xs text-[#74647A]">
        Not now
      </button>
    </aside>
  );
}
