import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import FizaInstallInvitation from '../features/pwa/FizaInstallInvitation';

const RootLayout: React.FC = () => {
  const { pathname } = useLocation();

  // docs/fiza-modern-marketplace-pwa-integration-v1.md: keep browser branding aligned with PWA.
  React.useEffect(() => {
    document.title = 'Fiza AI';

    let icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');

    if (!icon) {
      icon = document.createElement('link');
      icon.rel = 'icon';
      document.head.appendChild(icon);
    }

    icon.type = 'image/svg+xml';
    icon.href = `${process.env.PUBLIC_URL}/fiza-sparkle.svg`;
  }, []);

  return (
    <>
      <Outlet />
      <FizaInstallInvitation pathname={pathname} />
    </>
  );
};

export default RootLayout;
