import { useEffect, useState } from 'react';
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'firebase/messaging';
import { toast } from 'react-toastify';

import { auth } from '../../firbase';
import { api } from '../../utils/apiRequest';

/**
 * docs/fiza-web-fcm-v1.md and docs/fiza-qa-header-push-delivery-v2.md
 * Explicit consumer push opt-in. Browser permission is requested ONLY on button click.
 * No push tokens, OTP details, personal information or message payloads are logged.
 */
const ENABLED = process.env.REACT_APP_FIZA_WEB_FCM_ENABLED === 'true';
const VAPID_KEY = process.env.REACT_APP_FIREBASE_WEB_PUSH_VAPID_KEY || '';
const INSTALLATION_KEY = 'fiza:consumer-push:installation-id';
const SUBSCRIBED_KEY = 'fiza:consumer-push:subscribed';
const PUSH_SCOPE_KEY = 'fiza:consumer-push:scope-v2';
const PUSH_SCOPE = '/fiza-push/';
const QA_URL = 'https://qa.fizaai.com/';

/** docs/fiza-qa-header-push-delivery-v2.md: keep FCM off the PWA's root worker scope. */
async function registerPushWorker(): Promise<ServiceWorkerRegistration> {
  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
    scope: PUSH_SCOPE,
  });

  if (!registration.active) {
    const pending = registration.installing || registration.waiting;

    if (pending && pending.state !== 'activated') {
      await new Promise<void>((resolve, reject) => {
        const watchdog = window.setTimeout(() => reject(new Error('Push worker not ready')), 12000);

        const ready = () => {
          if (pending.state === 'activated') {
            window.clearTimeout(watchdog);
            pending.removeEventListener('statechange', ready);
            resolve();
          } else if (pending.state === 'redundant') {
            window.clearTimeout(watchdog);
            pending.removeEventListener('statechange', ready);
            reject(new Error('Push worker replaced'));
          }
        };

        pending.addEventListener('statechange', ready);
        ready();
      });
    }
  }

  return registration;
}

function installationId(): string {
  let id = localStorage.getItem(INSTALLATION_KEY);

  if (!id) {
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(INSTALLATION_KEY, id);
  }

  return id;
}

/**
 * docs/fiza-web-fcm-v1.md: sign out clears the remote registration and
 * unsubscribes locally before the authentication token is discarded.
 */
export async function revokeFizaWebPushOnSignOut(): Promise<void> {
  if (!ENABLED || !VAPID_KEY || localStorage.getItem(SUBSCRIBED_KEY) !== 'true') {
    return;
  }

  try {
    const response = await api.deleteRequest('customer/web-push/subscriptions', {
      app: 'FIZA_AI',
      installationId: installationId(),
    });

    if (!response.status) {
      console.warn('FIZA_WEB_PUSH_SIGNOUT_REMOTE_REVOKE_FAILED');
    }
  } catch {
    console.warn('FIZA_WEB_PUSH_SIGNOUT_REMOTE_REVOKE_FAILED');
  } finally {
    try {
      if (await isSupported()) {
        await deleteToken(getMessaging(auth.app));
      }
    } catch {
      console.warn('FIZA_WEB_PUSH_SIGNOUT_LOCAL_REVOKE_FAILED');
    }
    localStorage.removeItem(SUBSCRIBED_KEY);
    localStorage.removeItem(PUSH_SCOPE_KEY);
  }
}

interface Props {
  signedIn: boolean;
  headless?: boolean;
  controlsOnly?: boolean;
}

export default function FizaWebPushOptIn({
  signedIn,
  headless = false,
  controlsOnly = false,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [subscribed, setSubscribed] = useState(
    () => localStorage.getItem(SUBSCRIBED_KEY) === 'true'
  );

  // docs/fiza-qa-notification-test-popup-cleanup-v1.md:
  // The always-mounted headless listener tracks opt-in changes made in the bell.
  useEffect(() => {
    const sync = () => setSubscribed(localStorage.getItem(SUBSCRIBED_KEY) === 'true');
    window.addEventListener('fiza:push-subscription-changed', sync);
    window.addEventListener('storage', sync);

    return () => {
      window.removeEventListener('fiza:push-subscription-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Preserve an existing, consented subscription while moving from the original
  // root-scoped push worker to the dedicated QA push scope.
  useEffect(() => {
    if (
      !ENABLED ||
      controlsOnly ||
      !VAPID_KEY ||
      !signedIn ||
      !subscribed ||
      localStorage.getItem(PUSH_SCOPE_KEY) === '1' ||
      !('serviceWorker' in navigator) ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    let cancelled = false;

    const migrate = async () => {
      try {
        if (!(await isSupported())) {
          return;
        }

        const worker = await registerPushWorker();
        const token = await getToken(getMessaging(auth.app), {
          vapidKey: VAPID_KEY,
          serviceWorkerRegistration: worker,
        });

        if (!cancelled && token) {
          const result = await api.postRequest('customer/web-push/subscriptions', {
            app: 'FIZA_AI',
            installationId: installationId(),
            fcmToken: token,
          });

          if (!cancelled && result.status) {
            localStorage.setItem(PUSH_SCOPE_KEY, '1');
            setMessage('Notification registration refreshed for this device.');
          }
        }
      } catch {
        if (!cancelled) {
          setMessage('Refresh notifications by disabling and enabling again.');
        }
      }
    };

    void migrate();

    return () => {
      cancelled = true;
    };
  }, [controlsOnly, signedIn, subscribed]);

  useEffect(() => {
    if (!ENABLED || controlsOnly || !VAPID_KEY || !signedIn || !subscribed) {
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void isSupported().then((supported) => {
      if (!supported || cancelled) {
        return;
      }

      unsubscribe = onMessage(getMessaging(auth.app), (payload) => {
        if (payload.data?.fizaQaTest === '1' && window.location.hostname === 'qa.fizaai.com') {
          console.info('FIZA_QA_PUSH_FOREGROUND_RECEIVED');
          // Firebase routes visible tabs through onMessage. Explicitly display a
          // native notification here, while the worker handles hidden tabs.
          void navigator.serviceWorker
            .getRegistration(PUSH_SCOPE)
            .then((worker) => {
              if (!worker || Notification.permission !== 'granted') {
                throw new Error('Native notifications unavailable');
              }

              return worker.showNotification('Fiza AI QA', {
                body: 'This is a test notification.',
                icon: '/fiza_192.png',
                badge: '/fiza-notification-badge.png',
                data: { url: QA_URL },
              });
            })
            .then(() => {
              console.info('FIZA_QA_PUSH_FOREGROUND_DISPLAYED');

              if (!cancelled) {
                setMessage(
                  'QA push reached this tab. The browser accepted the native display request; check your notification shade.'
                );
              }
            })
            .catch(() => {
              console.warn('FIZA_QA_PUSH_FOREGROUND_DISPLAY_FAILED');

              if (!cancelled) {
                setMessage('QA test reached this tab, but the browser blocked native display.');
                toast.info('Fiza AI QA test received', { containerId: 'toastContainer' });
              }
            });

          return;
        }

        // docs/fiza-shop-pagination-inbox-poll-qa-v1.md: notify the shared inbox
        // to refresh immediately rather than adding another periodic poller.
        window.dispatchEvent(new Event('fiza:marketplace-notification-received'));
        toast.info(payload.notification?.title || 'New Fiza AI notification', {
          containerId: 'toastContainer',
        });
      });
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [signedIn, subscribed]);

  const enable = async () => {
    if (!signedIn || busy) {
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      if (
        !('serviceWorker' in navigator) ||
        !('Notification' in window) ||
        !(await isSupported())
      ) {
        setMessage(
          'This browser does not support web push. On iPhone, install Fiza AI to your Home Screen first.'
        );

        return;
      }

      const permission = await Notification.requestPermission();

      if (permission !== 'granted') {
        setMessage('Notifications were not enabled. You can allow them in browser settings.');

        return;
      }

      const registration = await registerPushWorker();
      const token = await getToken(getMessaging(auth.app), {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: registration,
      });

      if (!token) {
        setMessage('The browser did not provide a notification subscription.');

        return;
      }

      const response = await api.postRequest('customer/web-push/subscriptions', {
        app: 'FIZA_AI',
        installationId: installationId(),
        fcmToken: token,
      });

      if (!response.status) {
        setMessage('Could not save notification preferences. Please try again.');

        return;
      }

      localStorage.setItem(SUBSCRIBED_KEY, 'true');
      localStorage.setItem(PUSH_SCOPE_KEY, '1');
      setSubscribed(true);
      window.dispatchEvent(new Event('fiza:push-subscription-changed'));
      setMessage('Fiza AI notifications are enabled.');
    } catch {
      setMessage('Could not enable notifications on this device.');
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    if (!signedIn || busy) {
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const response = await api.deleteRequest('customer/web-push/subscriptions', {
        app: 'FIZA_AI',
        installationId: installationId(),
      });

      if (!response.status) {
        setMessage('Could not update your notification preferences.');

        return;
      }

      if (await isSupported()) {
        await deleteToken(getMessaging(auth.app));
      }

      localStorage.removeItem(SUBSCRIBED_KEY);
      localStorage.removeItem(PUSH_SCOPE_KEY);
      setSubscribed(false);
      window.dispatchEvent(new Event('fiza:push-subscription-changed'));
      setMessage('Notifications disabled on this device.');
    } catch {
      setMessage('Could not disable notifications. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!ENABLED || !VAPID_KEY || !signedIn) {
    return null;
  }

  // Keep foreground FCM listener alive even while the bell is closed.
  if (headless) {
    return null;
  }

  // Consent controls live only inside the existing notification drawer.
  return (
    <div
      className="border-b border-[#F0E8F0] px-4 py-3"
      role="region"
      aria-label="Fiza AI notification preferences"
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => void (subscribed ? disable() : enable())}
        className="w-full rounded-lg border border-[#D8C7D5] bg-white px-3 py-2 text-sm font-medium text-[#4F2945] disabled:opacity-50"
      >
        {busy
          ? 'Updating…'
          : subscribed
            ? 'Disable push notifications'
            : 'Enable push notifications'}
      </button>
      {message && (
        <p role="status" className="mt-2 text-xs text-gray-700">
          {message}
        </p>
      )}
    </div>
  );
}
