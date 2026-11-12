/* docs/fiza-web-fcm-v1.md
 * Firebase's compat worker receives background FCM notifications.
 * Firebase public web config is safe to expose; no VAPID private key or Admin credentials.
 * FCM notification payloads are displayed by the SDK; do NOT call showNotification
 * again here or customers will see duplicate banners.
 */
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

firebase.messaging();
