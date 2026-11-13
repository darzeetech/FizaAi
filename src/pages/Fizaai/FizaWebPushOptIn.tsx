import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'firebase/messaging';
import { toast } from 'react-toastify';

import { auth } from '../../firbase';
import { api } from '../../utils/apiRequest';

/**
 * docs/fiza-web-fcm-v1.md
 * Explicit consumer push opt-in. Browser permission is requested ONLY on button click.
 * No push tokens, OTP details, personal information or message payloads are logged.
 */
const ENABLED = process.env.REACT_APP_FIZA_WEB_FCM_ENABLED === 'true';
const VAPID_KEY = process.env.REACT_APP_FIREBASE_WEB_PUSH_VAPID_KEY || '';
const TEST_ENABLED = process.env.REACT_APP_FIZA_WEB_FCM_TEST_ENABLED === 'true';
const INSTALLATION_KEY = 'fiza:consumer-push:installation-id';
const SUBSCRIBED_KEY = 'fiza:consumer-push:subscribed';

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
  }
}

interface Props {
  signedIn: boolean;
}

export default function FizaWebPushOptIn({ signedIn }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [subscribed, setSubscribed] = useState(
    () => localStorage.getItem(SUBSCRIBED_KEY) === 'true'
  );

  useEffect(() => {
    if (!ENABLED || !VAPID_KEY || !signedIn || !subscribed) {
      return;
    }

    let unsubscribe: (() => void) | undefined;

    void isSupported().then((supported) => {
      if (supported) {
        unsubscribe = onMessage(getMessaging(auth.app), (payload) => {
          const title = payload.notification?.title || 'New Fiza AI notification';
          toast.info(title);
        });
      }
    });

    return () => unsubscribe?.();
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

      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
        scope: '/',
      });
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
      setSubscribed(true);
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
      setSubscribed(false);
      setMessage('Notifications disabled on this device.');
    } catch {
      setMessage('Could not disable notifications. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    if (!signedIn || !subscribed || busy) {
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      // docs/fiza-web-fcm-qa-mobile-v1.md: server verifies this authenticated device.
      const response = await api.postRequest('customer/web-push/test', {
        installationId: installationId(),
      });
      setMessage(
        response.status
          ? 'Test sent to Firebase. Check this device for a notification.'
          : 'Test could not be sent. Verify this device is still registered.'
      );
    } catch {
      setMessage('Test could not be sent. Try again after checking this device.');
    } finally {
      setBusy(false);
    }
  };

  if (!ENABLED || !VAPID_KEY || !signedIn) {
    return null;
  }

  return createPortal(
    <div
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] right-3 z-[250] w-[min(270px,calc(100vw-1.5rem))] rounded-xl border border-gray-200 bg-white p-3 shadow-lg md:bottom-4 md:right-4"
      role="region"
      aria-label="Fiza AI push notification preferences"
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => void (subscribed ? disable() : enable())}
        className="w-full rounded-lg bg-[#4F2945] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? 'Updating…' : subscribed ? 'Disable notifications' : 'Enable notifications'}
      </button>
      {TEST_ENABLED && subscribed && window.location.hostname === 'qa.fizaai.com' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void sendTest()}
          className="mt-2 w-full rounded-lg border border-[#D8C7D5] bg-white px-3 py-2 text-sm font-medium text-[#4F2945] disabled:opacity-50"
        >
          Send test notification
        </button>
      )}
      {message && (
        <p role="status" className="mt-2 text-xs text-gray-700">
          {message}
        </p>
      )}
    </div>,
    document.body
  );
}
