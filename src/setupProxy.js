// docs/fiza-modern-marketplace-pwa-integration-v1.md
// Development-only CRA reverse proxy for Fiza customer OTP verification.
// Does NOT change backend CORS policy, app auth tokens or production networking.
const { createProxyMiddleware } = require('http-proxy-middleware');

const PREFIX = '/__fiza_dev_api';
const STAGE_BACKEND = 'https://backend.stage.darzeeapp.com';
const ALLOWED_PATH =
  /^\/__fiza_dev_api\/api\/v1\/auth\/user\/(generate_otp|verify_otp|refresh_token)$/;

module.exports = function setupProxy(app) {
  if (process.env.REACT_APP_FIZA_LOCAL_API_PROXY_ENABLED !== 'true') {
    return;
  }

  const proxy = createProxyMiddleware({
    target: STAGE_BACKEND,
    changeOrigin: true,
    secure: true,
    pathRewrite: { ['^' + PREFIX]: '' },
    onProxyReq(proxyReq, req) {
      // Browser request is same-origin to CRA. Omit the transient Cloudflare
      // Origin/Referer when forwarding server-to-server to staging.
      proxyReq.removeHeader('origin');
      proxyReq.removeHeader('referer');
      // Keep diagnostics to HTTP method and route only: no phone/OTP or tokens.
      process.stdout.write(`[fiza-dev-auth-proxy] ${req.method} ${req.path}\n`);
    },
    onError(error, req, res) {
      process.stderr.write(
        `[fiza-dev-auth-proxy] staging auth request failed: ${error.code || 'proxy-error'}\n`
      );

      if (!res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
      }

      res.end(JSON.stringify({ message: 'Staging authentication proxy unavailable' }));
    },
  });

  app.use((req, res, next) => {
    if (!req.path.startsWith(PREFIX + '/')) {
      return next();
    }

    if (!ALLOWED_PATH.test(req.path)) {
      return res.status(404).json({ message: 'Unknown local auth proxy route' });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ message: 'Method not allowed for auth proxy' });
    }

    return proxy(req, res, next);
  });
};
