import { useEffect, useState } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const ENABLED = process.env.REACT_APP_PWA_INSTALL_PROMPT_ENABLED === 'true';
const DISMISS_KEY = 'fiza:pwa-install-dismissed-until';
const LIMIT_KEY = 'fiza:pwa-install-impressions';
const COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

function installed(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function canShow(): boolean {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) || '0');
    const record = JSON.parse(localStorage.getItem(LIMIT_KEY) || '{"start":0,"count":0}');
    const withinWindow = Date.now() - Number(record.start || 0) < 30 * 24 * 60 * 60 * 1000;

    return Date.now() >= until && !(withinWindow && Number(record.count) >= 2);
  } catch {
    return false;
  }
}

function recordImpression(): void {
  try {
    const record = JSON.parse(localStorage.getItem(LIMIT_KEY) || '{"start":0,"count":0}');
    const active = Date.now() - Number(record.start || 0) < 30 * 24 * 60 * 60 * 1000;
    const next = active
      ? { start: Number(record.start), count: Number(record.count) + 1 }
      : { start: Date.now(), count: 1 };

    localStorage.setItem(LIMIT_KEY, JSON.stringify(next));
  } catch {
    // Do not interrupt browsing when storage is unavailable.
  }
}

/** docs/fiza-pwa-install-invitation-v1.md — opt-in install UI; never intercept checkout. */
export default function FizaInstallInvitation() {
  const [deferredPrompt, setDeferredPrompt] = useState<InstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [instructions, setInstructions] = useState(false);

  useEffect(() => {
    if (!ENABLED || installed()) {
      return;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => setVisible(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!ENABLED || installed() || !engaged || !canShow()) {
      return;
    }

    // Engage in Studio first, then allow a quiet 20-second delay.
    const timeout = window.setTimeout(() => {
      if (canShow() && !installed()) {
        setVisible(true);
        recordImpression();
      }
    }, 20000);

    return () => window.clearTimeout(timeout);
  }, [engaged]);

  useEffect(() => {
    if (!ENABLED || installed()) {
      return;
    }

    let interactions = 0;
    const onClick = () => {
      interactions += 1;

      if (interactions >= 2) {
        setEngaged(true);
        window.removeEventListener('click', onClick);
      }
    };

    window.addEventListener('click', onClick);

    return () => window.removeEventListener('click', onClick);
  }, []);

  if (!ENABLED || !visible || installed() || window.location.pathname !== '/') {
    return null;
  }

  const dismiss = () => {
    setVisible(false);

    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + COOLDOWN_MS));
    } catch {
      // Storage is optional.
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
      setInstructions(true);
    }
  };

  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isCheckout = /checkout|payment|cart/i.test(window.location.pathname);

  if (isCheckout) {
    return null;
  }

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
        Continue in browser
      </button>
    </aside>
  );
}
