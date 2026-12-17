import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';

import reportWebVitals from './reportWebVitals';
import {
  shouldReportPwaPerformance,
  logPwaPerformance,
} from './features/pwa/performanceDiagnostics';
import { store } from './store';

import GlobalStyle from './GlobalStyle';
import { Toaster } from './ui-component';
//import { Text } from './ui-component';
import App from './App';

import './index.css';

/* 🔹 SAFETY CHECK: clear stale auth BEFORE React renders */
const safeBootstrapAuth = () => {
  try {
    const token = localStorage.getItem('userToken') || localStorage.getItem('token');

    // A refresh token is optional for some valid Fiza auth responses. Treat the
    // access token as the source of truth here; requiring both caused a valid
    // session to be deleted after a remount/back-navigation.
    if (!token) {
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('userToken');
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('userDetails');
      localStorage.removeItem('boutique_id');
    }
  } catch {
    // If storage is temporarily unavailable, don't wipe unrelated/local Fiza state.
  }
};

// ✅ Run BEFORE app mounts
safeBootstrapAuth();

// Capture localhost commerce-preview intent before React Router/PublicWrapper
// can normalize the URL for an already-authenticated Fiza user. The preview
// helper later reads this session-scoped flag. It is development-only and
// never authorizes Darzee commerce APIs or writes.
const safeBootstrapCommercePreview = () => {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const previewParam = params.get('commercePreview');

    if (previewParam === '1' || previewParam === 'true') {
      sessionStorage.setItem('fiza-commerce-preview', '1');
    } else if (previewParam === '0' || previewParam === 'false') {
      sessionStorage.removeItem('fiza-commerce-preview');
    }
  } catch {
    // Preview is optional; restricted/private storage must not block app boot.
  }
};

safeBootstrapCommercePreview();

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <React.StrictMode>
    <Provider store={store}>
      {/* <div id="turn">
        <Text size="xxxl" className="text">
          Please turn your device to use the app.
        </Text>
      </div> */}
      <App />
      {/* <RouterProvider router={routes} /> */}
      <GlobalStyle />
      <Toaster />
      {/* <App /> */}
    </Provider>
  </React.StrictMode>
);

// docs/fiza-pwa-performance-diagnostics-v1.md: explicit QA-only opt-in.
if (shouldReportPwaPerformance(window.location.hostname, window.location.search)) {
  reportWebVitals(logPwaPerformance);
}
