/* global firebase, importScripts */

/* docs/fiza-web-fcm-v1.md
 * Firebase's compat worker receives background FCM notifications.
 * Firebase public web config is safe to expose; no VAPID private key or Admin credentials.
 * FCM notification payloads are displayed by the SDK; do NOT call showNotification
 * again here or customers will see duplicate banners.
 */
/** docs/fiza-qa-header-push-delivery-v2.md: only handle our own QA notices. */
self.addEventListener('notificationclick', (event) => {
  if (event.notification?.data?.url !== 'https://qa.fizaai.com/') {
    return;
  }

  // Do not let Firebase also handle this custom data-only QA notification.
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => client.url.startsWith('https://qa.fizaai.com/'));

      if (open) {
        return open.focus();
      }

      return self.clients.openWindow('https://qa.fizaai.com/');
    })
  );
});

importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyDSeD1Kgjjlkf9C1GNxP93T2mArqmdYns0',
  authDomain: 'darzee-be75c.firebaseapp.com',
  projectId: 'darzee-be75c',
  storageBucket: 'darzee-be75c.appspot.com',
  messagingSenderId: '311722897343',
  appId: '1:311722897343:web:d00ce5b9b9a2dfd2413b0a',
});

const messaging = firebase.messaging();

/**
 * docs/fiza-qa-header-push-delivery-v2.md
 * Only our staging QA self-test uses a data-only push. The Firebase SDK's
 * automatic notification behavior remains untouched for regular messages.
 * A single explicit background display avoids duplicated native banners.
 */
messaging.onBackgroundMessage((payload) => {
  if (self.location.hostname !== 'qa.fizaai.com' || payload.data?.fizaQaTest !== '1') {
    return;
  }

  console.info('FIZA_QA_PUSH_BACKGROUND_RECEIVED');

  return self.registration
    .showNotification('Fiza AI QA', {
      body: 'This is a test notification.',
      icon: '/fiza_192.png',
      badge: '/fiza-notification-badge.png',
      data: { url: 'https://qa.fizaai.com/' },
    })
    .then(() => console.info('FIZA_QA_PUSH_BACKGROUND_DISPLAYED'))
    .catch(() => console.warn('FIZA_QA_PUSH_BACKGROUND_DISPLAY_FAILED'));
});
