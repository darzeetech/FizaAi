import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';
import { isMarketplaceNotificationsPreviewEnabled } from './previewFlag';

/** docs/fiza-marketplace-notification-preview-v1.md
 * One inbox poller and audio engine shared by mobile and desktop header components.
 * This is a *browser* sound, not FCM. No initial-history or refresh sounds.
 */
export type MarketplaceInboxEntry = {
  id: number;
  eventType: string;
  boutiqueId: number;
  approvalId: number | null;
  orderId: number | null;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
};

type InboxContextValue = {
  entries: MarketplaceInboxEntry[];
  unreadCount: number;
  loading: boolean;
  error: string;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  unlockAudio: () => void;
  refresh: (force?: boolean) => Promise<void>;
  markRead: (id: number) => Promise<boolean>;
};
const disabled: InboxContextValue = {
  entries: [],
  unreadCount: 0,
  loading: false,
  error: '',
  muted: true,
  setMuted: () => undefined,
  unlockAudio: () => undefined,
  refresh: async () => undefined,
  markRead: async () => false,
};
const InboxContext = createContext<InboxContextValue>(disabled);

export function hasNewUnreadNotification(
  seen: ReadonlySet<number> | null,
  entries: Array<Pick<MarketplaceInboxEntry, 'id' | 'readAt'>>
): boolean {
  return seen !== null && entries.some((entry) => !entry.readAt && !seen.has(entry.id));
}

const MUTE_KEY = 'fiza:notification-sound-muted';
const POLL_MS = 60000;

/** docs/fiza-shop-pagination-inbox-poll-qa-v1.md: coalesce focus/visibility/timer refreshes. */
export function shouldPollMarketplaceInbox(now: number, lastRequestedAt: number): boolean {
  return lastRequestedAt === 0 || now - lastRequestedAt >= POLL_MS;
}

export function MarketplaceInboxProvider({
  owner,
  children,
}: {
  owner: string;
  children: ReactNode;
}) {
  const [entries, setEntries] = useState<MarketplaceInboxEntry[]>([]);
  const [entriesOwner, setEntriesOwner] = useState(owner);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [muted, setMutedState] = useState(() => {
    try {
      return window.localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const audio = useRef<AudioContext | null>(null);
  const mutedRef = useRef(muted);
  const seen = useRef<Set<number> | null>(null);
  const generation = useRef(0);
  const pending = useRef(false);
  const lastRequestedAt = useRef(0);
  mutedRef.current = muted;

  const setMuted = useCallback((value: boolean) => {
    setMutedState(value);
    mutedRef.current = value;
    try {
      window.localStorage.setItem(MUTE_KEY, String(value));
    } catch {
      // Private browsing may deny storage access.
    }
  }, []);

  const unlockAudio = useCallback(() => {
    if (!isMarketplaceNotificationsPreviewEnabled() || mutedRef.current) {
      return;
    }

    try {
      if (!audio.current && typeof window.AudioContext === 'function') {
        audio.current = new window.AudioContext();
      }

      if (audio.current?.state === 'suspended') {
        void audio.current.resume().catch(() => undefined);
      }
    } catch {
      // Browser audio policies are best-effort; inbox still works.
    }
  }, []);

  const playChime = useCallback(() => {
    const ctx = audio.current;

    if (mutedRef.current || !ctx || ctx.state !== 'running') {
      return;
    }

    try {
      [660, 880].forEach((frequency, index) => {
        const start = ctx.currentTime + index * 0.15;
        const osc = ctx.createOscillator();
        const volume = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, start);
        volume.gain.setValueAtTime(0.0001, start);
        volume.gain.exponentialRampToValueAtTime(0.028, start + 0.025);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
        osc.connect(volume);
        volume.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.19);
      });
    } catch {
      // Never block in-app notifications if Web Audio is unavailable.
    }
  }, []);

  const refresh = useCallback(
    async (force = false) => {
      const now = Date.now();

      if (
        !isMarketplaceNotificationsPreviewEnabled() ||
        !owner.startsWith('verified:') ||
        readFizaCheckoutOwner() !== owner ||
        pending.current ||
        (!force && !shouldPollMarketplaceInbox(now, lastRequestedAt.current))
      ) {
        return;
      }
      const request = generation.current;
      pending.current = true;
      lastRequestedAt.current = now;

      if (window.location.hostname === 'qa.fizaai.com') {
        console.info('FIZA_INBOX_FETCH', { reason: force ? 'manual-or-push' : 'scheduled' });
      }
      setLoading(true);

      try {
        const response = await api.getRequest('customer/marketplace-notifications?page=0&size=50');

        if (request !== generation.current || readFizaCheckoutOwner() !== owner) {
          return;
        }

        if (!response?.status || !Array.isArray(response.data)) {
          setError('Could not load notifications. Please try again.');

          return;
        }

        const next = (response.data as MarketplaceInboxEntry[]).filter(
          (entry) => typeof entry.id === 'number'
        );

        if (hasNewUnreadNotification(seen.current, next)) {
          playChime();
        }

        seen.current = new Set(next.map((entry) => entry.id));
        setEntries(next);
        setError('');
      } catch {
        if (request === generation.current && readFizaCheckoutOwner() === owner) {
          setError('Could not load notifications. Please try again.');
        }
      } finally {
        if (request === generation.current) {
          pending.current = false;
          setLoading(false);
        }
      }
    },
    [owner, playChime]
  );

  useEffect(() => {
    generation.current += 1;
    seen.current = null;
    pending.current = false;
    lastRequestedAt.current = 0;
    setEntriesOwner(owner);
    setEntries([]);
    setError('');
    setLoading(false);

    if (!isMarketplaceNotificationsPreviewEnabled() || !owner.startsWith('verified:')) {
      return;
    }

    void refresh();
    const onFocus = () => {
      if (!document.hidden) {
        void refresh();
      }
    };
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void refresh();
      }
    }, POLL_MS);

    // Foreground FCM messages request an immediate inbox refresh, avoiding
    // extra background polling solely to keep the badge fresh.
    const onPush = () => {
      if (!document.hidden) {
        void refresh(true);
      }
    };
    window.addEventListener('fiza:marketplace-notification-received', onPush);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      generation.current += 1;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('fiza:marketplace-notification-received', onPush);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [owner, refresh]);

  useEffect(() => {
    return () => {
      if (audio.current) {
        void audio.current.close().catch(() => undefined);
        audio.current = null;
      }
    };
  }, []);

  const markRead = useCallback(
    async (id: number) => {
      if (readFizaCheckoutOwner() !== owner || !owner.startsWith('verified:')) {
        return false;
      }

      const request = generation.current;
      try {
        const response = await api.postRequest(`customer/marketplace-notifications/${id}/read`);

        if (request !== generation.current || readFizaCheckoutOwner() !== owner) {
          return false;
        }

        if (response?.status && response.data === true) {
          setEntries((current) =>
            current.map((entry) =>
              entry.id === id
                ? { ...entry, readAt: entry.readAt || new Date().toISOString() }
                : entry
            )
          );

          return true;
        }
      } catch {
        // Leave notification unread when acknowledgement fails.
      }
      setError('Could not mark notification as read.');

      return false;
    },
    [owner]
  );

  // docs/fiza-signup-otp-transition-qa-v1.md: owner changes are handled
  // without remounting Fiza AI. Hide stale inbox rows synchronously during
  // an account switch, before the owner-reset effect clears their state.
  const ownerMatchesEntries = entriesOwner === owner;
  const visibleEntries = ownerMatchesEntries ? entries : [];
  const unreadCount = visibleEntries.filter((entry) => !entry.readAt).length;

  return (
    <InboxContext.Provider
      value={{
        entries: visibleEntries,
        unreadCount,
        loading: ownerMatchesEntries && loading,
        error: ownerMatchesEntries ? error : '',
        muted,
        setMuted,
        unlockAudio,
        refresh,
        markRead,
      }}
    >
      {children}
    </InboxContext.Provider>
  );
}

export const useMarketplaceInbox = () => useContext(InboxContext);
